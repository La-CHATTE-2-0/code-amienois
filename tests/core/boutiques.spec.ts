import { describe, expect, it } from "vitest";
import { ASSOS } from "../../src/core/associationsFaluche";
import { articleEcusson, articleInsigne, articleRuban, liensArticle } from "../../src/core/boutiques";
import { composer } from "../../src/core/compositionFaluche";
import { FILIERES } from "../../src/core/filieres";
import { INSIGNES } from "../../src/core/insignesVelours";
import { reponsesExemple } from "../../src/core/reponsesFaluche";
import { PROVINCES, VILLES } from "../../src/core/villesFaluche";

const boutiques = (article: ReturnType<typeof articleInsigne>) =>
    liensArticle(article!).map(({ boutique }) => boutique);

describe("où trouver les insignes et les rubans", () => {
    it("La CHATTE 2.0 passe avant Folygraphie, sans lien inventé", () => {
        expect(boutiques(articleInsigne("Cochon"))).toEqual(["La CHATTE 2.0", "Folygraphie"]);
        expect(boutiques(articleInsigne("Hache"))).toEqual(["Folygraphie"]);
        expect(boutiques(articleEcusson("Saint-Quentin"))).toEqual([]);
    });

    it("la taille décide du modèle", () => {
        expect(articleInsigne("L_A", "or", 20)?.nom).toBe("Lettre A, grand modèle");
        expect(articleInsigne("L_1", "or", 10)?.nom).toBe("Chiffre 1, petit modèle");
        expect(articleInsigne("Etoile", "argent", 12.9)?.nom).toBe("Petite étoile argentée");
    });

    it("chaque pièce de l'exemple se trouve en boutique", () => {
        const { circulaire, officiels } = composer(reponsesExemple());
        for (const { piece, metal } of [...circulaire.groupes.flatMap(({ pieces }) => pieces), ...officiels]) {
            expect(boutiques(articleInsigne(piece, metal)), piece).not.toEqual([]);
        }
    });

    it("chaque insigne, écusson et ruban a un nom", () => {
        for (const { piece, metal } of Object.values(INSIGNES))
            expect(articleInsigne(piece, metal)?.nom, piece).toBeTruthy();
        for (const lieu of [...Object.keys(VILLES), ...Object.keys(PROVINCES)])
            expect(articleEcusson(lieu).nom).toContain(lieu);
        const rubans = [
            ...Object.values(VILLES).flatMap(({ couleurs }) => couleurs.map((c) => articleRuban(c))),
            ...Object.values(ASSOS).flatMap(({ couleurs }) => couleurs.map((c) => articleRuban(c))),
            ...Object.values(FILIERES).flatMap(({ couleurs, matiere }) =>
                couleurs.map((c) => articleRuban(c, matiere, "large")),
            ),
        ];
        for (const { nom } of rubans) expect(nom).toMatch(/^Ruban (de|moivre)/);
        expect(rubans.map(({ nom }) => nom).join()).not.toContain("undefined");
    });
});
