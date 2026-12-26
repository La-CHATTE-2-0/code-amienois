/** Teintes des tissus de la faluche en 3D. */
export const COULEURS = {
    vert: "#0b5a2c",
    vertFonce: "#0c3d24",
    vertClair: "#5fbf1c",
    vertSport: "#17560b",
    rouge: "#b5121f",
    bordeaux: "#5f0d16",
    amarante: "#560f27",
    bleuRoi: "#0b3aa6",
    bleu: "#0f6cb4",
    bleuMoivre: "#74ebed",
    bleuVif: "#155cc8",
    bleuFonce: "#123a8f",
    violet: "#4d2286",
    violetClair: "#8a3cc0",
    /** Violet foncé des sages-femmes d'Amiens (article 6). */
    fiolet: "#520739",
    fuchsia: "#c4086f",
    rose: "#d9669a",
    roseClair: "#e3a0bb",
    saumon: "#e08a82",
    orange: "#d9591a",
    jaune: "#e0b81c",
    or: "#d09a1c",
    marron: "#5a3214",
    blanc: "#e4e1da",
    argent: "#b9bcc0",
    gris: "#77777a",
    noir: "#141317",
} as const;

export type NomCouleur = keyof typeof COULEURS;
export type Matiere = "velours" | "satin";
export type Metal = "or" | "argent";
