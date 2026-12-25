/** Drapeau simplifié : il fait 14 mm sur la faluche. */
export interface Drapeau {
    /** Bandes verticales ou horizontales. */
    v?: string[];
    h?: string[];
    /** Croix scandinave : fond, croix et, s'il y en a un, trait du milieu. */
    nordique?: string[];
    disque?: string;
    croix?: string;
    triangle?: string;
    etoile?: string;
    feuille?: string;
    damier?: boolean;
    armes?: boolean;
    grece?: boolean;
    usa?: boolean;
    union?: boolean;
}

/** Pays possibles pour une année à l'étranger (article 7). */
export const DRAPEAUX: Record<string, Drapeau> = {
    Allemagne: { h: ["#000000", "#dd0000", "#ffce00"] },
    Autriche: { h: ["#ed2939", "#ffffff", "#ed2939"] },
    Belgique: { v: ["#000000", "#fae042", "#ed2939"] },
    Bulgarie: { h: ["#ffffff", "#00966e", "#d62612"] },
    Canada: { v: ["#ff0000", "#ffffff", "#ffffff", "#ff0000"], feuille: "#ff0000" },
    Croatie: { h: ["#ff0000", "#ffffff", "#171796"], damier: true },
    Danemark: { nordique: ["#c60c30", "#ffffff"] },
    Espagne: { h: ["#aa151b", "#f1bf00", "#f1bf00", "#aa151b"] },
    Estonie: { h: ["#0072ce", "#000000", "#ffffff"] },
    "États-Unis": { usa: true },
    Finlande: { nordique: ["#ffffff", "#003580"] },
    Grèce: { grece: true },
    Hongrie: { h: ["#cd2a3e", "#ffffff", "#436f4d"] },
    Irlande: { v: ["#169b62", "#ffffff", "#ff883e"] },
    Islande: { nordique: ["#02529c", "#ffffff", "#dc1e35"] },
    Italie: { v: ["#009246", "#ffffff", "#ce2b37"] },
    Japon: { h: ["#ffffff"], disque: "#bc002d" },
    Lettonie: { h: ["#9e3039", "#9e3039", "#ffffff", "#9e3039", "#9e3039"] },
    Lituanie: { h: ["#fdb913", "#006a44", "#c1272d"] },
    Luxembourg: { h: ["#ed2939", "#ffffff", "#00a1de"] },
    Maroc: { h: ["#c1272d"], etoile: "#006233" },
    Norvège: { nordique: ["#ef2b2d", "#ffffff", "#002868"] },
    "Pays-Bas": { h: ["#ae1c28", "#ffffff", "#21468b"] },
    Pologne: { h: ["#ffffff", "#dc143c"] },
    Portugal: { v: ["#006600", "#006600", "#ff0000", "#ff0000", "#ff0000"], armes: true },
    "République tchèque": { h: ["#ffffff", "#d7141a"], triangle: "#11457e" },
    Roumanie: { v: ["#002b7f", "#fcd116", "#ce1126"] },
    "Royaume-Uni": { union: true },
    Slovaquie: { h: ["#ffffff", "#0b4ea2", "#ee1c25"] },
    Slovénie: { h: ["#ffffff", "#005da4", "#ed1c24"] },
    Suède: { nordique: ["#006aa7", "#fecc00"] },
    Suisse: { h: ["#d52b1e"], croix: "#ffffff" },
    Ukraine: { h: ["#0057b7", "#ffd700"] },
};
