import { describe, expect, it } from "vitest";
import { ASSOS, ROLES_ASSO } from "../../src/core/associationsFaluche";
import { BACS, peutEtreParfait, SURNOM_MAX } from "../../src/core/circulaireFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { croixDe } from "../../src/core/croixFaluche";
import { exempleAuHasard } from "../../src/core/exempleFaluche";
import { FILIERES } from "../../src/core/filieres";
import type { Etudes } from "../../src/core/reponsesFaluche";
import { hasard } from "../helpers/reponses";

const DATES = [new Date(2026, 7, 31), new Date(2026, 11, 26), new Date(2031, 2, 1)];
const tirages = DATES.flatMap((date, i) => {
    const alea = hasard(i + 1);
    return Array.from({ length: 700 }, () => ({ date, r: exempleAuHasard("", alea, date) }));
});

/** Chaque tirage qui ne suit pas la règle, pour savoir lequel corriger. */
const fautifs = (suit: (r: (typeof tirages)[number]["r"], date: Date) => boolean) =>
    tirages.filter(({ r, date }) => !suit(r, date)).map(({ r }) => r);
const annees = ({ annee, fois, entree }: Etudes) =>
    annee - entree + Object.values(fois).reduce((total, n) => total + n - 1, 0);
/** Rentrée de la dernière année débutée. */
const derniere = (r: (typeof tirages)[number]["r"]) =>
    +r.bacAnnee + annees(r) + r.parcours.reduce((total, x) => total + annees(x), 0) - 1;

describe("exemple au hasard", () => {
    it("les exemples changent, avec une autre couleur à chaque fois", () => {
        expect(new Set(tirages.map(({ r }) => r.filiere)).size).toBeGreaterThan(25);
        const alea = hasard(9);
        let avant = "";
        for (let i = 0; i < 300; i++) {
            const { filiere } = exempleAuHasard(avant, alea);
            expect(FILIERES[filiere].teinte).not.toBe(FILIERES[avant]?.teinte);
            avant = filiere;
        }
    });

    it("l'outil n'y trouve rien à corriger", () => {
        const aRevoir = tirages.flatMap(({ r }) => composer(r).lignes.filter(({ statut }) => statut === "choix"));
        expect(aRevoir).toEqual([]);
    });

    it("le surnom tient dans son champ, et tous les exemples n'en ont pas", () => {
        expect(fautifs(({ surnom }) => surnom.length <= SURNOM_MAX)).toEqual([]);
        expect(new Set(tirages.map(({ r }) => !!r.surnom)).size).toBe(2);
    });

    it("le bac existe l'année où il est obtenu", () => {
        expect(
            fautifs(({ bac, bacAnnee }) => +bacAnnee >= (BACS[bac].min ?? 0) && +bacAnnee <= (BACS[bac].max ?? 9999)),
        ).toEqual([]);
    });

    it("les études tiennent entre le bac et aujourd'hui, sans dépasser le cursus", () => {
        expect(fautifs((r, date) => derniere(r) <= date.getFullYear() - (date.getMonth() < 8 ? 1 : 0))).toEqual([]);
        expect(fautifs((r) => r.annee <= FILIERES[r.filiere].duree)).toEqual([]);
        expect(fautifs((r) => r.diplomes.every((annee) => FILIERES[r.filiere].diplomes[annee]))).toEqual([]);
    });

    it("la couture et les associations viennent après le bac, et pas dans le futur", () => {
        const entre = (r: (typeof tirages)[number]["r"], annee: string | number) =>
            annee === "" || (+annee >= +r.bacAnnee && +annee <= derniere(r));
        expect(fautifs((r) => entre(r, r.cousueAnnee))).toEqual([]);
        expect(fautifs((r) => r.assos.every(({ de, a }) => entre(r, de) && entre(r, a) && +de <= +a))).toEqual([]);
        expect(tirages.some(({ r }) => r.cousueAnnee === r.bacAnnee)).toBe(true);
    });

    it("pas d'abeille avec une année refaite ou un rattrapage", () => {
        expect(fautifs((r) => !r.parfait || (peutEtreParfait(r) && !r.parcours.length))).toEqual([]);
        expect(tirages.some(({ r }) => r.parfait)).toBe(true);
    });

    it("le baptême est à Amiens ou à Saint-Quentin, dans une filière qui s'y trouve", () => {
        expect(new Set(tirages.map(({ r }) => r.villeEtude))).toEqual(new Set(["Amiens", "Saint-Quentin"]));
        const saintQuentin = tirages.filter(({ r }) => r.villeEtude === "Saint-Quentin").map(({ r }) => r.filiere);
        expect([...new Set(saintQuentin)].sort()).toEqual(["bts", "infirmier", "ingenieur", "iutGmp", "khagne"]);
    });

    it("croix et associations vont avec la ville et la filière", () => {
        const croix = ["gm", "gc"];
        const porteCroix = (r: (typeof tirages)[number]["r"]) => croix.includes(r.role) || !!r.retraite;
        const deLaVille = (r: (typeof tirages)[number]["r"]) => r.croixRuban === "ville" && r.retraiteRuban === "ville";
        expect(
            fautifs((r) => !porteCroix(r) || (r.villeEtude === "Amiens" ? !!croixDe(r.filiere) : deLaVille(r))),
        ).toEqual([]);
        // Associations, bourreau et évêque sont propres à Amiens
        expect(
            fautifs((r) => r.villeEtude === "Amiens" || !(r.assos.length || ["bourreau", "eveque"].includes(r.role))),
        ).toEqual([]);
        expect(tirages.some(({ r }) => r.villeEtude !== "Amiens" && porteCroix(r))).toBe(true);
        expect(fautifs((r) => r.assos.every(({ nom, role }) => ASSOS[nom] && ROLES_ASSO[role]))).toEqual([]);
        // On est Grand Chambellan avant d'être Grand Maître
        expect(fautifs((r) => !(r.retraite === "gm" && croix.includes(r.role)))).toEqual([]);
    });
});
