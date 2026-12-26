import { describe, expect, it } from "vitest";
import { fichierPiece } from "../../src/components/faluche3d/workshop/bibliotheque";
import { ecussonsDe, piecesDe } from "../../src/components/faluche3d/assembly/requis";
import { type Encombrement, ranger } from "../../src/components/faluche3d/assembly/rangement";
import { BROCHES, ELUS } from "../../src/core/associationsFaluche";
import { BACS } from "../../src/core/circulaireFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { BOURREAUX, ORDRES } from "../../src/core/croixFaluche";
import { FILIERES } from "../../src/core/filieres";
import { INSIGNES, SENS_IMPORTANT } from "../../src/core/insignesVelours";
import { associationVierge, type Reponses } from "../../src/core/reponsesFaluche";
import { imageEcusson, PROVINCES, VILLES } from "../../src/core/villesFaluche";
import { reponsesExemple } from "../helpers/reponses";

const modeles = Object.keys(import.meta.glob("../../public/models/*.glb")).map((adresse) => adresse.slice(20, -4));
const images = Object.keys(import.meta.glob("../../public/images/ecussons/*"));

describe("fichiers de la faluche à monter", () => {
    /** Des réponses qui, ensemble, demandent tous les insignes. */
    const signes = {
        major: true,
        rattrapage: true,
        alternance: true,
        equivalence: true,
        quille: true,
        sabbatique: 1,
    };
    const cas: Partial<Reponses>[] = [
        {
            insignes: Object.keys(INSIGNES).filter((cle) => cle !== "singe"),
            ordres: Object.keys(ORDRES),
            elus: Object.keys(ELUS),
        },
        { insignes: ["singe"], devise: "ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789" },
        {
            filiere: "droit",
            annee: 5,
            diplomes: [3, 5],
            signes: { 2: signes },
            agregation: true,
            capes: true,
            parfait: true,
        },
        ...["avant", "apres"].map((quand) => ({
            parcours: [
                {
                    ...reponsesExemple(),
                    quand: quand as "avant",
                    filiere: "prepaSante",
                    annee: 1,
                    fin: "abandon" as const,
                },
            ],
        })),
        ...Object.keys(FILIERES).map((filiere) => ({ filiere, concours: true, role: "gm" })),
        ...Object.keys(BACS).map((bac) => ({ bac })),
        ...Object.keys(BROCHES).map((role) => ({ assos: [{ ...associationVierge(), nom: "AEPA", role }] })),
        ...Object.keys(BOURREAUX).map((bourreau) => ({ role: "bourreau", bourreau, evequeRetraite: true })),
        ...[true, false].map((retraiteGC) => ({ retraite: "gm" as const, retraiteRuban: "sciences", retraiteGC })),
        { retraite: "gc" },
    ];
    const demandes = new Set(cas.flatMap((r) => piecesDe(composer({ ...reponsesExemple(), ...r }))).map(fichierPiece));

    it("chaque insigne a son modèle", () => {
        expect([...demandes].filter((piece) => !modeles.includes(piece))).toEqual([]);
    });

    it("aucun modèle n'est inutile", () => {
        const lecture = ["base", "faluche-maraicheh"];
        expect(modeles.filter((modele) => !demandes.has(modele) && !lecture.includes(modele))).toEqual([]);
    });

    it("chaque image d'écusson existe, et toutes servent", () => {
        const adresses = [...Object.keys(VILLES), ...Object.keys(PROVINCES)]
            .map(imageEcusson)
            .filter((x) => x !== null);
        expect(
            adresses.map((adresse) => `../../public${adresse}`).filter((adresse) => !images.includes(adresse)),
        ).toEqual([]);
        const nouvelles = images.filter((image) => image.endsWith(".webp"));
        expect(nouvelles.filter((image) => !adresses.includes(image.slice(12)))).toEqual([]);
    });

    it("les écussons à charger sont ceux des rubans et de la croix", () => {
        expect(ecussonsDe(composer({ ...reponsesExemple(), croixRuban: "ville" }))).toEqual([
            "Amiens",
            "Picardie",
            "Saint-Quentin",
            "Amiens",
        ]);
    });
});

describe("rangement des insignes du velours", () => {
    const rayon = (distance: number) => Math.min(distance, 13.7);
    const libre = (angle: number, distance: number) => angle > -5 && angle < 60 && distance > 6;
    const MESURES = Array.from({ length: 90 }, (_, i) => [1.2 + (i % 5) * 0.4, 1 + (i % 7) * 0.35]);
    /** Insignes rectangulaires, un sur trois à garder droit. */
    const insignes = (nombre: number): Encombrement[] =>
        MESURES.slice(0, nombre).map(([largeur, longueur], i) => ({
            nom: `insigne ${i}`,
            droit: i % 3 === 0,
            contour: Array.from({ length: 41 }, (_, k) => (k / 40 - 0.5) * longueur).flatMap(
                (y): Encombrement["contour"] => [-0.5, -0.25, 0, 0.25, 0.5].map((x) => [x * largeur, y]),
            ),
        }));
    const rangerEssai = (nombre: number) => ranger(insignes(nombre), libre, rayon, () => 0);

    it.each([1, 6, 15, 90])("%i insignes ne se chevauchent pas", (nombre) => {
        const { echelle, places } = rangerEssai(nombre);
        const poses = places.flatMap((place, i) => (place ? [{ ...place, mesures: MESURES[i] }] : []));
        if (nombre <= 15) expect(poses).toHaveLength(nombre);
        if (nombre === 90) expect(poses.length).toBeLessThan(nombre);
        for (const [i, a] of poses.entries()) {
            const [c, s] = [Math.cos((a.penche * Math.PI) / 180), Math.sin((a.penche * Math.PI) / 180)];
            for (const b of poses.slice(i + 1)) {
                // Le milieu de l'un, dans le repère de l'autre
                const x = ((b.angle - a.angle) * Math.PI * rayon((a.distance + b.distance) / 2)) / 180;
                const y = a.distance - b.distance;
                const [u, v] = [Math.abs(x * c + y * s), Math.abs(y * c - x * s)];
                const [largeur, longueur] = a.mesures;
                expect(u > (largeur / 2) * echelle || v > (longueur / 2) * echelle).toBe(true);
            }
        }
    });

    it("la même faluche est toujours cousue pareil, un peu de travers", () => {
        const { places } = rangerEssai(8);
        expect(rangerEssai(8).places).toEqual(places);
        expect(new Set(places.map((place) => place!.distance)).size).toBeGreaterThan(4);
        expect(places.filter((_, i) => i % 3).some((place) => Math.abs(place!.penche) > 5)).toBe(true);
    });

    it("un insigne de plus ne bouge pas les autres tant qu'il y a de la place", () => {
        expect(rangerEssai(6).places.slice(0, 5)).toEqual(rangerEssai(5).places);
    });

    it("les insignes dont le sens compte restent droits", () => {
        const { places } = rangerEssai(20);
        expect(places.filter((_, i) => i % 3 === 0).every((place) => place!.penche === 0)).toBe(true);
        const retournes = Object.values(INSIGNES).filter(({ envers, circulaire }) => envers && !circulaire);
        expect(retournes.filter(({ piece }) => !SENS_IMPORTANT.has(piece))).toEqual([]);
    });
});
