import { describe, expect, it } from "vitest";
import { etapes, piecesRetirees } from "../../src/core/lectureFaluche";
import modele from "../../public/models/faluche.glb?inline";

const images = Object.keys(import.meta.glob("../../public/images/insigne/*.png"));

/** Noms des objets du modèle, lus dans l'en-tête JSON du fichier GLB. */
function nomsDuModele(): string[] {
    const octets = Uint8Array.from(atob(modele.split(",")[1]), (c) => c.charCodeAt(0));
    const taille = new DataView(octets.buffer).getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(octets.subarray(20, 20 + taille)));
    return json.nodes.map((n: { name?: string }) => n.name).filter(Boolean);
}

describe("lecture de faluche", () => {
    it("chaque pièce posée existe dans le modèle 3D, une seule fois", () => {
        const pieces = etapes.flatMap((e) => e.ajoute);
        expect(new Set(pieces).size).toBe(pieces.length);
        expect(nomsDuModele()).toEqual(expect.arrayContaining(pieces));
    });

    it("chaque pièce du modèle est posée à une étape ou retirée", () => {
        const poses = [...etapes.flatMap((e) => e.ajoute), "Mannequin", "Faluche", ...piecesRetirees];
        expect(nomsDuModele().filter((n) => !poses.includes(n))).toEqual([]);
    });

    it("chaque image de légende existe", () => {
        for (const { image } of etapes.flatMap((e) => e.legende ?? [])) {
            expect(images).toContain(`../../public${image}`);
        }
    });

    it("les identifiants d'étape sont uniques", () => {
        expect(new Set(etapes.map((e) => e.id)).size).toBe(etapes.length);
    });
});
