import { Box3, BoxGeometry, Group, MathUtils, OctahedronGeometry, Vector3 } from "three";
import { articleInsigne } from "../../../core/boutiques";
import type { Composition, OrdrePorte, PieceVelours, RubanVille } from "../../../core/compositionFaluche";
import type { Fabrique, Objet } from "../workshop/fabrique";
import type { Tissu } from "../surface/coiffe";
import type { Point } from "../surface/patron";
import type { Etabli } from "./etabli";
import { PLI, RAYON } from "./plan";
import { type Encombrement, type Place, ranger } from "./rangement";
import { chiffresDe } from "./requis";

/** Insigne ou ruban de la partie officielle, avant son rangement. */
interface Officiel extends Encombrement {
    cle: string;
    cadre: Group;
    /** Ruban imprimé, cousu dessous. */
    imprime?: "odt" | "bisounours";
    cale: number;
}

function monterOfficiel(fabrique: Fabrique, v: PieceVelours): Officiel {
    const { piece, metal, taille, pierre, ruban, avec, indice = "", exposant = "" } = v;
    const { x, y, z } = fabrique.taille(piece).clone().multiplyScalar(taille);
    const nom = pierre ? `${piece}_${pierre === "#c0122c" ? "rubis" : "diamant"}` : piece;
    const article = articleInsigne(nom, metal);
    const { objet } = fabrique.centrer(piece, metal, taille, article);
    if (pierre) {
        const gemme = fabrique.maille(new OctahedronGeometry(0.0018, 1), fabrique.matieres.pierre(pierre), article);
        gemme.position.set(0, -y * 0.02, z + 0.0006);
        objet.add(gemme);
    }
    if (v.envers) objet.rotation.z = Math.PI;
    const tout = new Group().add(objet);
    const chiffres = (texte: string, hauteur: number) =>
        chiffresDe(texte).forEach((chiffre, i) => {
            const petit = fabrique.insigne(chiffre, metal, 0.35);
            petit.position.set(x / 2 + 0.0035 + i * 0.0056, hauteur, 0);
            tout.add(petit);
        });
    chiffres(indice, 0.005 - y / 2);
    chiffres(exposant, y / 2 - 0.005);
    if (avec) {
        const seconde = fabrique.centrer(avec, metal, 0.85);
        seconde.objet.position.x = x / 2 + 0.0015 + seconde.largeur / 2;
        tout.add(seconde.objet);
    }
    const boite = new Box3().setFromObject(tout);
    const mesure = boite.getSize(new Vector3());
    const milieu = boite.getCenter(new Vector3());
    if (ruban) {
        mesure.x += 0.005;
        mesure.y += 0.004;
        const fond = fabrique.ruban(new BoxGeometry(mesure.x, mesure.y, 0.0008), ruban, "satin");
        fond.castShadow = false;
        fond.position.set(milieu.x, milieu.y, -0.0002);
        tout.add(fond);
    }
    tout.position.set(-milieu.x, -milieu.y, 0);
    const cale = ruban ? 0.0008 : 0.0001;
    return { cle: v.cle, cadre: new Group().add(tout), largeur: mesure.x * 100, longueur: mesure.y * 100, cale };
}

/** Insignes des ordres, rangés avec les autres insignes du velours. */
function monterOrdre(fabrique: Fabrique, { cle, sorte }: OrdrePorte): Officiel | null {
    const seul = ({ objet, largeur, hauteur }: Objet): Officiel => {
        return {
            cle,
            cadre: new Group().add(objet),
            largeur: largeur * 100,
            longueur: hauteur * 100,
            cale: 0.0001,
        };
    };
    switch (sorte) {
        case "odt":
            return { cle, cadre: new Group(), largeur: 4.2, longueur: 1.6, imprime: "odt", cale: 0.0013 };
        case "bisounours": {
            const cadre = new Group().add(fabrique.enHauteur("Nounours", 0.019).objet);
            return { cle, cadre, largeur: 2.6, longueur: 2.2, imprime: "bisounours", cale: 0.0013 };
        }
        case "buffalo": {
            const sou = fabrique.enHauteur("Sou", 0.021, "cuivre");
            const vache = fabrique.enHauteur("Vache", 0.0135);
            vache.objet.position.z = 0.0012;
            sou.objet.add(vache.objet);
            return seul(sou);
        }
        default:
            return null;
    }
}

/** Longueur de tissu à partir de laquelle le velours peut rentrer sous la coiffe. */
const REPLI = 15.6;

/** Rend une fonction : est-on entre le ruban de province et celui de naissance, sur du velours nu et visible ? */
function zoneOfficielle({ coiffe }: Etabli, villes: RubanVille[], couverts: Tissu[]) {
    const pris = new Set(villes.map(({ place }) => place));
    const nu = coiffe.libre(couverts);
    const [u0, v0] = pris.has("naissance") ? [0.6 * RAYON, 0.17 * RAYON] : PLI;
    /** Le velours rentre moins qu'il ne descend : on le voit de côté. */
    const visible = (distance: number, a: number) => {
        const [haut, bas] = [distance - 0.3, distance + 0.3].map((x) => coiffe.point(coiffe.polaire(x, a), 1));
        return Math.hypot(haut.x, haut.y) - Math.hypot(bas.x, bas.y) < haut.z - bas.z;
    };
    return (angle: number, distance: number) => {
        const a = MathUtils.degToRad(angle);
        const rayon = distance > 14 ? 13.7 : coiffe.rayon(distance);
        const [u, v] = [rayon * Math.cos(a), rayon * Math.sin(a)];
        return (
            u > (pris.has("province") ? PLI[0] : 3.4) &&
            v > v0 - (u - u0) * 0.577 &&
            nu(coiffe.polaire(distance, a + Math.PI)) &&
            (distance < REPLI || visible(distance, a + Math.PI))
        );
    };
}

/** Ruban imprimé d'un ordre, avec les lettres des ODT. */
function coudreImprime(
    etabli: Etabli,
    { cle, imprime, cale }: Pick<Officiel, "cle" | "cale"> & { imprime: NonNullable<Officiel["imprime"]> },
    { angle, distance }: Place,
    [largeur, longueur]: [number, number],
    echelle: number,
) {
    const { coiffe, fabrique } = etabli;
    const a = MathUtils.degToRad(angle);
    const centre: Point = [distance * Math.cos(a), distance * Math.sin(a)];
    const { geometrie } = coiffe.carre(centre, angle + 180, largeur, longueur, 0.0011, 24, 12);
    etabli.coudre(cle, fabrique.maille(geometrie, fabrique.matieres.rubanOrdre(imprime)));
    if (imprime !== "odt") return;
    chiffresDe("ODT").forEach((lettre, rang) => {
        const ecart = (rang - 1) * 1.32 * echelle;
        const point: Point = [centre[0] - Math.sin(a) * ecart, centre[1] + Math.cos(a) * ecart];
        etabli.poserA(cle, fabrique.enHauteur(lettre, 0.0122 * echelle), point, angle + 180, cale);
    });
}

/** Insignes de la partie officielle et des ordres. Rend leur échelle, et une clé par insigne sans place. */
export function poserOfficiels(
    etabli: Etabli,
    composition: Composition,
    couverts: Tissu[],
): { velours: number; absents: string[] } {
    const { coiffe } = etabli;
    const officiels = [
        ...composition.officiels.map((piece) => monterOfficiel(etabli.fabrique, piece)),
        ...composition.ordres.map((ordre) => monterOrdre(etabli.fabrique, ordre)),
    ].filter((x) => x !== null);
    const libre = zoneOfficielle(etabli, composition.villes, couverts);
    const { echelle, places } = ranger(officiels, libre, (distance) => coiffe.rayon(distance));
    const absents: string[] = [];
    officiels.forEach(({ cle, cadre, largeur, longueur, imprime, cale }, i) => {
        const place = places[i];
        if (!place) return absents.push(cle);
        const { angle, distance } = place;
        const [l, h] = [largeur * echelle, longueur * echelle];
        cadre.scale.setScalar(echelle);
        if (imprime) coudreImprime(etabli, { cle, imprime, cale }, place, [l, h], echelle);
        if (cadre.children.length) {
            etabli.poser(
                cle,
                cadre,
                coiffe.asseoir(angle, coiffe.rayonSurPatron(distance), l / 100, h / 100, 0, cale),
            );
        }
        // En plusieurs exemplaires, la vue tourne vers le premier
        etabli.piece(cle).phi ??= angle;
    });
    return { velours: echelle, absents };
}
