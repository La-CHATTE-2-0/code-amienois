/** Ce qui est marqué à une année d'études (article 7). */
export interface SignesAnnee {
    major?: boolean;
    rattrapage?: boolean;
    alternance?: boolean;
    equivalence?: boolean;
    perte?: boolean;
    quille?: boolean;
    /** Nombre d'années sabbatiques prises ensuite. */
    sabbatique?: number;
    /** Nombre d'années obtenues ensuite par équivalence, et dernière année ainsi validée. */
    equivalences?: number;
    niveau?: number;
    /** Établissement privé ou public à partir de cette année, s'il change. */
    prive?: boolean;
    /** Pays, si l'année s'est passée à l'étranger. */
    etranger?: string;
}

/** Une année écrite dans un champ : vide, texte ou nombre. */
export type Annee = string | number;

/** Études dans une filière. */
export interface Etudes {
    filiere: string;
    /** UFR ou discipline d'un DU ou d'un MEEF 2nd degré. */
    rattachement: string;
    regiment: string;
    /** Modèle des lettres, quand l'emblème de la filière en est fait. */
    lettres: "" | "petites";
    /** Initiales de la spécialité en sciences, ou « autre ». */
    specialite: string;
    specialiteInitiales: string;
    /** Rang du cycle d'entrée : 1 pour une entrée directe en master, par exemple. */
    entree: number;
    /** Dernière année débutée, 0 si elle n'est pas choisie. */
    annee: number;
    /** Nombre de fois où une année a été faite. */
    fois: Record<number, number>;
    /** Années après lesquelles un diplôme a été obtenu. */
    diplomes: number[];
    /** Années où le concours de santé a été tenté. */
    las: number[];
    signes: Record<number, SignesAnnee>;
    /** Établissement de la première année. */
    prive: boolean;
    fin: "" | "cycle" | "abandon";
    agregation: boolean;
    capes: boolean;
}

/** Études faites avant, après ou pendant celles du baptême. */
export interface AutresEtudes extends Etudes {
    quand: "avant" | "apres" | "double";
}

export interface AssociationChoisie {
    nom: string;
    role: string;
    de: Annee;
    a: Annee;
}

export interface VilleEtude {
    nom: string;
    quand: "avant" | "apres";
    /** Année du changement de ville. */
    annee: Annee;
}

/** Réponses au formulaire. */
export interface Reponses extends Etudes {
    type: "" | "honoris";
    couleurVelours: "amarante" | "noir";
    surnom: string;
    initiales: string;
    bac: string;
    bacAnnee: Annee;
    bacInitiales: string;
    bacPlus: "" | "I" | "C";
    /** Entrée par la PACES ou le PASS. */
    concours: boolean;
    parfait: boolean;
    parcours: AutresEtudes[];
    villeEtude: string;
    villeNaissance: string;
    villes: VilleEtude[];
    assos: AssociationChoisie[];
    elus: string[];
    eluInitiales: string;
    devise: string;
    role: string;
    croixRuban: string;
    bourreau: string;
    retraite: "" | "gm" | "gc";
    retraiteRuban: string;
    retraiteGC: boolean;
    bourreauRetraite: string;
    evequeRetraite: boolean;
    anatomie: "" | "oppose" | "meme" | "deux";
    couple: "" | "celibataire" | "couple";
    integre: "" | "oui" | "non";
    integrateur: boolean;
    cousue: boolean;
    cousueAnnee: Annee;
    cousueNombre: Annee;
    cousueBizut: boolean;
    guerre: boolean;
    insignes: string[];
    /** Exemplaires des insignes portés plus d'une fois, « hache » pour les prises de guerre. */
    nombres: Record<string, number>;
    grelot: string;
    grelotFiliere: string;
    ordres: string[];
    /** Attache de la sécu, vide sans sécu, puis ce qui ferme la chaîne. */
    secu: string;
    secuFermeture: string;
}

const etudesVierges = (): Etudes => ({
    filiere: "",
    rattachement: "sciences",
    regiment: "",
    lettres: "",
    specialite: "",
    specialiteInitiales: "",
    entree: 0,
    annee: 0,
    fois: {},
    diplomes: [],
    las: [],
    signes: {},
    prive: false,
    fin: "",
    agregation: false,
    capes: false,
});

export const autresEtudesVierges = (): AutresEtudes => ({ ...etudesVierges(), quand: "avant" });
export const associationVierge = (): AssociationChoisie => ({ nom: "", role: "", de: "", a: "" });
export const villeVierge = (): VilleEtude => ({ nom: "", quand: "avant", annee: "" });

/** Faluche vierge : rien n'est choisi d'avance. */
export const reponsesVierges = (): Reponses => ({
    ...etudesVierges(),
    type: "",
    couleurVelours: "amarante",
    surnom: "",
    initiales: "",
    bac: "",
    bacAnnee: "",
    bacInitiales: "",
    bacPlus: "",
    concours: false,
    parfait: false,
    parcours: [],
    villeEtude: "",
    villeNaissance: "",
    villes: [],
    assos: [],
    elus: [],
    eluInitiales: "",
    devise: "",
    role: "",
    croixRuban: "",
    bourreau: "",
    retraite: "",
    retraiteRuban: "",
    retraiteGC: false,
    bourreauRetraite: "",
    evequeRetraite: false,
    anatomie: "",
    couple: "",
    integre: "",
    integrateur: false,
    cousue: false,
    cousueAnnee: "",
    cousueNombre: 1,
    cousueBizut: false,
    guerre: false,
    insignes: [],
    nombres: {},
    grelot: "",
    grelotFiliere: "",
    ordres: [],
    secu: "",
    secuFermeture: "maillon",
});

/** Faluche de Le MaraiCHEH : seulement ce que montre et explique la page « Lire une faluche ». */
export const reponsesMaraicheh = (): Reponses => ({
    ...reponsesVierges(),
    surnom: "Le Maraicheh",
    initiales: "AL",
    bac: "S",
    bacAnnee: 2017,
    filiere: "iut",
    annee: 3,
    diplomes: [2, 3],
    parcours: [
        {
            ...autresEtudesVierges(),
            quand: "apres",
            filiere: "sciences",
            specialite: "MG",
            entree: 1,
            annee: 5,
            diplomes: [5],
        },
    ],
    parfait: true,
    villeEtude: "Amiens",
    villeNaissance: "Saint-Quentin",
    assos: [
        { nom: "InfoContact", role: "membre", de: 2019, a: 2020 },
        { nom: "MIAGE PLUS", role: "membre", de: 2020, a: 2023 },
    ],
    devise: "Dura lex sed lex",
    insignes: ["foudre", "fourchette", "fer", "volant", "mammouth"],
});
