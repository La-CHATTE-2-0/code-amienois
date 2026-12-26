import { bourreauDe, GRELOTS, ORDRES } from "./croixFaluche";
import { BACS } from "./circulaireFaluche";
import { estEnLettres, FILIERES } from "./filieres";
import { INSIGNES } from "./insignesVelours";
import {
    associationVierge,
    type AssociationChoisie,
    autresEtudesVierges,
    type Reponses,
    reponsesVierges,
    type SignesAnnee,
    villeVierge,
} from "./reponsesFaluche";
import { ATTACHES, FERMETURES } from "./secuFaluche";
import { PROVINCES, VILLES } from "./villesFaluche";

interface EtudesPossibles {
    /** Bacs qui y mènent : clés de BACS, ou initiales d'un bac technologique. */
    bacs: string[];
    /** Associations de la filière à Amiens. */
    assos?: string[];
    /** S'étudie aussi à Saint-Quentin. */
    saintQuentin?: boolean;
}

/** Filières des exemples : on y entre après le bac, à Amiens. */
const ETUDES: Record<string, EtudesPossibles> = {
    medecine: { bacs: ["S-SVT", "S"], assos: ["CMA"] },
    pharmacie: { bacs: ["S-SVT", "S"], assos: ["AEPA"] },
    sageFemme: { bacs: ["S-SVT"], assos: ["AESFA"] },
    kine: { bacs: ["S-SVT", "S"] },
    infirmier: { bacs: ["S-SVT", "ES", "ST2S"], assos: ["CéIA"], saintQuentin: true },
    paramedical: { bacs: ["S-SVT", "ST2S"] },
    social: { bacs: ["ES", "ST2S"] },
    sciences: { bacs: ["S", "S-SVT"], assos: ["AESA"] },
    staps: { bacs: ["S", "ES"], assos: ["ASA / ADESA"] },
    ingenieur: { bacs: ["S", "STI2D"], saintQuentin: true },
    iut: { bacs: ["S", "ES", "STMG"], assos: ["InfoContact"] },
    iutGmp: { bacs: ["S", "STI2D"], assos: ["AEMIA"], saintQuentin: true },
    bts: { bacs: ["ES", "STMG"], saintQuentin: true },
    taupe: { bacs: ["S"] },
    khagne: { bacs: ["L", "ES"], saintQuentin: true },
    prepaCommerce: { bacs: ["ES", "S"] },
    droit: { bacs: ["ES", "L"], assos: ["BED"] },
    economie: { bacs: ["ES", "S"] },
    commerce: { bacs: ["ES", "S"] },
    histoire: { bacs: ["L", "ES"], assos: ["Histoire De"] },
    geographie: { bacs: ["ES", "L"] },
    lettres: { bacs: ["L"] },
    philosophie: { bacs: ["L"] },
    psychologie: { bacs: ["S-SVT", "ES", "L"] },
    sociologie: { bacs: ["ES", "L"] },
    sciencesEducation: { bacs: ["ES", "L"] },
    arts: { bacs: ["L"], assos: ["ALEA / CEA"] },
    artsSpectacle: { bacs: ["L"] },
    musicologie: { bacs: ["L"] },
};
const ASSOS_VILLE = ["CHATTE 2.0", "FAEP"];
const EN_ALTERNANCE = ["bts", "commerce", "ingenieur", "iut", "iutGmp"];
const AUSSI_PRIVEES = ["bts", "commerce", "ingenieur"];
/** Filières qui mènent au CAPES et à l'agrégation. */
const ENSEIGNEES = ["economie", "geographie", "histoire", "lettres", "musicologie", "philosophie", "sciences"];
/** Études faites en plus, avant ou après celles du baptême. */
const COMPLEMENTS = ["droit", "histoire", "lettres", "philosophie", "psychologie", "sciencesEducation", "sociologie"];
const AUTRES_VILLES = ["Lille", "Nancy", "Nantes", "Paris", "Reims", "Rennes", "Rouen"];
/** Ce qui ne sort que de temps en temps : trois au plus par exemple. */
const RARETES = [
    ...["sabbatique", "equivalence", "las", "double", "suite", "ville", "perte", "quille"],
    ...["grelot", "ancienRole", "bacInternational", "brevet", "partenaire", "famille"],
];
const AVEC_CONSEIL_UFR = ["droit", "medecine", "pharmacie", "sciences", "staps"];

/** Dernière année possible : au-delà, internat ou métier différent. */
const DERNIERE: Record<string, number> = { infirmier: 3, paramedical: 3, pharmacie: 6 };
const DERNIERE_MAX = 8;
/** Peu d'exemples vont plus loin. */
const DERNIERE_COURANTE = 5;
/** Diplômes qu'on ne demande pas quand on va plus loin, puis ceux qui ne finissent pas les études. */
const DIPLOME_RARE = /^(Bachelor|Diplôme en 4 ans|Maîtrise)/;
const DIPLOME_DE_PASSAGE = /^DF/;
/** Les bacs technologiques ont pris leurs noms actuels. */
const PREMIER_BAC = 2014;

const DEVISES = ["Alea jacta est", "Bibo ergo sum", "Carpe diem", "In vino veritas", "Per aspera ad astra"];
const SURNOMS = [
    "Biscotte",
    "Confetti",
    "Gribouille",
    "La Boussole",
    "Le Druide",
    "Le Vicomte",
    "Moustache",
    "Tournesol",
];
const GOUTS =
    "ancre aigle chope chouette cochonBleu cocotte cornue ecureuil epi epiFaucille fer foudre fourchette lacet lyre lysScout marteaux masques nounours palette plume raisin raisinEnvers raquette ballon skis sphinx voilier";
const DECERNES =
    "bacchus bacchusEnvers bordeaux champagne cleSol coq cor cordonBleu epingle homard limeNoire lyreMort pachyderme parapluieEnvers parapluieFerme parapluieOuvert poule singe sou volant";
const BREVETS = "capAigle capLyre capPalette capPlume capVoilier";
const DU_PARTENAIRE = "epee orchidee fleche lime escargot rose vigne";
const DE_FAMILLE = "cupidon pendu fraise taureauFille taureauGarcon";
const INSIGNE_PROVINCE: Record<string, string> = {
    Alsace: "cigogne",
    Bourgogne: "tasteVin",
    Bretagne: "hermine",
    Limousin: "houe",
    Lorraine: "chardon",
    Lyonnais: "lionDresse",
    Normandie: "lionPassant",
    Provence: "cigale",
};

/**
 * Faluche au hasard, avec une histoire qui se tient : bac, études, couture, associations et croix dans l'ordre.
 * Le baptême est toujours à Amiens ou à Saint-Quentin, les villes du code amiénois.
 * sauf : filière affichée, pour changer de couleur d'un exemple à l'autre.
 */
export function exempleAuHasard(sauf = "", alea = Math.random, aujourdhui = new Date()): Reponses {
    const chance = (p: number) => alea() < p;
    const entre = (min: number, max: number) => min + Math.floor(alea() * (max - min + 1));
    const tirer = <T>(liste: readonly T[]) => liste[entre(0, liste.length - 1)];
    const plusieurs = <T>(liste: readonly T[], nombre: number) => {
        const reste = [...liste];
        return Array.from(
            { length: Math.min(nombre, reste.length) },
            () => reste.splice(entre(0, reste.length - 1), 1)[0],
        );
    };

    const raretes = new Set(plusieurs(RARETES, entre(0, 3)));
    const aAmiens = chance(0.75);
    // La couleur d'abord : les filières en satin jaune sont bien plus nombreuses que les autres
    const teinte = (cle: string) => FILIERES[cle]?.teinte;
    const possibles = Object.keys(ETUDES).filter(
        (cle) => teinte(cle) !== teinte(sauf) && (aAmiens || ETUDES[cle].saintQuentin),
    );
    const couleur = tirer([...new Set(possibles.map(teinte))]);
    const filiere = tirer(possibles.filter((cle) => teinte(cle) === couleur));
    const { bacs, assos = [] } = ETUDES[filiere];
    const { concours: enSante = false, cycles, diplomes, duree } = FILIERES[filiere];

    // Études : en cours, ou finies avec un diplôme
    const longues = !!FILIERES[filiere].sante || chance(0.15);
    const max = Math.min(duree, DERNIERE[filiere] ?? (longues ? DERNIERE_MAX : DERNIERE_COURANTE));
    const debut = enSante ? 2 : 1;
    const obtenus = Object.keys(diplomes)
        .map(Number)
        .filter((annee) => annee <= max && !DIPLOME_RARE.test(diplomes[annee]));
    const finales = obtenus.filter(
        (annee) => !DIPLOME_DE_PASSAGE.test(diplomes[annee]) && (annee === max || cycles.some(({ a }) => a === annee)),
    );
    // Après une licence, un master dans une autre filière
    const suite = raretes.has("suite") && cycles[1]?.sigle === "M" && cycles[1].de === 4 ? entre(1, 2) : 0;
    const finies = !suite && finales.length > 0 && chance(0.25);
    const annee = suite ? 3 : finies ? tirer(finales) : entre(debut, max);
    // En prépa, seule la seconde année se refait, une fois
    const prepa = cycles[0].nom === "Prépa";
    const finDePrepa = prepa && annee === 2 && chance(0.4);
    const premiereRefaite = prepa ? 2 : debut;
    const fois: Reponses["fois"] =
        annee >= premiereRefaite && chance(0.3)
            ? { [entre(premiereRefaite, annee)]: !prepa && chance(0.1) ? 3 : 2 }
            : {};
    const refaites = Object.values(fois).reduce((total, n) => total + n - 1, 0);

    // Un signe au plus, sur une année réussie du premier coup
    const signes: Reponses["signes"] = {};
    const noter = (rang: number, signe: SignesAnnee) => (signes[rang] = { ...signes[rang], ...signe });
    const reussie = entre(debut, annee);
    if (reussie < annee && !fois[reussie]) {
        const possibles: SignesAnnee[] = [{ major: true }, { rattrapage: true }];
        if (EN_ALTERNANCE.includes(filiere)) possibles.push({ alternance: true });
        if (cycles[0].sigle && reussie > 2) {
            possibles.push({ etranger: tirer(["Allemagne", "Belgique", "Espagne", "Irlande", "Italie"]) });
        }
        if (raretes.has("quille")) noter(reussie, { quille: true });
        else if (chance(0.4)) noter(reussie, tirer(possibles));
    }
    // Une année validée par équivalence n'est pas vécue, une année sabbatique s'ajoute
    const parEquivalence =
        raretes.has("equivalence") && !enSante && !prepa && annee > 1 && !fois[1] && !signes[1] ? 1 : 0;
    if (parEquivalence) {
        const seconde = annee > 2 && !fois[2] && !signes[2] && chance(0.5);
        noter(1, seconde ? { equivalences: 1, niveau: 2 } : { equivalence: true });
    }
    const sabbatiques = raretes.has("sabbatique") && annee > debut ? entre(1, 2) : 0;
    if (sabbatiques) noter(entre(debut, annee - 1), { sabbatique: sabbatiques });
    const prive = AUSSI_PRIVEES.includes(filiere) && chance(0.4);
    if (AUSSI_PRIVEES.includes(filiere) && annee > 1 && chance(0.25)) noter(entre(2, annee), { prive: !prive });

    // Calendrier, en années de rentrée
    const rentree = aujourdhui.getFullYear() - (aujourdhui.getMonth() < 8 ? 1 : 0);
    const reorientation = !enSante && (raretes.has("ville") || chance(0.15)) ? 1 : 0;
    const vecues = reorientation + annee + refaites + sabbatiques - parEquivalence + suite;
    const derniere =
        finies || finDePrepa
            ? entre(Math.min(rentree - 1, Math.max(rentree - 4, PREMIER_BAC + vecues - 1)), rentree - 1)
            : rentree;
    const bacAnnee = derniere - vecues + 1;
    const arrivee = bacAnnee + reorientation + debut - 1;
    /** Dernière année dans la filière du baptême. */
    const depart = derniere - suite;
    const bapteme = entre(arrivee, depart);
    const anciennete = derniere - bapteme;
    if (raretes.has("perte") && depart > bapteme) noter(annee, { perte: true });

    const serie = tirer(bacs);
    const general = !!BACS[serie];
    const bac = !general ? "autre" : bacAnnee > 2020 ? "G" : serie;

    const specialite = filiere === "sciences" ? tirer(annee > 2 ? ["B", "I", "MG", "SVT"] : ["B", "I", "SVT"]) : "";
    const parcours: Reponses["parcours"] = [];
    if (reorientation) {
        const scientifique = serie.startsWith("S") && general;
        const quittee = scientifique
            ? "prepaSante"
            : tirer(["droit", "lettres", "psychologie"].filter((x) => x !== filiere));
        parcours.push({ ...autresEtudesVierges(), filiere: quittee, annee: 1, fin: "abandon" });
    }
    const autre = tirer(COMPLEMENTS.filter((x) => x !== filiere));
    // La LAS date de la rentrée 2020
    const las = enSante && raretes.has("las") && bacAnnee >= 2020;
    if (las) parcours.push({ ...autresEtudesVierges(), filiere: tirer([autre, "sciences"]), annee: 1, las: [1] });
    if (suite) parcours.push({ ...autresEtudesVierges(), quand: "apres", filiere: autre, entree: 1, annee: 3 + suite });
    else if (raretes.has("double") && !enSante && annee > 1) {
        parcours.push({
            ...autresEtudesVierges(),
            quand: "double",
            filiere: autre,
            annee: entre(1, Math.min(3, annee)),
        });
    }
    const villes: Reponses["villes"] = [];
    if (raretes.has("ville") && reorientation) {
        villes.push({ ...villeVierge(), nom: tirer(AUTRES_VILLES), quand: "avant", annee: arrivee });
    } else if (suite && chance(0.5)) {
        villes.push({ ...villeVierge(), nom: tirer(AUTRES_VILLES), quand: "apres", annee: depart + 1 });
    }

    // Les associations sont celles d'Amiens
    const choisies: AssociationChoisie[] = [];
    if (aAmiens) {
        const miage = specialite === "MG";
        const siennes = miage ? ["MIAGE PLUS"] : assos;
        // La MIAGE commence en troisième année
        const premierePossible = miage ? Math.max(arrivee, depart - annee + 3) : arrivee;
        for (const nom of [...(chance(0.8) ? siennes : []), ...(chance(0.25) ? [tirer(ASSOS_VILLE)] : [])]) {
            const premiere = entre(premierePossible, depart);
            const ancien = premiere < depart;
            const poste =
                ancien && chance(0.6) ? tirer(["bureau", "secretaire", "tresorier", "president", "vpg"]) : "membre";
            const fin = ancien ? entre(premiere + 1, Math.min(premiere + 3, depart)) : premiere;
            choisies.push({ ...associationVierge(), nom, role: poste, de: premiere, a: fin });
        }
    }

    let role = "";
    let retraite: Reponses["retraite"] = "";
    if (anciennete >= 3 && chance(0.4)) retraite = tirer(["gm", "gc"] as const);
    if (!finies && !finDePrepa && !suite && anciennete >= (retraite ? 4 : 2) && chance(0.5)) {
        const croix = { "": ["gm", "gc"], gc: ["gm"], gm: [] }[retraite];
        const amienois = aAmiens ? ["bourreau", "eveque"] : [];
        const roles = [...croix, ...amienois];
        if (roles.length) role = tirer(roles);
    }
    const ancienRole = aAmiens && anciennete >= 3 && raretes.has("ancienRole") ? tirer(["bourreau", "eveque"]) : "";

    const natales = Object.keys(VILLES).filter((nom) => PROVINCES[VILLES[nom].province]);
    const picardes = natales.filter((nom) => VILLES[nom].province === "Picardie");
    const villeNaissance = tirer(chance(0.6) ? picardes : natales);
    const regional = villeNaissance === "Sedan" ? "sanglier" : INSIGNE_PROVINCE[VILLES[villeNaissance].province];

    const cousue = chance(aAmiens ? 0.85 : 0.7);
    // Cousue l'année du bac, elle l'est forcément en tant que bizut
    const cousueBizut = cousue && (bapteme === bacAnnee || (bapteme === arrivee && chance(0.4)));
    const integre = role || retraite || ancienRole || cousueBizut || chance(0.85) ? "oui" : "non";
    const enFamille = raretes.has("famille");
    const guerre = anciennete > 0 && chance(0.2);

    const un = (cles: string) => tirer(cles.split(" "));
    const tires = [
        ...(raretes.has("brevet") ? [un(BREVETS)] : []),
        ...(enSante && anciennete > 1 && chance(0.1) ? ["squeletteCirc"] : []),
        ...plusieurs(GOUTS.split(" "), entre(1, 4)),
        ...(anciennete > 0 ? plusieurs(DECERNES.split(" "), entre(0, 3)) : []),
        ...(anciennete > 0 && raretes.has("partenaire") ? [un(DU_PARTENAIRE)] : []),
        ...(enFamille ? [un(DE_FAMILLE)] : []),
        ...(choisies.length && chance(0.2) ? [tirer(["abeilleAsso", "chauveSouris"])] : []),
        ...(filiere === "staps" && chance(0.3) ? ["anneaux"] : []),
        ...(anciennete > 2 && chance(0.2) ? ["mammouth"] : []),
        ...(regional && chance(0.6) ? [regional] : []),
    ];
    // Un seul insigne par famille
    const familles = tires.map((cle) => INSIGNES[cle].famille ?? cle);
    const insignes = tires.filter((_, i) => familles.indexOf(familles[i]) === i);
    const nombres: Reponses["nombres"] = {};
    for (const cle of [...insignes.filter((x) => INSIGNES[x].pluriel), ...(guerre ? ["hache"] : [])]) {
        if (chance(0.3)) nombres[cle] = entre(2, 3);
    }

    const mandats = ["crous", "universite", "discipline", ...(annee > 2 ? ["cnous"] : [])];
    if (AVEC_CONSEIL_UFR.includes(filiere)) mandats.push("ufr", "vpUfr");
    const grelot = anciennete > 0 && raretes.has("grelot") ? tirer(Object.keys(GRELOTS)) : "";
    const reussiteProf = finies && annee === 5 && ENSEIGNEES.includes(filiere);

    return {
        ...reponsesVierges(),
        filiere,
        lettres: estEnLettres(FILIERES[filiere]) && chance(0.3) ? "petites" : "",
        annee,
        fois,
        signes,
        concours: enSante && !las,
        specialite,
        parcours,
        diplomes: obtenus.filter((x) => x < annee || ((finies || suite) && x === annee)),
        prive,
        fin: finDePrepa ? "cycle" : "",
        capes: reussiteProf && chance(0.35),
        agregation: reussiteProf && chance(0.15),
        parfait: finies && !parcours.length && !refaites && !signes[reussie]?.rattrapage && chance(0.5),
        surnom: chance(0.5) ? tirer(SURNOMS) : "",
        initiales: tirer([..."ACEJLMNR"]) + tirer([..."BDFGLMPV"]),
        bac,
        bacInitiales: general ? "" : serie,
        bacAnnee,
        bacPlus: general && raretes.has("bacInternational") ? "I" : "",
        villeEtude: aAmiens ? "Amiens" : "Saint-Quentin",
        villeNaissance,
        villes,
        assos: choisies,
        elus: annee > 1 && chance(0.12) ? plusieurs(mandats, chance(0.2) ? 2 : 1) : [],
        devise: chance(0.35) ? tirer(DEVISES) : "",
        role,
        croixRuban: aAmiens ? "" : "ville",
        retraite,
        retraiteRuban: aAmiens ? "" : "ville",
        retraiteGC: retraite === "gm" && chance(0.5),
        bourreauRetraite: ancienRole === "bourreau" ? bourreauDe(filiere) : "",
        evequeRetraite: ancienRole === "eveque",
        anatomie: tirer(["", "oppose", "meme", "deux"] as const),
        couple: enFamille ? "couple" : tirer(["", "celibataire", "couple"] as const),
        integre,
        integrateur: integre === "oui" && anciennete > 0 && chance(0.6),
        cousue,
        cousueAnnee: cousue ? bapteme : "",
        cousueNombre: cousueBizut || chance(0.7) ? 1 : entre(2, 4),
        cousueBizut,
        guerre,
        insignes,
        nombres,
        grelot,
        grelotFiliere: grelot ? tirer(Object.keys(ETUDES).filter((cle) => cle !== filiere)) : "",
        ordres: anciennete > 0 && chance(0.15) ? [tirer(Object.keys(ORDRES))] : [],
        secu: tirer(Object.keys(ATTACHES)),
        secuFermeture: tirer(Object.keys(FERMETURES)),
    };
}
