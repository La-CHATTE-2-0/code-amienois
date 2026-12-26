import { bourreauDe, croixDe, ORDRES } from "./croixFaluche";
import { BACS } from "./circulaireFaluche";
import { estEnLettres, FILIERES } from "./filieres";
import {
    associationVierge,
    type AssociationChoisie,
    autresEtudesVierges,
    type Reponses,
    reponsesVierges,
    type SignesAnnee,
} from "./reponsesFaluche";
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
    "ancre aigle chope chouette fer foudre fourchette raisin lyre marteaux masques nounours palette plume raquette ballon skis voilier";
const DECERNES = "bacchus coq volant cleSol homard";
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

    const aAmiens = chance(0.75);
    // La couleur d'abord : les filières en satin jaune sont bien plus nombreuses que les autres
    const teinte = (cle: string) => FILIERES[cle]?.teinte;
    const possibles = Object.keys(ETUDES).filter(
        (cle) => teinte(cle) !== teinte(sauf) && (aAmiens || ETUDES[cle].saintQuentin),
    );
    const couleur = tirer([...new Set(possibles.map(teinte))]);
    const filiere = tirer(possibles.filter((cle) => teinte(cle) === couleur));
    const { bacs, assos = [] } = ETUDES[filiere];
    const { concours = false, cycles, diplomes, duree } = FILIERES[filiere];

    // Études : en cours, ou finies avec un diplôme
    const longues = !!FILIERES[filiere].sante || chance(0.15);
    const max = Math.min(duree, DERNIERE[filiere] ?? (longues ? DERNIERE_MAX : DERNIERE_COURANTE));
    const debut = concours ? 2 : 1;
    const obtenus = Object.keys(diplomes)
        .map(Number)
        .filter((annee) => annee <= max && !DIPLOME_RARE.test(diplomes[annee]));
    const finales = obtenus.filter(
        (annee) => !DIPLOME_DE_PASSAGE.test(diplomes[annee]) && (annee === max || cycles.some(({ a }) => a === annee)),
    );
    const finies = finales.length > 0 && chance(0.25);
    const annee = finies ? tirer(finales) : entre(debut, max);
    // En prépa, seule la seconde année se refait, une fois
    const prepa = cycles[0].nom === "Prépa";
    const premiereRefaite = prepa ? 2 : debut;
    const fois: Reponses["fois"] =
        annee >= premiereRefaite && chance(0.3)
            ? { [entre(premiereRefaite, annee)]: !prepa && chance(0.1) ? 3 : 2 }
            : {};
    const refaites = Object.values(fois).reduce((total, n) => total + n - 1, 0);

    // Calendrier, en années de rentrée
    const rentree = aujourdhui.getFullYear() - (aujourdhui.getMonth() < 8 ? 1 : 0);
    const reorientation = !concours && chance(0.15) ? 1 : 0;
    const vecues = reorientation + annee + refaites;
    const derniere = finies
        ? entre(Math.min(rentree - 1, Math.max(rentree - 4, PREMIER_BAC + vecues - 1)), rentree - 1)
        : rentree;
    const bacAnnee = derniere - vecues + 1;
    const bapteme = entre(bacAnnee + reorientation + debut - 1, derniere);
    const anciennete = derniere - bapteme;

    const serie = tirer(bacs);
    const general = !!BACS[serie];
    const bac = !general ? "autre" : bacAnnee > 2020 ? "G" : serie;

    // Un signe au plus, sur une année réussie du premier coup
    const signes: Reponses["signes"] = {};
    const reussie = entre(debut, annee);
    if (reussie < annee && !fois[reussie] && chance(0.4)) {
        const possibles: SignesAnnee[] = [{ major: true }, { rattrapage: true }];
        if (EN_ALTERNANCE.includes(filiere)) possibles.push({ alternance: true });
        if (cycles[0].sigle && reussie > 2) {
            possibles.push({ etranger: tirer(["Allemagne", "Belgique", "Espagne", "Irlande", "Italie"]) });
        }
        signes[reussie] = tirer(possibles);
    }

    const specialite = filiere === "sciences" ? tirer(annee > 2 ? ["B", "I", "MG", "SVT"] : ["B", "I", "SVT"]) : "";
    const parcours: Reponses["parcours"] = [];
    if (reorientation) {
        const scientifique = serie.startsWith("S") && general;
        const quittee = scientifique
            ? "prepaSante"
            : tirer(["droit", "lettres", "psychologie"].filter((x) => x !== filiere));
        parcours.push({ ...autresEtudesVierges(), filiere: quittee, annee: 1, fin: "abandon" });
    }

    // Les associations sont celles d'Amiens
    const choisies: AssociationChoisie[] = [];
    if (aAmiens) {
        const miage = specialite === "MG";
        const siennes = miage ? ["MIAGE PLUS"] : assos;
        // La MIAGE commence en troisième année
        const arrivee = derniere - annee + (miage ? 3 : debut);
        for (const nom of [...(chance(0.8) ? siennes : []), ...(chance(0.25) ? [tirer(ASSOS_VILLE)] : [])]) {
            const premiere = entre(arrivee, derniere);
            const ancien = premiere < derniere;
            const poste = chance(0.4)
                ? ""
                : tirer(ancien ? ["membre", "secretaire", "tresorier", "president"] : ["membre"]);
            const fin = ancien ? entre(premiere + 1, Math.min(premiere + 3, derniere)) : premiere;
            choisies.push({ ...associationVierge(), nom, role: poste, ...(poste ? { de: premiere, a: fin } : {}) });
        }
    }

    let role = "";
    let retraite: Reponses["retraite"] = "";
    // À Saint-Quentin, la croix est celle de la ville
    const croixPossible = !aAmiens || !!croixDe(filiere);
    if (croixPossible && anciennete >= 3 && chance(0.4)) retraite = tirer(["gm", "gc"] as const);
    if (!finies && anciennete >= (retraite ? 4 : 2) && chance(0.5)) {
        const croix = croixPossible ? { "": ["gm", "gc"], gc: ["gm"], gm: [] }[retraite] : [];
        const amienois = aAmiens ? [...(bourreauDe(filiere) ? ["bourreau"] : []), "eveque"] : [];
        const roles = [...croix, ...amienois];
        if (roles.length) role = tirer(roles);
    }

    const villes = Object.keys(VILLES).filter((nom) => PROVINCES[VILLES[nom].province]);
    const picardes = villes.filter((nom) => VILLES[nom].province === "Picardie");
    const villeNaissance = tirer(chance(0.6) ? picardes : villes);
    const regional = INSIGNE_PROVINCE[VILLES[villeNaissance].province];

    const cousue = chance(0.7);
    const cousueBizut = cousue && bapteme === bacAnnee + reorientation + debut - 1 && chance(0.4);
    const integre = role || retraite || cousueBizut || chance(0.85) ? "oui" : "non";

    return {
        ...reponsesVierges(),
        filiere,
        lettres: estEnLettres(FILIERES[filiere]) && chance(0.3) ? "petites" : "",
        annee,
        fois,
        signes,
        concours,
        specialite,
        parcours,
        diplomes: obtenus.filter((x) => x < annee || (finies && x === annee)),
        prive: ["commerce", "ingenieur"].includes(filiere) && chance(0.4),
        parfait: finies && !reorientation && !refaites && !signes[reussie]?.rattrapage && chance(0.5),
        surnom: chance(0.5) ? tirer(SURNOMS) : "",
        initiales: tirer([..."ACEJLMNR"]) + tirer([..."BDFGLMPV"]),
        bac,
        bacInitiales: general ? "" : serie,
        bacAnnee,
        villeEtude: aAmiens ? "Amiens" : "Saint-Quentin",
        villeNaissance,
        assos: choisies,
        elus:
            annee > 1 && chance(0.12) ? [tirer(AVEC_CONSEIL_UFR.includes(filiere) ? ["crous", "ufr"] : ["crous"])] : [],
        devise: chance(0.35) ? tirer(DEVISES) : "",
        role,
        croixRuban: aAmiens ? "" : "ville",
        retraite,
        retraiteRuban: aAmiens ? "" : "ville",
        retraiteGC: retraite === "gm" && chance(0.5),
        anatomie: tirer(["", "oppose", "meme", "deux"] as const),
        couple: tirer(["", "celibataire", "couple"] as const),
        integre,
        integrateur: integre === "oui" && anciennete > 0 && chance(0.6),
        cousue,
        cousueAnnee: cousue ? bapteme : "",
        cousueNombre: cousueBizut || chance(0.7) ? 1 : entre(2, 4),
        cousueBizut,
        guerre: anciennete > 0 && chance(0.2),
        insignes: [
            ...plusieurs(GOUTS.split(" "), entre(1, 4)),
            ...(anciennete > 0 ? plusieurs(DECERNES.split(" "), entre(0, 2)) : []),
            ...(anciennete > 2 && chance(0.2) ? ["mammouth"] : []),
            ...(regional && chance(0.6) ? [regional] : []),
        ],
        ordres: anciennete > 0 && chance(0.15) ? [tirer(Object.keys(ORDRES))] : [],
    };
}
