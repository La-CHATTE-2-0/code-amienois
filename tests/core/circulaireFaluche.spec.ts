import { describe, expect, it } from "vitest";
import { BACS, enchainer, type GroupeCirculaire } from "../../src/core/circulaireFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { COULEURS } from "../../src/core/couleursFaluche";
import { ANNEES_MAX, CURSUS, sigleAnnee, SUITE_MAX } from "../../src/core/cursus";
import { FILIERES } from "../../src/core/filieres";
import { type AutresEtudes, autresEtudesVierges, type Reponses, reponsesVierges } from "../../src/core/reponsesFaluche";
import { reponsesExemple } from "../helpers/reponses";

const vierge = (r: Partial<Reponses> = {}) => composer({ ...reponsesVierges(), regiment: "RI", ...r }).circulaire;
const exemple = (r: Partial<Reponses> = {}) => composer({ ...reponsesExemple(), ...r }).circulaire;
const etudes = (r: Partial<AutresEtudes>): AutresEtudes => ({ ...autresEtudesVierges(), regiment: "RI", ...r });
type Circulaire = ReturnType<typeof vierge>;
const cles = ({ groupes }: Circulaire) => groupes.map(({ cle }) => cle);
/** Pièces dans l'ordre de lecture, « * » pour l'argent. */
const pieces = ({ groupes }: Circulaire) =>
    groupes.flatMap((g) => g.pieces.map(({ piece, metal }) => piece + (metal === "argent" ? "*" : "")));
const rubans = ({ sections }: Circulaire) => sections.map(({ couleurs }) => couleurs[0]);
const etoiles = ({ groupes }: Circulaire) => groupes.filter((g) => g.pieces[0].piece === "Etoile").length;
const moivres = (groupes: GroupeCirculaire[]) => groupes.filter((g) => g.moivre);
const filieres = Object.keys(FILIERES);
const sansDoublon = (liste: string[]) => new Set(liste).size === liste.length;

describe("cursus", () => {
    it("chaque durée d'études correspond à une filière, chaque diplôme tombe pendant les études", () => {
        for (const cle of Object.keys(CURSUS)) expect(FILIERES[cle], cle).toBeDefined();
        for (const [cle, { duree, diplomes }] of Object.entries(FILIERES)) {
            for (const annee of Object.keys(diplomes)) expect(+annee, cle).toBeLessThanOrEqual(duree);
        }
    });

    it("les années portent le sigle de leur cycle", () => {
        expect([1, 3, 4, 5, 6, 8, 9].map((annee) => sigleAnnee(FILIERES.droit, annee))).toEqual([
            "L1",
            "L3",
            "M1",
            "M2",
            "D1",
            "D3",
            "",
        ]);
        expect(sigleAnnee(FILIERES.medecine, 4)).toBe("");
    });
});

describe("circulaire d'une seule filière", () => {
    it("l'exemple se lit dans l'ordre", () => {
        expect(pieces(exemple())).toEqual([
            "L_A",
            "L_D",
            "Phi",
            "Epsilon",
            "L_1",
            "L_6",
            "Caducee_pharma",
            "Etoile",
            "Etoile",
            "Etoile*",
            "Etoile",
        ]);
    });

    it("chaque réponse seule se pose sans rien d'autre", () => {
        expect(cles(vierge({ initiales: "AD" }))).toEqual(["initiales"]);
        expect(vierge({ initiales: "AD" }).sections).toEqual([]);
        for (const bac of Object.keys(BACS)) vierge({ bac, bacAnnee: 2019, bacPlus: "I" });
        expect(cles(vierge({ bac: "S-SVT" }))).toEqual(["bac"]);
    });

    it("le surnom vient avant les initiales, sur deux lignes s'il a plusieurs mots", () => {
        const lire = (surnom: string) => {
            const { groupes } = vierge({ surnom, initiales: "AL" });
            const { pieces, sous = [] } = groupes[0];
            const mots = (ligne: typeof sous) =>
                ligne.map((x) => ("piece" in x ? (x.espace ? " " : "") + x.piece.slice(2) : "")).join("");
            return [groupes.map(({ cle }) => cle).join(" "), mots(pieces), mots(sous)];
        };
        expect(lire("Tournesol")).toEqual(["surnom initiales", "TOURNESOL", ""]);
        expect(lire("Le Maraicheh")).toEqual(["surnom initiales", "LE", "MARAICHEH"]);
        expect(lire("  l'Éternel petit-prince noir ")).toEqual(["surnom initiales", "L ETERNEL PETIT", "PRINCE NOIR"]);
        expect(vierge({ surnom: " ?! " }).groupes).toEqual([]);
    });

    it("les filières en lettres peuvent être en petit, les autres n'en tiennent pas compte", () => {
        const tailles = (r: Partial<Reponses>) =>
            vierge({ lettres: "petites", ...r }).groupes[0].pieces.map(({ taille }) => taille);
        expect(tailles({ filiere: "iut" })).toEqual([0.5, 0.5, 0.5]);
        expect(tailles({ filiere: "iut", lettres: "" })).toEqual([1, 1, 1]);
        expect(tailles({ filiere: "militaire" })).toEqual([0.5, 0.5]);
        expect(tailles({ filiere: "droit" })).toEqual([1]);
    });

    it("sans année choisie, le ruban et l'emblème sont là, sans étoile", () => {
        for (const filiere of filieres) {
            for (const concours of [false, true]) {
                const circulaire = vierge({ filiere, concours });
                expect(circulaire.sections, filiere).toHaveLength(1);
                expect(etoiles(circulaire), filiere).toBe(0);
            }
        }
    });

    it("une étoile dorée par année, une argentée par redoublement, dans toutes les filières", () => {
        for (const filiere of filieres) {
            for (const annee of [1, 5, 9, ANNEES_MAX]) {
                expect(etoiles(vierge({ filiere, annee })), filiere).toBe(annee);
                const refaites = vierge({ filiere, annee, fois: { 1: 4, [annee]: 3 } });
                expect(etoiles(refaites), filiere).toBe(annee === 1 ? 3 : annee + 5);
                expect(sansDoublon(cles(refaites)), filiere).toBe(true);
            }
        }
    });

    it("une année ne se compte pas plus de quatre fois", () => {
        const argentees = (fois: number) =>
            pieces(exemple({ fois: { 3: fois } })).filter((x) => x === "Etoile*").length;
        expect([1, 2, 3, 4, 9].map(argentees)).toEqual([0, 1, 2, 3, 3]);
    });

    it("un seul moivre, sous la première étoile", () => {
        for (const filiere of filieres) {
            const annees = vierge({ filiere, annee: 3 }).groupes.filter(({ cle }) => cle.startsWith("annee"));
            expect(annees[0].moivre, filiere).toBeTruthy();
            expect(moivres(annees), filiere).toHaveLength(1);
        }
    });

    it("l'emblème est remis à chaque nouveau cycle, sauf en santé", () => {
        expect(cles(vierge({ filiere: "droit", annee: 8 }))).toEqual([
            "embleme",
            "annee1",
            "annee2",
            "annee3",
            "embleme4",
            "annee4",
            "annee5",
            "embleme6",
            "annee6",
            "annee7",
            "annee8",
        ]);
        for (const filiere of filieres.filter((cle) => FILIERES[cle].sante)) {
            const emblemes = cles(vierge({ filiere, annee: ANNEES_MAX })).filter((cle) => cle.startsWith("embleme"));
            expect(emblemes, filiere).toHaveLength(1);
        }
    });

    it("une entrée directe en master commence à la quatrième année", () => {
        expect(cles(vierge({ filiere: "iae", entree: 1, annee: 5 }))).toEqual(["embleme", "annee4", "annee5"]);
        expect(etoiles(vierge({ filiere: "medecine", entree: 1, annee: 2 }))).toBe(2);
    });

    it("un diplôme se pose après son année, avant le nouvel emblème, et n'est jamais supposé", () => {
        const diplome = vierge({ filiere: "sciences", annee: 4, diplomes: [3] });
        expect(cles(diplome).slice(3)).toEqual(["annee3", "diplome3", "embleme4", "annee4"]);
        expect(cles(vierge({ filiere: "droit", annee: 5 })).join()).not.toContain("diplome");
        expect(cles(vierge({ filiere: "droit", annee: 2, diplomes: [3] })).join()).not.toContain("diplome");
    });

    it("chaque signe d'année prend sa place", () => {
        const circulaire = vierge({
            filiere: "droit",
            annee: 5,
            diplomes: [3],
            fois: { 2: 2, 4: 3 },
            agregation: true,
            capes: true,
            signes: {
                1: { alternance: true, etranger: "Italie" },
                2: { rattrapage: true, perte: true },
                3: { major: true, sabbatique: 1 },
                4: { equivalence: true },
                5: { quille: true },
            },
        });
        expect(pieces(circulaire)).toEqual([
            ...["Balance", "Etoile", "Etoile", "Etoile*", "Vache", "Etoile", "Large_palme", "Double_palme", "L_0"],
            ...["Balance", "L_E", "Etoile", "Petit_a", "Petit_c", "Simple_palme"],
        ]);
        const { annee1, annee2, annee2r, annee5 } = Object.fromEntries(circulaire.groupes.map((g) => [g.cle, g]));
        expect(annee1.sous).toMatchObject([{ piece: "L_A" }, { drapeau: "Italie" }]);
        expect([annee2.noir, annee2r.noir, annee5.quille]).toEqual([true, undefined, true]);
    });

    it("plusieurs années sabbatiques et d'équivalence, puis le diplôme", () => {
        // L1 redoublée, année sabbatique, équivalence de trois ans, licence
        const etudes = (r: Partial<Reponses> = {}) =>
            vierge({
                filiere: "sciences",
                annee: 1,
                fois: { 1: 2 },
                diplomes: [3],
                signes: { 1: { sabbatique: 1, equivalences: 3, niveau: 3 } },
                ...r,
            });
        const debut = ["Palmes_sciences", "Etoile", "Etoile*", "L_0", "L_E", "L_E", "L_E", "Double_palme"];
        expect(pieces(etudes())).toEqual(debut);
        // La suite reprend à l'année d'après : ici le master, avec son emblème
        expect(pieces(etudes({ annee: 5 }))).toEqual([...debut, "Palmes_sciences", "Etoile", "Etoile"]);
        // Encore deux années sabbatiques une fois l'équivalence obtenue
        const encore = { 1: { equivalences: 2, niveau: 3 }, 3: { sabbatique: 2 } };
        expect(pieces(etudes({ annee: 4, signes: encore }))).toEqual([
            ...["Palmes_sciences", "Etoile", "Etoile*", "L_E", "L_E", "Double_palme", "L_0", "L_0"],
            ...["Palmes_sciences", "Etoile"],
        ]);
    });

    it("dix années sabbatiques d'affilée gardent leurs dix petits 0", () => {
        const r = { filiere: "sciences", annee: 2, signes: { 1: { sabbatique: SUITE_MAX } } };
        expect(pieces(vierge(r))).toEqual(["Palmes_sciences", "Etoile", ...Array(10).fill("L_0"), "Etoile"]);
        expect(composer({ ...reponsesVierges(), ...r }).lignes.map(({ quoi }) => quoi)).toContain("10 petits 0");
    });

    it("les initiales de la spécialité sont dans chaque emblème de sciences", () => {
        const sciences = (r: Partial<Reponses>) => vierge({ filiere: "sciences", annee: 4, ...r });
        const dans = (r: Partial<Reponses>) => sciences(r).groupes.flatMap((g) => (g.dans ? [[g.cle, g.dans]] : []));
        expect(cles(sciences({ specialite: "MG" }))).toEqual([
            ...["embleme", "annee1", "annee2", "annee3"],
            ...["embleme4", "annee4"],
        ]);
        expect(dans({ specialite: "MG" })).toEqual([
            ["embleme", { cle: "specialite", texte: "MG" }],
            ["embleme4", { cle: "specialite4", texte: "MG" }],
        ]);
        const autre = { annee: 0, specialite: "autre", specialiteInitiales: "p-c" };
        expect(dans(autre)).toEqual([["embleme", { cle: "specialite", texte: "PC" }]]);
        expect(dans({ ...autre, specialite: "" })).toEqual([]);
        expect(dans({ specialite: "MG", filiere: "droit" })).toEqual([]);
    });

    it("un DU ou un MEEF prend la couleur de sa filière de rattachement", () => {
        expect(rubans(vierge({ filiere: "du", rattachement: "droit" }))).toEqual([FILIERES.droit.couleurs[0]]);
        expect(vierge({ filiere: "meef2", rattachement: "medecine" }).sections[0].matiere).toBe("velours");
    });
});

describe("santé", () => {
    it("l'emblème, puis la tête de mort de la PACES, puis la première étoile", () => {
        for (const filiere of ["dentaire", "medecine", "kine", "sageFemme"]) {
            expect(cles(vierge({ filiere, concours: true, annee: 2 })).slice(0, 3), filiere).toEqual([
                "embleme",
                "concours",
                "annee1",
            ]);
        }
    });

    it("en pharmacie, la PACES compte dans les années mais ne se voit pas", () => {
        const circulaire = exemple({ annee: 9, fois: {} });
        expect(etoiles(circulaire)).toBe(8);
        expect(pieces(circulaire)).not.toContain("Tete_femurs");
        expect(moivres(circulaire.groupes).map(({ cle }) => cle)).toEqual(["annee2"]);
        expect(etoiles(exemple({ annee: 9, fois: {}, concours: false }))).toBe(9);
    });

    it("le ruban est marron pendant la PACES, puis prend la couleur de la filière", () => {
        expect(rubans(vierge({ filiere: "medecine", concours: true, annee: 1 }))).toEqual([COULEURS.marron]);
        expect(rubans(vierge({ filiere: "medecine", concours: true, annee: 2 }))).toEqual([
            FILIERES.medecine.couleurs[0],
        ]);
    });
});

describe("plusieurs filières", () => {
    const pass = (r: Partial<AutresEtudes> = {}) => etudes({ filiere: "prepaSante", annee: 1, ...r });

    it("PASS ratée : partie marron avec tête de mort, puis la nouvelle filière", () => {
        const circulaire = vierge({ filiere: "arts", annee: 1, parcours: [pass({ fin: "abandon" })] });
        expect(pieces(circulaire)).toEqual(["Tete_femurs", "Etoile", "Tete_mort", "Palette", "Etoile"]);
        expect(rubans(circulaire)).toEqual([COULEURS.marron, FILIERES.arts.couleurs[0]]);
    });

    it("PASS validée : suite en deuxième année", () => {
        const sciences = vierge({ filiere: "sciences", annee: 2, parcours: [pass()] });
        expect(pieces(sciences)).toEqual(["Tete_femurs", "Etoile", "Palmes_sciences", "Etoile"]);
        const medecine = vierge({ filiere: "medecine", annee: 2, parcours: [pass()] });
        expect(pieces(medecine)).toEqual(["Caducee_medecine", "Tete_femurs", "Etoile", "Etoile"]);
        expect(medecine.sections).toHaveLength(1);
    });

    it("LAS réussie : liseré de la filière de santé au-dessus de ses années", () => {
        const las = etudes({ filiere: "sciences", annee: 3, las: [2, 3], diplomes: [3] });
        const circulaire = vierge({ filiere: "medecine", annee: 2, parcours: [las] });
        expect(circulaire.liseres).toMatchObject([
            { couleurs: FILIERES.medecine.couleurs, entre: ["p1_annee2", "p1_annee3"] },
        ]);
        expect(pieces(circulaire).slice(-2)).toEqual(["Caducee_medecine", "Etoile"]);
    });

    it("LAS ratée : liseré marron", () => {
        expect(vierge({ filiere: "sciences", annee: 4, las: [2, 3] }).liseres[0].couleurs).toEqual([COULEURS.marron]);
    });

    it("double cursus : ruban mince sur tout le tour et petites étoiles", () => {
        const double = etudes({ quand: "double", filiere: "histoire", annee: 2 });
        const { groupes, liseres, sections } = vierge({ filiere: "droit", annee: 3, parcours: [double] });
        expect(sections).toHaveLength(1);
        expect(liseres[0].entre).toBeUndefined();
        const siens = groupes.filter(({ cle }) => cle.startsWith("p1_"));
        expect(siens.every((g) => g.pieces.every(({ taille }) => taille < 0.7))).toBe(true);
        expect(moivres(groupes)).toHaveLength(1);
    });

    it("un nouveau moivre après le baptême, seulement si l'établissement change", () => {
        const nombre = (avant: boolean, apres: boolean) => {
            const suite = etudes({ quand: "apres", filiere: "histoire", annee: 2, prive: apres });
            return moivres(vierge({ filiere: "droit", annee: 2, prive: avant, parcours: [suite] }).groupes).length;
        };
        expect([nombre(false, false), nombre(false, true), nombre(true, true)]).toEqual([1, 2, 1]);
    });

    it("dans une même filière, un nouveau moivre l'année où l'établissement change", () => {
        const signes = { 2: { prive: false }, 4: { prive: true } };
        const { groupes, sections } = vierge({ filiere: "commerce", annee: 5, prive: true, signes });
        expect(moivres(groupes).map(({ cle, moivre }) => [cle, moivre])).toEqual([
            ["annee1", "#e4e1da"],
            ["annee2", "#74ebed"],
            ["annee4", "#e4e1da"],
        ]);
        expect(sections).toHaveLength(1);
    });

    it("l'emblème du baptême reste au front, quelles que soient les autres études", () => {
        for (const filiere of filieres) {
            for (const quand of ["avant", "apres", "double"] as const) {
                for (const bapteme of ["pharmacie", "prepaSante", "sciences"]) {
                    const cas = `${filiere} ${quand} ${bapteme}`;
                    const autre = etudes({ quand, filiere, annee: 3, las: [2], diplomes: [3], fin: "abandon" });
                    const circulaire = exemple({ filiere: bapteme, parcours: [autre] });
                    expect(cles(circulaire), cas).toContain(circulaire.front);
                    expect(sansDoublon(cles(circulaire)), cas).toBe(true);
                    for (const { de } of circulaire.sections) if (de) expect(cles(circulaire), cas).toContain(de);
                }
            }
        }
    });

    it("des études ajoutées sans filière sont ignorées", () => {
        const reponses = { ...reponsesVierges(), filiere: "droit", parcours: [etudes({})] };
        expect(enchainer(reponses)).toHaveLength(1);
        expect(cles(composer(reponses).circulaire)).toEqual(["embleme"]);
    });
});
