import { describe, expect, it } from "vitest";
import { ASSOS, ROLES_ASSO } from "../../src/core/associationsFaluche";
import { BACS, enchainer, peutEtreParfait, SURNOM_MAX } from "../../src/core/circulaireFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { croixDe } from "../../src/core/croixFaluche";
import { exempleAuHasard } from "../../src/core/exempleFaluche";
import { FILIERES } from "../../src/core/filieres";
import { reponsesVierges } from "../../src/core/reponsesFaluche";
import { hasard } from "../helpers/reponses";

const DATES = [new Date(2026, 7, 31), new Date(2026, 11, 26), new Date(2031, 2, 1)];
const tirages = DATES.flatMap((date, i) => {
    const alea = hasard(i + 1);
    return Array.from({ length: 700 }, () => ({ date, r: exempleAuHasard("", alea, date) }));
});

/** Chaque tirage qui ne suit pas la règle, pour savoir lequel corriger. */
const fautifs = (suit: (r: (typeof tirages)[number]["r"], date: Date) => boolean) =>
    tirages.filter(({ r, date }) => !suit(r, date)).map(({ r }) => r);
/** Rentrée de la dernière année débutée : une équivalence n'est pas vécue, une année sabbatique s'ajoute. */
const derniere = (r: (typeof tirages)[number]["r"]) =>
    enchainer(r)
        .filter(({ quand }) => quand !== "double")
        .reduce((total, { principale, debut, derniere, fois, signes }) => {
            const refaites = Object.values(fois).reduce((n, x) => n + x - 1, 0);
            const pauses = Object.values(signes).reduce(
                (n, x) => n + (x.sabbatique ?? 0) - (x.equivalences ?? 0) - Number(!!x.equivalence),
                0,
            );
            return total + derniere - (principale && r.concours ? 1 : debut) + 1 + refaites + pauses;
        }, +r.bacAnnee - 1);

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
        const aRevoir = tirages.flatMap(({ r }) => composer(r).lignes.filter(({ aConfirmer }) => aConfirmer));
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

    it("cousue l'année du bac, elle l'est toujours en tant que bizut", () => {
        expect(fautifs((r) => r.cousueAnnee !== r.bacAnnee || (r.cousueBizut && r.integre === "oui"))).toEqual([]);
    });

    it("les ciseaux ont toujours leur année, mais ne sont pas obligatoires, même à Amiens", () => {
        expect(fautifs((r) => r.cousue === !!r.cousueAnnee)).toEqual([]);
        const amienois = tirages.filter(({ r }) => r.villeEtude === "Amiens");
        expect(new Set(amienois.map(({ r }) => r.cousue)).size).toBe(2);
    });

    it("toujours une sécu, et chaque choix du formulaire sort de temps en temps", () => {
        expect(fautifs((r) => !!r.secu && !!r.secuFermeture)).toEqual([]);
        const vierge = reponsesVierges();
        const jamais = (Object.keys(vierge) as (keyof typeof vierge)[]).filter((cle) =>
            tirages.every(({ r }) => JSON.stringify(r[cle]) === JSON.stringify(vierge[cle])),
        );
        // Faluche Honoris Causa, et champs de filières ou de bacs qui ne sont pas dans les exemples
        const absents = ["type", "couleurVelours", "rattachement", "regiment", "specialiteInitiales", "entree"];
        expect(jamais.sort()).toEqual([...absents, "bourreau", "eluInitiales", "las"].sort());
        const signes = new Set(tirages.flatMap(({ r }) => Object.values(r.signes).flatMap((x) => Object.keys(x))));
        for (const signe of ["sabbatique", "equivalence", "equivalences", "prive", "perte", "quille"])
            expect(signes).toContain(signe);
        const quand = new Set(tirages.flatMap(({ r }) => r.parcours.map((x) => x.quand)));
        expect(quand).toEqual(new Set(["avant", "apres", "double"]));
        expect(tirages.some(({ r }) => r.parcours.some(({ las }) => las.length))).toBe(true);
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
