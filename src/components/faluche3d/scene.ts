import {
    ACESFilmicToneMapping,
    DirectionalLight,
    Group,
    type Material,
    MathUtils,
    Mesh,
    type Object3D,
    PerspectiveCamera,
    PMREMGenerator,
    Scene,
    Vector3,
    WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { type EtapeLecture, piecesRetirees, type Vue3D } from "../../core/lectureFaluche";
import { Balancement, Ressort, type RubanLibre } from "./balancement";

const CHAMP = 26;
const PAS = 1 / 120;

/** Rubans qui pendent sous le circulaire, avec leur croix. */
const RUBANS_LIBRES: Record<string, RubanLibre> = {
    Croix_violette: { accroche: [-0.094, 0.035, 0.022], longueur: 0.087 },
};

interface Piece {
    objet: Object3D;
    etape: number;
    materiaux: Material[];
    mailles: Mesh[];
}

export interface SceneFaluche {
    /** Va se poser sur cette étape, et y reste. */
    avancer(etape: number): void;
    tourner(degres: number): void;
    redimensionner(): void;
    detruire(): void;
}

const chuteDe = (vue: Vue3D) => vue.chute ?? 1;
const melange = (a: number, b: number, t: number) => a + (b - a) * t;

function vueEntre(etapes: EtapeLecture[], position: number): Vue3D {
    const i = Math.min(Math.floor(position), etapes.length - 1);
    const a = etapes[i].vue;
    const b = etapes[Math.min(i + 1, etapes.length - 1)].vue;
    const t = MathUtils.smoothstep(position - i, 0, 1);
    return {
        angle: melange(a.angle, b.angle, t),
        elevation: melange(a.elevation, b.elevation, t),
        chute: melange(chuteDe(a), chuteDe(b), t),
        // Léger recul entre deux gros plans, pour garder la faluche en vue
        cadre: melange(a.cadre, b.cadre, t) + Math.sin(Math.PI * t) * 0.05,
        cible: [0, 1, 2].map((k) => melange(a.cible[k], b.cible[k], t)) as Vue3D["cible"],
    };
}

/** Une pièce arrive de l'extérieur et se pose sur la faluche, juste avant que son étape soit centrée. */
function poser(piece: Piece, position: number) {
    const pose = MathUtils.smoothstep(position, piece.etape - 0.75, piece.etape - 0.1);
    piece.objet.visible = pose > 0.001;
    piece.objet.scale.setScalar(1 + (1 - pose) * 0.35);
    // Une pièce encore translucide ne porte pas d'ombre
    for (const m of piece.mailles) m.castShadow = pose > 0.95;
    for (const m of piece.materiaux) {
        const transparent = pose < 0.999;
        if (m.transparent !== transparent) {
            m.transparent = transparent;
            m.needsUpdate = true;
        }
        m.opacity = pose;
    }
}

export async function creerScene(
    canvas: HTMLCanvasElement,
    url: string,
    etapes: EtapeLecture[],
    mouvementReduit: boolean,
): Promise<SceneFaluche> {
    const rendu = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendu.toneMapping = ACESFilmicToneMapping;
    rendu.shadowMap.enabled = true;

    const scene = new Scene();
    const camera = new PerspectiveCamera(CHAMP, 1, 0.02, 5);
    const pmrem = new PMREMGenerator(rendu);
    const environnement = pmrem.fromScene(new RoomEnvironment(), 0.03);
    scene.environment = environnement.texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // La lumière suit la caméra : l'étape lue est toujours éclairée
    const lumiere = new DirectionalLight(0xfff1df, 2.4);
    lumiere.castShadow = true;
    lumiere.shadow.mapSize.set(1024, 1024);
    lumiere.shadow.bias = -0.0004;
    lumiere.shadow.normalBias = 0.0006;
    Object.assign(lumiere.shadow.camera, { left: -0.2, right: 0.2, top: 0.2, bottom: -0.2, near: 0.1, far: 1.6 });
    scene.add(lumiere, lumiere.target);

    const libere = () => {
        scene.traverse((o) => {
            if (!(o instanceof Mesh)) return;
            o.geometry.dispose();
            for (const m of [o.material].flat() as Material[]) {
                for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
                m.dispose();
            }
            o.customDepthMaterial?.dispose();
        });
        environnement.dispose();
        rendu.dispose();
    };

    const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const modele = await chargeur.loadAsync(url).catch((erreur) => {
        libere();
        throw erreur;
    });
    const faluche = new Group();
    faluche.add(...modele.scene.children);
    scene.add(faluche);
    for (const nom of piecesRetirees) {
        const objet = faluche.getObjectByName(nom);
        if (objet) objet.visible = false;
    }

    const pieces: Piece[] = [];
    const balancements: { etape: number; ruban: Balancement }[] = [];
    etapes.forEach((etape, i) => {
        for (const nom of etape.ajoute) {
            const objet = faluche.getObjectByName(nom);
            if (!objet) continue;
            const mailles: Mesh[] = [];
            objet.traverse((o) => {
                if (o instanceof Mesh) mailles.push(o);
            });
            // Matériaux propres à chaque pièce : elles apparaissent l'une après l'autre
            const materiaux = mailles.map((m) => (m.material = (m.material as Material).clone()));
            pieces.push({ objet, etape: i, materiaux, mailles });
            const libre = RUBANS_LIBRES[nom];
            if (libre && !mouvementReduit) balancements.push({ etape: i, ruban: new Balancement(objet, mailles, libre) });
        }
    });
    // Le velours, ses rubans et ses lettres tombent ensemble sur l'oreille gauche
    const souples: Mesh[] = [];
    faluche.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        if (o.morphTargetInfluences) souples.push(o);
    });

    let voulue = 0;
    let position = 0;
    let rotationVoulue = 0;
    let rotation = 0;
    let image = 0;
    let avant = 0;
    let reste = 0;
    let temps = 0;
    let angleAvant: number | undefined;
    let vitesse = 0;
    const chute = new Ressort(60, 9);
    chute.valeur = chuteDe(etapes[0].vue);
    const vise = new Vector3();
    const dir = new Vector3();

    function dessiner() {
        const v = vueEntre(etapes, position);
        const a = MathUtils.degToRad(v.angle + 180 + rotation);
        const e = MathUtils.degToRad(v.elevation);
        dir.set(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
        const demi = Math.tan(MathUtils.degToRad(CHAMP / 2));
        // « cadre » tient en largeur, avec au moins les 3/4 en hauteur
        const distance = Math.max(v.cadre / (2 * demi * camera.aspect), (v.cadre * 0.75) / (2 * demi));
        // Quand on tourne à la main, on revise le centre pour ne pas perdre la faluche
        vise.set(...v.cible).multiplyScalar(Math.max(0, 1 - Math.abs(rotation) / 60));
        camera.position.copy(vise).addScaledVector(dir, distance + (Math.min(1, Math.abs(rotation) / 60) * 0.12));
        camera.lookAt(vise);
        lumiere.position.set(dir.x * 0.75 - dir.z * 0.3, dir.y * 0.6 + 0.3, dir.z * 0.75 + dir.x * 0.3);
        for (const p of pieces) poser(p, position);
        for (const m of souples) m.morphTargetInfluences![0] = chute.valeur;
        rendu.render(scene, camera);
    }

    /** Fait avancer le tissu. Renvoie vrai tant qu'il bouge. */
    function animer(dt: number) {
        const vue = vueEntre(etapes, position);
        const but = chuteDe(vue);
        if (mouvementReduit) {
            chute.valeur = but;
            return false;
        }
        const angle = MathUtils.degToRad(vue.angle + rotation);
        const cible = dt > 0 && angleAvant !== undefined ? MathUtils.clamp((angle - angleAvant) / dt, -8, 8) : 0;
        angleAvant = angle;
        // Une brise légère tant qu'une croix est à l'écran, sinon tout s'arrête
        const actifs = balancements.filter((b) => position > b.etape - 0.8);
        const brise = actifs.length ? 1 : 0;
        for (reste += dt; reste >= PAS; reste -= PAS) {
            temps += PAS;
            const acceleration = (cible - vitesse) * 14;
            vitesse += acceleration * PAS;
            chute.pas(PAS, but);
            for (const b of actifs) b.ruban.pas(PAS, temps, acceleration, vitesse, brise);
        }
        return brise > 0 || !chute.calme(but);
    }

    /** Avance vers l'étape voulue : départ net, arrivée franche, plus lent quand la faluche doit beaucoup tourner. */
    function suivre(p: number, dt: number) {
        const reste = voulue - p;
        if (mouvementReduit) return voulue;
        const i = MathUtils.clamp(reste > 0 ? Math.floor(p) : Math.ceil(p) - 1, 0, etapes.length - 2);
        const tour = Math.abs(etapes[i + 1].vue.angle - etapes[i].vue.angle);
        const allure = MathUtils.clamp(190 / tour, 0.9, 1.6) * Math.max(1, Math.abs(reste) * 1.6);
        return p + Math.sign(reste) * Math.min(Math.abs(reste), allure * dt);
    }

    // On ne dessine que lorsque quelque chose bouge, pour ménager la batterie
    function boucle(maintenant: number) {
        // L'heure de l'image peut précéder de peu celle du réveil
        const dt = MathUtils.clamp((maintenant - avant) / 1000, 0, 0.25);
        avant = maintenant;
        const k = mouvementReduit ? 1 : 1 - Math.exp(-7 * dt);
        position = suivre(position, dt);
        rotation = melange(rotation, rotationVoulue, k);
        const fini = Math.abs(position - voulue) < 0.0005 && Math.abs(rotation - rotationVoulue) < 0.02;
        if (fini) {
            position = voulue;
            rotation = rotationVoulue;
        }
        const bouge = animer(dt);
        dessiner();
        image = fini && !bouge ? 0 : requestAnimationFrame(boucle);
    }
    function reveiller() {
        if (image) return;
        avant = performance.now();
        image = requestAnimationFrame(boucle);
    }

    function redimensionner() {
        const { clientWidth: l, clientHeight: h } = canvas;
        if (!l || !h) return;
        rendu.setSize(l, h, false);
        camera.aspect = l / h;
        camera.updateProjectionMatrix();
        dessiner();
    }
    redimensionner();

    return {
        avancer(etape) {
            voulue = MathUtils.clamp(etape, 0, etapes.length - 1);
            rotationVoulue = 0;
            reveiller();
        },
        tourner(degres) {
            rotationVoulue += degres;
            reveiller();
        },
        redimensionner,
        detruire() {
            cancelAnimationFrame(image);
            libere();
        },
    };
}
