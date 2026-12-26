import { Group, type Material, MathUtils, Matrix4, type Object3D, PlaneGeometry } from "three";
import { articleEcusson, articleInsigne } from "../../../core/boutiques";
import type { Composition, CroixPortee, RubanPorte } from "../../../core/compositionFaluche";
import { coutureCroix, rubanCroix, rubanPendant } from "../workshop/formes";
import { BAS, HAUT } from "../surface/tourDeTete";
import { ATTACHE_CROIX } from "../workshop/bibliotheque";
import type { Etabli } from "./etabli";

const LARGEUR_CROIX = 0.025;
const DEMI_PENDU = 0.018;

/** Ce que les rubans pendus trouvent sur le tour de tête. */
interface Attaches {
    /** Angle de chaque ruban, d'après sa clé. */
    pendus: Map<string, number>;
    /** Angles des insignes du circulaire. */
    insignes: number[];
}

function suspendreAuTour(
    etabli: Etabli,
    { pendus, insignes }: Attaches,
    cle: string,
    pan: Group,
    demi: number,
    dessus: number,
) {
    const phi = pendus.get(cle)!;
    const court = (x: number) => Math.abs(MathUtils.euclideanModulo(x - phi + 180, 360) - 180);
    // Par-dessus un insigne du circulaire, sans le percer
    const couvre = insignes.some((x) => court(x) < demi);
    pan.applyMatrix4(etabli.tour.placer(phi, HAUT, couvre ? 0.0036 : dessus));
    const piece = etabli.piece(cle);
    piece.groupe.add(pan);
    piece.phi = phi;
}

/** Croix : à gauche en activité, à droite à la retraite (article 13). */
function pendreCroix(
    etabli: Etabli,
    attaches: Attaches,
    { cle, email, couleurs, matiere, insignes, blason }: CroixPortee,
) {
    const { fabrique } = etabli;
    const pan = new Group();
    const largeur = LARGEUR_CROIX / couleurs.length;
    const modele = couleurs.length === 1 ? "large" : matiere === "satin" ? "demi" : "etroit";
    couleurs.forEach((couleur, i) => {
        const gauche = -LARGEUR_CROIX / 2 + i * largeur;
        const formes = [
            rubanCroix(gauche, gauche + largeur),
            rubanPendant(gauche, gauche + largeur, 0.0016, -0.0062, 0.0006),
        ];
        pan.add(...formes.map((forme) => fabrique.ruban(forme, couleur, matiere, modele)));
    });
    for (const points of coutureCroix(LARGEUR_CROIX, couleurs[0])) {
        points.userData.jetable = true;
        pan.add(points);
    }
    const article = articleInsigne(email ? "Croix_GM" : "Croix_GC");
    const croix = fabrique.insigne("Croix", "or", 1, article, !email);
    const barre = fabrique.insigne("Croix_barre", "or", 1, article, !email);
    pan.add(fabrique.insigne("Epingle", "argent", 1, article), barre, croix);
    // Le ruban est cousu : seule la croix se balance, sous la barre passée dans sa boucle
    const cadre = new Matrix4().makeTranslation(0, ATTACHE_CROIX, 0);
    etabli.suspendre(cle, { cadre, longueur: 0.05, raide: true }, croix);
    const hauteur = insignes.length > 1 ? Math.min(0.021, 0.05 / insignes.length - 0.003) : 0.026;
    const objets = insignes.map((piece) => fabrique.tenir(piece, hauteur, 0.0225));
    for (const objet of fabrique.empiler(objets, 0.003, { milieu: -0.046 }, 0.0019)) pan.add(objet);
    const ecusson = blason && etabli.ecussons.lire(blason);
    if (ecusson) {
        const h = Math.min(0.027, 0.0225 / ecusson.ratio);
        const couches: [number, Material][] = [
            [0.0014, ecusson.tranche],
            [0.0022, ecusson.face],
        ];
        for (const [z, couche] of couches) {
            const maille = fabrique.maille(new PlaneGeometry(h * ecusson.ratio, h), couche, articleEcusson(blason));
            maille.position.set(0, -0.046, z);
            pan.add(maille);
        }
    }
    suspendreAuTour(etabli, attaches, cle, pan, 14, 0.0012);
}

/** Bourreau et évêque : rubans larges, avec leurs insignes (images de l'article 13). */
function pendreRuban(
    etabli: Etabli,
    attaches: Attaches,
    { cle, couleur, matiere, longueur, pointe, pieces }: RubanPorte,
) {
    const { fabrique } = etabli;
    const bande = (haut: number, bas: number, dessus: number, creux: number) =>
        fabrique.ruban(rubanPendant(-DEMI_PENDU, DEMI_PENDU, haut, bas, dessus, creux), couleur, matiere, "large");
    const libres: Object3D[] = [bande(0.001, -longueur / 1000, 0, pointe / 1000)];
    const pan = new Group().add(bande(0.0016, -0.0062, 0.0006, 0), fabrique.insigne("Epingle", "argent"));
    for (const { piece, metal, x, y, h, tour } of pieces) {
        const { objet } = fabrique.enHauteur(piece, h / 1000, metal);
        objet.rotation.z = MathUtils.degToRad(tour);
        // Bouteilles croisées : l'une passe sur l'autre
        objet.position.set(x / 1000, -y / 1000, piece === "Champagne" && tour ? 0.0031 : 0.0019);
        libres.push(objet);
    }
    pan.add(...libres);
    const bord = HAUT - BAS;
    const cadre = new Matrix4().makeTranslation(0, -bord, 0);
    etabli.suspendre(cle, { cadre, longueur: longueur / 1000 - bord }, ...libres);
    suspendreAuTour(etabli, attaches, cle, pan, 17, 0.0014);
}

/** Croix, puis rubans de bourreau et d'évêque. */
export function pendreAuTour(etabli: Etabli, { croix, retraite, pendus }: Composition, attaches: Attaches) {
    for (const portee of [croix, retraite]) if (portee) pendreCroix(etabli, attaches, portee);
    for (const ruban of pendus) pendreRuban(etabli, attaches, ruban);
}
