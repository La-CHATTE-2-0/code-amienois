import type { Composition } from "../../../core/compositionFaluche";
import { MontageCirculaire } from "./circulaire";
import { Etabli, type Outils, type PieceMontee } from "./etabli";
import { poserDevise, poserLongsRubans } from "./longsRubans";
import { poserOfficiels } from "./officiels";
import { pendreOrdres } from "./ordres";
import { pendreAuTour } from "./pendus";
import { placerCirculaire } from "./placementCirculaire";
import { pendreSecu } from "./secu";
import { coudreVilles, poserEcussons } from "./villes";

/** Ce qui n'a pas pu être montré tel quel. */
export interface Ajustements {
    /** Échelle des insignes du velours et du circulaire. */
    velours: number;
    circulaire: number;
    /** Le tour est plein : la suite du circulaire pend. */
    deborde: boolean;
    /** Insignes du velours sans place. */
    absents: string[];
}

export interface Montage {
    /** Dans l'ordre où elles se posent. */
    pieces: Map<string, PieceMontee>;
    ajustements: Ajustements;
}

/** Monte une faluche d'après sa composition. Tout est dans le repère de la coiffe. */
export function monter(composition: Composition, outils: Outils): Montage {
    const etabli = new Etabli(outils);
    const placement = placerCirculaire(composition, outils.fabrique, outils.tour);
    const insignes = new MontageCirculaire(etabli, composition.circulaire, placement).poser();
    const rubansDroits = coudreVilles(etabli, composition);
    const gaucheElu = poserLongsRubans(etabli, composition);
    poserDevise(etabli, composition.devise);
    const ecussonsDroits = poserEcussons(etabli, composition);
    const { velours, absents } = poserOfficiels(etabli, composition, [...rubansDroits, ...ecussonsDroits]);
    pendreAuTour(etabli, composition, { pendus: placement.pendus, insignes });
    pendreOrdres(etabli, composition.ordres, gaucheElu);
    if (composition.secu) pendreSecu(etabli, composition.secu, placement.secu);
    const { echelle, bout } = placement;
    const circulaire = Math.min(echelle, bout?.echelle ?? 1);
    return { pieces: etabli.pieces, ajustements: { velours, circulaire, deborde: !!bout, absents } };
}
