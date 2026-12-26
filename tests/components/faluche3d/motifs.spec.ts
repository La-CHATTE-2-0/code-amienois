import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { imageFaluche } from "../../../src/components/faluche3d/composer/imageFaluche";
import { Matieres } from "../../../src/components/faluche3d/workshop/matieres";
import { biais, detourer, dessinerDrapeau } from "../../../src/components/faluche3d/workshop/motifs";
import { DRAPEAUX } from "../../../src/core/drapeaux";
import { simulerPinceau, simulerReseau } from "../../helpers/faluche3d";

let gestes: ReturnType<typeof simulerPinceau>;
beforeEach(() => {
    gestes = simulerPinceau();
    simulerReseau();
});
afterEach(() => void vi.restoreAllMocks());

const pinceau = () => document.createElement("canvas").getContext("2d")!;
const couleurs = () => new Set(gestes.map(({ couleur }) => couleur));

describe("motifs dessinés de la faluche 3D", () => {
    it.each(Object.entries(DRAPEAUX))("drapeau %s : ses couleurs couvrent tout le drapeau", (_, drapeau) => {
        dessinerDrapeau(pinceau(), drapeau, 192, 128);
        const rectangles = gestes.filter(({ nom }) => nom === "fillRect").map(({ valeurs }) => valeurs as number[]);
        expect(Math.min(...rectangles.map(([x]) => x))).toBe(0);
        expect(Math.max(...rectangles.map(([x, , l]) => x + l))).toBeGreaterThanOrEqual(192);
        expect(Math.max(...rectangles.map(([, y, , h]) => y + h))).toBeGreaterThanOrEqual(128);
        for (const couleur of [...(drapeau.v ?? []), ...(drapeau.h ?? []), ...(drapeau.nordique ?? [])]) {
            expect(couleurs()).toContain(couleur);
        }
    });

    it.each(["tresse", "torsade"] as const)("%s : toutes les couleurs du ruban y sont", (motif) => {
        biais({ motif, couleurs: ["#111111", "#222222", "#333333"] });
        expect([...couleurs()]).toEqual(expect.arrayContaining(["#111111", "#222222", "#333333"]));
    });

    it("un écusson est ramené à 400 pixels de large, sans être déformé", () => {
        const toile = detourer({ naturalWidth: 800, naturalHeight: 1000 } as HTMLImageElement);
        expect([toile.width, toile.height]).toEqual([400, 500]);
    });
});

describe("matières de la faluche 3D", () => {
    it("une même matière n'est créée qu'une fois", async () => {
        const matieres = await Matieres.charger("/models");
        expect(matieres.metal("or")).toBe(matieres.metal("or"));
        expect(matieres.metal("or")).not.toBe(matieres.metal("argent"));
        expect(matieres.tissu("#ff0000", "satin")).not.toBe(matieres.tissu("#ff0000"));
        expect(matieres.drapeau("Canada")).toBe(matieres.drapeau("Canada"));
        expect(matieres.rubanOrdre("odt")).not.toBe(matieres.rubanOrdre("bisounours"));
    });

    it("le velours d'une faluche Honoris Causa est teint, puis redevient noir", async () => {
        const matieres = await Matieres.charger("/models");
        const { coiffe } = matieres;
        const noir = coiffe.map;
        expect(noir).not.toBeNull();
        matieres.teindreVelours("#7a1030");
        expect([coiffe.map, coiffe.color.getHexString()]).toEqual([null, "7a1030"]);
        matieres.teindreVelours(null);
        expect([coiffe.map, coiffe.color.getHexString()]).toEqual([noir, "ffffff"]);
    });

    it("tout est libéré à la fin", async () => {
        const matieres = await Matieres.charger("/models");
        const jetees = [matieres.coiffe, matieres.metal("or"), matieres.pierre("#c0122c")].map((matiere) => {
            const jetee = vi.fn();
            matiere.addEventListener("dispose", jetee);
            return jetee;
        });
        matieres.detruire();
        for (const jetee of jetees) expect(jetee).toHaveBeenCalledOnce();
    });
});

describe("image à partager", () => {
    const photo = () => document.createElement("canvas");
    const rendre = (blob: Blob | null) =>
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((fini) => fini(blob));

    it.each(["story", "transparent"] as const)("%s : la faluche et le nom du site y sont", async (format) => {
        const blob = new Blob(["image"]);
        rendre(blob);
        const photographier = vi.fn(photo);
        expect(await imageFaluche(photographier, format)).toBe(blob);
        expect(photographier).toHaveBeenCalledWith(1080, 1260);
        const textes = gestes.filter(({ nom }) => nom === "fillText").map(({ valeurs }) => valeurs[0]);
        expect(textes[0]).toBe("Code Amiénois");
        // Seule la story a un fond ; sans fond, le texte a un contour
        expect(gestes.some(({ nom }) => nom === "fillRect")).toBe(format === "story");
        expect(gestes.some(({ nom }) => nom === "strokeText")).toBe(format === "transparent");
    });

    it("sans vue 3D, ou si l'image est vide, l'échec est annoncé", async () => {
        await expect(imageFaluche(() => undefined, "story")).rejects.toThrow("pas disponible");
        rendre(null);
        await expect(imageFaluche(photo, "story")).rejects.toThrow("Image vide");
    });
});
