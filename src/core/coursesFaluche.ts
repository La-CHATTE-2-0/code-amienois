import { type Article, articleDrapeau, articleEcusson, articleInsigne, articleRuban } from "./boutiques";
import type { Composition } from "./compositionFaluche";
import { COULEURS, type Matiere, type Metal } from "./couleursFaluche";
import { ATTACHES, FERMETURES } from "./secuFaluche";

export type Rayon = "insignes" | "lettres" | "rubans" | "ecussons" | "secu";
export interface Achat {
    article: Article;
    rayon: Rayon;
    nombre: number;
}

/** Hauteur d'un insigne de taille 1, en mm : seul compte le choix entre grand et petit modèle. */
const TAILLE = 20;
const PETIT = 9;

/** Tout ce qu'il faut pour coudre cette faluche, une ligne par article. */
export function listeCourses(c: Composition): Achat[] {
    const achats = new Map<string, Achat>();
    const ajouter = (rayon: Rayon, article: Article) => {
        const achat = achats.get(article.id);
        if (achat) achat.nombre++;
        else achats.set(article.id, { article, rayon, nombre: 1 });
    };
    const insigne = (piece: string, metal: Metal = "or", mm = TAILLE) =>
        ajouter(piece.startsWith("L_") ? "lettres" : "insignes", articleInsigne(piece, metal, mm) ?? sansLien(piece));
    const sansLien = (nom: string): Article => ({ id: nom, nom });
    const mot = (texte: string) => [...texte].forEach((lettre) => insigne(`L_${lettre}`, "or", PETIT));
    const ruban = (couleur: string, matiere?: Matiere, largeur?: "large" | "demi") =>
        ajouter("rubans", articleRuban(couleur, matiere, largeur));

    const { groupes, sections, liseres } = c.circulaire;
    for (const { couleurs, matiere } of sections) {
        for (const couleur of couleurs) ruban(couleur, matiere, couleurs.length > 1 ? "demi" : "large");
    }
    for (const { couleurs, matiere } of liseres) for (const couleur of couleurs) ruban(couleur, matiere, "demi");
    for (const { pieces, dans, sous = [], moivre, noir, quille } of groupes) {
        for (const x of [...pieces, ...sous]) {
            if ("drapeau" in x) ajouter("insignes", articleDrapeau(x.drapeau));
            else insigne(x.piece, x.metal, x.taille * TAILLE);
        }
        if (dans) mot(dans.texte);
        if (moivre) ruban(moivre, "satin");
        if (noir) ruban(COULEURS.noir, "satin", "demi");
        if (quille) insigne("Quille");
    }

    for (const { couleurs, ecusson, annee } of c.villes) {
        for (const couleur of couleurs) ruban(couleur);
        ajouter("ecussons", articleEcusson(ecusson));
        mot(annee);
    }

    for (const { couleurs, seconde, satin, broche, role, annees } of c.assos) {
        couleurs.forEach((couleur, i) => (satin && i ? ruban(couleur, "satin", "demi") : ruban(couleur)));
        if (seconde) ruban(seconde);
        if (broche) insigne(broche);
        else if (role) insigne("Etoile", role === "membre" ? "argent" : "or", PETIT);
        mot(annees.join(""));
    }
    if (c.abeille) insigne("Abeille");
    if (c.elu) {
        ruban(COULEURS.jaune);
        for (const { piece, metal, fond } of c.elu.mandats) {
            insigne(piece, metal);
            if (fond) ruban(fond, "satin");
        }
        mot(c.elu.initiales);
    }
    mot(c.devise.join(""));

    for (const { piece, metal, pierre, ruban: fond, avec, indice = "", exposant = "" } of c.officiels) {
        insigne(pierre ? `${piece}_${pierre === "#c0122c" ? "rubis" : "diamant"}` : piece, metal);
        if (avec) insigne(avec, metal);
        if (fond) ruban(fond, "satin");
        mot(indice + exposant);
    }

    for (const croix of [c.croix, c.retraite]) {
        if (!croix) continue;
        const { email, couleurs, matiere, insignes, blason } = croix;
        insigne(email ? "Croix_GM" : "Croix_GC");
        for (const couleur of couleurs) {
            ruban(couleur, matiere, couleurs.length === 1 ? "large" : matiere === "satin" ? "demi" : undefined);
        }
        for (const piece of insignes) insigne(piece);
        if (blason) ajouter("ecussons", articleEcusson(blason));
    }
    for (const { couleur, matiere, pieces } of c.pendus) {
        ruban(couleur, matiere, "large");
        for (const { piece, metal, h } of pieces) insigne(piece, metal, h);
    }

    for (const { sorte, grelots } of c.ordres) {
        if (sorte === "buffalo") {
            insigne("Sou");
            insigne("Vache");
            ajouter("insignes", sansLien("Mignonnette"));
            ajouter("rubans", sansLien("Cordelettes vert bouteille, orge et argent"));
        }
        if (sorte === "odt") {
            for (const lettre of "ODT") insigne(`L_${lettre}`, "or", PETIT);
            ajouter("rubans", sansLien("Ruban écossais"));
        }
        if (sorte === "bisounours") {
            insigne("Nounours");
            ajouter("rubans", sansLien("Ruban arc-en-ciel"));
        }
        if (sorte === "charlottes") ajouter("insignes", sansLien("Nœud noir"));
        for (const metal of grelots) ajouter("insignes", sansLien(metal === "or" ? "Grelot doré" : "Grelot argenté"));
        if (sorte === "grelot") ajouter("rubans", sansLien("Cordelettes du Grelot"));
    }

    if (c.secu) {
        const fermeture = FERMETURES[c.secu.fermeture];
        // La seconde fermeture ferme la boucle de la chaîne
        const pieces = [ATTACHES[c.secu.attache], { nom: "Chaîne en métal" }, fermeture, fermeture];
        for (const { nom, achat } of pieces) ajouter("secu", sansLien(achat ?? nom));
    }
    return [...achats.values()];
}
