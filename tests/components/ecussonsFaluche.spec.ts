import { ImageLoader } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ecussons } from "../../src/components/faluche3d/workshop/ecussons";
import type { Matieres } from "../../src/components/faluche3d/workshop/matieres";
import { dessiner } from "../../src/components/faluche3d/workshop/motifs";

describe("écussons de la faluche à monter", () => {
    const matieres = { ecusson: () => ({}) } as unknown as Matieres;
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("une image qui échoue est redemandée", async () => {
        const charger = vi
            .spyOn(ImageLoader.prototype, "loadAsync")
            .mockRejectedValueOnce(new Error("réseau"))
            .mockResolvedValue(Object.assign(new Image(), { width: 300, height: 400 }));
        const ecussons = new Ecussons(matieres);
        const attente = ecussons.charger(["Compiègne"]);
        await vi.runAllTimersAsync();
        await attente;
        expect(charger).toHaveBeenCalledTimes(2);
        expect(ecussons.lire("Compiègne")).toBeDefined();
    });

    it("sans image après trois essais, un écusson simplifié prend la place", async () => {
        const charger = vi.spyOn(ImageLoader.prototype, "loadAsync").mockRejectedValue(new Error("réseau"));
        const ecussons = new Ecussons(matieres);
        const attente = ecussons.charger(["Compiègne"]);
        await vi.runAllTimersAsync();
        await attente;
        expect(charger).toHaveBeenCalledTimes(3);
        expect(ecussons.lire("Compiègne")?.ratio).toBeCloseTo(300 / 380);
    });

    it("les dessins restent en mémoire vive quand le téléphone vide sa mémoire graphique", () => {
        const contexte = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
        dessiner(10, 10, () => {});
        expect(contexte).toHaveBeenCalledWith("2d", { willReadFrequently: true });
    });
});
