/** Une année au-delà de la durée habituelle reste possible : personne n'est bloqué. */
export const ANNEES_MAX = 15;
/** Années sabbatiques ou d'équivalence à la suite. */
export const SUITE_MAX = 10;

export interface Cycle {
    nom: string;
    /** « L », « M » ou « D », pour écrire L1, M2… */
    sigle?: string;
    /** Première et dernière année du cycle. */
    de: number;
    a: number;
    /** Un nouveau cycle compte comme une nouvelle filière : son emblème est remis avant ses étoiles. */
    insigne: boolean;
}

export interface Cursus {
    cycles: Cycle[];
    /** Année après laquelle un diplôme est obtenu, et son nom. */
    diplomes: Record<number, string>;
    duree: number;
}

type Etape = [nom: string, annees: number, sigle?: string];
interface Etudes {
    etapes: Etape[];
    diplomes: Record<number, string>;
}

const licence: Etape = ["Licence", 3, "L"];
const master: Etape = ["Master", 2, "M"];
const doctorat: Etape = ["Doctorat", 3, "D"];

const etudes = (etapes: Etape[], diplomes: Record<number, string> = {}): Etudes => ({ etapes, diplomes });
const prepa = etudes([["Prépa", 2]]);
const but = etudes([["BUT", 3]], { 2: "DUT", 3: "BUT ou licence professionnelle" });
const meef = etudes([master], { 1: "Maîtrise", 2: "Master MEEF" });
const thanatopracteur = etudes([["Formation", 2]], { 2: "Diplôme national de thanatopracteur" });
const licenceMasterDoctorat = etudes([licence, master, doctorat], {
    3: "Licence",
    4: "Maîtrise",
    5: "Master",
    8: "Doctorat",
});

/** Durée des études et diplômes, relevés auprès de l'Onisep, des ministères et des universités. */
export const CURSUS: Record<string, Etudes> = {
    prepaSante: etudes([["PACES ou PASS", 1]]),
    medecine: etudes(
        [
            ["Externat compris", 6],
            ["Internat", 6],
        ],
        {
            3: "DFGSM",
            6: "DFASM",
            10: "Docteur en médecine (généraliste)",
            11: "Docteur en médecine (spécialiste)",
            12: "Docteur en médecine (spécialiste)",
        },
    ),
    dentaire: etudes(
        [
            ["Cycle court", 6],
            ["Internat", 3],
        ],
        {
            3: "DFGSO",
            5: "DFASO",
            6: "Docteur en chirurgie dentaire",
            8: "Spécialité (internat)",
            9: "Spécialité (internat)",
        },
    ),
    pharmacie: etudes(
        [
            ["Cycle court", 6],
            ["Internat", 4],
        ],
        {
            3: "DFGSP",
            5: "DFASP",
            6: "Docteur en pharmacie",
            9: "Docteur en pharmacie (internat)",
            10: "Docteur en pharmacie (internat)",
        },
    ),
    sageFemme: etudes([["Études", 6]], {
        3: "DFGSMa",
        5: "DFASMa, ou sage-femme avant la réforme",
        6: "Docteur en maïeutique",
    }),
    veterinaire: etudes(
        [
            ["École", 6],
            ["Résidanat", 3],
        ],
        {
            5: "DEFV",
            6: "Docteur vétérinaire",
            9: "Spécialité (résidanat)",
        },
    ),
    osteopathie: etudes([["École", 5]], { 5: "Diplôme d'ostéopathe" }),
    infirmier: etudes(
        [
            ["Études", 3],
            ["Spécialité ou pratique avancée", 2],
        ],
        {
            3: "Diplôme d'État d'infirmier",
            5: "Spécialité ou pratique avancée",
        },
    ),
    kine: etudes([["Études", 5]], { 5: "Diplôme d'État de kinésithérapeute" }),
    paramedical: etudes([["Études", 5]], {
        3: "Diplôme d'État (métiers en 3 ans)",
        5: "Diplôme en 5 ans (orthophonie)",
    }),
    social: etudes([["Études", 3]], { 3: "Diplôme d'État d'assistant de service social" }),
    preparateur: etudes([["DEUST", 2]], { 2: "DEUST ou brevet professionnel" }),
    thanatologie: thanatopracteur,
    thanatologieConcours: thanatopracteur,
    bts: etudes([["BTS", 2]], { 2: "BTS" }),
    iut: but,
    iutGmp: but,
    du: etudes([["DU", 3]], { 1: "DU", 2: "DU", 3: "DU" }),
    khagne: prepa,
    taupe: prepa,
    prepaIngenieur: prepa,
    prepaAgro: prepa,
    prepaCommerce: prepa,
    prepaArts: prepa,
    ingenieur: etudes([["École", 5], doctorat], { 3: "Bachelor", 5: "Ingénieur", 8: "Doctorat" }),
    commerce: etudes([["École", 5]], { 3: "Bachelor", 4: "Diplôme en 4 ans", 5: "Grande école ou master" }),
    architecture: etudes([licence, master, doctorat], {
        3: "DEEA",
        5: "Diplôme d'État d'architecte",
        6: "HMONP",
        8: "Doctorat",
    }),
    meef1: meef,
    meef2: meef,
    notariat: etudes([master, ["DESN", 2]], { 1: "Maîtrise", 2: "Master", 4: "DESN" }),
    oenologie: etudes([["DNO", 2]], { 2: "Diplôme national d'œnologue" }),
    militaire: etudes([["École", 3]], { 3: "Diplôme de l'école" }),
};

/** Cycles et diplômes d'une filière ; sans précision : licence, master, doctorat. */
export function cursusDe(filiere: string, sante: boolean): Cursus {
    const { etapes, diplomes } = CURSUS[filiere] ?? licenceMasterDoctorat;
    let duree = 0;
    const cycles = etapes.map(([nom, annees, sigle], i) => {
        const de = duree + 1;
        duree += annees;
        // Les études de santé forment un seul bloc, avec un seul emblème
        return { nom, sigle, de, a: duree, insigne: i > 0 && !sante };
    });
    return { cycles, diplomes, duree };
}

/** « M1 » pour la 4e année d'un parcours licence, master, doctorat ; vide sinon. */
export function sigleAnnee({ cycles }: Cursus, annee: number): string {
    const cycle = cycles.find(({ de, a }) => annee >= de && annee <= a);
    return cycle?.sigle ? `${cycle.sigle}${annee - cycle.de + 1}` : "";
}
