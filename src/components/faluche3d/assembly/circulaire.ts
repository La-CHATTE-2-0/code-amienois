import { type BufferGeometry, Group, MathUtils, Matrix4, type Object3D } from "three";
import type { GroupeCirculaire, PieceCirculaire } from "../../../core/circulaireFaluche";
import type { Composition } from "../../../core/compositionFaluche";
import { rubanPendant } from "../workshop/formes";
import type { Point } from "../surface/patron";
import { BAS, HAUT, type OptionsTour } from "../surface/tourDeTete";
import { type Etabli, LONGUEUR_ARRIERE } from "./etabli";
import {
    ECART,
    type GroupePendu,
    type GroupePlace,
    LARGEUR_RUBAN,
    largeurDe,
    type PieceDuTour,
    type PlacementCirculaire,
    RAYON_TOUR,
    videAvant,
} from "./placementCirculaire";

/** Creux de la palme de sciences, mesuré sur son modèle : place libre et milieu, en mètres. */
const CREUX = { largeur: 0.0128, hauteur: 0.01, x: 0.0004, y: 0.002 };

/** Ce qui porte un groupe d'insignes : le tour de tête, ou le bout qui pend. */
interface Support {
    echelle: number;
    /** Où le groupe commence, en mètres de ruban. */
    debut: number;
    phi(distance: number): number;
    placer(distance: number, z: number, dessus: number, envers?: boolean): Matrix4;
    /** Le bout qui pend se balance, avec ce qui y est cousu. */
    suspendre(cle: string, objet: Object3D): void;
    /** Bout de ruban cousu sous une étoile, large de deux fois « demi » en degrés. */
    sousEtoile(demi: number, options: OptionsTour): BufferGeometry;
}

/** Tour de tête : rubans des filières, rubans minces et insignes. */
export class MontageCirculaire {
    /** Angles de tous les insignes posés. */
    private readonly phis: number[] = [];

    constructor(
        private readonly etabli: Etabli,
        private readonly circulaire: Composition["circulaire"],
        private readonly placement: PlacementCirculaire,
    ) {}

    /** Monte tout le circulaire. Rend l'angle de chaque insigne. */
    poser(): number[] {
        const { liseres } = this.circulaire;
        // Les insignes passent par-dessus les rubans minces
        const complets = liseres.filter((x) => !x.entre).length;
        const sureleve = complets ? 0.0004 + complets * 0.0005 : 0;
        for (const groupe of this.placement.groupes) this.poserGroupe(groupe, this.surTour(groupe), sureleve);
        for (const groupe of this.placement.bout?.groupes ?? []) {
            this.poserGroupe(groupe, this.surBout(groupe), sureleve);
        }
        this.poserSections();
        this.poserLiseres();
        return this.phis;
    }

    private rang(cle: string) {
        return this.circulaire.groupes.findIndex((groupe) => groupe.cle === cle);
    }

    private surTour({ debut, largeur }: GroupePlace): Support {
        const { tour } = this.etabli;
        const { echelle, depart } = this.placement;
        const phi = (distance: number) => tour.avancer(depart, distance);
        const milieu = phi(debut + (largeur * echelle) / 2);
        return {
            echelle,
            debut,
            phi,
            placer: (distance, ...place) => tour.placer(phi(distance), ...place),
            suspendre: () => {},
            sousEtoile: (demi, options) => tour.bande(milieu - demi, milieu + demi, { ...options, retour: true }),
        };
    }

    /** Repère du bout qui pend : x = 0 au milieu, y = 0 au bord supérieur du circulaire. */
    private get cadre() {
        return this.etabli.tour.placer(this.placement.bout!.phi, HAUT, 0.001);
    }

    private suspendre(cle: string, objet: Object3D) {
        const cadre = this.cadre.multiply(new Matrix4().makeTranslation(0, BAS - HAUT, 0));
        this.etabli.suspendre(cle, { cadre, longueur: LONGUEUR_ARRIERE }, objet);
    }

    private surBout({ largeur, haut, fond, echelle }: GroupePendu): Support {
        const milieu = -(haut + fond) / 2;
        const { phi, echelle: rangee } = this.placement.bout!;
        return {
            echelle,
            debut: (-largeur * echelle) / 2,
            phi: () => phi,
            placer: (x, z, dessus, envers) => {
                const place = new Matrix4().makeTranslation(
                    x,
                    milieu + (z - (BAS + HAUT) / 2) * rangee,
                    dessus + 0.0012,
                );
                if (envers) place.multiply(new Matrix4().makeRotationZ(Math.PI));
                return place.premultiply(this.cadre);
            },
            suspendre: (cle, objet) => this.suspendre(cle, objet),
            sousEtoile: (demi, { epaisseur = 0 }) => {
                const large = Math.min(LARGEUR_RUBAN / 2, MathUtils.degToRad(demi) * RAYON_TOUR);
                return rubanPendant(-large, large, 0.0005 - haut, -fond, epaisseur / 2).applyMatrix4(this.cadre);
            },
        };
    }

    /** Milieu de l'écart entre ce groupe et celui d'avant. */
    private joint(rang: number) {
        const { groupes } = this.placement;
        return (groupes[rang - 1].a + groupes[rang].de) / 2;
    }

    /** Une partie de ruban par filière, jointe au milieu de l'écart entre deux insignes ; couture à l'arrière. */
    private poserSections() {
        const { groupes, bout } = this.placement;
        const debuts = this.circulaire.sections.map(({ de }) => (de ? this.rang(de) : 0));
        const sections = this.circulaire.sections.filter((_, i) => debuts[i] < Math.max(1, groupes.length));
        const [premier, dernier] = [groupes[0], groupes[groupes.length - 1]];
        const jonction = premier ? Math.max((premier.de + dernier.a - 360) / 2, Math.min(-90, premier.de - 5)) : -90;
        // Le tour s'arrête au pli du bout qui pend
        const pli = MathUtils.radToDeg((LARGEUR_RUBAN / 2 - 0.0012) / RAYON_TOUR);
        const couture = bout ? bout.phi - pli - 360 : jonction;
        const bords = [...sections.map((_, i) => (debuts[i] ? this.joint(debuts[i]) : couture)), couture + 360];
        sections.forEach(({ cle, couleurs, matiere }, i) => {
            const bornes: Point = sections.length === 1 ? [90, 450] : [bords[i], bords[i + 1]];
            this.banderole(cle, couleurs, matiere, bornes);
        });
        this.circulaire.sections.forEach(({ cle, couleurs, matiere }, i) => {
            const fin = (debuts[i + 1] ?? this.circulaire.groupes.length) - 1;
            this.pan(cle, couleurs, matiere, [debuts[i], fin]);
        });
    }

    /** Partie d'un ruban sur le bout qui pend, du premier au dernier de ses groupes. Son bord supérieur y est à gauche. */
    private pan(
        cle: string,
        couleurs: string[],
        matiere: "velours" | "satin",
        [de, a]: Point,
        { haut = 1, dessus = 0 }: OptionsTour = {},
    ) {
        const { bout, groupes } = this.placement;
        if (!bout || a < groupes.length) return;
        const [premier, dernier] = [de, a].map((rang) => bout.groupes[rang - groupes.length]);
        const fond = -dernier.fond - (dernier === bout.groupes[bout.groupes.length - 1] ? 0.004 : 0);
        const bord = -LARGEUR_RUBAN / 2;
        const largeur = (LARGEUR_RUBAN * haut) / couleurs.length;
        couleurs.forEach((couleur, i) => {
            const cotes: Point = [bord + i * largeur, bord + (i + 1) * largeur];
            // La suite du tour est pliée de biais, un autre ruban commence à sa première rangée
            const geometrie = premier
                ? rubanPendant(...cotes, -premier.haut, fond, dessus)
                : rubanPendant(...cotes, 0, fond, dessus, 0, bord);
            const modele = couleurs.length > 1 || haut < 1 ? "demi" : "large";
            const ruban = this.etabli.fabrique.ruban(geometrie.applyMatrix4(this.cadre), couleur, matiere, modele);
            this.etabli.coudre(cle, ruban);
            this.suspendre(cle, ruban);
        });
        this.etabli.piece(cle).phi ??= bout.phi;
    }

    /** Rubans minces du bord supérieur : double cursus sur tout le tour, LAS au-dessus de ses étoiles. */
    private poserLiseres() {
        const { liseres } = this.circulaire;
        const { groupes } = this.placement;
        const complets = liseres.filter((x) => !x.entre);
        complets.forEach(({ cle, couleurs, matiere }, i) => {
            const haut = 0.2 + (complets.length - 1 - i) * 0.16;
            const options = { haut, dessus: 0.0008 + i * 0.0004 };
            this.banderole(cle, couleurs, matiere, [90, 450], options);
            this.pan(cle, couleurs, matiere, [0, this.circulaire.groupes.length - 1], options);
        });
        for (const { cle, couleurs, matiere, entre } of liseres) {
            if (!entre) continue;
            const [de, fin] = entre.map((groupe) => this.rang(groupe));
            this.pan(cle, couleurs, matiere, [de, fin], { haut: 0.2, dessus: 0.0006 });
            if (de >= groupes.length) continue;
            const a = Math.min(fin, groupes.length - 1);
            const bornes: Point = [
                Math.max(groupes[de].de - 1.8, de ? this.joint(de) : -Infinity),
                Math.min(groupes[a].a + 1.8, a < groupes.length - 1 ? this.joint(a + 1) : Infinity),
            ];
            this.banderole(cle, couleurs, matiere, bornes, { haut: 0.2, dessus: 0.0006, retour: true });
        }
    }

    private banderole(
        cle: string,
        couleurs: string[],
        matiere: "velours" | "satin",
        bornes: Point,
        options: OptionsTour = {},
    ) {
        const largeur = couleurs.length > 1 || options.haut ? "demi" : "large";
        couleurs.forEach((couleur, i) => {
            const geometrie = this.etabli.tour.bande(...bornes, { ...options, part: [i, couleurs.length] });
            this.etabli.coudre(cle, this.etabli.fabrique.ruban(geometrie, couleur, matiere, largeur));
        });
        this.etabli.piece(cle).phi ??= (bornes[0] + bornes[1]) / 2;
    }

    /** Pose des insignes côte à côte, à partir de cette distance du départ. */
    private aligner(
        cle: string,
        pieces: PieceDuTour[],
        support: Support,
        debut: number,
        place: (hauteur: number, largeur: number, piece: PieceDuTour) => [z: number, dessus: number],
    ): number[] {
        const { echelle } = support;
        let x = debut;
        return pieces.map((piece) => {
            const mesure = this.etabli.fabrique.mesurer(piece);
            const [largeur, hauteur] = [mesure.largeur * echelle, mesure.hauteur * echelle];
            x += videAvant(piece) * echelle;
            const milieu = x + largeur / 2;
            const objet = this.etabli.fabrique.duCirculaire(piece, echelle);
            const envers = "envers" in piece && piece.envers;
            objet.applyMatrix4(support.placer(milieu, ...place(hauteur, largeur, piece), envers));
            this.etabli.piece(cle).groupe.add(objet);
            support.suspendre(cle, objet);
            x += largeur + ECART * echelle;
            return support.phi(milieu);
        });
    }

    private poserGroupe(
        { groupe, corps, bas, largeur }: GroupePlace | GroupePendu,
        support: Support,
        sureleve: number,
    ) {
        const { cle, dans, moivre, noir, sous, quille } = groupe;
        const { echelle, debut } = support;
        const { fabrique } = this.etabli;
        const sousEtoile = (couleur: string, demi: number, options: OptionsTour) => {
            const ruban = fabrique.ruban(support.sousEtoile(demi, options), couleur, "satin");
            this.etabli.coudre(cle, ruban);
            support.suspendre(cle, ruban);
        };
        if (moivre) sousEtoile(moivre, 7.4, { epaisseur: 0.0014, pente: 0.013, deborde: 0.0007 });
        if (noir) sousEtoile("#0b0a0c", moivre ? 8.6 : 6.2, { epaisseur: moivre ? 0.0012 : 0.0014, deborde: 0.0005 });

        /** Départ d'une rangée centrée dans le groupe. */
        const centrer = (rangee: number) => debut + ((largeur - rangee) / 2) * echelle;
        // Les deux lignes du surnom ne touchent pas les bords du ruban
        const [margeBas, margeHaut] = cle === "surnom" ? [0.0022, 0.0022] : [0.0008, 0.0004];
        if (sous) {
            this.aligner(cle, sous, support, centrer(largeurDe(sous, fabrique)), (hauteur) => [
                BAS + margeBas + hauteur / 2,
                0.0013 + sureleve,
            ]);
        }
        if (quille) {
            const { objet, hauteur } = fabrique.centrer("Quille");
            objet.children[0].position.y -= hauteur / 2;
            const fin = debut + largeur * echelle + 0.002;
            objet.applyMatrix4(support.placer(fin, BAS + 0.004, 0.0022));
            const cleQuille = cle.replace("annee", "quille");
            const piece = this.etabli.piece(cleQuille);
            piece.groupe.add(objet);
            support.suspendre(cleQuille, objet);
            piece.phi = support.phi(fin);
        }
        const rangee = largeurDe(corps, fabrique) + (bas.length ? largeurDe(bas, fabrique) + ECART : 0);
        const dessus = (moivre ? 0.0015 : 0.0009) + sureleve + (sous ? 0.0006 : 0);
        const phis = this.aligner(cle, [...corps, ...bas], support, centrer(rangee), (hauteur, l, piece) => {
            const z =
                "bas" in piece && piece.bas
                    ? BAS + 0.0035 + hauteur / 2
                    : sous
                      ? HAUT - margeHaut - hauteur / 2
                      : (BAS + HAUT) / 2;
            // Un insigne large et plat s'enfonce un peu dans l'arrondi du bandeau
            return [z, dessus - (l * l * 0.35) / (8 * RAYON_TOUR)];
        });
        this.etabli.piece(cle).phi ??= phis[0];
        this.phis.push(...phis);
        if (dans) this.loger(dans, corps[0], support, debut + (largeur * echelle) / 2, dessus);
    }

    /** Initiales dans le creux de l'emblème, aussi grandes que possible. */
    private loger(
        { cle, texte }: NonNullable<GroupeCirculaire["dans"]>,
        embleme: PieceCirculaire,
        { echelle, phi, placer, suspendre }: Support,
        milieu: number,
        dessus: number,
    ) {
        const { largeur, hauteur, x, y } = CREUX;
        const entier = this.etabli.fabrique.mot(texte, hauteur);
        const mot = this.etabli.fabrique.mot(texte, hauteur * Math.min(1, largeur / entier.largeur));
        mot.objet.position.set(x, y, 0);
        const cadre = new Group().add(mot.objet);
        cadre.scale.setScalar(embleme.taille * echelle);
        const support = new Group().add(cadre);
        support.applyMatrix4(placer(milieu, (BAS + HAUT) / 2, dessus));
        const piece = this.etabli.piece(cle);
        piece.groupe.add(support);
        suspendre(cle, support);
        piece.phi ??= phi(milieu);
    }
}
