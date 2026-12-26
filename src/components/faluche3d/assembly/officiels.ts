import { Box3, BoxGeometry, type BufferGeometry, Group, MathUtils, OctahedronGeometry, Vector3 } from "three";
import { articleInsigne } from "../../../core/boutiques";
import type { Composition, OrdrePorte, PieceVelours, RubanVille } from "../../../core/compositionFaluche";
import { SENS_IMPORTANT } from "../../../core/insignesVelours";
import { maillesDe } from "../rendering/mailles";
import type { Fabrique, Objet } from "../workshop/fabrique";
import type { Tissu } from "../surface/coiffe";
import type { Point } from "../surface/patron";
import type { Etabli } from "./etabli";
import { PLI, RAYON } from "./plan";
import { type Encombrement, type Place, ranger } from "./rangement";
import { chiffresDe } from "./requis";

/** Insigne ou ruban de la partie officielle, avant son rangement. */
interface Officiel {
    cle: string;
    cadre: Group;
    /** En cm. */
    largeur: number;
    longueur: number;
    /** Son sens de port compte. */
    droit: boolean;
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
    return {
        cle: v.cle,
        cadre: new Group().add(tout),
        largeur: mesure.x * 100,
        longueur: mesure.y * 100,
        droit: SENS_IMPORTANT.has(piece),
        cale,
    };
}

/** Insignes des ordres, rangés avec les autres insignes du velours. */
function monterOrdre(fabrique: Fabrique, { cle, sorte }: OrdrePorte): Officiel | null {
    const seul = ({ objet, largeur, hauteur }: Objet): Officiel => {
        return {
            cle,
            cadre: new Group().add(objet),
            largeur: largeur * 100,
            longueur: hauteur * 100,
            droit: false,
            cale: 0.0001,
        };
    };
    switch (sorte) {
        case "odt":
            return { cle, cadre: new Group(), largeur: 4.2, longueur: 1.6, droit: true, imprime: "odt", cale: 0.0013 };
        case "bisounours": {
            const cadre = new Group().add(fabrique.enHauteur("Nounours", 0.019).objet);
            return { cle, cadre, largeur: 2.6, longueur: 2.2, droit: true, imprime: "bisounours", cale: 0.0013 };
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

/** Points d'un modèle vu de face, à un demi-millimètre près. Un modèle partagé n'est lu qu'une fois. */
const faces = new WeakMap<BufferGeometry, Vector3[]>();
function vuDeFace(geometrie: BufferGeometry): Vector3[] {
    const connue = faces.get(geometrie);
    if (connue) return connue;
    const { position } = geometrie.attributes;
    const { index } = geometrie;
    const vus = new Map<number, Vector3>();
    const [a, b] = [new Vector3(), new Vector3()];
    const sommet = (i: number) => (index ? index.getX(i) : i);
    for (let i = 0; i < (index ?? position).count; i++) {
        a.fromBufferAttribute(position, sommet(i));
        b.fromBufferAttribute(position, sommet(i % 3 === 2 ? i - 2 : i + 1));
        const pas = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.0005) || 1;
        for (let k = 0; k < pas; k++) {
            const [x, y] = [a.x + ((b.x - a.x) * k) / pas, a.y + ((b.y - a.y) * k) / pas];
            const cle = Math.round(x / 0.0005) * 4096 + Math.round(y / 0.0005);
            if (!vus.has(cle)) vus.set(cle, new Vector3(x, y, 0));
        }
    }
    const points = [...vus.values()];
    faces.set(geometrie, points);
    return points;
}

/** Forme d'un insigne dans son cadre, en cm : les insignes s'emboîtent mieux qu'avec des rectangles. */
function contourDe({ cadre, largeur, longueur, imprime }: Officiel): Encombrement["contour"] {
    const points: Encombrement["contour"] = [];
    if (imprime) {
        for (let y = -longueur / 2; y <= longueur / 2; y += 0.05) points.push([-largeur / 2, y], [largeur / 2, y]);
        return points;
    }
    cadre.updateMatrixWorld(true);
    const point = new Vector3();
    for (const maille of maillesDe(cadre)) {
        for (const vu of vuDeFace(maille.geometry)) {
            point.copy(vu).applyMatrix4(maille.matrixWorld);
            points.push([point.x * 100, point.y * 100]);
        }
    }
    return points;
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
    const ruban = fabrique.maille(geometrie, fabrique.matieres.rubanOrdre(imprime));
    ruban.userData.ruban = true;
    etabli.coudre(cle, ruban);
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
    const exemplaires = new Map<string, number>();
    const encombrements = officiels.map((officiel) => {
        const rang = (exemplaires.get(officiel.cle) ?? 0) + 1;
        exemplaires.set(officiel.cle, rang);
        return { contour: contourDe(officiel), nom: `${officiel.cle} ${rang}`, droit: officiel.droit };
    });
    const bosse = (angle: number, distance: number, demi: number) => {
        const [milieu, haut, bas] = [0, -demi, demi].map((ecart) =>
            coiffe.point(coiffe.polaire(Math.max(0, distance + ecart), MathUtils.degToRad(angle) + Math.PI), 1),
        );
        return haut.add(bas).divideScalar(2).distanceTo(milieu) * 100;
    };
    const { echelle, places } = ranger(encombrements, libre, (distance) => coiffe.rayon(distance), bosse);
    const absents: string[] = [];
    officiels.forEach(({ cle, cadre, largeur, longueur, imprime, cale }, i) => {
        const place = places[i];
        if (!place) return absents.push(cle);
        const { angle, distance, penche } = place;
        const [l, h] = [largeur * echelle, longueur * echelle];
        cadre.scale.setScalar(echelle);
        if (imprime) coudreImprime(etabli, { cle, imprime, cale }, place, [l, h], echelle);
        if (cadre.children.length) {
            etabli.poser(
                cle,
                cadre,
                coiffe.asseoir(angle, coiffe.rayonSurPatron(distance), l / 100, h / 100, penche, cale),
            );
        }
        // En plusieurs exemplaires, la vue tourne vers le premier
        etabli.piece(cle).phi ??= angle;
    });
    return { velours: echelle, absents };
}
