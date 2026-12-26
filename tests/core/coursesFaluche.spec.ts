import { describe, expect, it } from "vitest";
import { ASSOS, ELUS } from "../../src/core/associationsFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { listeCourses } from "../../src/core/coursesFaluche";
import { ORDRES } from "../../src/core/croixFaluche";
import { FILIERES } from "../../src/core/filieres";
import { INSIGNES } from "../../src/core/insignesVelours";
import { associationVierge, type Reponses, reponsesVierges } from "../../src/core/reponsesFaluche";
import { reponsesExemple } from "../helpers/reponses";

const courses = (reponses: Partial<Reponses>) => listeCourses(composer({ ...reponsesVierges(), ...reponses }));
const nombres = (reponses: Partial<Reponses>) =>
    Object.fromEntries(courses(reponses).map(({ article, nombre }) => [article.nom, nombre]));

describe("liste de courses", () => {
    it("une faluche vierge ne demande rien", () => {
        expect(courses({})).toEqual([]);
    });

    it("compte chaque article de l'exemple", () => {
        expect(nombres(reponsesExemple())).toMatchObject({
            "Ruban de velours vert, large": 2,
            "Lettre A, grand modèle": 1,
            "Chiffre 1, petit modèle": 2,
            "Étoile dorée": 3,
            "Étoile argentée": 1,
            "Croix de Grand Maître": 1,
            "Écusson Amiens": 1,
            "Écusson Saint-Quentin": 1,
        });
    });

    it("la sécu demande une chaîne et deux fermetures", () => {
        expect(nombres({ secu: "oeillet" })).toEqual({
            "Œillet, posé par un cordonnier": 1,
            "Chaîne en métal": 1,
            "Maillon rapide": 2,
        });
    });

    it("compte chaque exemplaire d'un insigne", () => {
        const insignes = ["champagne", "bordeaux"];
        expect(nombres({ insignes, nombres: { champagne: 3 } })).toMatchObject({
            "Bouteille de champagne": 3,
            "Bouteille de bordeaux": 1,
        });
    });

    it("compte les lettres répétées d'une devise", () => {
        expect(nombres({ devise: "Dura lex sed lex" })).toMatchObject({
            "Lettre E, petit modèle": 3,
            "Lettre X, petit modèle": 2,
        });
    });

    it("compte les petites lettres du surnom, sur ses deux lignes", () => {
        const lettres = nombres({ surnom: "Le Maraicheh" });
        expect(lettres).toMatchObject({ "Lettre L, petit modèle": 1, "Lettre E, petit modèle": 2 });
        expect(Object.values(lettres).reduce((total, n) => total + n)).toBe(11);
    });

    it("demande le petit modèle pour une filière en petites lettres", () => {
        expect(nombres({ filiere: "iut" })).toHaveProperty(["Lettre I, grand modèle"], 1);
        expect(nombres({ filiere: "iut", lettres: "petites" })).toHaveProperty(["Lettre I, petit modèle"], 1);
    });

    it("compte les initiales de la spécialité, à chaque palme de sciences", () => {
        expect(nombres({ filiere: "sciences", specialite: "MG", annee: 4 })).toMatchObject({
            "Lettre M, petit modèle": 2,
            "Lettre G, petit modèle": 2,
        });
    });

    it("chaque pièce possible a un nom lisible", () => {
        const faluches: Partial<Reponses>[] = [
            ...Object.keys(FILIERES).map((filiere) => ({ filiere, annee: 3, diplomes: [3], role: "gm" })),
            ...Object.keys(INSIGNES).map((cle) => ({ insignes: [cle] })),
            ...Object.keys(ASSOS).map((nom) => ({ assos: [{ ...associationVierge(), nom, role: "president" }] })),
            { elus: Object.keys(ELUS), ordres: Object.keys(ORDRES), grelot: "grand", grelotFiliere: "droit" },
        ];
        for (const faluche of faluches) {
            for (const { article } of courses(faluche)) expect(article.nom).not.toMatch(/_|undefined|^Ruban de \w+$/);
        }
    });
});
