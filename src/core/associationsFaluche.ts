import { COULEURS as C, type Metal } from "./couleursFaluche";

export interface Association {
    filiere: string;
    /** Description du ruban, telle qu'à la page « Rubans des associations ». */
    texte: string;
    /** « bande » : bande centrale d'une autre couleur. */
    motif: "uni" | "bande" | "torsade" | "tresse";
    couleurs: string[];
    /** Couleur de l'autre bord, quand les deux bords sont différents. */
    seconde?: string;
    /** Bande centrale en satin. */
    satin?: boolean;
    /** Torsade en sens inverse. */
    inverse?: boolean;
    /** Ruban plus fin que les autres. */
    fin?: boolean;
}

export const ASSOS: Record<string, Association> = {
    AEPA: { filiere: "Pharmacie", texte: "velours vert foncé", motif: "uni", couleurs: [C.vertFonce] },
    ASHPA: {
        filiere: "Pharmacie",
        texte: "fine tresse de velours noir, blanc et vert foncé",
        motif: "tresse",
        couleurs: [C.noir, C.blanc, C.vertFonce],
        fin: true,
    },
    "ALEA / CEA": {
        filiere: "Arts",
        texte: "velours bleu foncé torsadé de velours jaune, en sens inverse",
        motif: "torsade",
        couleurs: [C.jaune, C.bleuFonce],
        inverse: true,
    },
    "ASA / ADESA": {
        filiere: "STAPS",
        texte: "velours blanc torsadé de velours rouge",
        motif: "torsade",
        couleurs: [C.rouge, C.blanc],
    },
    "Bacchanales de Socrate": { filiere: "Sage-femme", texte: "velours blanc", motif: "uni", couleurs: [C.blanc] },
    "Biomecitec PVIA": {
        filiere: "Sciences",
        texte: "velours vert foncé et blanc, bande centrale de satin violet",
        motif: "bande",
        couleurs: [C.vertFonce, C.violet],
        seconde: C.blanc,
        satin: true,
    },
    "Histoire De": {
        filiere: "Histoire",
        texte: "velours jaune torsadé de velours rouge",
        motif: "torsade",
        couleurs: [C.rouge, C.jaune],
    },
    AADEIS: {
        filiere: "Sciences",
        texte: "velours rouge torsadé de velours violet",
        motif: "torsade",
        couleurs: [C.violet, C.rouge],
    },
    AEMIA: {
        filiere: "IUT GMP",
        texte: "velours jaune, bande centrale de velours vert",
        motif: "bande",
        couleurs: [C.jaune, C.vert],
    },
    AESA: {
        filiere: "Sciences",
        texte: "velours violet, bande centrale de satin violet",
        motif: "bande",
        couleurs: [C.violet, C.violetClair],
        satin: true,
    },
    AESFA: { filiere: "Sage-femme", texte: "velours fuchsia", motif: "uni", couleurs: [C.fuchsia] },
    BED: { filiere: "Droit", texte: "velours rouge", motif: "uni", couleurs: [C.rouge] },
    CéIA: {
        filiere: "Infirmier",
        texte: "velours rose clair torsadé de velours bleu foncé",
        motif: "torsade",
        couleurs: [C.bleuFonce, C.roseClair],
    },
    "CHATTE 2.0": {
        filiere: "Asso de ville",
        texte: "velours bleu foncé torsadé de velours rouge",
        motif: "torsade",
        couleurs: [C.rouge, C.bleuFonce],
    },
    CMA: { filiere: "Médecine", texte: "velours rouge", motif: "uni", couleurs: [C.rouge] },
    FAEP: {
        filiere: "Asso de ville",
        texte: "velours blanc torsadé de velours vert foncé",
        motif: "torsade",
        couleurs: [C.vertFonce, C.blanc],
    },
    InfoContact: {
        filiere: "IUT Info",
        texte: "velours blanc, bande centrale de velours noir",
        motif: "bande",
        couleurs: [C.blanc, C.noir],
    },
    "MIAGE PLUS": {
        filiere: "Sciences",
        texte: "velours violet, bande centrale de satin orange",
        motif: "bande",
        couleurs: [C.violet, C.orange],
        satin: true,
    },
};

/** Au-delà, les rubans deviendraient trop fins entre les deux rubans de villes. */
export const ASSOS_MAX = 5;
/** Années passées dans une association montrées sur son ruban. */
export const ANNEES_ASSO = 6;

export const ROLES_ASSO: Record<string, string> = {
    "": "Sans rôle",
    membre: "Membre actif ou chargé de mission",
    bureau: "Vice-président (bureau)",
    president: "Président",
    vpg: "Vice-président général",
    secretaire: "Secrétaire",
    tresorier: "Trésorier",
};

/** Broches de l'article 10 ; les autres rôles portent une étoile. */
export const BROCHES: Record<string, string> = {
    president: "Broche_president",
    vpg: "Broche_vpg",
    secretaire: "Broche_secretaire",
    tresorier: "Broche_tresorier",
};

export interface Mandat {
    nom: string;
    insigne: string;
    piece: string;
    metal: Metal;
    /** Couleur du ruban cousu sous l'insigne. */
    fond?: string;
}

/** Mandats du ruban jaune d'élu étudiant (article 10). */
export const ELUS: Record<string, Mandat> = {
    crous: { nom: "Élu au CROUS", insigne: "Tortue argentée", piece: "Tortue", metal: "argent" },
    cnous: { nom: "Élu au CNOUS", insigne: "Tortue dorée", piece: "Tortue", metal: "or" },
    universite: { nom: "Élu au conseil d'université", insigne: "Grenouille dorée", piece: "Grenouille", metal: "or" },
    ufr: { nom: "Élu au conseil d'UFR", insigne: "Grenouille argentée", piece: "Grenouille", metal: "argent" },
    vpUniversite: { nom: "VP étudiant d'université", insigne: "Étoile dorée", piece: "Etoile", metal: "or" },
    vpUfr: { nom: "VP étudiant d'UFR ou de CA d'IUT", insigne: "Étoile argentée", piece: "Etoile", metal: "argent" },
    mutualiste: {
        nom: "Délégué mutualiste",
        insigne: "Étoile dorée sur ruban bleu",
        piece: "Etoile",
        metal: "or",
        fond: C.bleuMoivre,
    },
    discipline: { nom: "Élu au conseil disciplinaire", insigne: "Glaive et balance", piece: "Balance", metal: "or" },
};
