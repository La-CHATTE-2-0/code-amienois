import { COULEURS as C, type Matiere, type Metal } from "./couleursFaluche";
import { FILIERES } from "./filieres";

export interface Croix {
    nom: string;
    /** Filière qui baptise ce groupe, et donne la couleur du ruban. */
    ruban: string;
    /** Ruban de bourreau du groupe. */
    bourreau: string;
    /** Titre du groupe dans la liste des filières. */
    groupe: string;
    /** Filières du groupe : toutes portent cette croix. */
    filieres: string[];
}

/** Les droits baptisent les autres satins, et l'assistante sociale malgré son velours. */
const interfiliere = Object.keys(FILIERES)
    .filter((cle) => cle === "social" || (FILIERES[cle].matiere === "satin" && !["sciences", "droit"].includes(cle)))
    .sort((a, b) => FILIERES[a].nom.localeCompare(FILIERES[b].nom, "fr"));

/** Croix d'Amiens : les cinq filières de la page « Historique des GM ». On porte celle de la filière qui baptise. */
export const CROIX: Record<string, Croix> = {
    sciences: {
        nom: "Sciences",
        ruban: "sciences",
        bourreau: "sciences",
        groupe: "Satin : Sciences",
        filieres: ["sciences"],
    },
    droit: {
        nom: "Droit",
        ruban: "droit",
        bourreau: "interFilieres",
        groupe: "Satin : Droit et Interfilière",
        filieres: ["droit", ...interfiliere],
    },
    interVelours: {
        nom: "Inter-Velours (sage-femme)",
        ruban: "sageFemme",
        bourreau: "sageFemme",
        groupe: "Velours : Inter-Velours",
        filieres: ["sageFemme", "infirmier", "paramedical", "preparateur", "thanatologieConcours"],
    },
    pharmacie: {
        nom: "Pharmacie",
        ruban: "pharmacie",
        bourreau: "pharmacie",
        groupe: "Velours : Pharmacie",
        filieres: ["pharmacie"],
    },
    medecine: {
        nom: "Médecine",
        ruban: "medecine",
        bourreau: "medecine",
        groupe: "Velours : Médecine",
        filieres: ["medecine", "dentaire", "kine", "osteopathie", "veterinaire", "prepaSante"],
    },
};

/** Croix de cette filière, vide si elle n'est pas choisie. */
export const croixDe = (filiere: string) =>
    Object.keys(CROIX).find((cle) => CROIX[cle].filieres.includes(filiere)) ?? "";

/** Pièce posée sur un ruban pendu : place et hauteur en mm depuis le milieu du bord supérieur, rotation en degrés. */
export interface PiecePendue {
    piece: string;
    x: number;
    y: number;
    h: number;
    tour: number;
    metal: Metal;
}

/** Ruban de bourreau ou d'évêque, de 36 mm de large. Mesures en mm. */
export interface RubanPendu {
    couleur: string;
    matiere: Matiere;
    longueur: number;
    /** Hauteur de la pointe du bas, 0 si le bas est droit. */
    pointe: number;
    pieces: PiecePendue[];
}

export interface Bourreau {
    nom: string;
    /** Filière qui donne la couleur du ruban. */
    filiere: string;
    pointe: number;
    pieces: PiecePendue[];
}

const pendue = (piece: string, x: number, y: number, h: number, tour = 0, metal: Metal = "or"): PiecePendue => ({
    piece,
    x,
    y,
    h,
    tour,
    metal,
});
const deuxZeros = (y: number) => [-4.9, 4.9].map((x) => pendue("L_0", x, y, 10.5, 0, "argent"));
const hacheEtBouteille = (y: number) => [pendue("Hache", -7.4, y, 35), pendue("Bordeaux", 6.3, y - 2, 28)];

/** Les cinq rubans de bourreau de l'article 13, mesurés sur ses images. */
export const BOURREAUX: Record<string, Bourreau> = {
    medecine: {
        nom: "Médecine",
        filiere: "medecine",
        pointe: 14.5,
        pieces: [...deuxZeros(16.3), ...hacheEtBouteille(48)],
    },
    pharmacie: {
        nom: "Pharmacie",
        filiere: "pharmacie",
        pointe: 0,
        pieces: [
            pendue("Hache", 0, 24.5, 35),
            pendue("Bordeaux", -10.4, 38.4, 28, 180),
            pendue("Champagne", 10.2, 37, 30),
            pendue("Tete_femurs", 0, 64.5, 22),
        ],
    },
    sageFemme: {
        nom: "Inter-Velours (sage-femme)",
        filiere: "sageFemme",
        pointe: 14.5,
        pieces: [...deuxZeros(16.3), ...hacheEtBouteille(48)],
    },
    interFilieres: {
        nom: "Inter-filières (satin)",
        filiere: "droit",
        pointe: 14.5,
        pieces: [...hacheEtBouteille(31), ...deuxZeros(60)],
    },
    sciences: {
        nom: "Sciences",
        filiere: "sciences",
        pointe: 14.5,
        pieces: [
            pendue("Palmes_sciences", 0, 14, 22),
            pendue("Hache", 0, 29.7, 34, -90),
            pendue("Champagne", 4, 50, 28, 38),
            pendue("Bordeaux", -4, 50, 27, -36),
            ...deuxZeros(71),
        ],
    },
};

/** Ruban de bourreau de cette filière, vide si elle n'est pas choisie. */
export const bourreauDe = (filiere: string) => CROIX[croixDe(filiere)]?.bourreau ?? "";

export const rubanBourreau = ({ filiere, pointe, pieces }: Bourreau): RubanPendu => ({
    couleur: FILIERES[filiere].couleurs[0],
    matiere: FILIERES[filiere].matiere,
    longueur: 85.7,
    pointe,
    pieces,
});

/** Évêque : E dans une palme de sciences, mesuré sur l'image de l'article 13. */
export const RUBAN_EVEQUE: RubanPendu = {
    couleur: C.violet,
    matiere: "satin",
    longueur: 48,
    pointe: 16.4,
    pieces: [pendue("Palmes_sciences", 0, 16.7, 29.6), pendue("L_E", 0.3, 13.2, 16.4)],
};

/** Un seul rôle actif à la fois ; ceux à la retraite se cumulent avec lui. */
export const ROLES_ACTIFS: Record<string, string> = {
    gm: "Grand Maître",
    gc: "Grand Chambellan",
    bourreau: "Bourreau",
    eveque: "Évêque",
};

export interface Ordre {
    nom: string;
    sens: string;
}

/** Page « Ordres » du code. */
export const ORDRES: Record<string, Ordre> = {
    buffalo: {
        nom: "Buffalos",
        sens: "boivent toujours de leur mauvaise main",
    },
    odt: {
        nom: "Tocards (ODT)",
        sens: "assument d'être de véritables tocards",
    },
    bisounours: {
        nom: "Bisounours",
        sens: "incapables de refuser un câlin",
    },
    charlottes: { nom: "Charlottes", sens: "refusent le potager" },
};

export const GRELOTS: Record<string, string> = {
    chevalier: "Chevalier du Grelot",
    grand: "Grand Grelotteur",
};
