import { BoxGeometry, Group, Matrix4 } from "three";
import { articleRuban } from "../../../core/boutiques";
import type { Composition, RubanAsso } from "../../../core/compositionFaluche";
import { COULEURS } from "../../../core/couleursFaluche";
import { COINS, PAS } from "../surface/boutLibre";
import { type Etabli, LONGUEUR_ARRIERE } from "./etabli";

/** Place d'un ruban d'association. */
interface PlaceAsso {
    /** Milieu du ruban sur le plan de couture, en cm. */
    x: number;
    /** De 0 à 1 : les rubans sont plus fins quand ils sont nombreux. */
    finesse: number;
    /** En mètres. */
    largeurBroche: number;
}

/** Ruban cousu de l'avant à l'arrière. */
function longue(etabli: Etabli, x: number, gauche: number, droite: number, hauteur?: number) {
    return etabli.coiffe.bande({ depart: [x, 0], cap: 90, gauche, droite, hauteur, traverse: true }).geometrie;
}

/** Place sur le dessus plat, pour un insigne dont le haut va vers le centre de la coiffe. */
function versCentre(etabli: Etabli, x: number, v: number): [angle: number, rayon: number] {
    const [angle, rayon] = etabli.surPatron(etabli.coiffe.sousLePlan(-x, -v) ?? etabli.coiffe.duPlan([x, v]), 0);
    return [angle, rayon];
}

function coudreAsso(etabli: Etabli, asso: RubanAsso, { x, finesse, largeurBroche }: PlaceAsso) {
    const { cle, motif, couleurs, seconde, satin, role, broche, annees } = asso;
    const { fabrique, coiffe } = etabli;
    const demi = (asso.fin ? 0.7 : 1) * finesse;
    const uni = motif === "uni" || motif === "bande";
    const matiere = uni ? fabrique.matieres.tissu(couleurs[0]) : fabrique.matieres.torsade(asso);
    etabli.coudre(cle, fabrique.maille(longue(etabli, x, demi, -demi), matiere, articleRuban(couleurs[0])));
    if (seconde) etabli.coudre(cle, fabrique.ruban(longue(etabli, x, 0, -demi, 0.0011), seconde));
    if (motif === "bande") {
        const bande = longue(etabli, x, 0.5 * finesse, -0.5 * finesse, 0.0014);
        etabli.coudre(cle, fabrique.ruban(bande, couleurs[1], satin ? "satin" : "velours"));
    }
    const colonne = etabli.colonne(x);
    if (broche) colonne(cle, fabrique.enLargeur(broche, largeurBroche), 8.93, 0.0016);
    else if (role) {
        const etoile = fabrique.insigne("Etoile", role === "membre" ? "argent" : "or", 0.78 * finesse);
        etabli.poser(cle, etoile, coiffe.asseoir(...versCentre(etabli, x, 8.93), 0.014, 0.014, 0, 0.0012));
    }
    annees.forEach((annee, i) => colonne(cle, fabrique.mot(annee, 0.0095 * finesse), 6.9 - i * 1.35, 0.0014));
}

/** Abeille du cursus parfait, sous les années du premier ruban d'association. */
function poserAbeille(
    etabli: Etabli,
    { cle, taille }: NonNullable<Composition["abeille"]>,
    { fin, annees }: RubanAsso,
    { x, finesse }: PlaceAsso,
) {
    const { objet, largeur, hauteur } = etabli.fabrique.centrer("Abeille", "or", taille * (fin ? 0.8 : 1) * finesse);
    const v = 5.9 - annees.length * 1.35 - (annees.length ? 0.5 : 0);
    etabli.poser(cle, objet, etabli.coiffe.asseoir(...versCentre(etabli, x, v), largeur, hauteur, 0, 0.0012));
    etabli.piece(cle).phi = 100;
}

/** Ruban d'élu : cousu jusqu'au bord, son bout pend à l'arrière avec un insigne par mandat (article 10). */
function coudreElu(
    etabli: Etabli,
    { mandats, initiales }: NonNullable<Composition["elu"]>,
    x: number,
    finesse: number,
) {
    const { fabrique } = etabli;
    const objets = mandats.map(({ piece, metal, fond }) => {
        const insigne = fabrique.tenir(piece, 0.017, 0.0165, metal);
        if (fond) {
            insigne.objet.children[0].position.z += 0.0006;
            insigne.objet.add(
                fabrique.ruban(new BoxGeometry(0.0196, insigne.hauteur + 0.003, 0.0006), fond, "satin"),
            );
        }
        return insigne;
    });
    if (initiales) {
        const mot = fabrique.mot(initiales, 0.009);
        objets.push(mot.largeur > 0.0175 ? fabrique.mot(initiales, (0.009 * 0.0175) / mot.largeur) : mot);
    }
    const longueur = Math.max(
        0.055,
        objets.reduce((s, { hauteur }) => s + hauteur + 0.004, 0.01),
    );
    // Vers l'arrière, pour finir par le bout libre. Il commence à tourner avant de pendre droit
    const { geometrie, bout } = etabli.coiffe.bande({
        depart: [x, 0],
        cap: 270,
        gauche: finesse,
        droite: -finesse,
        traverse: true,
        libre: longueur * finesse + 0.008,
    });
    const ruban = fabrique.ruban(geometrie, COULEURS.jaune);
    etabli.coudre("elu", ruban);
    const insignes = new Group().add(...fabrique.empiler(objets, 0.004, { haut: longueur - 0.004 }, 0.0008));
    insignes.scale.setScalar(finesse);
    etabli.poser("elu", insignes, bout!);
    // Le bout se balance un peu sous le bord du velours, avec ses insignes
    const bord = new Matrix4().makeTranslation(0, longueur * finesse, 0);
    const taille = new Matrix4().makeScale(1 / finesse, 1 / finesse, 1 / finesse);
    const debut = geometrie.attributes.position.count - COINS * Math.round((longueur * finesse * 100) / PAS);
    etabli.piece("elu").pendants.push(
        { cadre: taille.multiply(bord), longueur: LONGUEUR_ARRIERE, objets: [...insignes.children] },
        { cadre: bord, longueur: LONGUEUR_ARRIERE, objets: [ruban], bout: { debut, support: insignes.parent! } },
    );
    etabli.piece("elu").phi = 270;
}

/**
 * Rubans d'associations et d'élu, côte à côte entre les deux rubans de villes.
 * Rend le bord gauche du ruban d'élu vu de l'arrière, en cm ; l'infini s'il n'y en a pas.
 */
export function poserLongsRubans(etabli: Etabli, composition: Composition): number {
    const { assos, elu, devise, abeille } = composition;
    const nombre = assos.length + (elu ? 1 : 0);
    if (!nombre) return Infinity;
    const pas = devise.length ? Math.min(2.2, 6.1 / nombre) : nombre > 3 ? 6.9 / nombre : 2.2;
    const milieu = devise.length ? -0.7 : nombre < 3 ? -1.1 : 0;
    const x = (rang: number) => milieu + (rang - (nombre - 1) / 2) * pas;
    // Plus fins quand ils sont nombreux
    const finesse = Math.min(1, pas / 2.2);
    const broches = assos.filter(({ broche }) => broche).length;
    const largeurBroche =
        nombre === 1 ? 0.034 : broches > 1 ? pas / 100 - 0.0004 : Math.min(0.03, (2 * pas - 1.8) / 100);
    assos.forEach((asso, i) => {
        const place = { x: x(i), finesse, largeurBroche };
        coudreAsso(etabli, asso, place);
        if (abeille && !i) poserAbeille(etabli, abeille, asso, place);
    });
    if (!elu) return Infinity;
    coudreElu(etabli, elu, x(nombre - 1), finesse);
    return x(nombre - 1) - finesse;
}

/** Devise : une lettre sous l'autre, haut des lettres vers l'avant. */
export function poserDevise(etabli: Etabli, devise: string[]) {
    if (!devise.length) return;
    const cases = devise.join("").length + (devise.length - 1) * 0.7;
    const pas = Math.min(1.24, 24.5 / cases);
    const colonne = etabli.colonne(3.02);
    let s = Math.min(11.6, (cases * pas) / 2 + 2);
    for (const mot of devise) {
        for (const lettre of mot) {
            colonne("devise", etabli.fabrique.enHauteur(`L_${lettre}`, (pas * 0.82) / 100), s, 0.0002);
            s -= pas;
        }
        s -= 0.7 * pas;
    }
    etabli.piece("devise").phi = 90;
}
