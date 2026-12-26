import type { Composition } from "../../../core/compositionFaluche";

/** Modèle de chaque lettre ou chiffre d'un texte. */
export const chiffresDe = (texte: string) => [...texte].map((c) => `L_${c}`);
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
