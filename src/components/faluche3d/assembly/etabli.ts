import { Group, MathUtils, type Matrix4, type Mesh, type Object3D } from "three";
import type { Ecussons } from "../workshop/ecussons";
import type { Fabrique, Objet } from "../workshop/fabrique";
import { PAS } from "../surface/boutLibre";
import type { Coiffe } from "../surface/coiffe";
import { type Point, type Poses, RAYON_PATRON } from "../surface/patron";
import type { TourDeTete } from "../surface/tourDeTete";

/** Point d'où quelque chose pend librement, et peut se balancer. */
export interface Accroche {
    /** x le long du bandeau, y vers le haut, z vers l'extérieur, dans le repère où l'objet est posé. */
    cadre: Matrix4;
    /** Longueur qui se courbe, en mètres. Plus bas, tout suit d'un bloc. */
    longueur: number;
    /** Objets passés l'un dans l'autre au bout, du haut vers le bas : chacun tourne en plus à cette hauteur. */
    maillons?: { objet: Object3D; hauteur: number }[];
}

export interface Pendant extends Accroche {
    objets: Object3D[];
    /** Ruban cousu sur le velours : seul son bout pend, à partir de ce point. Le cadre est dans ce support. */
    bout?: { debut: number; support: Object3D };
}

/** Longueur commune à ce qui pend à l'arrière : tout s'y balance ensemble, sans se croiser. */
export const LONGUEUR_ARRIERE = 0.06;

/** Ce qui porte une même clé de la lecture : ruban, insigne ou groupe d'insignes. */
export interface PieceMontee {
    cle: string;
    groupe: Group;
    /** Tissus cousus sur le velours : ils se déforment avec lui. */
    souples: Mesh[];
    /** Insignes posés sur le velours : ils se déplacent avec lui. */
    rigides: { objet: Object3D; poses: Poses }[];
    pendants: Pendant[];
    /** Angle autour de la tête, pour tourner la faluche vers la pièce. */
    phi?: number;
}

export interface Outils {
    coiffe: Coiffe;
    tour: TourDeTete;
    fabrique: Fabrique;
    ecussons: Ecussons;
}

/** Faluche en cours de montage : ses pièces, et les gestes pour les coudre ou les poser. */
export class Etabli {
    readonly pieces = new Map<string, PieceMontee>();
    readonly coiffe: Coiffe;
    readonly tour: TourDeTete;
    readonly fabrique: Fabrique;
    readonly ecussons: Ecussons;

    constructor({ coiffe, tour, fabrique, ecussons }: Outils) {
        this.coiffe = coiffe;
        this.tour = tour;
        this.fabrique = fabrique;
        this.ecussons = ecussons;
    }

    /** Pièce de cette clé, créée à la première demande. */
    piece(cle: string): PieceMontee {
        let piece = this.pieces.get(cle);
        if (!piece)
            this.pieces.set(cle, (piece = { cle, groupe: new Group(), souples: [], rigides: [], pendants: [] }));
        return piece;
    }

    /** Ajoute un tissu, qui suivra le velours s'il y est cousu. */
    coudre(cle: string, maille: Mesh) {
        const piece = this.piece(cle);
        piece.groupe.add(maille);
        if (maille.geometry.morphAttributes.position) piece.souples.push(maille);
    }

    /** Ajoute un insigne rigide, qui suivra le velours. */
    poser(cle: string, objet: Object3D, poses: Poses) {
        const support = new Group().add(objet);
        const piece = this.piece(cle);
        piece.groupe.add(support);
        piece.rigides.push({ objet: support, poses });
    }

    /** Laisse ces objets, déjà ajoutés, se balancer sous ce point. */
    suspendre(cle: string, accroche: Accroche, ...objets: Object3D[]) {
        this.piece(cle).pendants.push({ ...accroche, objets });
    }

    /** Place d'un point du patron pour y poser un insigne, haut vers cette direction (degrés, 90 = avant). */
    surPatron([x, y]: Point, direction: number): [angle: number, rayon: number, rotation: number] {
        const angle = MathUtils.radToDeg(Math.atan2(-y, -x));
        return [angle, Math.hypot(x, y) * RAYON_PATRON, direction + 180 - angle];
    }

    /** Pose un insigne à ce point du plan de couture, haut vers cette direction. */
    poserA(cle: string, { objet, largeur, hauteur }: Objet, point: Point, direction: number, cale: number) {
        const [angle, rayon, rotation] = this.surPatron(this.coiffe.duPlan(point), direction);
        this.poser(cle, objet, this.coiffe.asseoir(angle, rayon, largeur, hauteur, rotation, cale));
    }

    /** Le long d'un ruban avant-arrière : distance en cm de tissu vers l'avant, négative vers l'arrière. */
    colonne(x: number) {
        const [avant, arriere] = [90, 270].map((cap) => this.coiffe.chemin([x, 0], cap));
        const point = (s: number) => {
            const chemin = s < 0 ? arriere : avant;
            const [distance, angle] = chemin[Math.min(chemin.length - 1, Math.round(Math.abs(s) / PAS))];
            return this.coiffe.polaire(distance, angle);
        };
        return (cle: string, { objet, largeur, hauteur }: Objet, s: number, cale: number) => {
            const [devant, derriere] = [point(s + 0.6), point(s - 0.6)];
            const direction = Math.atan2(devant[1] - derriere[1], devant[0] - derriere[0]);
            const [angle, rayon, rotation] = this.surPatron(point(s), MathUtils.radToDeg(direction) - 180);
            this.poser(cle, objet, this.coiffe.asseoir(angle, rayon, largeur, hauteur, rotation, cale));
        };
    }
}
