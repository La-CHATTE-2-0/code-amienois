import {
    CatmullRomCurve3,
    CylinderGeometry,
    ExtrudeGeometry,
    Group,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    Shape,
    TorusGeometry,
    TubeGeometry,
    Vector3,
} from "three";
import { ARTICLE_SECU, type Secu } from "../../../core/secuFaluche";
import { BAS } from "../surface/tourDeTete";
import { type Etabli, LONGUEUR_ARRIERE } from "./etabli";
import { ARRIERE } from "./placementCirculaire";

// En mètres : y = haut, z = vers l'arrière, depuis le bord bas du bandeau

/** Pièce dont le fil fait une boucle allongée. Demi-mesures prises au milieu du fil. */
interface Boucle {
    large: number;
    long: number;
    fil: number;
}
const MAILLON: Boucle = { large: 0.0045, long: 0.012, fil: 0.0014 };
const FERMETURES: Record<string, Boucle> = {
    maillon: { large: 0.0078, long: 0.0165, fil: 0.0019 },
    mousqueton: { large: 0.0118, long: 0.0215, fil: 0.0024 },
    anneau: { large: 0.0125, long: 0.0125, fil: 0.0017 },
};
/** Maillons montrés entre la faluche et la boucle, puis dans la boucle : moins qu'en vrai. */
const MAILLONS = { attache: 3, boucle: 8 };
const OEILLET = BAS + 0.0085;
/** Bas de la sangle, sous le bandeau. */
const SANGLE = { largeur: 0.012, haut: 0.006, bas: -0.011, rayon: 0.0034, epaisseur: 0.0014 };

const tourner = (angle: number) => new Matrix4().makeRotationY(angle);

function filBoucle({ large, long, fil }: Boucle) {
    const droit = long - large;
    const points = Array.from({ length: 32 }, (_, i) => {
        const a = ((i + 0.5) / 32) * 2 * Math.PI;
        return new Vector3(Math.cos(a) * large, Math.sin(a) * large + Math.sign(Math.sin(a)) * droit, 0);
    });
    return new TubeGeometry(new CatmullRomCurve3(points, true), 40, fil, 8, true);
}

/** Tout ce qui est fait pour une seule faluche est libéré avec elle. */
function jetables<T extends Group>(groupe: T): T {
    groupe.traverse((maille) => {
        if (!(maille instanceof Mesh)) return;
        maille.castShadow = maille.receiveShadow = true;
        Object.assign(maille.userData, { jetable: true, article: ARTICLE_SECU });
    });
    return groupe;
}

/** Maillon rapide, mousqueton à vis ou anneau de porte-clés, centré sur l'origine. */
function fermer(sorte: string, acier: MeshStandardMaterial): Group {
    const boucle = FERMETURES[sorte];
    const groupe = new Group();
    if (sorte === "anneau") {
        for (const z of [-0.5, 0.5]) {
            const spire = new Mesh(new TorusGeometry(boucle.large, boucle.fil / 2, 8, 48), acier);
            spire.position.z = z * boucle.fil;
            groupe.add(spire);
        }
        return groupe;
    }
    groupe.add(new Mesh(filBoucle(boucle), acier));
    const vis = boucle.fil * 1.75;
    const bague =
        sorte === "maillon"
            ? new CylinderGeometry(vis, vis, 0.0095, 6)
            : new CylinderGeometry(vis, vis, 0.013, 20, 1).translate(0, 0.002, 0);
    const ecrou = new Mesh(bague, acier);
    ecrou.position.x = sorte === "maillon" ? boucle.large : -boucle.large;
    groupe.add(ecrou);
    return groupe;
}

/** Boucle « sac à dos » : une goutte de cette hauteur, dont la pointe est à l'origine. */
class Goutte extends CatmullRomCurve3 {
    constructor(hauteur: number) {
        const points = Array.from({ length: 41 }, (_, i) => {
            const a = (i / 40) * 2 * Math.PI;
            const x = Math.sin(a) * Math.sin(a / 2) * 0.3 * hauteur;
            return new Vector3(x, (-hauteur * (1 - Math.cos(a))) / 2, 0);
        });
        super(points);
    }
}

/** Maillons bout à bout le long d'une courbe, un sur deux tourné d'un quart de tour. */
function chainer(places: Matrix4[], acier: MeshStandardMaterial): InstancedMesh {
    const chaine = new InstancedMesh(filBoucle(MAILLON), acier, places.length);
    places.forEach((place, i) => chaine.setMatrixAt(i, place));
    return chaine;
}

function boucleDeChaine(depart: number, nombre: number): Matrix4[] {
    const pas = 2 * (MAILLON.long - MAILLON.fil);
    // La hauteur donne la longueur : elle est ajustée au nombre de maillons
    const hauteur = (nombre * pas) / new Goutte(1).getLength();
    const courbe = new Goutte(hauteur);
    courbe.arcLengthDivisions = 400;
    const face = new Vector3(0, 0, 1);
    return Array.from({ length: nombre }, (_, i) => {
        const [a, b] = [courbe.getPointAt(i / nombre), courbe.getPointAt((i + 1) / nombre)];
        const long = b.clone().sub(a).normalize();
        const cote = long.clone().cross(face);
        const place = new Matrix4().makeBasis(cote, long, face);
        const { x, y } = a.add(b).multiplyScalar(0.5);
        return place.setPosition(x, y + depart, 0).multiply(tourner(i % 2 ? 0 : Math.PI / 2));
    });
}

/** Sécu pendue au milieu de l'arrière, sur la couture du bandeau. */
export function pendreSecu(etabli: Etabli, { attache, fermeture }: Secu) {
    const acier = etabli.fabrique.matieres.metal("argent", false) as MeshStandardMaterial;
    const boucle = FERMETURES[fermeture];
    const pan = new Group();

    // La fermeture passe dans l'œillet, un peu de biais, ou dans la sangle, bien à plat
    const biais = attache === "oeillet" ? 0.95 : 0;
    const fermee = fermer(fermeture, acier);
    fermee.rotation.y = -biais;
    if (attache === "oeillet") {
        const cercle = new Mesh(new TorusGeometry(0.0038, 0.0013, 10, 32), etabli.fabrique.matieres.metal("or", false));
        cercle.scale.z = 0.7;
        const trou = new Mesh(
            new CylinderGeometry(0.0034, 0.0034, 0.0004, 24).rotateX(Math.PI / 2),
            new MeshStandardMaterial({ color: 0x050404, roughness: 1 }),
        );
        for (const piece of [cercle, trou]) piece.position.set(0, OEILLET, 0.0014);
        pan.add(cercle, trou);
        // Le fil passe dans le trou au tiers de sa boucle : presque tout reste dehors
        const ecart = 0.75 * boucle.large;
        const monte = boucle.long - boucle.large + Math.sqrt(boucle.large ** 2 - ecart ** 2);
        fermee.position.set(ecart * Math.cos(biais), OEILLET - monte, 0.0012 + ecart * Math.sin(biais));
    } else {
        const { largeur, haut, bas, rayon, epaisseur } = SANGLE;
        const contour = (r: number) =>
            new Shape()
                .moveTo(r, haut)
                .lineTo(r, bas + rayon)
                .absarc(0, bas + rayon, r, 0, -Math.PI, true)
                .lineTo(-r, haut)
                .closePath();
        const forme = contour(rayon);
        forme.holes.push(contour(rayon - epaisseur));
        const cuir = new MeshStandardMaterial({ color: 0x1a120d, roughness: 0.5 });
        const bande = new Mesh(new ExtrudeGeometry(forme, { depth: largeur, bevelEnabled: false }), cuir);
        bande.geometry.translate(0, 0, -largeur / 2).rotateY(Math.PI / 2);
        bande.position.z = -0.0042;
        pan.add(bande);
        fermee.position.set(0, bas + epaisseur + boucle.fil - boucle.long, bande.position.z);
    }
    const pas = 2 * (MAILLON.long - MAILLON.fil);
    const { attache: nombre } = MAILLONS;
    const premier = boucle.fil + MAILLON.fil - MAILLON.long;
    const suite = Array.from({ length: nombre }, (_, i) =>
        // La chaîne se remet à plat petit à petit
        tourner(-biais * (1 - i / nombre) + ((i + 1) * Math.PI) / 2).setPosition(0, premier - i * pas, 0),
    );
    const jonction = fermer(fermeture, acier);
    const bout = premier - (nombre - 0.5) * pas + MAILLON.fil + boucle.fil - 0.002;
    jonction.position.y = bout - boucle.long;
    const depart = bout - 2 * boucle.long + boucle.fil + MAILLON.fil;
    const chaine = chainer([...suite, ...boucleDeChaine(depart, MAILLONS.boucle)], acier);
    const { x, y, z } = fermee.position;
    for (const objet of [chaine, jonction]) objet.position.add(new Vector3(x, y - boucle.long, z));
    pan.add(fermee, chaine, jonction);
    jetables(pan).applyMatrix4(etabli.tour.placer(ARRIERE, 0, 0));
    const accroche = { cadre: new Matrix4().makeTranslation(0, BAS, 0), longueur: LONGUEUR_ARRIERE };
    etabli.suspendre("secu", accroche, fermee, chaine, jonction);
    const piece = etabli.piece("secu");
    piece.groupe.add(pan);
    piece.phi = ARRIERE;
}
