import { ASSOS, ASSOS_MAX, ELUS, ROLES_ASSO } from "./associationsFaluche";
import { BACS, capitales, FOIS_MAX, lireAnnee, SURNOM_MAX } from "./circulaireFaluche";
import { VILLES_PLUS } from "./compositionFaluche";
import { BOURREAUX, CROIX, GRELOTS, ORDRES, ROLES_ACTIFS } from "./croixFaluche";
import { ANNEES_MAX, SUITE_MAX } from "./cursus";
import { DRAPEAUX } from "./drapeaux";
import { abreger, developper } from "./ecritureCourte";
import { FILIERES, RATTACHEMENTS, SPECIALITES } from "./filieres";
import { EXEMPLAIRES_MAX, INSIGNES } from "./insignesVelours";
import {
    type Annee,
    associationVierge,
    autresEtudesVierges,
    type Etudes,
    type Reponses,
    reponsesVierges,
    type SignesAnnee,
    villeVierge,
} from "./reponsesFaluche";
import { ATTACHES, FERMETURES } from "./secuFaluche";
import { VILLES } from "./villesFaluche";

const FORMAT = "faluche-code-amienois";
/** Début de l'ancre d'un lien qui contient une faluche. */
export const ANCRE_FALUCHE = "#f";
/** À augmenter si une réponse change de nom ou de sens, en convertissant les anciens fichiers. */
const VERSION = 1;
/** En octets : une faluche très remplie en fait moins de 10 000. */
export const TAILLE_MAX = 100_000;
/** Autres études lues dans un fichier, pour ne pas bloquer la page. */
const PARCOURS_MAX = 10;

/** Le message est montré tel quel. */
export class ErreurFichier extends Error {}

export const nomFichier = ({ initiales }: Reponses, extension = "json") =>
    `faluche-${capitales(initiales, 4) || "a-monter"}.${extension}`;

export const ecrireFaluche = (reponses: Reponses) =>
    JSON.stringify({ format: FORMAT, version: VERSION, reponses }, null, 2);

/** Rend la valeur si elle est valable, sinon undefined. « ignorer » signale ce qui est laissé de côté à l'intérieur. */
type Lire<T> = (valeur: unknown, ignorer: () => void) => T | undefined;

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
    typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);

const oui: Lire<boolean> = (valeur) => (typeof valeur === "boolean" ? valeur : undefined);
const texte =
    (max: number): Lire<string> =>
    (valeur) =>
        typeof valeur === "string" ? valeur.slice(0, max) : undefined;
const parmi =
    <T extends string>(...connus: T[]): Lire<T> =>
    (valeur) =>
        connus.find((connu) => connu === valeur);
const cleDe = (connus: object, ...autres: string[]) => parmi("", ...Object.keys(connus), ...autres);
const entier =
    (min: number, max: number): Lire<number> =>
    (valeur) =>
        typeof valeur === "number" && Number.isInteger(valeur) && valeur >= min && valeur <= max ? valeur : undefined;
/** Un champ de nombre donne un nombre ou un texte, vide s'il n'est pas rempli. */
const saisie =
    (valable: (valeur: Annee) => boolean): Lire<Annee> =>
    (valeur) =>
        (typeof valeur === "string" || typeof valeur === "number") && (valeur === "" || valable(valeur))
            ? valeur
            : undefined;
const annee = saisie((valeur) => lireAnnee(valeur) !== null);

const liste =
    <T>(lire: Lire<T>, max: number): Lire<T[]> =>
    (valeur, ignorer) => {
        if (!Array.isArray(valeur)) return undefined;
        const lus = valeur
            .slice(0, max)
            .map((element) => lire(element, ignorer))
            .filter((element) => element !== undefined);
        if (lus.length < valeur.length) ignorer();
        return [...new Set(lus)];
    };
const clesDe = (connus: object) => liste(parmi(...Object.keys(connus)), Object.keys(connus).length);
const annees = liste(entier(1, ANNEES_MAX), ANNEES_MAX);
const parCle =
    <T>(connues: string[], lire: Lire<T>): Lire<Record<string, T>> =>
    (valeur, ignorer) => {
        if (!estObjet(valeur)) return undefined;
        const lus: Record<string, T> = {};
        for (const cle of connues) {
            if (valeur[cle] === undefined) continue;
            const lu = lire(valeur[cle], ignorer);
            if (lu === undefined) ignorer();
            else lus[cle] = lu;
        }
        return lus;
    };
const parAnnee = <T>(lire: Lire<T>): Lire<Record<number, T>> =>
    parCle(
        Array.from({ length: ANNEES_MAX }, (_, i) => String(i + 1)),
        lire,
    );
const enPlusieurs = ["hache", ...Object.keys(INSIGNES).filter((cle) => INSIGNES[cle].pluriel)];

/** Chaque réponse a sa règle. Une réponse absente, d'un fichier plus ancien par exemple, reste comme sur une faluche vierge. */
const objet =
    <T extends object>(vierge: () => T, regles: { [C in keyof T]-?: Lire<T[C]> }): Lire<T> =>
    (valeur, ignorer) => {
        if (!estObjet(valeur)) return undefined;
        const lu = vierge();
        for (const cle of Object.keys(regles) as (keyof T & string)[]) {
            if (valeur[cle] === undefined) continue;
            const reponse = regles[cle](valeur[cle], ignorer);
            if (reponse === undefined) ignorer();
            else lu[cle] = reponse;
        }
        return lu;
    };

const signes = objet<SignesAnnee>(() => ({}), {
    major: oui,
    rattrapage: oui,
    alternance: oui,
    equivalence: oui,
    perte: oui,
    quille: oui,
    // Les premiers fichiers disaient seulement s'il y en avait une
    sabbatique: (valeur, ignorer) =>
        entier(0, SUITE_MAX)(typeof valeur === "boolean" ? Number(valeur) : valeur, ignorer),
    equivalences: entier(0, SUITE_MAX),
    niveau: entier(1, ANNEES_MAX),
    prive: oui,
    etranger: cleDe(DRAPEAUX),
});

const etudes: { [C in keyof Etudes]: Lire<Etudes[C]> } = {
    filiere: cleDe(FILIERES),
    rattachement: parmi(...RATTACHEMENTS),
    regiment: texte(5),
    lettres: parmi("", "petites"),
    specialite: cleDe(SPECIALITES, "autre"),
    specialiteInitiales: texte(5),
    entree: entier(0, Math.max(...Object.values(FILIERES).map(({ cycles }) => cycles.length)) - 1),
    annee: entier(0, ANNEES_MAX),
    fois: parAnnee(entier(1, FOIS_MAX)),
    diplomes: annees,
    las: annees,
    signes: parAnnee(signes),
    prive: oui,
    fin: parmi("", "cycle", "abandon"),
    agregation: oui,
    capes: oui,
};

const lireReponses = objet<Reponses>(reponsesVierges, {
    ...etudes,
    type: parmi("", "honoris"),
    couleurVelours: parmi("amarante", "noir"),
    surnom: texte(SURNOM_MAX),
    initiales: texte(4),
    bac: cleDe(BACS),
    bacAnnee: annee,
    bacInitiales: texte(6),
    bacPlus: parmi("", "I", "C"),
    concours: oui,
    parfait: oui,
    parcours: liste(objet(autresEtudesVierges, { ...etudes, quand: parmi("avant", "apres", "double") }), PARCOURS_MAX),
    villeEtude: cleDe(VILLES),
    villeNaissance: cleDe(VILLES),
    villes: liste(objet(villeVierge, { nom: cleDe(VILLES), quand: parmi("avant", "apres"), annee }), VILLES_PLUS),
    assos: liste(
        objet(associationVierge, { nom: cleDe(ASSOS), role: cleDe(ROLES_ASSO), de: annee, a: annee }),
        ASSOS_MAX,
    ),
    elus: clesDe(ELUS),
    eluInitiales: texte(6),
    devise: texte(48),
    role: cleDe(ROLES_ACTIFS),
    croixRuban: cleDe(CROIX, "ville"),
    bourreau: cleDe(BOURREAUX),
    retraite: parmi("", "gm", "gc"),
    retraiteRuban: cleDe(CROIX, "ville"),
    retraiteGC: oui,
    bourreauRetraite: cleDe(BOURREAUX),
    evequeRetraite: oui,
    anatomie: parmi("", "oppose", "meme", "deux"),
    couple: parmi("", "celibataire", "couple"),
    integre: parmi("", "oui", "non"),
    integrateur: oui,
    cousue: oui,
    cousueAnnee: annee,
    cousueNombre: saisie((nombre) => /^[1-9]$/.test(String(nombre))),
    cousueBizut: oui,
    guerre: oui,
    insignes: clesDe(INSIGNES),
    nombres: parCle(enPlusieurs, entier(1, EXEMPLAIRES_MAX)),
    grelot: cleDe(GRELOTS),
    grelotFiliere: cleDe(FILIERES),
    ordres: clesDe(ORDRES),
    secu: cleDe(ATTACHES),
    secuFermeture: parmi(...Object.keys(FERMETURES)),
});

/** Le formulaire ne laisse cocher qu'un insigne par famille. */
const unParFamille = (insignes: string[]) =>
    insignes.filter((cle, i) => {
        const { famille } = INSIGNES[cle];
        return !famille || insignes.findIndex((autre) => INSIGNES[autre].famille === famille) === i;
    });

export interface FalucheLue {
    reponses: Reponses;
    incomplet: boolean;
    /** Remplace « Faluche ouverte ». */
    message?: string;
}

/** Lit un fichier, qui peut venir de n'importe qui : seuls les choix du formulaire sont gardés. */
export function lireFaluche(contenu: string): FalucheLue {
    return lire(() => JSON.parse(contenu), "Ce fichier");
}

function lire(ouvrir: () => unknown, source: string): FalucheLue {
    let fichier: unknown;
    try {
        fichier = ouvrir();
    } catch {
        // Traité comme un contenu d'une autre sorte
    }
    if (!estObjet(fichier) || fichier.format !== FORMAT || !Number.isInteger(fichier.version)) {
        throw new ErreurFichier(`${source} ne contient pas de faluche faite sur cette page.`);
    }
    if (Number(fichier.version) > VERSION) {
        throw new ErreurFichier(
            "Cette faluche vient d'une version plus récente du site. Recharge la page, puis réessaie.",
        );
    }
    let incomplet = false;
    const reponses = lireReponses(fichier.reponses, () => (incomplet = true));
    if (!reponses) throw new ErreurFichier(`${source} est abîmé : la faluche n'a pas pu être lue.`);
    const insignes = unParFamille(reponses.insignes);
    incomplet ||= insignes.length < reponses.insignes.length;
    return { reponses: { ...reponses, insignes }, incomplet };
}

/** Ce qui diffère d'une faluche vierge : le lien reste court. */
const allege = (valeur: object, vierge: object) =>
    Object.fromEntries(
        Object.entries(valeur).filter(
            ([cle, x]) => JSON.stringify(x) !== JSON.stringify(vierge[cle as keyof typeof vierge]),
        ),
    );

/** Lien qui contient la faluche. Après le #, rien ne part vers un serveur. */
export function lienFaluche(reponses: Reponses, page: string): string {
    const choix = allege(
        {
            ...reponses,
            parcours: reponses.parcours.map((x) => allege(x, autresEtudesVierges())),
            villes: reponses.villes.map((x) => allege(x, villeVierge())),
            assos: reponses.assos.map((x) => allege(x, associationVierge())),
        },
        reponsesVierges(),
    );
    return page + ANCRE_FALUCHE + VERSION + abreger(choix);
}

export function lireLien(ancre: string): FalucheLue {
    return lire(() => {
        const [, version, choix] = /^(\d+)(.*)$/.exec(ancre.slice(ANCRE_FALUCHE.length)) ?? [];
        if (!version || choix.length > TAILLE_MAX) throw new Error("Lien d'une autre sorte");
        return { format: FORMAT, version: Number(version), reponses: developper(choix) };
    }, "Ce lien");
}
