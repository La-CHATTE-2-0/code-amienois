import {
    ACESFilmicToneMapping,
    Box3,
    DirectionalLight,
    Group,
    type Material,
    MathUtils,
    Mesh,
    PerspectiveCamera,
    Quaternion,
    Raycaster,
    Scene,
    Vector2,
    Vector3,
    WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Article } from "../../core/boutiques";
import type { Composition } from "../../core/compositionFaluche";
import { Bibliotheque } from "./bibliotheque";
import { Coiffe } from "./coiffe";
import { eclairer } from "./eclairage";
import { Ecussons } from "./ecussons";
import { Fabrique } from "./fabrique";
import { pied } from "./formes";
import { Matieres } from "./matieres";
import { type Ajustements, ecussonsDe, monter, type PieceMontee, piecesDe } from "./montage";
import { TourDeTete } from "./tourDeTete";
import {
    angleDuRuban,
    ecartAngle,
    lireOrbite,
    type NomVue,
    type Orbite,
    orbiteDe,
    orbiteEntre,
    placerCamera,
    type Vue,
    vueDuRuban,
    VUE_BASSE,
    VUE_PHOTO,
    VUES,
} from "./vues";

/** Résultat d'un montage. */
export interface Bilan extends Ajustements {
    /** Clés posées pour la première fois. */
    nouvelles: string[];
    /** Un modèle n'a pas pu être chargé. */
    incomplet: boolean;
}

export interface SceneComposeur {
    /** Monte cette faluche. Rien n'est rendu si une plus récente a été demandée entre-temps. */
    composer(composition: Composition): Promise<Bilan | undefined>;
    aller(vue: NomVue): void;
    /** Cadre ce que désigne une ligne de la lecture. */
    montrer(cle: string): void;
    /** Tourne vers ce qui vient d'être posé, si c'est hors de vue. */
    tournerVers(cle: string): void;
    /** Articles visibles sur une pièce, sans doublon. */
    articles(cle: string): Article[];
    /** Redresse le velours, qui cache sinon le côté gauche du circulaire. */
    redresser(droit: boolean): void;
    /** La faluche entière sur fond transparent, vue du côté affiché. */
    photographier(largeur: number, hauteur: number): HTMLCanvasElement | undefined;
    redimensionner(): void;
    detruire(): void;
}

/** Pièce en place, ou en train de se poser. */
interface PieceAnimee extends PieceMontee {
    /** De 0 à 1. */
    pose: number;
    retard: number;
}

const DOSSIER = "/models";
const DUREE_TRAJET = 0.9;
const DUREE_POSE = 0.45;

/** Libère les géométries faites pour cette pièce. Les insignes gardent leur modèle partagé. */
function jeter({ groupe }: PieceMontee) {
    groupe.removeFromParent();
    groupe.traverse((objet) => {
        if (objet instanceof Mesh && objet.userData.jetable) objet.geometry.dispose();
    });
}

export async function creerScene(
    canvas: HTMLCanvasElement,
    surToucher: (cle: string, article: Article | null) => void,
    mouvementReduit: boolean,
): Promise<SceneComposeur> {
    const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [base, matieres] = await Promise.all([chargeur.loadAsync(`${DOSSIER}/base.glb`), Matieres.charger(DOSSIER)]);

    const rendu = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    const finesse = Math.min(window.devicePixelRatio, 2);
    rendu.setPixelRatio(finesse);
    rendu.toneMapping = ACESFilmicToneMapping;
    rendu.shadowMap.enabled = true;
    const scene = new Scene();
    const camera = new PerspectiveCamera(26, 1, 0.02, 6);
    let environnement = eclairer(rendu, scene);

    // La lumière suit la caméra : ce qu'on regarde est toujours éclairé
    const lumiere = new DirectionalLight(0xfff1df, 2.4);
    lumiere.castShadow = true;
    lumiere.shadow.mapSize.set(1024, 1024);
    lumiere.shadow.bias = -0.0004;
    lumiere.shadow.normalBias = 0.0006;
    Object.assign(lumiere.shadow.camera, { left: -0.2, right: 0.2, top: 0.2, bottom: -0.2, near: 0.1, far: 1.8 });
    scene.add(lumiere, lumiere.target);

    // La faluche est montée avec z en haut, puis redressée
    const faluche = new Group();
    faluche.rotation.x = -Math.PI / 2;
    faluche.updateMatrixWorld(true);
    base.scene.updateMatrixWorld(true);
    const socle = new Mesh(pied(), matieres.tete);
    socle.castShadow = socle.receiveShadow = true;
    scene.add(faluche, base.scene, socle);

    const habits: Record<string, Material> = {
        Velours: matieres.coiffe,
        VeloursBandeau: matieres.bandeau,
        Tete: matieres.tete,
    };
    const fixes: Mesh[] = [];
    base.scene.traverse((objet) => {
        if (!(objet instanceof Mesh)) return;
        objet.material = habits[(objet.material as Material).name] ?? matieres.tete;
        objet.castShadow = objet.receiveShadow = true;
        fixes.push(objet);
    });
    const velours = fixes.filter((maille) => maille.morphTargetInfluences);
    const versFaluche = faluche.matrixWorld.clone().invert();
    const mailleDe = (nom: string) => {
        const trouvee = fixes.find((maille) => maille.name.startsWith(nom));
        if (!trouvee) throw new Error(`${nom} absent du modèle`);
        return trouvee;
    };
    const bibliotheque = new Bibliotheque((fichier) => chargeur.loadAsync(`${DOSSIER}/${fichier}.glb`));
    const fabrique = new Fabrique(matieres, bibliotheque);
    const ecussons = new Ecussons(matieres);
    const outils = {
        coiffe: new Coiffe(mailleDe("CoiffeDehors"), versFaluche),
        tour: new TourDeTete(mailleDe("Bandeau"), versFaluche),
        fabrique,
        ecussons,
    };

    let pieces = new Map<string, PieceAnimee>();
    let demande = 0;
    let detruite = false;

    // Le velours tombe sur l'oreille gauche (1) ou se tient droit (0), avec tout ce qui y est cousu
    let chute = 1;
    let chuteVoulue = 1;
    const [position, rotation, echelle] = [new Vector3(), new Quaternion(), new Vector3()];
    function suivreVelours() {
        for (const maille of velours) maille.morphTargetInfluences![0] = chute;
        for (const { souples, rigides } of pieces.values()) {
            for (const maille of souples) maille.morphTargetInfluences![0] = chute;
            for (const { objet, poses } of rigides) {
                poses[0].decompose(objet.position, objet.quaternion, echelle);
                poses[1].decompose(position, rotation, echelle);
                objet.position.lerp(position, chute);
                objet.quaternion.slerp(rotation, chute);
            }
        }
    }

    // Caméra
    const controles = new OrbitControls(camera, canvas);
    Object.assign(controles, {
        enablePan: false,
        enableDamping: !mouvementReduit,
        dampingFactor: 0.09,
        minDistance: 0.16,
        maxDistance: 1.1,
        minPolarAngle: 0.03,
        maxPolarAngle: Math.PI * 0.62,
        rotateSpeed: 0.8,
    });
    let trajet: { de: Orbite; a: Orbite; avance: number } | null = null;
    const placer = (orbite: Orbite) => {
        controles.target.copy(orbite.cible);
        placerCamera(camera, orbite);
    };
    function rejoindre(a: Orbite) {
        if (mouvementReduit) placer(a);
        else trajet = { de: lireOrbite(camera, controles.target), a, avance: 0 };
        reveiller();
    }
    /** Sur une image basse, celle du téléphone, on se passe du pied. */
    const vueEnsemble = () => (canvas.clientHeight < 300 ? VUE_BASSE : VUES.ensemble);
    const cadrer = (vue: Vue) => rejoindre(orbiteDe(vue, camera));

    // On ne dessine que lorsque quelque chose bouge, pour ménager la batterie
    let image = 0;
    let avant = 0;
    function poserPieces(dt: number) {
        let bouge = false;
        for (const piece of pieces.values()) {
            if (piece.pose >= 1) continue;
            if (piece.retard > 0) piece.retard -= dt;
            else piece.pose = Math.min(1, piece.pose + dt / DUREE_POSE);
            piece.groupe.visible = piece.pose > 0;
            piece.groupe.scale.setScalar(1 + (1 - piece.pose) ** 3 * 0.22);
            bouge = true;
        }
        return bouge;
    }
    function dessiner() {
        const { x, y, z } = camera.position.clone().sub(controles.target).normalize();
        lumiere.position.set(x * 0.7 - z * 0.35, Math.max(0.25, y * 0.6 + 0.35), z * 0.7 + x * 0.35);
        rendu.render(scene, camera);
    }
    function boucle(maintenant: number) {
        const dt = MathUtils.clamp((maintenant - avant) / 1000, 0, 0.05);
        avant = maintenant;
        let bouge = poserPieces(dt);
        if (trajet) {
            trajet.avance = Math.min(1, trajet.avance + dt / DUREE_TRAJET);
            placer(orbiteEntre(trajet.de, trajet.a, trajet.avance));
            if (trajet.avance >= 1) trajet = null;
            bouge = true;
        } else if (controles.update()) bouge = true;
        if (chute !== chuteVoulue) {
            chute = MathUtils.damp(chute, chuteVoulue, 6, dt);
            if (mouvementReduit || Math.abs(chute - chuteVoulue) < 0.001) chute = chuteVoulue;
            suivreVelours();
            bouge = true;
        }
        dessiner();
        image = bouge ? requestAnimationFrame(boucle) : 0;
    }
    function reveiller() {
        if (image || detruite) return;
        avant = performance.now();
        image = requestAnimationFrame(boucle);
    }
    controles.addEventListener("change", reveiller);

    // Toucher une pièce, sans la confondre avec un geste pour tourner ou zoomer
    let appui: PointerEvent | null = null;
    const rayon = new Raycaster();
    function appuyer(e: PointerEvent) {
        trajet = null;
        appui = e.isPrimary ? e : null;
    }
    function toucher(e: PointerEvent) {
        const marge = e.pointerType === "touch" ? 12 : 5;
        if (!appui || Math.hypot(e.clientX - appui.clientX, e.clientY - appui.clientY) > marge) return;
        const cadre = canvas.getBoundingClientRect();
        const x = ((e.clientX - cadre.left) / cadre.width) * 2 - 1;
        const y = 1 - ((e.clientY - cadre.top) / cadre.height) * 2;
        rayon.setFromCamera(new Vector2(x, y), camera);
        const touche = rayon.intersectObjects([faluche, base.scene], true)[0]?.object.userData ?? {};
        surToucher(touche.cle ?? "", touche.article ?? null);
    }
    canvas.addEventListener("pointerdown", appuyer);
    canvas.addEventListener("pointerup", toucher);

    /** Le navigateur a vidé puis rendu la mémoire graphique : three refait ses textures, pas l'éclairage. */
    function restaurer() {
        environnement = eclairer(rendu, scene);
        reveiller();
    }
    canvas.addEventListener("webglcontextrestored", restaurer);

    function redimensionner() {
        const { clientWidth: l, clientHeight: h } = canvas;
        if (!l || !h) return;
        rendu.setSize(l, h, false);
        camera.aspect = l / h;
        camera.updateProjectionMatrix();
        reveiller();
    }
    redimensionner();
    placer(orbiteDe(vueEnsemble(), camera));

    return {
        async composer(composition) {
            const numero = ++demande;
            await Promise.all([bibliotheque.charger(piecesDe(composition)), ecussons.charger(ecussonsDe(composition))]);
            if (numero !== demande || detruite) return;

            const anciennes = pieces;
            matieres.teindreVelours(composition.velours);
            const montage = monter(composition, outils);
            const nouvelles = [...montage.pieces.keys()].filter((cle) => !anciennes.has(cle));
            for (const piece of anciennes.values()) jeter(piece);
            pieces = new Map(
                [...montage.pieces].map(([cle, piece]) => {
                    const rang = nouvelles.indexOf(cle);
                    const pose = rang < 0 || mouvementReduit ? 1 : 0;
                    piece.groupe.visible = pose > 0;
                    piece.groupe.traverse((objet) => (objet.userData.cle = cle));
                    faluche.add(piece.groupe);
                    return [cle, { ...piece, pose, retard: 0.12 + Math.min(rang, 14) * 0.11 }];
                }),
            );
            suivreVelours();
            reveiller();
            return { ...montage.ajustements, nouvelles, incomplet: bibliotheque.manquants.size > 0 };
        },
        aller: (vue) => cadrer(vue === "ensemble" ? vueEnsemble() : VUES[vue]),
        montrer(cle) {
            const piece = pieces.get(cle);
            if (!piece) return;
            const phi = piece.phi ?? 0;
            const vue = vueDuRuban(cle);
            if (vue) return cadrer(vue);
            if (/^(croix|retraite|bourreau|eveque)/.test(cle)) {
                const a = MathUtils.degToRad(phi + 180);
                const cible: Vue["cible"] = [0.06 * Math.cos(a), 0.06 * Math.sin(a), -0.03];
                return cadrer({ angle: phi, elevation: 3, distance: 0.42, cible });
            }
            if (/^(elu|grelot)$/.test(cle)) {
                return cadrer({ angle: phi, elevation: 8, distance: 0.66, cible: [0, 0.06, -0.05] });
            }
            const milieu = piece.rigides[piece.rigides.length >> 1]?.objet;
            const { x, y, z } = new Box3().setFromObject(milieu ?? piece.groupe).getCenter(new Vector3());
            const surVelours = piece.rigides.length > 0;
            const [elevation, distance] = surVelours ? [38, 0.24] : [7, 0.27];
            cadrer({ angle: phi, elevation, distance, cible: [x, -z, y] });
        },
        tournerVers(cle) {
            const angle = angleDuRuban(cle) ?? pieces.get(cle)?.phi;
            if (angle === undefined) return;
            const orbite = trajet?.a ?? lireOrbite(camera, controles.target);
            const ecart = ecartAngle(orbite.angle, MathUtils.degToRad(angle + 180));
            const marge = MathUtils.degToRad(55);
            if (Math.abs(ecart) <= marge) return;
            rejoindre({ ...orbite, angle: orbite.angle + ecart - Math.sign(ecart) * marge * 0.4 });
        },
        articles(cle) {
            const vus = new Map<string, Article>();
            pieces.get(cle)?.groupe.traverse(({ userData: { article } }) => {
                if (article) vus.set(article.id, article);
            });
            return [...vus.values()];
        },
        redresser(droit) {
            chuteVoulue = droit ? 0 : 1;
            reveiller();
        },
        photographier(largeur, hauteur) {
            if (detruite || rendu.getContext().isContextLost()) return;
            const affichee = lireOrbite(camera, controles.target);
            const { angle, elevation } = trajet?.a ?? affichee;
            // Les pièces en train de se poser le sont d'un coup : l'attente d'abord, le mouvement ensuite
            poserPieces(60);
            poserPieces(60);
            rendu.setPixelRatio(1);
            rendu.setSize(largeur, hauteur, false);
            camera.aspect = largeur / hauteur;
            camera.updateProjectionMatrix();
            placer({ ...orbiteDe(elevation > 0.8 ? VUES.dessus : VUE_PHOTO, camera), angle, elevation });
            dessiner();
            const image = document.createElement("canvas");
            Object.assign(image, { width: largeur, height: hauteur });
            image.getContext("2d")?.drawImage(canvas, 0, 0);
            // Tout revient en place avant que la page ne se redessine
            rendu.setPixelRatio(finesse);
            placer(affichee);
            redimensionner();
            dessiner();
            return image;
        },
        redimensionner,
        detruire() {
            detruite = true;
            cancelAnimationFrame(image);
            canvas.removeEventListener("pointerdown", appuyer);
            canvas.removeEventListener("pointerup", toucher);
            canvas.removeEventListener("webglcontextrestored", restaurer);
            controles.dispose();
            for (const piece of pieces.values()) jeter(piece);
            fabrique.detruire();
            bibliotheque.detruire();
            matieres.detruire();
            for (const maille of [...fixes, socle]) maille.geometry.dispose();
            environnement.dispose();
            rendu.dispose();
        },
    };
}
