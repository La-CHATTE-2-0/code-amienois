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
    type AutresEtudes,
    autresEtudesVierges,
    type Reponses,
    reponsesVierges,
    type VilleEtude,
} from "../../src/core/reponsesFaluche";
import { PROVINCES, VILLES } from "../../src/core/villesFaluche";
import { reponsesExemple } from "../helpers/reponses";

const vierge = (r: Partial<Reponses> = {}) => composer({ ...reponsesVierges(), ...r });
const exemple = (r: Partial<Reponses> = {}) => composer({ ...reponsesExemple(), ...r });
const asso = (nom: string, r: Partial<AssociationChoisie> = {}) => ({ ...associationVierge(), nom, ...r });
const cles = (liste: { cle: string }[]) => liste.map(({ cle }) => cle);

describe("composition de la faluche", () => {
    it("une faluche vierge ne porte rien et n'a rien à lire", () => {
        const { circulaire, croix, retraite, elu, abeille, secu, velours, separes, ...listes } = vierge();
        expect([croix, retraite, elu, abeille, secu, velours, separes]).toEqual([
            null,
            null,
            null,
            null,
            null,
            null,
            false,
        ]);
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

    it("pas d'abeille au circulaire si une année a été refaite ou passée au rattrapage", () => {
        const abeille = (r: Partial<Reponses>) =>
            cles(vierge({ filiere: "medecine", annee: 3, parfait: true, ...r }).circulaire.groupes).includes("parfait");
        const autre = (r: Partial<AutresEtudes>) => ({
            parcours: [{ ...autresEtudesVierges(), filiere: "droit", annee: 2, ...r }],
        });
        expect(abeille({})).toBe(true);
        expect(abeille(autre({}))).toBe(true);
        expect(abeille({ signes: { 2: { major: true } } })).toBe(true);
        expect(abeille({ fois: { 2: 2 } })).toBe(false);
        expect(abeille({ signes: { 2: { rattrapage: true } } })).toBe(false);
        for (const quand of ["avant", "apres", "double"] as const) {
            expect(abeille(autre({ quand, fois: { 1: 2 } })), quand).toBe(false);
            expect(abeille(autre({ quand, signes: { 1: { rattrapage: true } } })), quand).toBe(false);
        }
        const pass = { filiere: "prepaSante", annee: 1 };
        expect(abeille(autre(pass))).toBe(true);
        expect(abeille(autre({ ...pass, signes: { 1: { rattrapage: true } } }))).toBe(false);
        // Une année qui n'est plus dans le cursus ne compte pas
        expect(abeille({ fois: { 5: 2 } })).toBe(true);
    });

    it("chaque ville garde son écusson, quelle que soit l'autre", () => {
        const manques: string[] = [];
        for (const villeEtude of Object.keys(VILLES)) {
            for (const [villeNaissance, { province }] of Object.entries(VILLES)) {
                const ecussons = vierge({ villeEtude, villeNaissance }).villes.map(({ ecusson }) => ecusson);
                const attendus = [villeEtude, ...(PROVINCES[province] ? [province] : []), villeNaissance];
                if (ecussons.join() !== attendus.join()) manques.push(`${villeEtude}, ${villeNaissance}`);
            }
        }
        expect(manques).toEqual([]);
    });

    it("deux chiffres suffisent pour une année", () => {
        const avec = (bac: string, change: string, de: string, a: string, cousueAnnee: string) =>
            exemple({
                bacAnnee: bac,
                villes: [{ nom: "Lille", quand: "apres", annee: change }],
                assos: [asso("AEPA", { role: "membre", de, a })],
                cousueAnnee,
            });
        const courte = avec("17", "21", "98", "01", "09");
        expect(courte).toEqual(avec("2017", "2021", "1998", "2001", "2009"));
        expect(courte.assos[0].annees).toEqual(["98", "99", "00", "01"]);
        expect(courte.lignes.map(({ sens }) => sens)).toContain("bac scientifique, spécialité SVT obtenu en 2017");
        expect(avec("201", "2", "20 17", "abc", "1900")).toEqual(avec("", "", "", "", ""));
    });

    it("à Amiens, les ciseaux restent un choix et leur année est celle du baptême", () => {
        const ciseaux = (r: Partial<Reponses>) =>
            exemple(r).lignes.filter(({ cle }) => cle === "ciseaux");
        expect(ciseaux({ cousueAnnee: "" }).map(({ aConfirmer }) => aConfirmer)).toEqual([false, true]);
        expect(ciseaux({ cousueAnnee: "", villeEtude: "Lille" })).toHaveLength(1);
        expect(ciseaux({ cousueAnnee: 2019 }).map(({ sens }) => sens)).toEqual([
            expect.stringContaining("en 2019, l'année de son baptême"),
        ]);
        expect(ciseaux({ cousue: false, cousueAnnee: 2019 })).toEqual([]);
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

describe("choix de la filière", () => {
    it("chaque filière est dans un seul groupe, les sciences d'abord", () => {
        const groupes = Object.values(CROIX).map(({ filieres }) => filieres);
        expect(groupes.flat().sort()).toEqual(Object.keys(FILIERES).sort());
        expect(groupes.map(([premiere]) => premiere)).toEqual([
            ...["sciences", "droit", "sageFemme", "pharmacie", "medecine"],
        ]);
    });
});

describe("textes de la lecture", () => {
    const lues = (r: Partial<Reponses>) => exemple(r).lignes.map(({ quoi, sens }) => `${quoi} : ${sens}`);

    it("une phrase courte par pièce, qui parle de la personne", () => {
        const textes = lues({
            filiere: "sageFemme",
            annee: 2,
            fois: { 2: 2 },
            cousueAnnee: 23,
            cousueBizut: true,
            role: "gm",
            assos: [asso("AESFA", { role: "tresorier", de: 21, a: 22 })],
            nombres: { hache: 2 },
        });
        expect(textes).toEqual(
            expect.arrayContaining([
                "Circulaire en velours fiolet : Sage-femme",
                "Moivre bleu : études dans le public",
                "Étoile argentée : a redoublé sa 2e année",
                "Ciseaux : a cousu ses rubans en 2023, l'année de son baptême, encore bizut",
                "2 haches : deux prises de guerre",
                "AESFA : trésorier, de 2021 à 2022",
                "Croix : Grand Maître Inter-Velours (sage-femme), en activité",
            ]),
        );
        expect(textes.filter((texte) => /article \d|code/i.test(texte))).toEqual([]);
    });

    it("la sécu est facultative et se lit en une ligne", () => {
        const secu = (r: Partial<Reponses>) => lues(r).filter((texte) => texte.startsWith("Sécu"));
        expect(secu({})).toEqual([]);
        expect(secu({ secu: "oeillet" })).toEqual(["Sécu : chaîne sur œillet, avec maillon rapide"]);
        expect(secu({ type: "honoris", secu: "sangle" })).toHaveLength(1);
    });

    it("le bourreau Inter-Velours est nommé comme sa croix", () => {
        const [texte] = lues({ filiere: "infirmier", role: "bourreau" }).filter((x) =>
            x.startsWith("Ruban de bourreau"),
        );
        expect(texte).toBe("Ruban de bourreau : bourreau Inter-Velours (sage-femme), en activité");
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
            const manque = lignes.some(({ aConfirmer }) => aConfirmer);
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
        const aChoisir = (role: string) =>
            exemple({ assos: [asso("AEPA", { role })] }).lignes.some(({ aConfirmer }) => aConfirmer);
        expect([aChoisir(""), aChoisir("bureau")]).toEqual([true, false]);
        expect(portee({ de: "2019", a: "2021" }).annees).toEqual(["19", "20", "21"]);
        expect(portee({ de: "2021", a: "2019" }).annees).toEqual(["21"]);
        expect(portee({ de: "1990", a: "2020" }).annees).toHaveLength(6);
    });

    it("la devise perd ses accents, un autre alphabet est signalé", () => {
        expect(exemple({ devise: "Dura lex, sed l'été" }).devise).toEqual(["DURA", "LEX", "SED", "L", "ETE"]);
        const grecque = exemple({ devise: "γνῶθι" });
        expect(grecque.devise).toEqual([]);
        expect(grecque.lignes.some(({ quoi, aConfirmer }) => quoi.includes("grec") && aConfirmer)).toBe(true);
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

    it("chaque insigne qui se cumule a son propre nombre, et une seule ligne", () => {
        const { officiels, lignes } = exemple({
            insignes: ["champagne", "bordeaux", "ancre"],
            nombres: { champagne: 3, bordeaux: 2, hache: 2, ancre: 5, epee: 4 },
        });
        const fois = (cle: string) => cles(officiels).filter((x) => x === cle).length;
        expect(["ins_champagne", "ins_bordeaux", "hache"].map(fois)).toEqual([3, 2, 2]);
        // L'ancre ne se cumule pas, l'épée n'est pas cochée
        expect(["ins_ancre", "ins_epee"].map(fois)).toEqual([1, 0]);
        expect(lignes.filter(({ cle }) => cle === "ins_champagne").map(({ quoi }) => quoi)).toEqual([
            "3 bouteilles de champagne",
        ]);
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

    it("le singe reste seul ; ce qui pend à l'arrière est gardé", () => {
        const c = exemple({
            insignes: ["ancre", "singe"],
            ordres: Object.keys(ORDRES),
            grelot: "chevalier",
            grelotFiliere: "droit",
        });
        expect(cles(c.officiels)).toEqual(["ins_singe"]);
        expect(cles(c.ordres)).toEqual(["grelot", "ordre_charlottes"]);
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
    it("chacun porte la croix et le ruban de bourreau de la filière qui baptise son groupe", () => {
        for (const filiere of Object.keys(FILIERES)) {
            const { croix, pendus } = vierge({ filiere, role: "gm" });
            expect(croix?.couleurs, filiere).toEqual(FILIERES[CROIX[croixDe(filiere)].ruban].couleurs);
            expect(croix?.insignes.length, filiere).toBeGreaterThan(0);
            expect(pendus).toEqual([]);
            expect(vierge({ filiere, role: "bourreau" }).pendus, filiere).toHaveLength(1);
        }
        expect(["iae", "social", "thanatologie", "kine", "dentaire", "preparateur"].map(croixDe)).toEqual([
            ...["droit", "droit", "droit", "medecine", "medecine", "interVelours"],
        ]);
        expect(vierge({ role: "gm" }).lignes.some(({ zone, aConfirmer }) => zone === "croix" && aConfirmer)).toBe(true);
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
        expect(["pharmacie", "infirmier", "iut", "dentaire"].map(bourreauDe)).toEqual([
            ...["pharmacie", "sageFemme", "interFilieres", "medecine"],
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
