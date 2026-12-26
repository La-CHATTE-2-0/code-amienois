import { COULEURS as C, type Matiere } from "./couleursFaluche";
import { type Cursus, cursusDe } from "./cursus";

export interface Embleme {
    nom: string;
    pieces: string[];
    taille?: number;
}

interface Tissu {
    matiere: Matiere;
    /** Une ou plusieurs couleurs, la première en haut du ruban. */
    couleurs: string[];
    /** Couleurs en toutes lettres. */
    teinte: string;
}

interface Description extends Tissu {
    nom: string;
    embleme: Embleme;
    /** Filière de santé : ruban circulaire en velours, cochon sur le circulaire. */
    sante?: boolean;
    /** Entrée possible par la PACES ou le PASS. */
    concours?: boolean;
    /** La PACES ou le PASS ne se marque pas sur le circulaire (usage en pharmacie). */
    concoursCache?: boolean;
    /** Bandes des rubans non cousues ensemble, angles visibles. */
    pharma?: boolean;
    /** Le ruban est celui d'une autre filière. */
    rattache?: "ufr" | "discipline";
    /** L'emblème est remplacé par les initiales du régiment. */
    regiment?: boolean;
    /** Les initiales de la spécialité suivent l'emblème. */
    specialite?: boolean;
}

export interface Filiere extends Description, Cursus {}

const velours = (teinte: string, ...couleurs: string[]): Tissu => ({ matiere: "velours", couleurs, teinte });
const satin = (teinte: string, ...couleurs: string[]): Tissu => ({ matiere: "satin", couleurs, teinte });
const insigne = (piece: string, nom: string): Embleme => ({ pieces: [piece], nom });
const lettres = (texte: string): Embleme => ({ pieces: [...texte].map((c) => `L_${c}`), nom: `Lettres ${texte}` });

const mercure = insigne("Caducee_mercure", "Caducée de Mercure");
const squelette = { ...insigne("Squelette", "Squelette"), taille: 0.8 };
const marron = satin("marron", C.marron);
const satinJaune = satin("jaune", C.jaune);
const paramedical = velours("rose", C.rose);
const arts = satin("jaune et bleu roy", C.jaune, C.bleuRoi);
const theologie = satin("blanc et rouge", C.blanc, C.rouge);

/** Filières de l'article 6, avec l'emblème de l'article 7. */
const DESCRIPTIONS: Record<string, Description> = {
    prepaSante: {
        nom: "Prépa santé (PACES, PASS)",
        ...velours("marron", C.marron),
        embleme: insigne("Tete_femurs", "Tête de mort sur fémurs croisés"),
        sante: true,
    },
    dentaire: {
        nom: "Dentaire",
        ...velours("violet", C.violet),
        embleme: insigne("Molaire", "Molaire supérieure"),
        sante: true,
        concours: true,
    },
    medecine: {
        nom: "Médecine",
        ...velours("bordeaux", C.bordeaux),
        embleme: insigne("Caducee_medecine", "Caducée Médecine"),
        sante: true,
        concours: true,
    },
    osteopathie: {
        nom: "Ostéopathie",
        ...velours("bleu", C.bleuRoi),
        embleme: insigne("Sphenoide", "Sphénoïde"),
        sante: true,
    },
    infirmier: {
        nom: "Paramédical, infirmier",
        ...paramedical,
        embleme: insigne("Caducee_infirmier", "Caducée infirmier"),
        sante: true,
    },
    kine: {
        nom: "Paramédical, kinésithérapie",
        ...paramedical,
        embleme: {
            nom: "Ciseaux et caducée de Mercure",
            pieces: ["Ciseaux", "Caducee_mercure"],
            taille: 0.92,
        },
        sante: true,
        concours: true,
    },
    paramedical: {
        nom: "Paramédical, autres",
        ...paramedical,
        embleme: { ...insigne("Ciseaux", "Ciseaux"), taille: 0.92 },
        sante: true,
    },
    social: {
        nom: "Assistante sociale",
        ...velours("jaune", C.jaune),
        embleme: lettres("AS"),
        sante: true,
    },
    pharmacie: {
        nom: "Pharmacie",
        ...velours("vert", C.vert),
        embleme: insigne("Caducee_pharma", "Caducée Pharmacie"),
        sante: true,
        concours: true,
        concoursCache: true,
        pharma: true,
    },
    preparateur: {
        nom: "Préparateur en pharmacie",
        ...velours("vert", C.vert),
        embleme: insigne("Mortier", "Mortier et pilon"),
        sante: true,
    },
    sageFemme: {
        nom: "Sage-femme",
        ...velours("fiolet", C.fiolet),
        embleme: insigne("Ankh", "Ânkh"),
        sante: true,
        concours: true,
    },
    veterinaire: {
        nom: "Vétérinaire",
        ...velours("bordeaux", C.bordeaux),
        embleme: insigne("Cheval", "Tête de cheval"),
        sante: true,
    },
    du: { nom: "DU (diplôme d'université)", ...satin("", C.blanc), embleme: lettres("DU"), rattache: "ufr" },
    aes: { nom: "AES", ...satin("vert clair", C.vertClair), embleme: lettres("AES") },
    arts: { nom: "Arts", ...arts, embleme: insigne("Palette", "Palette et pinceau") },
    artsNumeriques: { nom: "Arts numériques", ...arts, embleme: insigne("Arobase", "Arobase") },
    artsSpectacle: { nom: "Arts du spectacle, théâtre", ...arts, embleme: insigne("Masques", "Masques de comédie") },
    archeologie: { nom: "Archéologie", ...satinJaune, embleme: insigne("Sphinx", "Tête de sphinx") },
    architecture: { nom: "Architecture", ...arts, embleme: insigne("Equerre", "Équerre et compas") },
    bts: { nom: "BTS", ...satin("blanc", C.blanc), embleme: lettres("BTS") },
    khagne: { nom: "Prépa littéraire (khâgne)", ...marron, embleme: insigne("Chouette", "Chouette bicéphale") },
    taupe: {
        nom: "Prépa scientifique (taupe)",
        ...marron,
        embleme: insigne("Palmes_sciences", "Palme de chêne et laurier"),
    },
    prepaIngenieur: { nom: "Prépa ingénieur", ...marron, embleme: insigne("Foudre", "Étoile et foudre") },
    prepaAgro: { nom: "Prépa agronomie", ...marron, embleme: insigne("Epi", "Épi de blé") },
    prepaCommerce: { nom: "Prépa commerce", ...marron, embleme: mercure },
    prepaArts: { nom: "Prépa artistique", ...marron, embleme: insigne("Palette", "Palette et pinceau") },
    cinema: {
        nom: "Cinéma",
        ...satin("blanc et noir", C.blanc, C.noir),
        embleme: insigne("Clap", "Clap de cinéma"),
    },
    commerce: { nom: "Commerce", ...satin("rouge et vert", C.rouge, C.vertSport), embleme: mercure },
    communication: {
        nom: "Communication, journalisme",
        ...satinJaune,
        embleme: mercure,
    },
    droit: { nom: "Droit", ...satin("rouge", C.rouge), embleme: insigne("Balance", "Glaive et balance") },
    meef1: { nom: "MEEF 1er degré", ...satin("gris", C.gris), embleme: lettres("MEEF") },
    meef2: { nom: "MEEF 2nd degré", ...satin("", C.gris), embleme: lettres("MEEF"), rattache: "discipline" },
    geographie: { nom: "Géographie", ...satinJaune, embleme: insigne("Globe", "Globe terrestre") },
    histoire: { nom: "Histoire", ...satinJaune, embleme: insigne("Casque", "Casque de Périclès") },
    iae: { nom: "IAE", ...satin("orange", C.orange), embleme: lettres("IAE") },
    ingenieur: {
        nom: "Ingénieur",
        ...satin("bleu roy et noir", C.bleuRoi, C.noir),
        embleme: insigne("Foudre", "Étoile et foudre"),
    },
    iut: {
        nom: "IUT (sauf GMP)",
        ...satin("rose", C.rose),
        embleme: lettres("IUT"),
    },
    iutGmp: { nom: "IUT GMP", ...satin("blanc", C.blanc), embleme: lettres("IUT") },
    lettres: { nom: "Langues, lettres", ...satinJaune, embleme: insigne("Livre", "Livre ouvert et plume") },
    militaire: {
        nom: "Militaire",
        ...satin("tricolore", C.bleuRoi, C.blanc, C.rouge),
        embleme: { nom: "Initiales du régiment", pieces: [] },
        regiment: true,
    },
    musicologie: { nom: "Musicologie", ...satin("argenté", C.argent), embleme: insigne("Lyre", "Lyre") },
    notariat: {
        nom: "Notariat",
        ...satin("rouge et noir", C.rouge, C.noir),
        embleme: insigne("Balance", "Glaive et balance"),
    },
    oenologie: { nom: "Œnologie", ...satin("saumon", C.saumon), embleme: insigne("Raisin", "Grappe de raisin") },
    philosophie: { nom: "Philosophie", ...satinJaune, embleme: insigne("Phi", "Phi") },
    psychologie: { nom: "Psychologie", ...satinJaune, embleme: insigne("Psi", "Psi") },
    sciences: {
        nom: "Sciences",
        ...satin("violet", C.violet),
        embleme: insigne("Palmes_sciences", "Palme croisée de chêne et laurier"),
        specialite: true,
    },
    economie: { nom: "Sciences économiques, gestion", ...satin("orange", C.orange), embleme: mercure },
    sciencesEducation: {
        nom: "Sciences de l'éducation",
        ...satinJaune,
        embleme: lettres("SDE"),
    },
    sciencesPo: {
        nom: "Sciences politiques",
        ...satin("rouge et bleu", C.rouge, C.bleu),
        embleme: insigne("Parapluie", "Parapluie fermé horizontal"),
    },
    sociologie: { nom: "Sociologie", ...satinJaune, embleme: insigne("Grenouille", "Grenouille") },
    staps: { nom: "STAPS", ...satin("vert foncé", C.vertSport), embleme: insigne("Coq", "Coq") },
    thanatologie: { nom: "Thanatologie", ...satin("blanc", C.blanc), embleme: squelette },
    thanatologieConcours: {
        nom: "Thanatologie (école avec concours)",
        ...velours("blanc", C.blanc),
        embleme: squelette,
        sante: true,
    },
    theologieCatholique: {
        nom: "Théologie catholique",
        ...theologie,
        embleme: insigne("Croix_latine", "Croix latine"),
    },
    theologieProtestante: {
        nom: "Théologie protestante",
        ...theologie,
        embleme: insigne("Croix_huguenote", "Croix huguenote"),
    },
    theologieJuive: { nom: "Théologie juive", ...theologie, embleme: insigne("Etoile_david", "Étoile de David") },
    theologieIslam: { nom: "Théologie musulmane", ...theologie, embleme: insigne("Main_fatma", "Main de Fatma") },
};

export const FILIERES: Record<string, Filiere> = Object.fromEntries(
    Object.entries(DESCRIPTIONS).map(([cle, filiere]) => [cle, { ...filiere, ...cursusDe(cle, !!filiere.sante) }]),
);

/** Filières du formulaire, rangées par matière. Celles qui ont une croix sont en tête, croix par croix. */
export const DOMAINES: Record<string, string[]> = {
    "Sciences et techniques": [
        ...["sciences", "ingenieur", "iut", "iutGmp", "bts", "staps", "oenologie"],
        ...["taupe", "prepaIngenieur", "prepaAgro"],
    ],
    "Droit, économie et gestion": [
        ...["droit", "notariat", "sciencesPo", "aes", "economie", "commerce", "iae", "prepaCommerce"],
    ],
    "Santé et social": [
        ...["medecine", "pharmacie", "sageFemme", "infirmier", "kine", "paramedical"],
        ...["dentaire", "veterinaire", "osteopathie", "preparateur", "prepaSante", "social"],
        ...["thanatologie", "thanatologieConcours"],
    ],
    "Lettres et sciences humaines": [
        ...["lettres", "philosophie", "histoire", "geographie", "archeologie", "psychologie", "sociologie"],
        ...["sciencesEducation", "communication", "khagne"],
        ...["theologieCatholique", "theologieProtestante", "theologieJuive", "theologieIslam"],
    ],
    Arts: ["arts", "artsSpectacle", "artsNumeriques", "cinema", "musicologie", "architecture", "prepaArts"],
    "Enseignement et autres": ["meef1", "meef2", "du", "militaire"],
};

/** Filières auxquelles un DU ou un MEEF 2nd degré peut être rattaché. */
export const RATTACHEMENTS = Object.keys(FILIERES).filter(
    (cle) => !FILIERES[cle].rattache && !FILIERES[cle].regiment && !/^(prepa|khagne|taupe|meef|bts)/.test(cle),
);

/** Initiales des spécialités de sciences. Les codes n'en donnent pas la liste : « autre » s'écrit à la main. */
export const SPECIALITES: Record<string, string> = {
    B: "Biologie",
    I: "Informatique",
    MG: "MIAGE",
    SVT: "Sciences de la vie et de la Terre",
};

/** Tant que la filière n'est pas choisie : ni ruban circulaire, ni emblème, ni années. */
const AUCUNE: Filiere = {
    nom: "",
    ...velours("", "#6b6360"),
    embleme: { nom: "", pieces: [] },
    cycles: [],
    diplomes: {},
    duree: 0,
};

/** Filière d'une suite d'études ; DU et MEEF 2nd degré prennent le ruban de leur filière de rattachement. */
export function filiereDe(cle: string, rattachement = ""): Filiere {
    const filiere = FILIERES[cle] ?? AUCUNE;
    if (!filiere.rattache) return filiere;
    const { matiere, couleurs, teinte } = FILIERES[RATTACHEMENTS.includes(rattachement) ? rattachement : "sciences"];
    return { ...filiere, matiere, couleurs, teinte };
}

/** L'emblème est fait de lettres : IUT, BTS, régiment… */
export const estEnLettres = ({ regiment, embleme }: Filiere) =>
    !!regiment || (embleme.pieces.length > 0 && embleme.pieces.every((piece) => piece.startsWith("L_")));

/** « satin jaune », « velours vert »… */
export const nomTissu = ({ matiere, teinte }: Tissu) => `${matiere} ${teinte}`;
