import type { Article } from "./boutiques";
import pages from "./page";

const { name, url } = pages.guide_secu;
/** Montré quand on touche la sécu. */
export const ARTICLE_SECU: Article = { id: "secu", nom: "Sécu", guide: { nom: name, url } };

/** Sécu : la chaîne qui retient la faluche, d'après le « Guide Sécu' » du site. */
export interface Secu {
    attache: string;
    fermeture: string;
}

interface PieceSecu {
    nom: string;
    /** Nom dans la liste de courses, s'il en dit plus. */
    achat?: string;
}

/** Où la sécu se prend, à l'arrière de la faluche. */
export const ATTACHES: Record<string, PieceSecu> = {
    oeillet: { nom: "Œillet", achat: "Œillet, posé par un cordonnier" },
    sangle: { nom: "Sangle", achat: "Sangle de cuir, cousue par un cordonnier" },
};

/** Ce qui relie la faluche à la chaîne, et ferme la boucle. */
export const FERMETURES: Record<string, PieceSecu> = {
    maillon: { nom: "Maillon rapide" },
    mousqueton: { nom: "Mousqueton à vis" },
    anneau: { nom: "Anneau de porte-clés" },
};
