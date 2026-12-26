import { Box3, Mesh, Vector3 } from "three";
import { beforeEach, describe, expect, it } from "vitest";
import { monter } from "../../../src/components/faluche3d/assembly/montage";
import { ecussonsDe, piecesDe } from "../../../src/components/faluche3d/assembly/requis";
import { ASSOS, ELUS } from "../../../src/core/associationsFaluche";
import { composer } from "../../../src/core/compositionFaluche";
import { BOURREAUX, GRELOTS, ORDRES } from "../../../src/core/croixFaluche";
import { FILIERES } from "../../../src/core/filieres";
import { INSIGNES } from "../../../src/core/insignesVelours";
import {
    associationVierge,
    autresEtudesVierges,
    type Reponses,
    reponsesMaraicheh,
    reponsesVierges,
} from "../../../src/core/reponsesFaluche";
import { preparerOutils, simulerPinceau, simulerReseau } from "../../helpers/faluche3d";
import { reponsesExemple } from "../../helpers/reponses";

let atelier: Awaited<ReturnType<typeof preparerOutils>>;
beforeEach(async () => {
    simulerPinceau();
    simulerReseau();
    // Un seul atelier pour tous les tests : lire les modèles est long
    atelier ??= await preparerOutils();
});

async function montage(reponses: Partial<Reponses>) {
    const composition = composer({ ...reponsesExemple(), ...reponses });
    await Promise.all([
        atelier.bibliotheque.charger(piecesDe(composition)),
        atelier.outils.ecussons.charger(ecussonsDe(composition)),
    ]);
    return { composition, ...monter(composition, atelier.outils) };
}

const assos = (nombre: number) =>
    Object.keys(ASSOS)
        .slice(0, nombre)
        .map((nom) => ({ ...associationVierge(), nom, role: "membre", de: 2018, a: 2021 }));
const signes = { major: true, rattrapage: true, alternance: true, equivalence: true, quille: true, sabbatique: true };

const CAS: Record<string, Partial<Reponses>> = {
    vierge: reponsesVierges(),
    exemple: {},
    Maraicheh: reponsesMaraicheh(),
    "honoris causa": { ...reponsesVierges(), type: "honoris", devise: "Honoris" },
    // Le singe se porte seul
    "tous les insignes": {
        insignes: Object.keys(INSIGNES).filter((cle) => cle !== "singe"),
        ordres: Object.keys(ORDRES),
    },
    "tous les mandats": { elus: Object.keys(ELUS), eluInitiales: "CNESER" },
    "signes d'études": { filiere: "droit", annee: 5, signes: { 2: signes, 3: { etranger: "Canada" } }, capes: true },
    "autres études": {
        parcours: (["avant", "apres", "double"] as const).map((quand, i) => ({
            ...autresEtudesVierges(),
            quand,
            filiere: ["prepaSante", "sciences", "droit"][i],
            annee: 2,
        })),
    },
    "plusieurs villes": {
        villes: [
            { nom: "Lille", quand: "avant", annee: 2015 },
            { nom: "Paris", quand: "apres", annee: 2019 },
        ],
    },
    retraite: {
        retraite: "gm",
        retraiteRuban: "sciences",
        retraiteGC: true,
        bourreauRetraite: "medecine",
        evequeRetraite: true,
    },
    bourreau: { role: "bourreau", bourreau: Object.keys(BOURREAUX)[0] },
    grelot: { grelot: Object.keys(GRELOTS)[0], grelotFiliere: "droit", ordres: ["buffalo"] },
    ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`${n} associations`, { assos: assos(n), parfait: true }])),
    "associations et devise": { assos: assos(4), devise: "In vino veritas" },
    ...Object.fromEntries(Object.keys(FILIERES).map((filiere) => [`filière ${filiere}`, { filiere }])),
};

describe("montage d'une faluche avec les vrais modèles", () => {
    it.each(Object.entries(CAS))("%s : chaque pièce est chargée et tient sur la faluche", async (_, reponses) => {
        const { pieces } = await montage(reponses);
        expect([...atelier.bibliotheque.manquants]).toEqual([]);
        for (const [cle, { groupe }] of pieces) {
            const { min, max } = new Box3().setFromObject(groupe);
            // La coiffe fait environ 30 cm, les rubans pendent un peu plus bas
            for (const x of [...min.toArray(), ...max.toArray()]) expect(Math.abs(x), cle).toBeLessThan(0.3);
        }
    });

    it("chaque partie de la faluche a ses pièces", async () => {
        const { pieces } = await montage({ devise: "In vino veritas", elus: Object.keys(ELUS).slice(0, 1) });
        const cles = [...pieces.keys()];
        expect(cles).toEqual(expect.arrayContaining(["circulaire", "embleme", "etude", "naissance", "devise", "elu"]));
        expect(cles.some((cle) => cle.startsWith("asso_"))).toBe(true);
        expect(cles.some((cle) => cle.startsWith("croix"))).toBe(true);
    });

    it("trop d'insignes : ils rétrécissent, et ceux qui ne tiennent pas sont annoncés", async () => {
        const simple = await montage({});
        const pleine = await montage(CAS["tous les insignes"]);
        expect(simple.ajustements).toMatchObject({ velours: 1, absents: [] });
        expect(pleine.ajustements.velours).toBeLessThan(1);
        // Un ordre sans place sur le velours garde ce qui pend à l'arrière
        const insignes = pleine.ajustements.absents.filter((cle) => cle.startsWith("ins_"));
        expect(insignes.filter((cle) => pleine.pieces.has(cle))).toEqual([]);
    });

    it("chaque exemplaire d'un insigne a sa place, sans toucher les autres", async () => {
        const { pieces, ajustements } = await montage({ insignes: ["champagne"], nombres: { champagne: 4, hache: 3 } });
        expect(ajustements.absents).toEqual([]);
        expect(pieces.get("ins_champagne")!.rigides).toHaveLength(4);
        const places = ["ins_champagne", "hache"].flatMap((cle) =>
            pieces.get(cle)!.rigides.map(({ poses }) => new Vector3().setFromMatrixPosition(poses[0])),
        );
        const ecarts = places.flatMap((a, i) => places.slice(i + 1).map((b) => a.distanceTo(b)));
        expect(Math.min(...ecarts)).toBeGreaterThan(0.008);
    });

    it("les rubans d'association s'affinent quand ils sont nombreux", async () => {
        const largeur = async (n: number) => {
            const { pieces } = await montage({ assos: assos(n), elus: [], devise: "" });
            const [cle] = [...pieces.keys()].filter((c) => c.startsWith("asso_"));
            let aire = 0;
            pieces.get(cle)!.groupe.traverse((o) => {
                if (!(o instanceof Mesh) || !o.morphTargetInfluences) return;
                const { x, z } = new Box3().setFromObject(o).getSize(new Vector3());
                aire = Math.max(aire, x * z);
            });
            return aire;
        };
        expect(await largeur(5)).toBeLessThan(await largeur(1));
    });
});
