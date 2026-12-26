import { Group } from "three";
import type { GroupeCirculaire, PieceCirculaire } from "../../../core/circulaireFaluche";
import type { Composition } from "../../../core/compositionFaluche";
import type { Point } from "../surface/patron";
import { BAS, HAUT, type OptionsTour } from "../surface/tourDeTete";
import type { Etabli } from "./etabli";
import {
    ECART,
    type GroupePlace,
    largeurDe,
    type PieceDuTour,
    type PlacementCirculaire,
    RAYON_TOUR,
    videAvant,
} from "./placementCirculaire";

/** Creux de la palme de sciences, mesuré sur son modèle : place libre et milieu, en mètres. */
const CREUX = { largeur: 0.0128, hauteur: 0.01, x: 0.0004, y: 0.002 };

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
        for (const groupe of this.placement.groupes) this.poserGroupe(groupe, sureleve);
        this.poserSections();
        this.poserLiseres();
        return this.phis;
    }

    private rang(cle: string) {
        return this.placement.groupes.findIndex(({ groupe }) => groupe.cle === cle);
    }

    /** Milieu de l'écart entre ce groupe et celui d'avant. */
    private joint(rang: number) {
        const { groupes } = this.placement;
        return (groupes[rang - 1].a + groupes[rang].de) / 2;
    }

    /** Une partie de ruban par filière, jointe au milieu de l'écart entre deux insignes ; couture à l'arrière. */
    private poserSections() {
        const { sections } = this.circulaire;
        const { groupes } = this.placement;
        const [premier, dernier] = [groupes[0], groupes[groupes.length - 1]];
        const couture = premier ? Math.max((premier.de + dernier.a - 360) / 2, Math.min(-90, premier.de - 5)) : -90;
        const bords = [...sections.map(({ de }) => (de ? this.joint(this.rang(de)) : couture)), couture + 360];
        sections.forEach(({ cle, couleurs, matiere }, i) => {
            const bornes: Point = sections.length === 1 ? [90, 450] : [bords[i], bords[i + 1]];
            this.banderole(cle, couleurs, matiere, bornes);
        });
    }

    /** Rubans minces du bord supérieur : double cursus sur tout le tour, LAS au-dessus de ses étoiles. */
    private poserLiseres() {
        const { liseres } = this.circulaire;
        const { groupes } = this.placement;
        const complets = liseres.filter((x) => !x.entre);
        complets.forEach(({ cle, couleurs, matiere }, i) => {
            const haut = 0.2 + (complets.length - 1 - i) * 0.16;
            this.banderole(cle, couleurs, matiere, [90, 450], { haut, dessus: 0.0008 + i * 0.0004 });
        });
        for (const { cle, couleurs, matiere, entre } of liseres) {
            if (!entre) continue;
            const [de, a] = entre.map((groupe) => this.rang(groupe));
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
        debut: number,
        place: (hauteur: number, largeur: number, piece: PieceDuTour) => [z: number, dessus: number],
    ): number[] {
        const { echelle, depart } = this.placement;
        let x = debut;
        return pieces.map((piece) => {
            const mesure = this.etabli.fabrique.mesurer(piece);
            const [largeur, hauteur] = [mesure.largeur * echelle, mesure.hauteur * echelle];
            x += videAvant(piece) * echelle;
            const phi = this.etabli.tour.avancer(depart, x + largeur / 2);
            const objet = this.etabli.fabrique.duCirculaire(piece, echelle);
            const envers = "envers" in piece && piece.envers;
            objet.applyMatrix4(this.etabli.tour.placer(phi, ...place(hauteur, largeur, piece), envers));
            this.etabli.piece(cle).groupe.add(objet);
            x += largeur + ECART * echelle;
            return phi;
        });
    }

    private poserGroupe({ groupe, corps, bas, debut, largeur }: GroupePlace, sureleve: number) {
        const { cle, dans, moivre, noir, sous, quille } = groupe;
        const { echelle, depart } = this.placement;
        const { fabrique, tour } = this.etabli;
        const milieu = tour.avancer(depart, debut + (largeur * echelle) / 2);
        const sousEtoile = (couleur: string, demi: number, options: OptionsTour) => {
            const geometrie = tour.bande(milieu - demi, milieu + demi, { ...options, retour: true });
            this.etabli.coudre(cle, fabrique.ruban(geometrie, couleur, "satin"));
        };
        if (moivre) sousEtoile(moivre, 7.4, { epaisseur: 0.0014, pente: 0.013, deborde: 0.0007 });
        if (noir) sousEtoile("#0b0a0c", moivre ? 8.6 : 6.2, { epaisseur: moivre ? 0.0012 : 0.0014, deborde: 0.0005 });

        /** Départ d'une rangée centrée dans le groupe. */
        const centrer = (rangee: number) => debut + ((largeur - rangee) / 2) * echelle;
        // Les deux lignes du surnom ne touchent pas les bords du ruban
        const [margeBas, margeHaut] = cle === "surnom" ? [0.0022, 0.0022] : [0.0008, 0.0004];
        if (sous) {
            this.aligner(cle, sous, centrer(largeurDe(sous, fabrique)), (hauteur) => [
                BAS + margeBas + hauteur / 2,
                0.0013 + sureleve,
            ]);
        }
        if (quille) {
            const { objet, hauteur } = fabrique.centrer("Quille");
            objet.children[0].position.y -= hauteur / 2;
            const phi = tour.avancer(depart, debut + largeur * echelle + 0.002);
            objet.applyMatrix4(tour.placer(phi, BAS + 0.004, 0.0022));
            const piece = this.etabli.piece(cle.replace("annee", "quille"));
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
                      ? HAUT - margeHaut - hauteur / 2
                      : (BAS + HAUT) / 2;
            // Un insigne large et plat s'enfonce un peu dans l'arrondi du bandeau
            return [z, dessus - (l * l * 0.35) / (8 * RAYON_TOUR)];
        });
        this.etabli.piece(cle).phi ??= phis[0];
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
        const entier = this.etabli.fabrique.mot(texte, hauteur);
        const mot = this.etabli.fabrique.mot(texte, hauteur * Math.min(1, largeur / entier.largeur));
        mot.objet.position.set(x, y, 0);
        const cadre = new Group().add(mot.objet);
        cadre.scale.setScalar(embleme.taille * this.placement.echelle);
        const support = new Group().add(cadre);
        support.applyMatrix4(this.etabli.tour.placer(phi, (BAS + HAUT) / 2, dessus));
        const piece = this.etabli.piece(cle);
        piece.groupe.add(support);
        piece.phi ??= phi;
    }
}
