import { describe, expect, it } from "vitest";
import { ASSOS, ASSOS_MAX, ELUS } from "../../src/core/associationsFaluche";
import { composer } from "../../src/core/compositionFaluche";
import { ORDRES } from "../../src/core/croixFaluche";
import {
    ANCRE_FALUCHE,
    ecrireFaluche,
    ErreurFichier,
    lienFaluche,
    lireFaluche,
    lireLien,
    nomFichier,
} from "../../src/core/fichierFaluche";
import { codeDe, MOTS } from "../../src/core/ecritureCourte";
import { FILIERES } from "../../src/core/filieres";
import { INSIGNES } from "../../src/core/insignesVelours";
import {
    associationVierge,
    autresEtudesVierges,
    type Reponses,
    reponsesMaraicheh,
    reponsesVierges,
    villeVierge,
} from "../../src/core/reponsesFaluche";
import { reponsesExemple } from "../helpers/reponses";

const remplie = (): Reponses => ({
    ...reponsesExemple(),
    diplomes: [3],
    las: [1, 2],
    signes: { 2: { major: true, etranger: "" }, 3: { rattrapage: true } },
    bacAnnee: "17",
    parcours: [{ ...autresEtudesVierges(), filiere: "droit", annee: 3, quand: "double" }],
    villes: [{ ...villeVierge(), nom: "Lille", quand: "apres", annee: "2021" }],
    assos: Object.keys(ASSOS)
        .slice(0, ASSOS_MAX)
        .map((nom) => ({ ...associationVierge(), nom, role: "membre", de: "19", a: 2021 })),
    elus: Object.keys(ELUS),
    devise: "Dura lex sed lex",
    insignes: ["epee", "champagne", "bordeaux"],
    nombres: { hache: 2, epee: 9, champagne: 3 },
    ordres: Object.keys(ORDRES),
    ...{ secu: "sangle", secuFermeture: "anneau" },
});
/** Fichier au bon format, avec ces réponses-là. */
const fichier = (reponses: unknown, plus = {}) =>
    JSON.stringify({ ...JSON.parse(ecrireFaluche(reponsesVierges())), reponses, ...plus });

describe("fichier d'une faluche", () => {
    it.each([
        ["vierge", reponsesVierges()],
        ["d'exemple", reponsesExemple()],
        ["bien remplie", remplie()],
    ])("une faluche %s se rouvre telle quelle", (_nom, reponses) => {
        expect(lireFaluche(ecrireFaluche(reponses))).toEqual({ reponses, incomplet: false });
    });

    it("chaque réponse du formulaire est enregistrée et relue", () => {
        // Une réponse sans règle resterait vierge : toutes doivent être signalées quand elles sont fausses
        for (const cle of Object.keys(reponsesVierges())) {
            expect(
                lireFaluche(fichier({ [cle]: { faux: true } })).incomplet ||
                    ["fois", "signes", "nombres"].includes(cle),
                cle,
            ).toBe(true);
        }
    });

    it("le nom du fichier reprend les initiales, sans caractère gênant", () => {
        expect(nomFichier(reponsesExemple())).toBe("faluche-AD.json");
        expect(nomFichier({ ...reponsesVierges(), initiales: "../é" })).toBe("faluche-E.json");
        expect(nomFichier(reponsesVierges())).toBe("faluche-a-monter.json");
    });

    it("une réponse absente reste vierge, sans rien signaler", () => {
        expect(lireFaluche(fichier({ filiere: "droit" }))).toEqual({
            reponses: { ...reponsesVierges(), filiere: "droit" },
            incomplet: false,
        });
    });

    it("les années sabbatiques se comptent, même dans un ancien fichier", () => {
        const lue = (signes: object) => lireFaluche(fichier({ signes: { 1: signes } }));
        expect(lue({ sabbatique: true }).reponses.signes).toEqual({ 1: { sabbatique: 1 } });
        const signes = { sabbatique: 10, equivalences: 3, niveau: 3 };
        expect(lue(signes)).toMatchObject({ reponses: { signes: { 1: signes } }, incomplet: false });
        expect(lue({ equivalences: 99 }).incomplet).toBe(true);
    });

    it("ce qui n'est pas un choix du formulaire est laissé de côté", () => {
        const { reponses, incomplet } = lireFaluche(
            fichier({
                filiere: "constructor",
                annee: 9e9,
                fois: { 1: 50, 2: 2, __proto__: 3 },
                signes: { 1: { major: "oui", etranger: "Atlantide" } },
                villeEtude: "Atlantide",
                insignes: ["toString", 12, null],
                nombres: { epee: 1e9, hache: "2", ancre: 3, lime: 2 },
                assos: Array.from({ length: 500 }, () => ({ nom: "AEPA" })),
                devise: "<img src=x onerror=alert(1)>".repeat(50),
                bacAnnee: "201",
                prive: "oui",
                inconnu: { piege: true },
            }),
        );
        expect(incomplet).toBe(true);
        expect(reponses).toMatchObject({ filiere: "", annee: 0, fois: { 2: 2 }, villeEtude: "", insignes: [] });
        expect([reponses.prive, reponses.bacAnnee, reponses.signes]).toEqual([false, "", { 1: {} }]);
        expect(reponses.nombres).toEqual({ lime: 2 });
        expect(reponses.assos).toHaveLength(ASSOS_MAX);
        expect(reponses.devise).toHaveLength(48);
        expect(reponses).not.toHaveProperty("inconnu");
        expect(() => composer(reponses)).not.toThrow();
    });

    it("un seul insigne par famille, comme dans le formulaire", () => {
        const toutes = Object.keys(INSIGNES);
        const { insignes } = lireFaluche(fichier({ insignes: toutes })).reponses;
        const familles = insignes.map((cle) => INSIGNES[cle].famille).filter(Boolean);
        expect(insignes.length).toBeLessThan(toutes.length);
        expect(new Set(familles).size).toBe(familles.length);
    });

    it("des années hors du cursus ne bloquent pas la faluche", () => {
        for (const filiere of Object.keys(FILIERES)) {
            const etudes = {
                filiere,
                annee: 15,
                entree: 2,
                diplomes: [1, 15],
                las: [15],
                signes: { 15: { major: true } },
            };
            const { reponses } = lireFaluche(fichier({ ...etudes, parcours: [{ ...etudes, quand: "double" }] }));
            expect(() => composer(reponses), filiere).not.toThrow();
        }
    });

    it.each([
        ["vide", "", "ne contient pas de faluche"],
        ["d'une autre sorte", "[1, 2]", "ne contient pas de faluche"],
        ["JSON sans rapport", '{"nom":"autre"}', "ne contient pas de faluche"],
        ["d'une version future", fichier({}, { version: 99 }), "version plus récente"],
        ["sans réponses", fichier(null), "abîmé"],
    ])("un fichier %s est refusé avec un message clair", (_nom, contenu, message) => {
        expect(() => lireFaluche(contenu)).toThrow(ErreurFichier);
        expect(() => lireFaluche(contenu)).toThrow(message);
    });
});

describe("lien d'une faluche", () => {
    const PAGE = "https://www.code-amienois.app/faluche-designer";
    const ancre = (reponses: Reponses) => lienFaluche(reponses, PAGE).slice(PAGE.length);

    it.each([
        ["vierge", reponsesVierges()],
        ["d'exemple", reponsesExemple()],
        ["de Maraicheh", reponsesMaraicheh()],
        ["très remplie", { ...remplie(), devise: "Où ça, là-bas ? 100 % œuf" }],
    ])("une faluche %s passe entière par le lien", (_nom, reponses) => {
        expect(lireLien(ancre(reponses))).toEqual({ reponses, incomplet: false });
    });

    it("le lien reste court et ne s'abîme pas dans une messagerie", () => {
        expect(ancre(reponsesExemple())).toMatch(/^#f1[\w-]+z$/);
        expect(ancre(reponsesExemple()).length).toBeLessThan(220);
        expect(ancre(remplie()).length).toBeLessThan(700);
    });

    it("un lien coupé ou inventé est refusé avec un message clair", () => {
        const entier = ancre(remplie());
        const coupes = Array.from({ length: entier.length - 3 }, (_, i) => entier.slice(0, i + 2));
        const inventes = ["1", "1%%%", "1o", "1oz1", "1" + "l".repeat(90_000), "aluche=eyJmb3JtYXQi"];
        for (const lien of [...coupes, ...inventes.map((code) => ANCRE_FALUCHE + code)]) {
            expect(() => lireLien(lien), lien.slice(0, 60)).toThrow("Ce lien ne contient pas de faluche");
        }
        expect(() => lireLien(`${ANCRE_FALUCHE}99oz`)).toThrow("version plus récente");
    });

    it("un champ vidé ou mal rempli ne bloque pas le partage", () => {
        const reponses = { ...reponsesExemple(), bacAnnee: -3, villeEtude: null as unknown as string };
        const { reponses: relues, incomplet } = lireLien(ancre(reponses));
        expect([relues.bacAnnee, relues.villeEtude, relues.filiere]).toEqual(["", "", reponses.filiere]);
        expect(incomplet).toBe(true);
    });

    it("chaque choix a son code, qui ne dépend pas des autres", () => {
        expect(new Set(MOTS.map(codeDe)).size).toBe(MOTS.length);
        // À ne pas changer : les liens déjà envoyés ne s'ouvriraient plus
        expect(["filiere", "Amiens", "epee"].map(codeDe)).toEqual(["W2G", "DhM", "Rzr"]);
    });

    it("un choix retiré du formulaire est laissé de côté", () => {
        const { reponses, incomplet } = lireLien(`${ANCRE_FALUCHE}1o${codeDe("filiere")}Zzz${codeDe("prive")}tz`);
        expect([reponses.filiere, reponses.prive, incomplet]).toEqual(["", true, true]);
    });
});
