import { describe, expect, it } from "vitest";
import { fichierPiece } from "../../src/components/faluche3d/workshop/bibliotheque";
import { ecussonsDe, piecesDe } from "../../src/components/faluche3d/assembly/requis";
import { ranger } from "../../src/components/faluche3d/assembly/rangement";
import { BROCHES, ELUS } from "../../src/core/associationsFaluche";
import { BACS } from "../../src/core/circulaireFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { BOURREAUX, ORDRES } from "../../src/core/croixFaluche";
import { FILIERES } from "../../src/core/filieres";
import { INSIGNES } from "../../src/core/insignesVelours";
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
        sabbatique: true,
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

    it("une rangée tant qu'elle suffit, puis tout le velours, dessous compris", () => {
        const bas = (nombre: number) => {
            const insignes = Array.from({ length: nombre }, () => ({ largeur: 1.5, longueur: 2 }));
            const { echelle, places } = ranger(insignes, libre, rayon);
            return places.map((place) => place!.distance + echelle);
        };
        expect(new Set(bas(4)).size).toBe(1);
        const rangees = bas(20);
        expect(Math.max(...rangees)).toBeGreaterThan(bas(4)[0] + 1);
        expect(Math.min(...rangees)).toBeLessThan(bas(4)[0] - 1);
    });

    it.each([1, 6, 15, 90])("%i insignes ne se chevauchent pas", (nombre) => {
        const insignes = Array.from({ length: nombre }, (_, i) => ({
            largeur: 1.2 + (i % 5) * 0.4,
            longueur: 1 + (i % 7) * 0.35,
        }));
        const { echelle, places } = ranger(insignes, libre, rayon);
        const poses = places.flatMap((place, i) => (place ? [{ ...place, ...insignes[i] }] : []));
        if (nombre <= 6) expect(poses).toHaveLength(nombre);
        if (nombre === 90) expect(poses.length).toBeLessThan(nombre);
        for (const [i, a] of poses.entries()) {
            for (const b of poses.slice(i + 1)) {
                if (Math.abs(a.distance - b.distance) >= ((a.longueur + b.longueur) / 2) * echelle) continue;
                const ecart = ((Math.abs(a.angle - b.angle) * Math.PI) / 180) * rayon(Math.min(a.distance, b.distance));
                expect(ecart).toBeGreaterThan(((a.largeur + b.largeur) / 2) * echelle - 0.05);
            }
        }
    });
});
