import { describe, expect, it } from "vitest";
import { estPeriodeNoel } from "../../src/core/saison";

// Mois comptés à partir de 0 : 0 = janvier, 11 = décembre
const le = (annee: number, mois: number, jour: number) => new Date(annee, mois, jour, 12);

describe("estPeriodeNoel", () => {
    it("commence le 1er décembre", () => {
        expect(estPeriodeNoel(le(2026, 10, 30))).toBe(false);
        expect(estPeriodeNoel(le(2026, 11, 1))).toBe(true);
    });

    it("couvre tout décembre", () => {
        expect(estPeriodeNoel(le(2026, 11, 25))).toBe(true);
        expect(estPeriodeNoel(le(2026, 11, 31))).toBe(true);
    });

    it("se termine le 7 janvier inclus", () => {
        expect(estPeriodeNoel(le(2027, 0, 1))).toBe(true);
        expect(estPeriodeNoel(le(2027, 0, 7))).toBe(true);
        expect(estPeriodeNoel(le(2027, 0, 8))).toBe(false);
    });

    it("reste inactif le reste de l'année", () => {
        expect(estPeriodeNoel(le(2027, 6, 14))).toBe(false);
    });
});
