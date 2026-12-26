import { Box3, type Matrix4, Mesh, Vector3 } from "three";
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
import { ATTACHES, FERMETURES } from "../../../src/core/secuFaluche";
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

const MODELES: Record<string, string> = { fourchette: "Fourchette", lime: "Lime", epee: "Epee", faux: "Faux" };
/** Hauteurs du velours dans le repère d'un insigne, sous ce rectangle. */
function veloursSous(pose: number, vers: Matrix4, demiLargeur: number, demiHauteur: number): number[] {
    const hauteurs: number[] = [];
    for (let x = -1; x <= 1; x += 0.008) {
        for (let y = -1; y <= 1; y += 0.008) {
            if (Math.hypot(x, y) > 0.98) continue;
            const point = atelier.outils.coiffe.point([x, y], pose).applyMatrix4(vers);
            const dedans = Math.abs(point.x) < demiLargeur && Math.abs(point.y) < demiHauteur;
            if (dedans && Math.abs(point.z) < 0.02) hauteurs.push(point.z);
        }
    }
    return hauteurs;
}

const assos = (nombre: number) =>
    Object.keys(ASSOS)
        .slice(0, nombre)
        .map((nom) => ({ ...associationVierge(), nom, role: "membre", de: 2018, a: 2021 }));
const signes = { major: true, rattrapage: true, alternance: true, equivalence: true, quille: true, sabbatique: 1 };

const circulairePlein: Partial<Reponses> = {
    ...{
        filiere: "sciences",
        annee: 8,
        surnom: "Le Maraicheh",
        diplomes: [3, 5, 8],
        fois: { 2: 3, 4: 2 },
        las: [1, 2],
    },
    parcours: [
        { ...autresEtudesVierges(), quand: "apres", filiere: "droit", annee: 5, prive: true },
        { ...autresEtudesVierges(), quand: "apres", filiere: "medecine", annee: 4 },
        { ...autresEtudesVierges(), quand: "double", filiere: "arts", annee: 2 },
    ],
};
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
    "circulaire plein": circulairePlein,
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
    ...Object.fromEntries(
        Object.keys(ATTACHES).flatMap((secu) =>
            Object.keys(FERMETURES).map((secuFermeture) => [`sécu ${secu} ${secuFermeture}`, { secu, secuFermeture }]),
        ),
    ),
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

    it("circulaire plein : la suite pend au bout, dans l'ordre de lecture", async () => {
        expect((await montage({})).ajustements.deborde).toBe(false);
        const { composition, pieces, ajustements } = await montage(circulairePlein);
        expect(ajustements.deborde).toBe(true);
        const hauteurs = composition.circulaire.groupes.map(
            ({ cle }) => new Box3().setFromObject(pieces.get(cle)!.groupe).getCenter(new Vector3()).z,
        );
        const premier = hauteurs.findIndex((z) => z < 0);
        expect(premier).toBeGreaterThan(composition.circulaire.groupes.findIndex(({ cle }) => cle === "embleme"));
        const pendus = hauteurs.slice(premier);
        expect(pendus.length).toBeGreaterThan(1);
        expect(pendus).toEqual([...pendus].sort((a, b) => b - a));
    });

    it("chaque filière de plus allonge le même bout, sans passer sous le socle", async () => {
        const suites = (["droit", "medecine", "staps"] as const).map((filiere) => ({
            ...autresEtudesVierges(),
            ...{ quand: "apres" as const, filiere, annee: 5 },
        }));
        const bouts = [];
        for (const nombre of [1, 2, 3]) {
            const { composition, pieces } = await montage({
                ...{ filiere: "sciences", annee: 8, surnom: "Le Maraicheh", diplomes: [3, 5, 8] },
                parcours: suites.slice(0, nombre),
            });
            const { cle } = composition.circulaire.sections[nombre];
            const { phi, groupe } = pieces.get(cle)!;
            bouts.push({ phi, bas: new Box3().setFromObject(groupe).min.z });
        }
        expect(bouts[1].bas).toBeLessThan(bouts[0].bas);
        expect(bouts[2].bas).toBeLessThanOrEqual(bouts[1].bas + 0.001);
        expect(bouts[2].bas).toBeGreaterThan(-0.236);
        expect(bouts[2].phi).toBeCloseTo(bouts[1].phi!, 0);
    });

    it("la sécu ne descend pas sous le socle, et garde sa place au milieu de l'arrière", async () => {
        const { pieces } = await montage({ secu: "sangle", secuFermeture: "mousqueton" });
        expect(new Box3().setFromObject(pieces.get("secu")!.groupe).min.z).toBeGreaterThan(-0.236);
        const cas = [{}, reponsesVierges(), reponsesMaraicheh(), circulairePlein, CAS["autres études"], CAS.retraite];
        for (const reponses of cas) {
            const { composition, pieces } = await montage({ ...reponses, secu: "oeillet" });
            const secu = pieces.get("secu")!;
            expect(secu.phi).toBe(270);
            // Aucun insigne dessous, et le bout qui pend tombe avant elle
            const { groupes } = composition.circulaire;
            const ecarts = groupes.map(({ cle }) => (270 - pieces.get(cle)!.phi! + 360) % 360);
            for (const ecart of ecarts) expect(Math.min(ecart, 360 - ecart)).toBeGreaterThan(6);
            if (reponses === circulairePlein) expect(ecarts[ecarts.length - 1]).toBeLessThan(40);
        }
    });

    it("l'anneau du haut de la croix est soudé à sa barre, seuls le maillon et la croix se balancent dessous", async () => {
        const { pieces } = await montage({ role: "gm" });
        const [{ objets, maillons }] = pieces.get("croix")!.pendants;
        const bornes = (nom: string) => {
            const boite = new Box3();
            for (const { geometrie } of atelier.bibliotheque.modele(nom).morceaux) {
                const { position } = geometrie.attributes;
                for (const i of geometrie.index!.array) {
                    boite.expandByPoint(new Vector3().fromBufferAttribute(position, i));
                }
            }
            return boite;
        };
        const [barre, maillon, croix] = ["Croix_barre", "Croix_maillon", "Croix"].map(bornes);
        expect(barre.min.y).toBeCloseTo(-0.0991, 3);
        expect(maillon.max.y).toBeGreaterThan(barre.min.y);
        expect(croix.max.y).toBeGreaterThan(maillon.min.y);
        expect(maillons).toHaveLength(2);
        for (const { objet } of maillons!) expect(objets).toContain(objet);
        // Chacun tourne autour du bas de celui qui le tient
        const [anneau, bas] = maillons!.map(({ hauteur }) => hauteur);
        expect(anneau - barre.min.y).toBeCloseTo(0.0007, 3);
        expect(bas - maillon.min.y).toBeCloseTo(0.0007, 3);
    });

    it("un insigne long et fin est posé à plat, sans basculer dans le velours", async () => {
        const insignes = ["fourchette", "lime", "epee", "faux"];
        const { pieces } = await montage({ insignes });
        for (const cle of insignes) {
            pieces.get(`ins_${cle}`)!.rigides[0].poses.forEach((pose, k) => {
                // Le velours sous l'insigne, vu depuis l'insigne : jamais au-dessus de lui, ni loin dessous
                const { x: largeur, y: hauteur } = atelier.outils.fabrique.taille(MODELES[cle]);
                const vers = pose.clone().invert();
                const dessous = veloursSous(k, vers, largeur / 2, hauteur / 2);
                expect(dessous.length, cle).toBeGreaterThan(3);
                expect(Math.max(...dessous), cle).toBeLessThan(0.0015);
                expect(Math.max(...dessous), cle).toBeGreaterThan(-0.0015);
            });
        }
    });

    it("la croix d'un ancien reste à droite, même avec un surnom", async () => {
        const { pieces } = await montage({
            ...{ filiere: "iut", annee: 3, surnom: "Le Maraicheh" },
            ...{ retraite: "gc", retraiteRuban: "droit" },
        });
        const phi = pieces.get("retraite")!.phi!;
        expect(Math.abs(((phi + 180) % 360) - 180)).toBeLessThan(50);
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
