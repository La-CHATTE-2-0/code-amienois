import {
    Box3,
    BoxGeometry,
    BufferGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    Group,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    Vector3,
} from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { Bibliotheque } from "../../src/components/faluche3d/workshop/bibliotheque";
import type { Coiffe } from "../../src/components/faluche3d/surface/coiffe";
import type { Ecussons } from "../../src/components/faluche3d/workshop/ecussons";
import { Fabrique } from "../../src/components/faluche3d/workshop/fabrique";
import type { Matieres } from "../../src/components/faluche3d/workshop/matieres";
import { monter } from "../../src/components/faluche3d/assembly/montage";
import { piecesDe } from "../../src/components/faluche3d/assembly/requis";
import { TourDeTete } from "../../src/components/faluche3d/surface/tourDeTete";
import { composer } from "../../src/core/compositionFaluche";
import { type Reponses, reponsesVierges } from "../../src/core/reponsesFaluche";

/** Bandeau rond de 9,7 cm de rayon, debout sur l'axe z. */
function bandeau() {
    const cylindre = new CylinderGeometry(0.097, 0.097, 0.04, 240, 8, true).rotateX(Math.PI / 2).translate(0, 0, 0.02);
    const geometrie = new BufferGeometry();
    geometrie.setAttribute("position", new Float32BufferAttribute(cylindre.attributes.position.array, 3));
    return new TourDeTete(new Mesh(geometrie), new Matrix4());
}

/** Pavés aux dimensions des vrais modèles, en mètres. */
const TAILLES: Record<string, [number, number]> = {
    "palmes-sciences": [0.02685, 0.02394],
    "lettre-i": [0.00642, 0.02],
};
const charger = (fichier: string) => {
    const [largeur, hauteur] = TAILLES[fichier] ?? [0.018, 0.02];
    const scene = new Group().add(new Mesh(new BoxGeometry(largeur, hauteur, 0.001), new MeshBasicMaterial()));
    return Promise.resolve({ scene } as unknown as GLTF);
};

async function sciences(r: Partial<Reponses>) {
    const composition = composer({ ...reponsesVierges(), filiere: "sciences", annee: 1, ...r });
    const matiere = new MeshBasicMaterial();
    const matieres = { tissu: () => matiere, metal: () => matiere } as unknown as Matieres;
    const bibliotheque = new Bibliotheque(charger);
    await bibliotheque.charger(piecesDe(composition));
    // Ni ruban, ni insigne sur le velours : la coiffe et les écussons ne servent presque pas
    const { pieces } = monter(composition, {
        coiffe: { libre: () => () => true } as unknown as Coiffe,
        ecussons: {} as Ecussons,
        tour: bandeau(),
        fabrique: new Fabrique(matieres, bibliotheque),
    });
    const boite = (cle: string) => new Box3().setFromObject(pieces.get(cle)!.groupe);
    return { pieces, boite };
}

describe("initiales de la spécialité en sciences", () => {
    it.each(["I", "MG", "SVT", "ABCDE"])("%s tient dans le creux de la palme", async (specialiteInitiales) => {
        const { pieces, boite } = await sciences({ specialite: "autre", specialiteInitiales });
        const [palme, mot] = [boite("embleme"), boite("specialite")];
        expect(palme.max.z - mot.max.z).toBeGreaterThan(0);
        // Feuillage : environ 6 mm de chaque côté, 8 mm en bas
        expect(mot.getSize(new Vector3()).x).toBeLessThan(0.0132);
        expect(mot.min.x - palme.min.x).toBeGreaterThan(0.006);
        expect(palme.max.x - mot.max.x).toBeGreaterThan(0.006);
        expect(mot.min.z - palme.min.z).toBeGreaterThan(0.008);
        expect(pieces.get("specialite")!.phi).toBe(pieces.get("embleme")!.phi);
    });

    it("sans spécialité, la palme reste vide", async () => {
        const { pieces } = await sciences({});
        expect(pieces.has("embleme")).toBe(true);
        expect(pieces.has("specialite")).toBe(false);
    });
});
