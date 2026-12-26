import { Group, type Material, MathUtils, Matrix4, type Object3D, PlaneGeometry, Vector3 } from "three";
import { articleEcusson, articleInsigne } from "../../../core/boutiques";
import type { Composition, CroixPortee, RubanPorte } from "../../../core/compositionFaluche";
import { BRANCHE, coutureCroix, rubanCroix, rubanLarge } from "../workshop/formes";
import { HAUT } from "../surface/tourDeTete";
import { ARTICULATIONS_CROIX } from "../workshop/bibliotheque";
import type { Etabli } from "./etabli";

const LARGEUR_CROIX = 0.025;
/** Longueur du ruban de croix jusqu'à la couture de sa boucle. */
const BOUCLE_CROIX = 0.08;
const DEMI_PENDU = 0.018;
/** Épingle piquée dans le circulaire : inclinaison en radians, et distance sous son bord supérieur. */
const PIQUE = 1.05;
const SOUS_LE_BORD = 0.0055;
const AXE_X = new Vector3(1, 0, 0);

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
    pan.applyMatrix4(etabli.tour.placer(phi, HAUT - SOUS_LE_BORD, couvre ? 0.0036 : dessus));
    const piece = etabli.piece(cle);
    piece.groupe.add(pan);
    piece.phi = phi;
}

/** Épingle : sa branche basse tient le ruban, l'autre passe sous le tissu du circulaire et ressort aux deux bouts. */
function epingler(etabli: Etabli, article?: ReturnType<typeof articleInsigne>) {
    const epingle = etabli.fabrique.insigne("Epingle", "argent", 1, article);
    const [y, z] = [BRANCHE.y, BRANCHE.z];
    epingle.position
        .set(0, -y, -z)
        .applyAxisAngle(AXE_X, -PIQUE)
        .add(new Vector3(0, y, z));
    epingle.rotation.x = -PIQUE;
    return epingle;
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
    const libres: Object3D[] = [];
    couleurs.forEach((couleur, i) => {
        const gauche = -LARGEUR_CROIX / 2 + i * largeur;
        libres.push(fabrique.ruban(rubanCroix(gauche, gauche + largeur), couleur, matiere, modele));
    });
    for (const points of coutureCroix(LARGEUR_CROIX, couleurs[0])) {
        points.userData.jetable = true;
        libres.push(points);
    }
    const article = articleInsigne(email ? "Croix_GM" : "Croix_GC");
    const croix = fabrique.insigne("Croix", "or", 1, article, !email);
    const maillon = fabrique.insigne("Croix_maillon", "or", 1, article, !email);
    const barre = fabrique.insigne("Croix_barre", "or", 1, article, !email);
    pan.add(epingler(etabli, article));
    libres.push(barre, maillon, croix);
    const hauteur = insignes.length > 1 ? Math.min(0.021, 0.05 / insignes.length - 0.003) : 0.026;
    const objets = insignes.map((piece) => fabrique.tenir(piece, hauteur, 0.0225));
    for (const objet of fabrique.empiler(objets, 0.003, { milieu: -0.046 }, 0.0019)) libres.push(objet);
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
            libres.push(maille);
        }
    }
    pan.add(...libres);
    // Le ruban se courbe sous son épingle. Sa boucle cousue suit d'un bloc la barre et son anneau soudé
    const maillons = [
        { objet: maillon, hauteur: ARTICULATIONS_CROIX.anneau },
        { objet: croix, hauteur: ARTICULATIONS_CROIX.maillon },
    ];
    etabli.suspendre(cle, { cadre: new Matrix4(), longueur: BOUCLE_CROIX, maillons }, ...libres);
    suspendreAuTour(etabli, attaches, cle, pan, 14, 0.0012);
}

/** Bourreau et évêque : rubans larges, avec leurs insignes (images de l'article 13). */
function pendreRuban(
    etabli: Etabli,
    attaches: Attaches,
    { cle, couleur, matiere, longueur, pointe, pieces }: RubanPorte,
) {
    const { fabrique } = etabli;
    const forme = rubanLarge(DEMI_PENDU, -longueur / 1000, pointe / 1000);
    const libres: Object3D[] = [fabrique.ruban(forme, couleur, matiere, "large")];
    const pan = new Group().add(epingler(etabli));
    for (const { piece, metal, x, y, h, tour } of pieces) {
        const { objet } = fabrique.enHauteur(piece, h / 1000, metal);
        objet.rotation.z = MathUtils.degToRad(tour);
        // Bouteilles croisées : l'une passe sur l'autre
        objet.position.set(x / 1000, -y / 1000, piece === "Champagne" && tour ? 0.0031 : 0.0019);
        libres.push(objet);
    }
    pan.add(...libres);
    etabli.suspendre(cle, { cadre: new Matrix4(), longueur: longueur / 1000 }, ...libres);
    suspendreAuTour(etabli, attaches, cle, pan, 17, 0.0012);
}

/** Croix, puis rubans de bourreau et d'évêque. */
export function pendreAuTour(etabli: Etabli, { croix, retraite, pendus }: Composition, attaches: Attaches) {
    for (const portee of [croix, retraite]) if (portee) pendreCroix(etabli, attaches, portee);
    for (const ruban of pendus) pendreRuban(etabli, attaches, ruban);
}
