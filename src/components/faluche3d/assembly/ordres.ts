import { Group, Matrix4 } from "three";
import type { OrdrePorte } from "../../../core/compositionFaluche";
import { COULEURS } from "../../../core/couleursFaluche";
import { cordelettes, grelot, mignonnette } from "../workshop/formes";
import { maillesDe } from "../rendering/mailles";
import { axesArriere } from "../surface/boutLibre";
import type { Coiffe } from "../surface/coiffe";
import type { Poses } from "../surface/patron";
import { type Etabli, LONGUEUR_ARRIERE } from "./etabli";

/** Longueur des cordelettes des Buffalos et du Grelot. */
const CORDES = { buffalo: 0.135, grelot: 0.2 };

/** Bord arrière du velours, d'où une cordelette tombe librement ; x en cm, 0 = milieu de l'arrière. */
function bordArriere(coiffe: Coiffe, x: number): Poses {
    const chemin = coiffe.chemin([x, 0], 270);
    const pose = (k: number) => {
        const [distance, angle] = chemin[coiffe.rangDuBord(chemin, k)];
        const bord = coiffe.point(coiffe.polaire(distance, angle), k, 0.0012);
        const { droite, haut, dehors } = axesArriere(bord);
        return new Matrix4().makeBasis(droite, haut, dehors).setPosition(bord);
    };
    return [pose(0), pose(1)];
}

/**
 * Grelot, mignonnette et nœud des Charlottes, pendus à l'arrière.
 * gaucheElu : bord gauche du ruban d'élu, en cm, pour ne pas le couvrir.
 */
export function pendreOrdres(etabli: Etabli, ordres: OrdrePorte[], gaucheElu: number) {
    const { fabrique } = etabli;
    const { matieres } = fabrique;
    const satins = (couleurs: string[]) => couleurs.map((couleur) => matieres.tissu(couleur, "satin"));
    const pendre = (cle: string, x: number, phi: number, pan: Group) => {
        for (const maille of maillesDe(pan)) {
            maille.castShadow = maille.receiveShadow = true;
            maille.userData.jetable = true;
        }
        etabli.poser(cle, pan, bordArriere(etabli.coiffe, x));
        etabli.suspendre(cle, { cadre: new Matrix4(), longueur: LONGUEUR_ARRIERE }, ...pan.children);
        etabli.piece(cle).phi ??= phi;
    };
    for (const { cle, sorte, cordes, grelots } of ordres) {
        if (sorte === "buffalo") {
            const bouteille = mignonnette(matieres.metal("or", false));
            bouteille.position.set(0, -CORDES.buffalo, 0.002);
            const tresse = cordelettes(satins(["#0a3a24", "#c79a4b", COULEURS.argent]), CORDES.buffalo);
            pendre(cle, 7, 275, tresse.add(bouteille));
        }
        if (sorte === "charlottes") {
            const { objet, largeur } = fabrique.enLargeur("Noeud", 0.045, "noeud");
            objet.position.set(0, -0.006, 0.001);
            // Au milieu, ou juste à côté du bout libre du ruban d'élu
            const x = Math.min(0, gaucheElu - largeur * 50 - 0.3);
            // Modèle partagé : il reste en mémoire quand la faluche est remontée
            etabli.poser(cle, new Group().add(objet), bordArriere(etabli.coiffe, x));
            etabli.piece(cle).phi = 270;
        }
        if (sorte === "grelot") {
            const pan = cordelettes(satins(cordes), CORDES.grelot);
            grelots.forEach((metal, i, { length }) => {
                const boule = grelot(matieres.metal(metal, false));
                const bas = i % 2 || length === 1 ? 0.008 : 0.004;
                boule.position.set((i - (length - 1) / 2) * 0.012, -CORDES.grelot - bas, 0.004);
                pan.add(boule);
            });
            pendre(cle, 4.4, 275, pan);
        }
    }
}
