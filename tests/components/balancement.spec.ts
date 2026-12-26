import { describe, expect, it } from "vitest";
import { Group, Mesh, MeshStandardMaterial } from "three";
import { Balancement } from "../../src/components/faluche3d/reading/balancement";

describe("balancement des rubans", () => {
    it("bouge quand la faluche tourne, puis revient au repos", () => {
        const piece = new Group();
        const maille = new Mesh(undefined, new MeshStandardMaterial());
        piece.add(maille);
        const ruban = new Balancement(piece, [maille], { accroche: [0.1, 0, 0], longueur: 0.08 });
        expect(ruban.calme()).toBe(true);
        for (let i = 0; i < 60; i++) ruban.pas(1 / 120, i / 120, 20, 2, 0);
        expect(ruban.calme()).toBe(false);
        for (let i = 0; i < 120 * 8; i++) ruban.pas(1 / 120, i / 120, 0, 0, 0);
        expect(ruban.calme()).toBe(true);
    });
});
