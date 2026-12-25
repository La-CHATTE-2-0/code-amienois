import { describe, expect, it } from "vitest";
import { ASSOS, ASSOS_MAX, BROCHES, ELUS } from "../../src/core/associationsFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { COULEURS } from "../../src/core/couleursFaluche";
import { BOURREAUX, bourreauDe, CROIX, croixDe, ORDRES } from "../../src/core/croixFaluche";
import { FILIERES } from "../../src/core/filieres";
import { INSIGNES } from "../../src/core/insignesVelours";
import {
    type AssociationChoisie,
    associationVierge,
    type Reponses,
    reponsesExemple,
    reponsesVierges,
    type VilleEtude,
} from "../../src/core/reponsesFaluche";
import { VILLES } from "../../src/core/villesFaluche";

const vierge = (r: Partial<Reponses> = {}) => composer({ ...reponsesVierges(), ...r });
const exemple = (r: Partial<Reponses> = {}) => composer({ ...reponsesExemple(), ...r });
const asso = (nom: string, r: Partial<AssociationChoisie> = {}) => ({ ...associationVierge(), nom, ...r });
const cles = (liste: { cle: string }[]) => liste.map(({ cle }) => cle);

describe("composition de la faluche", () => {
    it("une faluche vierge ne porte rien et n'a rien à lire", () => {
        const { circulaire, croix, retraite, elu, abeille, velours, separes, ...listes } = vierge();
        expect([croix, retraite, elu, abeille, velours, separes]).toEqual([null, null, null, null, null, false]);
        for (const [nom, liste] of Object.entries(listes)) expect(liste, nom).toEqual([]);
        expect([circulaire.groupes, circulaire.sections, circulaire.liseres]).toEqual([[], [], []]);
    });

    it("l'exemple porte ses rubans, ses insignes et sa croix", () => {
        const { villes, assos, officiels, croix, separes } = exemple();
        expect(villes.map(({ place, ecusson }) => [place, ecusson])).toEqual([
            ["etude", "Amiens"],
            ["province", "Picardie"],
            ["naissance", "Saint-Quentin"],
        ]);
        expect(cles(assos)).toEqual(["asso_AEPA"]);
        expect(separes).toBe(true);
        expect(croix).toMatchObject({ email: true, insignes: ["Caducee_pharma"] });
        expect(officiels).toMatchObject([
            { cle: "ciseaux", indice: "19", exposant: "" },
            { cle: "squelette", envers: true },
            { cle: "chameau", envers: false },
            { cle: "cochon", envers: true },
            { cle: "integrateur", envers: false },
            { cle: "hache" },
        ]);
    });

    it("chaque pièce montée a sa ligne de lecture", () => {
        const c = exemple({
            insignes: Object.keys(INSIGNES).filter((cle) => cle !== "singe"),
            ordres: Object.keys(ORDRES),
            elus: Object.keys(ELUS),
            retraite: "gc",
        });
        const montees = [
            ...c.circulaire.groupes,
            ...c.villes,
            ...c.assos,
            ...c.officiels,
            ...c.ordres,
            c.croix!,
            c.retraite!,
        ];
        expect(cles(c.lignes)).toEqual(expect.arrayContaining([...cles(montees), "elu"]));
    });
});

describe("villes et associations", () => {
    const places = (villes: VilleEtude[]) =>
        exemple({ villes })
            .villes.filter(({ place }) => place.startsWith("etude"))
            .map(({ cle, place, annee }) => [cle, place, annee]);

    it("les villes d'étude vont de l'avant vers l'arrière, avec l'année d'arrivée", () => {
        const lille = { nom: "Lille", quand: "avant", annee: 2019 } as const;
        const reims = { nom: "Reims", quand: "apres", annee: 2022 } as const;
        expect(places([lille])).toEqual([
            ["ville_Lille", "etudeAvant", ""],
            ["etude", "etude", "19"],
        ]);
        expect(places([reims, lille])).toEqual([
            ["ville_Lille", "etudeAvant", ""],
            ["etude", "etude", "19"],
            ["ville_Reims", "etudeArriere", "22"],
        ]);
        expect(places([{ nom: "Amiens", quand: "avant", annee: "" }])).toHaveLength(1);
    });

    it("toutes les villes de naissance se montent ; une province sans couleurs connues est signalée", () => {
        for (const villeNaissance of Object.keys(VILLES)) {
            const { villes, lignes } = vierge({ villeNaissance });
            const manque = lignes.some(({ statut }) => statut === "choix");
            expect(villes, villeNaissance).toHaveLength(manque ? 1 : 2);
        }
    });

    it("un ruban par association, sans doublon ni ligne vide, cinq au plus", () => {
        const portees = (...assos: AssociationChoisie[]) => cles(exemple({ assos }).assos);
        expect(portees(asso("CMA"), asso("AEPA"), asso("CMA"), asso(""))).toEqual(["asso_CMA", "asso_AEPA"]);
        expect(portees(...Object.keys(ASSOS).map((nom) => asso(nom)))).toHaveLength(ASSOS_MAX);
    });

    it("broche du rôle et années passées dans l'association", () => {
        const portee = (r: Partial<AssociationChoisie>) => exemple({ assos: [asso("AEPA", r)] }).assos[0];
        for (const [role, broche] of Object.entries(BROCHES)) expect(portee({ role }).broche).toBe(broche);
        expect(portee({ role: "bureau" }).broche).toBeNull();
        expect(portee({ de: "2019", a: "2021" }).annees).toEqual(["19", "20", "21"]);
        expect(portee({ de: "2021", a: "2019" }).annees).toEqual(["21"]);
        expect(portee({ de: "1990", a: "2020" }).annees).toHaveLength(6);
    });

    it("la devise perd ses accents, un autre alphabet est signalé", () => {
        expect(exemple({ devise: "Dura lex, sed l'été" }).devise).toEqual(["DURA", "LEX", "SED", "L", "ETE"]);
        const grecque = exemple({ devise: "γνῶθι" });
        expect(grecque.devise).toEqual([]);
        expect(grecque.lignes.some(({ quoi, statut }) => quoi.includes("grec") && statut === "choix")).toBe(true);
    });
});

describe("velours", () => {
    it("chaque insigne coché est posé une fois et expliqué", () => {
        for (const [cle, { circulaire, asso: associatif }] of Object.entries(INSIGNES)) {
            const c = exemple({ insignes: [cle, cle] });
            const posees = circulaire ? c.circulaire.groupes : associatif ? [c.abeille!] : c.officiels;
            expect(
                cles(posees).filter((x) => x === `ins_${cle}`),
                cle,
            ).toHaveLength(1);
            expect(cles(c.lignes), cle).toContain(`ins_${cle}`);
        }
    });

    it("le potager n'est pas proposé", () => {
        for (const { nom } of Object.values(INSIGNES)) {
            expect(nom).not.toMatch(/navet|poireau|tomate|betterave|chou-|choux|carotte/i);
        }
    });

    it("le cochon ouvre le circulaire en santé, sauf en pharmacie où il reste sur le velours", () => {
        for (const [filiere, { sante }] of Object.entries(FILIERES)) {
            const { circulaire, officiels } = exemple({ filiere });
            const surCirculaire = !!sante && filiere !== "pharmacie";
            expect(circulaire.groupes[0].cle === "cochon", filiere).toBe(surCirculaire);
            expect(cles(officiels).includes("cochon"), filiere).toBe(!surCirculaire);
        }
    });

    it("le singe reste seul, seul le grelot de l'ordre est gardé", () => {
        const c = exemple({
            insignes: ["ancre", "singe"],
            ordres: Object.keys(ORDRES),
            grelot: "chevalier",
            grelotFiliere: "droit",
        });
        expect(cles(c.officiels)).toEqual(["ins_singe"]);
        expect(cles(c.ordres)).toEqual(["grelot"]);
        expect(cles(c.lignes)).not.toContain("ins_ancre");
    });

    it("l'abeille associative demande une association", () => {
        expect(exemple({ insignes: ["abeilleAsso"] }).abeille).not.toBeNull();
        const { abeille, lignes } = exemple({ assos: [], insignes: ["abeilleAsso"] });
        expect(abeille).toBeNull();
        expect(lignes.some(({ sens }) => sens.includes("association"))).toBe(true);
    });
});

describe("croix, bourreau et évêque", () => {
    it("seules les filières de l'historique ont une croix d'office", () => {
        for (const filiere of Object.keys(FILIERES)) {
            const { croix, lignes } = vierge({ filiere, role: "gm" });
            expect(!!croix, filiere).toBe(!!croixDe(filiere));
            if (!croix)
                expect(
                    lignes.some(({ zone, statut }) => zone === "croix" && statut === "choix"),
                    filiere,
                ).toBe(true);
        }
        for (const { ruban, filieres } of Object.values(CROIX)) {
            for (const filiere of [ruban, ...filieres]) expect(FILIERES[filiere]).toBeDefined();
        }
    });

    it("émail blanc pour un Grand Maître seulement, blason sur une croix de ville", () => {
        expect(exemple({ role: "gm" }).croix?.email).toBe(true);
        expect(exemple({ role: "gc" }).croix?.email).toBe(false);
        expect(exemple({ croixRuban: "ville" }).croix).toMatchObject({ blason: "Amiens", insignes: [] });
    });

    it("signe de la croix à la retraite", () => {
        const signe = (r: Partial<Reponses>) => exemple({ role: "", ...r }).retraite?.insignes[0];
        expect(signe({ retraite: "gc" })).toBe("Lune");
        expect(signe({ retraite: "gm", retraiteGC: true })).toBe("Soleil");
        expect(signe({ retraite: "gm" })).toBe("Tete_femurs");
        expect(signe({ retraite: "gm", retraiteRuban: "sciences" })).toBe("Tete_mort");
    });

    it("un seul rôle actif, à gauche ; ceux à la retraite se cumulent, à droite", () => {
        const c = exemple({ role: "eveque", retraite: "gc", bourreauRetraite: "sciences", evequeRetraite: true });
        expect(c.croix).toBeNull();
        expect(c.retraite).not.toBeNull();
        expect(c.pendus.map(({ cle, droite }) => [cle, droite])).toEqual([
            ["eveque", false],
            ["bourreauRetraite", true],
            ["evequeRetraite", true],
        ]);
    });

    it("chaque ruban de bourreau garde ses insignes dans sa largeur", () => {
        expect(["pharmacie", "kine", "iut", "dentaire"].map(bourreauDe)).toEqual([
            "pharmacie",
            "sageFemme",
            "interFilieres",
            "",
        ]);
        for (const [bourreau, { nom }] of Object.entries(BOURREAUX)) {
            const [ruban] = vierge({ role: "bourreau", bourreau }).pendus;
            for (const { x, y } of ruban.pieces) {
                expect(Math.abs(x), nom).toBeLessThan(18);
                expect(y, nom).toBeLessThan(ruban.longueur);
            }
        }
    });
});

describe("ordres et Honoris Causa", () => {
    it("le grelot prend les couleurs des deux filières", () => {
        const [chevalier] = exemple({ grelot: "chevalier", grelotFiliere: "sciences" }).ordres;
        expect(chevalier).toMatchObject({
            cordes: [FILIERES.pharmacie.couleurs[0], FILIERES.sciences.couleurs[0]],
            grelots: ["or"],
        });
        const [grand] = exemple({ grelot: "grand", grelotFiliere: "droit" }).ordres;
        expect(grand).toMatchObject({ grelots: ["or", "argent", "or"] });
        expect(grand.cordes).toHaveLength(3);
        expect(exemple({ grelot: "chevalier" }).ordres).toEqual([]);
    });

    it("Honoris Causa : satin blanc, velours amarante ou noir, ni études ni croix", () => {
        const { velours, circulaire, croix, officiels } = exemple({ type: "honoris" });
        expect(velours).toBe(COULEURS.amarante);
        expect(circulaire.sections).toMatchObject([{ matiere: "satin", couleurs: [COULEURS.blanc] }]);
        expect(cles(circulaire.groupes)).toEqual(["honoris", "causa"]);
        expect([croix, officiels]).toEqual([null, []]);
        expect(exemple({ type: "honoris", couleurVelours: "noir" }).velours).toBeNull();
    });
});
