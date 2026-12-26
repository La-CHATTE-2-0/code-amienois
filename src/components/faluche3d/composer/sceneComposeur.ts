import { MathUtils } from "three";
import type { Article } from "../../../core/boutiques";
import type { Composition } from "../../../core/compositionFaluche";
import { Bibliotheque } from "../workshop/bibliotheque";
import { Ecussons } from "../workshop/ecussons";
import { Fabrique } from "../workshop/fabrique";
import { Matieres } from "../workshop/matieres";
import { type Ajustements, monter } from "../assembly/montage";
import { ecussonsDe, piecesDe } from "../assembly/requis";
import { Boucle } from "../rendering/boucle";
import { creerChargeur, DOSSIER_MODELES, Studio } from "../rendering/studio";
import { vueDeLaPiece } from "./cadrage";
import { Mannequin } from "./mannequin";
import { PiecesPosees } from "./piecesPosees";
import { Pilote } from "./pilote";
import { ecouterTouches } from "./toucher";
import { angleDuRuban, ecartAngle, type NomVue, orbiteDe, VUE_BASSE, VUE_PHOTO, VUES } from "./vues";

/** Résultat d'un montage. */
export interface Bilan extends Ajustements {
    /** Clés posées pour la première fois. */
    nouvelles: string[];
    /** Un modèle n'a pas pu être chargé. */
    incomplet: boolean;
}

export interface SceneComposeur {
    /**
     * Monte cette faluche. Rien n'est rendu si une plus récente a été demandée entre-temps.
     * entiere : une autre faluche, dont toutes les pièces se posent.
     */
    composer(composition: Composition, entiere?: boolean): Promise<Bilan | undefined>;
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

/** Écart à partir duquel une pièce est hors de vue, en radians. */
const HORS_DE_VUE = MathUtils.degToRad(55);

/** Demandes rapprochées, à la frappe ou en appuyant vite : on attend une courte pause avant de monter la faluche. */
const RAPPROCHEES = 500;
const PAUSE = 200;

export async function creerScene(
    canvas: HTMLCanvasElement,
    surToucher: (cle: string, article: Article | null) => void,
    mouvementReduit: boolean,
): Promise<SceneComposeur> {
    const chargeur = creerChargeur();
    const [base, matieres] = await Promise.all([
        chargeur.loadAsync(`${DOSSIER_MODELES}/base.glb`),
        Matieres.charger(DOSSIER_MODELES),
    ]);

    const studio = new Studio(canvas, { camera: 6, ombre: 1.8 });
    const { camera, lumiere } = studio;
    const mannequin = new Mannequin(base.scene, matieres);
    studio.scene.add(...mannequin.objets);

    const bibliotheque = new Bibliotheque((fichier) => chargeur.loadAsync(`${DOSSIER_MODELES}/${fichier}.glb`));
    const fabrique = new Fabrique(matieres, bibliotheque);
    const ecussons = new Ecussons(matieres);
    const { coiffe, tour } = mannequin;
    const outils = { coiffe, tour, fabrique, ecussons };
    const pieces = new PiecesPosees(mannequin.faluche, mouvementReduit);

    /** Rang du dernier montage demandé. */
    let demande = 0;
    let derniereDemande = -Infinity;
    /** Fin du montage en cours : un seul à la fois. */
    let montageEnCours: Promise<unknown> = Promise.resolve();
    let detruite = false;

    // Le velours tombe sur l'oreille gauche (1) ou se tient droit (0), avec tout ce qui y est cousu
    let chute = 1;
    let chuteVoulue = 1;
    function pencherVelours() {
        mannequin.pencher(chute);
        pieces.suivreVelours(chute);
    }
    function animerVelours(dt: number): boolean {
        if (chute === chuteVoulue) return false;
        chute = MathUtils.damp(chute, chuteVoulue, 6, dt);
        if (mouvementReduit || Math.abs(chute - chuteVoulue) < 0.001) chute = chuteVoulue;
        pencherVelours();
        return true;
    }

    function dessiner() {
        const { x, y, z } = camera.position.clone().sub(pilote.cible).normalize();
        lumiere.position.set(x * 0.7 - z * 0.35, Math.max(0.25, y * 0.6 + 0.35), z * 0.7 + x * 0.35);
        studio.dessiner();
    }
    const boucle: Boucle = new Boucle((dt) => {
        const mouvements = [pilote.animer(dt), animerVelours(dt), pieces.animer(dt, pilote.orbite.angle)];
        dessiner();
        return mouvements.includes(true);
    }, 0.05);
    const pilote: Pilote = new Pilote(camera, canvas, mouvementReduit, boucle.reveiller);
    /** Sur ordinateur, le canvas continue sous les boutons, qui suivent son parent. */
    const hauteurDegagee = () => canvas.parentElement?.clientHeight || canvas.clientHeight;
    /** Sur une image basse, celle du téléphone, on se passe du pied. */
    const vueEnsemble = () => (hauteurDegagee() < 300 ? VUE_BASSE : VUES.ensemble);

    const arreterTouches = ecouterTouches(canvas, camera, [mannequin.faluche, mannequin.base], {
        appuyer: () => pilote.interrompre(),
        toucher: (objet) => surToucher(objet?.userData.cle ?? "", objet?.userData.article ?? null),
    });
    studio.surveillerContexte(boucle.reveiller);

    function redimensionner() {
        if (studio.redimensionner(hauteurDegagee())) boucle.reveiller();
    }
    redimensionner();
    pilote.placer(orbiteDe(vueEnsemble(), camera));

    /** perimee : une autre faluche est demandée, celle-ci ne sert plus. */
    async function composer(
        composition: Composition,
        entiere: boolean,
        pause: number,
        perimee: () => boolean,
    ): Promise<Bilan | undefined> {
        if (perimee()) return;
        await new Promise((suite) => setTimeout(suite, pause));
        if (perimee()) return;
        const lieux = ecussonsDe(composition);
        await Promise.all([bibliotheque.charger(piecesDe(composition)), ecussons.charger(lieux)]);
        if (perimee()) return;

        matieres.teindreVelours(composition.velours);
        const montage = monter(composition, outils);
        const nouvelles = pieces.remplacer(montage.pieces, entiere);
        ecussons.alleger(lieux);
        pencherVelours();
        boucle.reveiller();
        return { ...montage.ajustements, nouvelles, incomplet: bibliotheque.manquants.size > 0 };
    }

    return {
        composer(composition, entiere = false) {
            const numero = ++demande;
            const perimee = () => numero !== demande || detruite;
            const maintenant = performance.now();
            const pause = maintenant - derniereDemande < RAPPROCHEES ? PAUSE : 0;
            derniereDemande = maintenant;
            const montage = montageEnCours.then(() => composer(composition, entiere, pause, perimee));
            montageEnCours = montage.catch(() => {});
            return montage;
        },
        aller: (vue) => pilote.cadrer(vue === "ensemble" ? vueEnsemble() : VUES[vue]),
        montrer(cle) {
            const piece = pieces.lire(cle);
            if (piece) pilote.cadrer(vueDeLaPiece(piece));
        },
        tournerVers(cle) {
            const angle = angleDuRuban(cle) ?? pieces.lire(cle)?.phi;
            if (angle === undefined) return;
            const orbite = pilote.orbiteVoulue;
            const ecart = ecartAngle(orbite.angle, MathUtils.degToRad(angle + 180));
            if (Math.abs(ecart) <= HORS_DE_VUE) return;
            pilote.rejoindre({ ...orbite, angle: orbite.angle + ecart - Math.sign(ecart) * HORS_DE_VUE * 0.4 });
        },
        articles: (cle) => pieces.articles(cle),
        redresser(droit) {
            chuteVoulue = droit ? 0 : 1;
            boucle.reveiller();
        },
        photographier(largeur, hauteur) {
            if (detruite || studio.contextePerdu) return;
            const affichee = pilote.orbite;
            const { angle, elevation } = pilote.orbiteVoulue;
            pieces.finir();
            const image = studio.photographier(largeur, hauteur, () => {
                const vue = elevation > 0.8 ? VUES.dessus : VUE_PHOTO;
                pilote.placer({ ...orbiteDe(vue, camera), angle, elevation });
                dessiner();
            });
            // Tout revient en place avant que la page ne se redessine
            pilote.placer(affichee);
            redimensionner();
            dessiner();
            return image;
        },
        redimensionner,
        detruire() {
            detruite = true;
            boucle.arreter();
            arreterTouches();
            pilote.detruire();
            pieces.vider();
            fabrique.detruire();
            bibliotheque.detruire();
            matieres.detruire();
            mannequin.detruire();
            studio.detruire();
        },
    };
}
