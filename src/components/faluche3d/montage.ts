import {
    Box3,
    BoxGeometry,
    Group,
    type Material,
    MathUtils,
    Matrix4,
    Mesh,
    type Object3D,
    OctahedronGeometry,
    PlaneGeometry,
    Vector3,
} from "three";
import { articleEcusson, articleInsigne, articleRuban } from "../../core/boutiques";
import type { GroupeCirculaire, PieceCirculaire } from "../../core/circulaireFaluche";
import type {
    Composition,
    CroixPortee,
    OrdrePorte,
    PieceVelours,
    PlaceVille,
    RubanAsso,
    RubanPorte,
    RubanVille,
} from "../../core/compositionFaluche";
import { COULEURS } from "../../core/couleursFaluche";
import { type Coiffe, type OptionsBande, type Point, type Poses, RAYON_PATRON, type Tissu } from "./coiffe";
import type { Ecussons } from "./ecussons";
import type { Fabrique, Objet } from "./fabrique";
import { cordelettes, coutureCroix, grelot, mignonnette, rubanCroix, rubanPendant } from "./formes";
import {
    ECART,
    type GroupePlace,
    largeurDe,
    type PieceDuTour,
    placerCirculaire,
    type PlacementCirculaire,
    RAYON_TOUR,
} from "./placementCirculaire";
import { type Encombrement, ranger } from "./rangement";
import { BAS, HAUT, type OptionsTour, type TourDeTete } from "./tourDeTete";

/** Ce qui porte une même clé de la lecture : ruban, insigne ou groupe d'insignes. */
export interface PieceMontee {
    cle: string;
    groupe: Group;
    /** Tissus cousus sur le velours : ils se déforment avec lui. */
    souples: Mesh[];
    /** Insignes posés sur le velours : ils se déplacent avec lui. */
    rigides: { objet: Object3D; poses: Poses }[];
    /** Angle autour de la tête, pour tourner la faluche vers la pièce. */
    phi?: number;
}

/** Ce qui n'a pas pu être montré tel quel. */
export interface Ajustements {
    /** Échelle des insignes du velours et du circulaire. */
    velours: number;
    circulaire: number;
    /** Insignes du velours sans place. */
    absents: string[];
}

export interface Outils {
    coiffe: Coiffe;
    tour: TourDeTete;
    fabrique: Fabrique;
    ecussons: Ecussons;
}

// Plan de couture en cm, d'après le guide de couture du code avec un rayon de 13,5 cm
const RAYON = 13.5;
const DEMI_RUBAN = 0.1435 * RAYON;
const PLI: Point = [0.426 * RAYON, -0.288 * RAYON];
const ARRIERE: Point = [-0.27 * RAYON, -0.75 * RAYON];
const HAUTEUR_ECUSSON = 6.9;
/** Milieu et direction de chaque écusson. En pharmacie, il est décalé pour laisser voir le pli du ruban. */
const placesEcussons = (pliVisible: boolean): Record<PlaceVille, [centre: Point, haut: number]> => {
    const surPli = (cote: number): Point =>
        pliVisible ? [cote * (PLI[0] + 4.5 * 0.866), PLI[1] - 4.5 * 0.5] : [cote * 0.495 * RAYON, -0.34 * RAYON];
    return {
        etude: [surPli(-1), 30],
        etudeAvant: [[-0.63 * RAYON, 0.153 * RAYON], 30],
        etudeArriere: [[ARRIERE[0] - 0.5, ARRIERE[1] - 0.3], 30],
        province: [surPli(1), 150],
        naissance: [[0.63 * RAYON, 0.153 * RAYON], 150],
    };
};
const LARGEUR_CROIX = 0.025;
const DEMI_PENDU = 0.018;
/** Longueur des cordelettes des Buffalos et du Grelot. */
const CORDES = { buffalo: 0.135, grelot: 0.2 };

const chiffresDe = (texte: string) => [...texte].map((c) => `L_${c}`);
const PIECES_ORDRES: Record<string, string[]> = {
    buffalo: ["Sou", "Vache"],
    odt: chiffresDe("ODT"),
    bisounours: ["Nounours"],
    charlottes: ["Noeud"],
};

/** Modèles à charger avant de monter cette faluche. */
export function piecesDe(c: Composition): string[] {
    const croix = [c.croix, c.retraite].filter((x) => x !== null);
    return [
        ...c.circulaire.groupes.flatMap(({ pieces, dans, sous = [], quille }) => [
            ...[...pieces, ...sous].flatMap((x) => ("piece" in x ? [x.piece] : [])),
            ...chiffresDe(dans?.texte ?? ""),
            ...(quille ? ["Quille"] : []),
        ]),
        ...c.officiels.flatMap(({ piece, avec, indice = "", exposant = "" }) => [
            piece,
            ...(avec ? [avec] : []),
            ...chiffresDe(indice + exposant),
        ]),
        ...croix.flatMap(({ insignes }) => ["Croix", "Epingle", ...insignes]),
        ...c.pendus.flatMap(({ pieces }) => ["Epingle", ...pieces.map(({ piece }) => piece)]),
        ...c.villes.flatMap(({ annee }) => chiffresDe(annee)),
        ...c.assos.flatMap(({ broche, role, annees }) => [
            ...(broche ? [broche] : role ? ["Etoile"] : []),
            ...chiffresDe(annees.join("")),
        ]),
        ...(c.elu ? [...c.elu.mandats.map(({ piece }) => piece), ...chiffresDe(c.elu.initiales)] : []),
        ...chiffresDe(c.devise.join("")),
        ...c.ordres.flatMap(({ sorte }) => PIECES_ORDRES[sorte] ?? []),
        ...(c.abeille ? ["Abeille"] : []),
    ];
}

/** Lieux dont l'écusson est à charger. */
export const ecussonsDe = ({ villes, croix }: Composition) => [
    ...villes.map(({ ecusson }) => ecusson),
    ...(croix?.blason ? [croix.blason] : []),
];

/** Insigne ou ruban de la partie officielle, avant son rangement. */
interface Officiel extends Encombrement {
    cle: string;
    cadre: Group;
    /** Ruban imprimé, cousu dessous. */
    imprime?: "odt" | "bisounours";
    cale: number;
}

/** Creux de la palme de sciences, mesuré sur son modèle : place libre et milieu, en mètres. */
const CREUX = { largeur: 0.0128, hauteur: 0.01, x: 0.0004, y: 0.002 };

/** Monte une faluche d'après sa composition. Tout est dans le repère de la coiffe. */
class Montage {
    readonly pieces = new Map<string, PieceMontee>();
    /** Tissus qui occupent déjà le velours du côté droit. */
    private readonly couverts: Tissu[] = [];
    /** Bord gauche du ruban d'élu vu de l'arrière, en cm ; l'infini s'il n'y en a pas. */
    private gaucheElu = Infinity;
    private readonly coiffe: Coiffe;
    private readonly tour: TourDeTete;
    private readonly fabrique: Fabrique;
    private readonly placement: PlacementCirculaire;
    readonly ajustements: Ajustements;

    constructor(
        private readonly c: Composition,
        private readonly outils: Outils,
    ) {
        ({ coiffe: this.coiffe, tour: this.tour, fabrique: this.fabrique } = outils);
        this.placement = placerCirculaire(c, this.fabrique, this.tour);
        this.ajustements = { velours: 1, circulaire: this.placement.echelle, absents: [] };
        this.poserCirculaire();
        for (const ville of c.villes) this.coudreVille(ville);
        this.poserLongRubans();
        this.poserDevise();
        this.poserEcussons();
        this.poserOfficiels();
        for (const croix of [c.croix, c.retraite]) if (croix) this.pendreCroix(croix);
        for (const ruban of c.pendus) this.pendreRuban(ruban);
        this.pendreOrdres();
    }

    private piece(cle: string): PieceMontee {
        let piece = this.pieces.get(cle);
        if (!piece) this.pieces.set(cle, (piece = { cle, groupe: new Group(), souples: [], rigides: [] }));
        return piece;
    }

    private coudre(cle: string, maille: Mesh) {
        const piece = this.piece(cle);
        piece.groupe.add(maille);
        if (maille.geometry.morphAttributes.position) piece.souples.push(maille);
    }

    private poser(cle: string, objet: Object3D, poses: Poses) {
        const support = new Group().add(objet);
        const piece = this.piece(cle);
        piece.groupe.add(support);
        piece.rigides.push({ objet: support, poses });
    }

    // Circulaire

    private banderole(
        cle: string,
        couleurs: string[],
        matiere: "velours" | "satin",
        bornes: Point,
        options: OptionsTour = {},
    ) {
        const largeur = couleurs.length > 1 || options.haut ? "demi" : "large";
        couleurs.forEach((couleur, i) => {
            const geometrie = this.tour.bande(...bornes, { ...options, part: [i, couleurs.length] });
            this.coudre(cle, this.fabrique.ruban(geometrie, couleur, matiere, largeur));
        });
        this.piece(cle).phi ??= (bornes[0] + bornes[1]) / 2;
    }

    private poserCirculaire() {
        const { sections, liseres } = this.c.circulaire;
        const { groupes } = this.placement;
        const complets = liseres.filter((x) => !x.entre);
        // Les insignes passent par-dessus les rubans minces
        const sureleve = complets.length ? 0.0004 + complets.length * 0.0005 : 0;
        for (const groupe of groupes) this.poserGroupe(groupe, sureleve);

        // Une partie de ruban par filière, jointe au milieu de l'écart entre deux insignes ; couture à l'arrière
        const rang = (cle: string) => groupes.findIndex(({ groupe }) => groupe.cle === cle);
        const joint = (i: number) => (groupes[i - 1].a + groupes[i].de) / 2;
        const [premier, dernier] = [groupes[0], groupes[groupes.length - 1]];
        const couture = premier ? Math.max((premier.de + dernier.a - 360) / 2, Math.min(-90, premier.de - 5)) : -90;
        const bords = [...sections.map(({ de }) => (de ? joint(rang(de)) : couture)), couture + 360];
        sections.forEach(({ cle, couleurs, matiere }, i) => {
            const bornes: Point = sections.length === 1 ? [90, 450] : [bords[i], bords[i + 1]];
            this.banderole(cle, couleurs, matiere, bornes);
        });

        // Rubans minces du bord supérieur : double cursus sur tout le tour, LAS au-dessus de ses étoiles
        complets.forEach(({ cle, couleurs, matiere }, i) => {
            const haut = 0.2 + (complets.length - 1 - i) * 0.16;
            this.banderole(cle, couleurs, matiere, [90, 450], { haut, dessus: 0.0008 + i * 0.0004 });
        });
        for (const { cle, couleurs, matiere, entre } of liseres) {
            if (!entre) continue;
            const [de, a] = entre.map(rang);
            const bornes: Point = [
                Math.max(groupes[de].de - 1.8, de ? joint(de) : -Infinity),
                Math.min(groupes[a].a + 1.8, a < groupes.length - 1 ? joint(a + 1) : Infinity),
            ];
            this.banderole(cle, couleurs, matiere, bornes, { haut: 0.2, dessus: 0.0006, retour: true });
        }
    }

    /** Pose des insignes côte à côte, à partir de cette distance du départ. */
    private aligner(
        cle: string,
        pieces: PieceDuTour[],
        debut: number,
        place: (hauteur: number, largeur: number, piece: PieceDuTour) => [z: number, dessus: number],
    ): number[] {
        const { echelle, depart } = this.placement;
        let x = debut;
        return pieces.map((piece) => {
            const mesure = this.fabrique.mesurer(piece);
            const [largeur, hauteur] = [mesure.largeur * echelle, mesure.hauteur * echelle];
            const phi = this.tour.avancer(depart, x + largeur / 2);
            const objet = this.fabrique.duCirculaire(piece, echelle);
            const envers = "envers" in piece && piece.envers;
            objet.applyMatrix4(this.tour.placer(phi, ...place(hauteur, largeur, piece), envers));
            this.piece(cle).groupe.add(objet);
            x += largeur + ECART * echelle;
            return phi;
        });
    }

    private poserGroupe({ groupe, corps, bas, debut, largeur }: GroupePlace, sureleve: number) {
        const { cle, dans, moivre, noir, sous, quille } = groupe;
        const { echelle, depart } = this.placement;
        const { fabrique, tour } = this;
        const milieu = tour.avancer(depart, debut + (largeur * echelle) / 2);
        const sousEtoile = (couleur: string, demi: number, options: OptionsTour) => {
            const geometrie = tour.bande(milieu - demi, milieu + demi, { ...options, retour: true });
            this.coudre(cle, fabrique.ruban(geometrie, couleur, "satin"));
        };
        if (moivre) sousEtoile(moivre, 7.4, { epaisseur: 0.0014, pente: 0.013, deborde: 0.0007 });
        if (noir) sousEtoile("#0b0a0c", moivre ? 8.6 : 6.2, { epaisseur: moivre ? 0.0012 : 0.0014, deborde: 0.0005 });

        /** Départ d'une rangée centrée dans le groupe. */
        const centrer = (rangee: number) => debut + ((largeur - rangee) / 2) * echelle;
        if (sous) {
            this.aligner(cle, sous, centrer(largeurDe(sous, fabrique)), (hauteur) => [
                BAS + 0.0008 + hauteur / 2,
                0.0013 + sureleve,
            ]);
        }
        if (quille) {
            const { objet, hauteur } = fabrique.centrer("Quille");
            objet.children[0].position.y -= hauteur / 2;
            const phi = tour.avancer(depart, debut + largeur * echelle + 0.002);
            objet.applyMatrix4(tour.placer(phi, BAS + 0.004, 0.0022));
            const piece = this.piece(cle.replace("annee", "quille"));
            piece.groupe.add(objet);
            piece.phi = phi;
        }
        const rangee = largeurDe(corps, fabrique) + (bas.length ? largeurDe(bas, fabrique) + ECART : 0);
        const dessus = (moivre ? 0.0015 : 0.0009) + sureleve + (sous ? 0.0006 : 0);
        const phis = this.aligner(cle, [...corps, ...bas], centrer(rangee), (hauteur, l, piece) => {
            const z =
                "bas" in piece && piece.bas
                    ? BAS + 0.0035 + hauteur / 2
                    : sous
                      ? HAUT - 0.0004 - hauteur / 2
                      : (BAS + HAUT) / 2;
            // Un insigne large et plat s'enfonce un peu dans l'arrondi du bandeau
            return [z, dessus - (l * l * 0.35) / (8 * RAYON_TOUR)];
        });
        this.piece(cle).phi ??= phis[0];
        this.phis.push(...phis);
        if (dans) this.loger(dans, corps[0], phis[0], dessus);
    }

    /** Initiales dans le creux de l'emblème, aussi grandes que possible. */
    private loger(
        { cle, texte }: NonNullable<GroupeCirculaire["dans"]>,
        embleme: PieceCirculaire,
        phi: number,
        dessus: number,
    ) {
        const { largeur, hauteur, x, y } = CREUX;
        const entier = this.fabrique.mot(texte, hauteur);
        const mot = this.fabrique.mot(texte, hauteur * Math.min(1, largeur / entier.largeur));
        mot.objet.position.set(x, y, 0);
        const cadre = new Group().add(mot.objet);
        cadre.scale.setScalar(embleme.taille * this.placement.echelle);
        const support = new Group().add(cadre);
        support.applyMatrix4(this.tour.placer(phi, (BAS + HAUT) / 2, dessus));
        const piece = this.piece(cle);
        piece.groupe.add(support);
        piece.phi ??= phi;
    }

    /** Angles de tous les insignes du circulaire. */
    private readonly phis: number[] = [];

    // Rubans du velours

    /** Place d'un point du patron pour y poser un insigne, haut vers cette direction (degrés, 90 = avant). */
    private surPatron([x, y]: Point, direction: number): [angle: number, rayon: number, rotation: number] {
        const angle = MathUtils.radToDeg(Math.atan2(-y, -x));
        return [angle, Math.hypot(x, y) * RAYON_PATRON, direction + 180 - angle];
    }

    private poserA(cle: string, { objet, largeur, hauteur }: Objet, point: Point, direction: number, cale: number) {
        const [angle, rayon, rotation] = this.surPatron(this.coiffe.duPlan(point), direction);
        this.poser(cle, objet, this.coiffe.asseoir(angle, rayon, largeur, hauteur, rotation, cale));
    }

    /** Le long d'un ruban avant-arrière : distance en cm de tissu vers l'avant, négative vers l'arrière. */
    private colonne(x: number) {
        const [avant, arriere] = [90, 270].map((cap) => this.coiffe.chemin([x, 0], cap));
        const point = (s: number) => {
            const chemin = s < 0 ? arriere : avant;
            const [distance, angle] = chemin[Math.min(chemin.length - 1, Math.round(Math.abs(s) / 0.2))];
            return this.coiffe.polaire(distance, angle);
        };
        return (cle: string, { objet, largeur, hauteur }: Objet, s: number, cale: number) => {
            const [devant, derriere] = [point(s + 0.6), point(s - 0.6)];
            const direction = Math.atan2(devant[1] - derriere[1], devant[0] - derriere[0]);
            const [angle, rayon, rotation] = this.surPatron(point(s), MathUtils.radToDeg(direction) - 180);
            this.poser(cle, objet, this.coiffe.asseoir(angle, rayon, largeur, hauteur, rotation, cale));
        };
    }

    /** Ruban de ville à plusieurs couleurs, de gauche à droite. */
    private bandes(
        { cle, place }: RubanVille,
        depart: Point,
        cap: number,
        couleurs: string[],
        options: Partial<OptionsBande> = {},
    ) {
        const jeu = this.c.separes ? 0.09 : 0;
        const largeur = (2 * DEMI_RUBAN) / couleurs.length;
        couleurs.forEach((couleur, i) => {
            const gauche = DEMI_RUBAN - i * largeur - (i ? jeu : 0);
            const droite = DEMI_RUBAN - (i + 1) * largeur + (i < couleurs.length - 1 ? jeu : 0);
            const tissu = this.coiffe.bande({ depart, cap, gauche, droite, ...options });
            this.coudre(cle, this.fabrique.ruban(tissu.geometrie, couleur));
            if (place === "province" || place === "naissance") this.couverts.push(tissu);
        });
    }

    /** Ordre des couleurs : schéma « placement » de l'article 10. */
    private coudreVille(ville: RubanVille) {
        const { cle, place, couleurs, annee } = ville;
        const retournees = [...couleurs].reverse();
        const pli: Point = place === "etude" ? [-PLI[0], PLI[1]] : PLI;
        switch (place) {
            case "etudeAvant":
                this.bandes(ville, [-0.6 * RAYON, 0.17 * RAYON], 210, couleurs, { hauteur: 0.0013 });
                break;
            case "etudeArriere":
                this.bandes(ville, ARRIERE, 210, couleurs, { hauteur: 0.0009 });
                break;
            case "etude":
                this.bandes(ville, pli, 90, retournees, { onglet: 1, avance: 0.07 });
                this.bandes(ville, pli, 210, couleurs, { onglet: -1, hauteur: 0.0011 });
                break;
            case "province":
                this.bandes(ville, pli, 90, retournees, { onglet: -1, hauteur: 0.0009, avance: 0.07 });
                this.bandes(ville, pli, -30, couleurs, { onglet: 1, hauteur: 0.0012 });
                break;
            case "naissance":
                this.bandes(ville, [0.6 * RAYON, 0.17 * RAYON], -30, retournees, { hauteur: 0.0011 });
        }
        if (annee) {
            // À côté de l'écusson, vers le bord
            const [x, y] = place === "etudeArriere" ? ARRIERE : placesEcussons(false)[place][0];
            this.poserA(cle, this.fabrique.mot(annee, 0.0095), [x - 4.9 * 0.866, y - 4.9 * 0.5], 30, 0.0016);
        }
    }

    /** Rubans d'associations et d'élu, côte à côte entre les deux rubans de villes. */
    private poserLongRubans() {
        const { assos, elu, devise } = this.c;
        const nombre = assos.length + (elu ? 1 : 0);
        if (!nombre) return;
        const pas = devise.length ? Math.min(2.2, 6.1 / nombre) : nombre > 3 ? 6.9 / nombre : 2.2;
        const milieu = devise.length ? -0.7 : nombre < 3 ? -1.1 : 0;
        const x = (rang: number) => milieu + (rang - (nombre - 1) / 2) * pas;
        // Plus fins quand ils sont nombreux
        const finesse = Math.min(1, pas / 2.2);
        const broches = assos.filter(({ broche }) => broche).length;
        const largeurBroche =
            nombre === 1 ? 0.034 : broches > 1 ? pas / 100 - 0.0004 : Math.min(0.03, (2 * pas - 1.8) / 100);
        assos.forEach((asso, i) => this.coudreAsso(asso, x(i), finesse, largeurBroche));
        if (!elu) return;
        this.coudreElu(elu, x(nombre - 1), finesse);
        this.gaucheElu = x(nombre - 1) - finesse;
    }

    private longue(x: number, gauche: number, droite: number, hauteur?: number) {
        return this.coiffe.bande({ depart: [x, 0], cap: 90, gauche, droite, hauteur, traverse: true }).geometrie;
    }

    private coudreAsso(asso: RubanAsso, x: number, finesse: number, largeurBroche: number) {
        const { cle, motif, couleurs, seconde, satin, role, broche, annees } = asso;
        const { fabrique, coiffe } = this;
        const demi = (asso.fin ? 0.7 : 1) * finesse;
        const uni = motif === "uni" || motif === "bande";
        const matiere = uni ? fabrique.matieres.tissu(couleurs[0]) : fabrique.matieres.torsade(asso);
        this.coudre(cle, fabrique.maille(this.longue(x, demi, -demi), matiere, articleRuban(couleurs[0])));
        if (seconde) this.coudre(cle, fabrique.ruban(this.longue(x, 0, -demi, 0.0011), seconde));
        if (motif === "bande") {
            const bande = this.longue(x, 0.5 * finesse, -0.5 * finesse, 0.0014);
            this.coudre(cle, fabrique.ruban(bande, couleurs[1], satin ? "satin" : "velours"));
        }
        const colonne = this.colonne(x);
        /** Sur le dessus plat, haut vers le centre de la coiffe. */
        const versCentre = (v: number): [number, number] => {
            const [a, b] = coiffe.sousLePlan(-x, -v) ?? coiffe.duPlan([x, v]);
            const [angle, rayon] = this.surPatron([a, b], 0);
            return [angle, rayon];
        };
        if (broche) colonne(cle, fabrique.enLargeur(broche, largeurBroche), 8.93, 0.0016);
        else if (role) {
            const etoile = fabrique.insigne("Etoile", role === "membre" ? "argent" : "or", 0.78 * finesse);
            this.poser(cle, etoile, coiffe.asseoir(...versCentre(8.93), 0.014, 0.014, 0, 0.0012));
        }
        annees.forEach((annee, i) => colonne(cle, fabrique.mot(annee, 0.0095 * finesse), 6.9 - i * 1.35, 0.0014));

        const { abeille } = this.c;
        if (abeille && asso === this.c.assos[0]) {
            const { objet, largeur, hauteur } = fabrique.centrer(
                "Abeille",
                "or",
                abeille.taille * (asso.fin ? 0.8 : 1) * finesse,
            );
            const v = 5.9 - annees.length * 1.35 - (annees.length ? 0.5 : 0);
            this.poser(abeille.cle, objet, coiffe.asseoir(...versCentre(v), largeur, hauteur, 0, 0.0012));
            this.piece(abeille.cle).phi = 100;
        }
    }

    /** Ruban d'élu : cousu jusqu'au bord, son bout pend à l'arrière avec un insigne par mandat (article 10). */
    private coudreElu({ mandats, initiales }: NonNullable<Composition["elu"]>, x: number, finesse: number) {
        const { fabrique } = this;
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
        const { geometrie, bout } = this.coiffe.bande({
            depart: [x, 0],
            cap: 270,
            gauche: finesse,
            droite: -finesse,
            traverse: true,
            libre: longueur * finesse + 0.008,
        });
        this.coudre("elu", fabrique.ruban(geometrie, COULEURS.jaune));
        const insignes = new Group().add(...fabrique.empiler(objets, 0.004, { haut: longueur - 0.004 }, 0.0008));
        insignes.scale.setScalar(finesse);
        this.poser("elu", insignes, bout!);
        this.piece("elu").phi = 270;
    }

    /** Devise : une lettre sous l'autre, haut des lettres vers l'avant. */
    private poserDevise() {
        const { devise } = this.c;
        if (!devise.length) return;
        const cases = devise.join("").length + (devise.length - 1) * 0.7;
        const pas = Math.min(1.24, 24.5 / cases);
        const colonne = this.colonne(3.02);
        let s = Math.min(11.6, (cases * pas) / 2 + 2);
        for (const mot of devise) {
            for (const lettre of mot) {
                colonne("devise", this.fabrique.enHauteur(`L_${lettre}`, (pas * 0.82) / 100), s, 0.0002);
                s -= pas;
            }
            s -= 0.7 * pas;
        }
        this.piece("devise").phi = 90;
    }

    private poserEcussons() {
        const places = placesEcussons(this.c.separes);
        for (const { cle, place, ecusson: lieu } of this.c.villes) {
            const ecusson = this.outils.ecussons.lire(lieu);
            if (!ecusson) continue;
            const [centre, haut] = places[place];
            // Trois couches : l'écusson a une épaisseur
            [0.0011, 0.0016, 0.0021].forEach((hauteur, couche) => {
                const tissu = this.coiffe.carre(
                    centre,
                    haut,
                    HAUTEUR_ECUSSON * ecusson.ratio,
                    HAUTEUR_ECUSSON,
                    hauteur,
                );
                const matiere = couche === 2 ? ecusson.face : ecusson.tranche;
                this.coudre(cle, this.fabrique.maille(tissu.geometrie, matiere, articleEcusson(lieu)));
                if (!couche && (place === "province" || place === "naissance")) this.couverts.push(tissu);
            });
        }
    }

    // Partie officielle

    private monterOfficiel(v: PieceVelours): Officiel {
        const { fabrique } = this;
        const { piece, metal, taille, pierre, ruban, avec, indice = "", exposant = "" } = v;
        const { x, y, z } = fabrique.taille(piece).clone().multiplyScalar(taille);
        const nom = pierre ? `${piece}_${pierre === "#c0122c" ? "rubis" : "diamant"}` : piece;
        const article = articleInsigne(nom, metal);
        const { objet } = fabrique.centrer(piece, metal, taille, article);
        if (pierre) {
            const gemme = fabrique.maille(new OctahedronGeometry(0.0018, 1), fabrique.matieres.pierre(pierre), article);
            gemme.position.set(0, -y * 0.02, z + 0.0006);
            objet.add(gemme);
        }
        if (v.envers) objet.rotation.z = Math.PI;
        const tout = new Group().add(objet);
        const chiffres = (texte: string, hauteur: number) =>
            chiffresDe(texte).forEach((chiffre, i) => {
                const petit = fabrique.insigne(chiffre, metal, 0.35);
                petit.position.set(x / 2 + 0.0035 + i * 0.0056, hauteur, 0);
                tout.add(petit);
            });
        chiffres(indice, 0.005 - y / 2);
        chiffres(exposant, y / 2 - 0.005);
        if (avec) {
            const seconde = fabrique.centrer(avec, metal, 0.85);
            seconde.objet.position.x = x / 2 + 0.0015 + seconde.largeur / 2;
            tout.add(seconde.objet);
        }
        const boite = new Box3().setFromObject(tout);
        const mesure = boite.getSize(new Vector3());
        const milieu = boite.getCenter(new Vector3());
        if (ruban) {
            mesure.x += 0.005;
            mesure.y += 0.004;
            const fond = fabrique.ruban(new BoxGeometry(mesure.x, mesure.y, 0.0008), ruban, "satin");
            fond.castShadow = false;
            fond.position.set(milieu.x, milieu.y, -0.0002);
            tout.add(fond);
        }
        tout.position.set(-milieu.x, -milieu.y, 0);
        const cale = ruban ? 0.0008 : 0.0001;
        return { cle: v.cle, cadre: new Group().add(tout), largeur: mesure.x * 100, longueur: mesure.y * 100, cale };
    }

    /** Insignes des ordres, rangés avec les autres insignes du velours. */
    private monterOrdre({ cle, sorte }: OrdrePorte): Officiel | null {
        const { fabrique } = this;
        const seul = ({ objet, largeur, hauteur }: Objet): Officiel => {
            return {
                cle,
                cadre: new Group().add(objet),
                largeur: largeur * 100,
                longueur: hauteur * 100,
                cale: 0.0001,
            };
        };
        switch (sorte) {
            case "odt":
                return { cle, cadre: new Group(), largeur: 4.2, longueur: 1.6, imprime: "odt", cale: 0.0013 };
            case "bisounours": {
                const cadre = new Group().add(fabrique.enHauteur("Nounours", 0.019).objet);
                return { cle, cadre, largeur: 2.6, longueur: 2.2, imprime: "bisounours", cale: 0.0013 };
            }
            case "buffalo": {
                const sou = fabrique.enHauteur("Sou", 0.021, "cuivre");
                const vache = fabrique.enHauteur("Vache", 0.0135);
                vache.objet.position.z = 0.0012;
                sou.objet.add(vache.objet);
                return seul(sou);
            }
            default:
                return null;
        }
    }

    private poserOfficiels() {
        const { coiffe, fabrique, c } = this;
        const officiels = [
            ...c.officiels.map((v) => this.monterOfficiel(v)),
            ...c.ordres.map((x) => this.monterOrdre(x)),
        ].filter((x) => x !== null);
        const pris = new Set(c.villes.map(({ place }) => place));
        const nu = coiffe.libre(this.couverts);
        const [u0, v0] = pris.has("naissance") ? [0.6 * RAYON, 0.17 * RAYON] : PLI;
        /** Entre le ruban de province et celui de naissance, sur du velours nu. */
        const libre = (angle: number, distance: number) => {
            const a = MathUtils.degToRad(angle);
            const rayon = distance > 14 ? 13.7 : coiffe.rayon(distance);
            const [u, v] = [rayon * Math.cos(a), rayon * Math.sin(a)];
            return (
                u > (pris.has("province") ? PLI[0] : 3.4) &&
                v > v0 - (u - u0) * 0.577 &&
                nu(coiffe.polaire(distance, a + Math.PI))
            );
        };
        const { echelle, places } = ranger(officiels, libre, (distance) => coiffe.rayon(distance));
        this.ajustements.velours = echelle;
        officiels.forEach(({ cle, cadre, largeur, longueur, imprime, cale }, i) => {
            const place = places[i];
            if (!place) return this.ajustements.absents.push(cle);
            const { angle, distance } = place;
            const [l, h] = [largeur * echelle, longueur * echelle];
            cadre.scale.setScalar(echelle);
            if (imprime) {
                const a = MathUtils.degToRad(angle);
                const centre: Point = [distance * Math.cos(a), distance * Math.sin(a)];
                const { geometrie } = coiffe.carre(centre, angle + 180, l, h, 0.0011, 24, 12);
                this.coudre(cle, fabrique.maille(geometrie, fabrique.matieres.rubanOrdre(imprime)));
                if (imprime === "odt") {
                    chiffresDe("ODT").forEach((lettre, rang) => {
                        const ecart = (rang - 1) * 1.32 * echelle;
                        const point: Point = [centre[0] - Math.sin(a) * ecart, centre[1] + Math.cos(a) * ecart];
                        this.poserA(cle, fabrique.enHauteur(lettre, 0.0122 * echelle), point, angle + 180, cale);
                    });
                }
            }
            if (cadre.children.length) {
                this.poser(
                    cle,
                    cadre,
                    coiffe.asseoir(angle, coiffe.rayonSurPatron(distance), l / 100, h / 100, 0, cale),
                );
            }
            this.piece(cle).phi = angle;
        });
    }

    // Rubans qui pendent

    private suspendreAuTour(cle: string, pan: Group, demi: number, dessus: number) {
        const phi = this.placement.pendus.get(cle)!;
        const court = (x: number) => Math.abs(MathUtils.euclideanModulo(x - phi + 180, 360) - 180);
        // Par-dessus un insigne du circulaire, sans le percer
        const couvre = this.phis.some((x) => court(x) < demi);
        pan.applyMatrix4(this.tour.placer(phi, HAUT, couvre ? 0.0036 : dessus));
        const piece = this.piece(cle);
        piece.groupe.add(pan);
        piece.phi = phi;
    }

    /** Croix : à gauche en activité, à droite à la retraite (article 13). */
    private pendreCroix({ cle, email, couleurs, matiere, insignes, blason }: CroixPortee) {
        const { fabrique } = this;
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
        pan.add(fabrique.insigne("Epingle", "argent", 1, article), fabrique.insigne("Croix", "or", 1, article, !email));
        const hauteur = insignes.length > 1 ? 0.021 : 0.026;
        const objets = insignes.map((piece) => fabrique.tenir(piece, hauteur, 0.0225));
        pan.add(...fabrique.empiler(objets, 0.003, { milieu: -0.046 }, 0.0019));
        const ecusson = blason && this.outils.ecussons.lire(blason);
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
        this.suspendreAuTour(cle, pan, 14, 0.0012);
    }

    /** Bourreau et évêque : rubans larges, avec leurs insignes (images de l'article 13). */
    private pendreRuban({ cle, couleur, matiere, longueur, pointe, pieces }: RubanPorte) {
        const { fabrique } = this;
        const bande = (haut: number, bas: number, dessus: number, creux: number) =>
            fabrique.ruban(rubanPendant(-DEMI_PENDU, DEMI_PENDU, haut, bas, dessus, creux), couleur, matiere, "large");
        const pan = new Group().add(
            bande(0.001, -longueur / 1000, 0, pointe / 1000),
            bande(0.0016, -0.0062, 0.0006, 0),
            fabrique.insigne("Epingle", "argent"),
        );
        for (const { piece, metal, x, y, h, tour } of pieces) {
            const { objet } = fabrique.enHauteur(piece, h / 1000, metal);
            objet.rotation.z = MathUtils.degToRad(tour);
            // Bouteilles croisées : l'une passe sur l'autre
            objet.position.set(x / 1000, -y / 1000, piece === "Champagne" && tour ? 0.0031 : 0.0019);
            pan.add(objet);
        }
        this.suspendreAuTour(cle, pan, 17, 0.0014);
    }

    /** Bord arrière du velours, d'où une cordelette tombe librement ; x en cm, 0 = milieu de l'arrière. */
    private bordArriere(x: number): Poses {
        const chemin = this.coiffe.chemin([x, 0], 270);
        const pose = (k: number) => {
            const [distance, angle] = chemin[this.coiffe.rangDuBord(chemin, k)];
            const bord = this.coiffe.point(this.coiffe.polaire(distance, angle), k, 0.0012);
            const dehors = new Vector3(bord.x * 0.6, bord.y, 0).normalize();
            const haut = new Vector3(0, 0, 1);
            return new Matrix4().makeBasis(haut.clone().cross(dehors), haut, dehors).setPosition(bord);
        };
        return [pose(0), pose(1)];
    }

    /** Grelot, mignonnette et nœud des Charlottes, pendus à l'arrière. */
    private pendreOrdres() {
        const { fabrique } = this;
        const { matieres } = fabrique;
        const satins = (couleurs: string[]) => couleurs.map((couleur) => matieres.tissu(couleur, "satin"));
        const pendre = (cle: string, x: number, phi: number, pan: Group) => {
            pan.traverse((objet) => {
                if (!(objet instanceof Mesh)) return;
                objet.castShadow = objet.receiveShadow = true;
                objet.userData.jetable = true;
            });
            this.poser(cle, pan, this.bordArriere(x));
            this.piece(cle).phi ??= phi;
        };
        for (const { cle, sorte, cordes, grelots } of this.c.ordres) {
            if (sorte === "buffalo") {
                const bouteille = mignonnette(matieres.metal("or", false));
                bouteille.position.set(0, -CORDES.buffalo, 0.002);
                const tresse = cordelettes(satins(["#0a3a24", "#c79a4b", COULEURS.argent]), CORDES.buffalo);
                pendre(cle, 7, 275, new Group().add(tresse, bouteille));
            }
            if (sorte === "charlottes") {
                const { objet, largeur } = fabrique.enLargeur("Noeud", 0.045, "noeud");
                objet.position.set(0, -0.006, 0.001);
                // Au milieu, ou juste à côté du bout libre du ruban d'élu
                const x = Math.min(0, this.gaucheElu - largeur * 50 - 0.3);
                // Modèle partagé : il reste en mémoire quand la faluche est remontée
                this.poser(cle, new Group().add(objet), this.bordArriere(x));
                this.piece(cle).phi = 270;
            }
            if (sorte === "grelot") {
                const pan = cordelettes(satins(cordes), CORDES.grelot);
                grelots.forEach((metal, i, { length }) => {
                    const boule = grelot(matieres.metal(metal, false));
                    const bas = i % 2 || length === 1 ? 0.008 : 0.004;
                    boule.position.set((i - (length - 1) / 2) * 0.012, -CORDES.grelot - bas, 0.004);
                    pan.add(boule);
                });
                pendre(cle, 4.4, 275, pan);
            }
        }
    }
}

export function monter(
    composition: Composition,
    outils: Outils,
): { pieces: Map<string, PieceMontee>; ajustements: Ajustements } {
    const { pieces, ajustements } = new Montage(composition, outils);
    return { pieces, ajustements };
}
