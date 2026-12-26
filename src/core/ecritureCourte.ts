import { ASSOS, ELUS, ROLES_ASSO } from "./associationsFaluche";
import { BACS } from "./circulaireFaluche";
import { BOURREAUX, CROIX, GRELOTS, ORDRES, ROLES_ACTIFS } from "./croixFaluche";
import { DRAPEAUX } from "./drapeaux";
import { FILIERES, RATTACHEMENTS, SPECIALITES } from "./filieres";
import { INSIGNES } from "./insignesVelours";
import { associationVierge, autresEtudesVierges, reponsesVierges, villeVierge } from "./reponsesFaluche";
import { ATTACHES, FERMETURES } from "./secuFaluche";
import { VILLES } from "./villesFaluche";

/** Noms et choix du formulaire, écrits en trois signes dans un lien. Les autres textes sont écrits en entier. */
export const MOTS = [
    ...new Set([
        ...[reponsesVierges(), autresEtudesVierges(), associationVierge(), villeVierge()].flatMap((x) =>
            Object.keys(x),
        ),
        ...[ASSOS, BACS, BOURREAUX, CROIX, DRAPEAUX, ELUS, FILIERES, GRELOTS, INSIGNES, ORDRES].flatMap((x) =>
            Object.keys(x),
        ),
        ...[ROLES_ACTIFS, ROLES_ASSO, SPECIALITES, VILLES, ATTACHES, FERMETURES].flatMap((x) => Object.keys(x)),
        ...RATTACHEMENTS,
        ...[
            "major",
            "rattrapage",
            "alternance",
            "equivalence",
            "perte",
            "quille",
            "sabbatique",
            "etranger",
            "equivalences",
            "niveau",
        ],
        ...["avant", "apres", "double", "cycle", "abandon", "petites", "honoris", "celibataire", "couple"],
        ...["oppose", "meme", "deux", "oui", "non", "autre", "ville"],
    ]),
].filter(Boolean);

const SIGNES = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Une majuscule et deux signes, tirés du mot lui-même : un choix ajouté au formulaire ne change pas les autres. */
export function codeDe(mot: string): string {
    let n = 1;
    for (const c of mot) n = Math.imul(n ^ c.codePointAt(0)!, 16777619);
    n = ((n ^ (n >>> 15)) >>> 0) % (26 * 62 * 62);
    return SIGNES[26 + (n % 26)] + SIGNES[Math.floor(n / 26) % 62] + SIGNES[Math.floor(n / 26 / 62)];
}

const CODES = new Map(MOTS.map((mot) => [mot, codeDe(mot)]));
const PAR_CODE = new Map(MOTS.map((mot) => [codeDe(mot), mot]));

const ecrireTexte = (texte: string) =>
    CODES.get(texte) ?? `x${texte.replace(/[^a-zA-Z0-9]/gu, (c) => `-${c.codePointAt(0)!.toString(36)}-`)}_`;

/** Deux nombres qui se suivent sont séparés. */
const suite = (morceaux: string[]) =>
    morceaux.reduce((debut, x) => debut + (/\d$/.test(debut) && /^\d/.test(x) ? "n" : "") + x, "");

/** Comme du JSON, en plus court, et seulement avec des signes permis dans une adresse. */
export function abreger(valeur: unknown): string {
    if (typeof valeur === "boolean") return valeur ? "t" : "f";
    if (Array.isArray(valeur)) return `l${suite(valeur.map(abreger))}z`;
    if (typeof valeur === "object" && valeur) {
        return `o${suite(Object.entries(valeur).flatMap(([cle, x]) => [/^\d+$/.test(cle) ? cle : ecrireTexte(cle), abreger(x)]))}z`;
    }
    const texte = String(valeur ?? "");
    return typeof valeur === "number" && /^\d+$/.test(texte) ? texte : ecrireTexte(texte);
}

/** Relit ce qu'abreger a écrit. Lève une erreur si le texte est coupé ou vient d'ailleurs. */
export function developper(texte: string): unknown {
    const morceaux = texte.match(/[A-Z][a-zA-Z0-9]{2}|x[a-zA-Z0-9-]*_|\d+|[a-z]|./g) ?? [];
    let rang = 0;
    const jusquAuBout = <T>(lire: () => T): T[] => {
        const lus: T[] = [];
        while (morceaux[rang] !== "z") lus.push(lire());
        rang++;
        return lus;
    };
    const lire = (): unknown => {
        const morceau = morceaux[rang++];
        if (morceau === "n") return lire();
        if (morceau === "t" || morceau === "f") return morceau === "t";
        if (morceau === "l") return jusquAuBout(lire);
        if (morceau === "o") return Object.fromEntries(jusquAuBout(() => [String(lire()), lire()]));
        if (/^\d/.test(morceau)) return Number(morceau);
        if (morceau.length > 1 && morceau.startsWith("x")) {
            return morceau.slice(1, -1).replace(/-(\w+)-/g, (_, code) => String.fromCodePoint(parseInt(code, 36)));
        }
        if (morceau.length < 3) throw new Error("Texte abîmé");
        // Un code inconnu reste tel quel : ce choix-là sera laissé de côté
        return PAR_CODE.get(morceau) ?? morceau;
    };
    const lu = lire();
    if (rang < morceaux.length) throw new Error("Texte abîmé");
    return lu;
}
