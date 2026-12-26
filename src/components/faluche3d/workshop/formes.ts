import {
    type BufferGeometry,
    CapsuleGeometry,
    CatmullRomCurve3,
    Color,
    DoubleSide,
    Group,
    InstancedMesh,
    LatheGeometry,
    type Material,
    Matrix4,
    MathUtils,
    Mesh,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
    SphereGeometry,
    TorusGeometry,
    TubeGeometry,
    Vector2,
    Vector3,
} from "three";
import { quadrillage, surface } from "../surface/maillage";

// Formes calculées, en mètres : y = haut, chaque pièce pend depuis l'origine

/** Légère ondulation d'un ruban qui pend. */
const onduler = (x: number, y: number) =>
    0.0013 + 0.00035 * Math.sin(y * 90 + 0.4) + 0.0002 * Math.sin(x * 140 + y * 55);

/**
 * Pan de ruban qui pend, entre deux bords et deux hauteurs. pointe : hauteur de la pointe du bas.
 * pli : le haut est plié de biais, en descendant depuis cette abscisse.
 */
export function rubanPendant(
    gauche: number,
    droite: number,
    haut: number,
    bas: number,
    dessus = 0,
    pointe = 0,
    pli?: number,
) {
    const colonnes = 9;
    const lignes = Math.max(4, Math.round((haut - bas) * 500)) + 1;
    const demi = Math.max(Math.abs(gauche), Math.abs(droite));
    const positions: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i < lignes; i++) {
        for (let j = 0; j < colonnes; j++) {
            const x = MathUtils.lerp(gauche, droite, j / (colonnes - 1));
            const y = MathUtils.lerp(
                haut - (pli === undefined ? 0 : x - pli),
                bas + (pointe * Math.abs(x)) / demi,
                i / (lignes - 1),
            );
            positions.push(x, y, onduler(x, y) + dessus);
            uv.push(x * 20, y * 20);
        }
    }
    // Vu de face, les lignes descendent : le quadrillage est retourné
    return surface(positions, uv, quadrillage(lignes, colonnes).reverse());
}

/** Barre de l'anneau de la croix, mesurée sur son modèle. */
const ANNEAU = { y: -0.08705, z: 0.0002, rayon: 0.00085 };
const DEMI_EPAISSEUR = 0.00017;
/** Hauteur de la couture qui ferme la boucle. */
const COUTURE = -0.0815;
const RAYON_BOUCLE = ANNEAU.rayon + DEMI_EPAISSEUR + 0.00008;

/** Le devant du ruban de croix rejoint l'anneau. */
const devantCroix = (x: number, y: number) =>
    MathUtils.lerp(ANNEAU.z + RAYON_BOUCLE, onduler(x, y), MathUtils.smoothstep(y, ANNEAU.y, ANNEAU.y + 0.011));

/** Le long d'un ruban : hauteur et profondeur pour une abscisse. */
type Etape = (x: number) => [y: number, z: number];

/** Branche basse de l'épingle, un peu en biais, mesurée sur son modèle. */
export const BRANCHE = { y: 0.0016, pente: 0.03, z: 0.0012, rayon: 0.0004 };
const RAYON_PLI = BRANCHE.rayon + DEMI_EPAISSEUR + 0.00005;
const branche = (x: number) => BRANCHE.y + BRANCHE.pente * x;

/** Le ruban remonte derrière la branche de l'épingle et passe par-dessus. Il continue devant. */
const PLI_EPINGLE: Etape[] = [
    ...Array.from({ length: 8 }, (_, i) => (x: number): [number, number] => [
        MathUtils.lerp(-0.006, branche(x), i / 8),
        BRANCHE.z - RAYON_PLI,
    ]),
    ...Array.from({ length: 11 }, (_, i) => (x: number): [number, number] => {
        const a = (i / 10) * Math.PI;
        return [branche(x) + RAYON_PLI * Math.sin(a), BRANCHE.z - RAYON_PLI * Math.cos(a)];
    }),
];
/** Devant, le ruban quitte la branche et rejoint cette profondeur. */
const sousEpingle = (x: number, y: number, z: number) =>
    MathUtils.lerp(z, BRANCHE.z + RAYON_PLI, MathUtils.smoothstep(y, -0.012, branche(x)));

/** Ruban de croix : tenu par l'épingle, il descend devant, passe dans l'anneau, remonte derrière et y est cousu. */
export function rubanCroix(gauche: number, droite: number): BufferGeometry {
    const retour = 0.0135;
    return epaissir(gauche, droite, [
        ...PLI_EPINGLE,
        ...Array.from({ length: 45 }, (_, i) => (x: number): [number, number] => {
            const y = MathUtils.lerp(branche(x), ANNEAU.y, (i + 1) / 45);
            return [y, sousEpingle(x, y, devantCroix(x, y))];
        }),
        ...Array.from({ length: 11 }, (_, i) => (): [number, number] => {
            const a = ((i + 1) / 12) * Math.PI;
            return [ANNEAU.y - RAYON_BOUCLE * Math.sin(a), ANNEAU.z + RAYON_BOUCLE * Math.cos(a)];
        }),
        ...Array.from({ length: 13 }, (_, i) => (x: number): [number, number] => {
            const y = ANNEAU.y + (retour * i) / 12;
            const k = MathUtils.smoothstep(y, ANNEAU.y, COUTURE);
            return [y, MathUtils.lerp(ANNEAU.z - RAYON_BOUCLE, devantCroix(x, y) - 2.6 * DEMI_EPAISSEUR, k)];
        }),
    ]);
}

/** Ruban large de bourreau ou d'évêque : tenu par l'épingle, coupé en pointe. */
export function rubanLarge(demi: number, bas: number, pointe: number): BufferGeometry {
    const lignes = Math.round(-bas * 500);
    return epaissir(-demi, demi, [
        ...PLI_EPINGLE,
        ...Array.from({ length: lignes }, (_, i) => (x: number): [number, number] => {
            const y = MathUtils.lerp(branche(x), bas + (pointe * Math.abs(x)) / demi, (i + 1) / lignes);
            return [y, sousEpingle(x, y, onduler(x, y))];
        }),
    ]);
}

/** Ruban de cette largeur qui suit ces étapes, avec son épaisseur. */
function epaissir(gauche: number, droite: number, etapes: Etape[]): BufferGeometry {
    // Section fermée : le dessus dans un sens, le dessous dans l'autre
    const pas = 6;
    const section = [1, -1].flatMap((cote) =>
        Array.from({ length: pas + 1 }, (_, j) => ({ part: cote > 0 ? j / pas : 1 - j / pas, cote })),
    );
    const n = section.length;
    const positions: number[] = [];
    const uv: number[] = [];
    const faces: number[] = [];
    let longueur = 0;
    etapes.forEach((etape, i) => {
        const avant = etapes[Math.max(0, i - 1)];
        const apres = etapes[Math.min(etapes.length - 1, i + 1)];
        const milieu = (gauche + droite) / 2;
        const [y, z] = etape(milieu);
        const [y0, z0] = avant(milieu);
        longueur += Math.hypot(y - y0, z - z0);
        for (const { part, cote } of section) {
            const x = MathUtils.lerp(gauche, droite, part);
            const [ya, za] = avant(x);
            const [yb, zb] = apres(x);
            const [yc, zc] = etape(x);
            const norme = Math.hypot(yb - ya, zb - za) || 1;
            const e = (DEMI_EPAISSEUR * cote) / norme;
            positions.push(x, yc + (zb - za) * e, zc - (yb - ya) * e);
            uv.push(x * 20, -longueur * 20);
        }
        if (!i) return;
        for (let j = 0; j < n; j++) {
            const a = (i - 1) * n + j;
            const b = (i - 1) * n + ((j + 1) % n);
            faces.push(a, a + n, b, b, a + n, b + n);
        }
    });
    return surface(positions, uv, faces);
}

/** Points de couture qui ferment la boucle du ruban de croix, devant et derrière. */
export function coutureCroix(largeur: number, couleur: string): InstancedMesh[] {
    const nombre = 9;
    const pas = (largeur - 0.002) / nombre;
    const teinte = new Color(couleur);
    const contraste = new Color(teinte.getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? 0x000000 : 0xffffff);
    const fil = new MeshStandardMaterial({ color: teinte.lerp(contraste, 0.3), roughness: 0.7 });
    const point = new CapsuleGeometry(0.00013, pas * 0.55, 3, 6).rotateZ(Math.PI / 2);
    const y = COUTURE + 0.0009;
    return [DEMI_EPAISSEUR, -3.6 * DEMI_EPAISSEUR].map((dessus) => {
        const points = new InstancedMesh(point, fil, nombre);
        for (let i = 0; i < nombre; i++) {
            const x = -largeur / 2 + 0.001 + (i + 0.5) * pas;
            points.setMatrixAt(i, new Matrix4().makeTranslation(x, y, devantCroix(x, y) + dessus));
        }
        return points;
    });
}

/** Deux cordelettes enroulées l'une dans l'autre, ou trois tressées. */
export function cordelettes(matieres: Material[], longueur: number): Group {
    const groupe = new Group();
    const enroulees = matieres.length === 2;
    const tours = longueur / (enroulees ? 0.017 : 0.024);
    const pas = Math.round(tours * 14);
    const rayon = 0.0019;
    matieres.forEach((matiere, k) => {
        const points = Array.from({ length: pas + 1 }, (_, i) => {
            const t = ((i / pas) * tours + k / matieres.length) * 2 * Math.PI;
            const y = -(i / pas) * longueur;
            // Les cordelettes partent du même point
            const ecart = Math.min(1, i / 8);
            return enroulees
                ? new Vector3(Math.cos(t) * rayon * ecart, y, 0.0035 + Math.sin(t) * rayon * ecart)
                : new Vector3(Math.sin(t) * 0.0034 * ecart, y, 0.004 + Math.sin(2 * t) * 0.0016 * ecart);
        });
        groupe.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(points), pas, rayon, 7), matiere));
    });
    return groupe;
}

/** Grelot de 18 mm : boule, couture au milieu, fente et ses trous en bas, anneau en haut. */
export function grelot(metal: Material): Group {
    const rayon = 0.009;
    const creux = new MeshStandardMaterial({ color: 0x0a0806, roughness: 0.9 });
    const boule = new Mesh(new SphereGeometry(rayon, 32, 24), metal);
    boule.position.y = -rayon;
    const couture = new Mesh(new TorusGeometry(rayon, 0.0005, 8, 40), metal);
    couture.rotation.x = Math.PI / 2;
    couture.position.y = -rayon;
    const fente = new Mesh(new TorusGeometry(rayon * 0.995, 0.0006, 6, 30, Math.PI * 0.62), creux);
    fente.rotation.set(0, Math.PI / 2, -Math.PI * 0.81);
    fente.position.y = -rayon;
    const trou = new Mesh(new SphereGeometry(0.0014, 12, 10), creux);
    trou.position.set(0, -rayon * 1.28, rayon * 0.93);
    const anneau = new Mesh(new TorusGeometry(0.0022, 0.0005, 8, 16), metal);
    anneau.position.y = 0.0014;
    return new Group().add(boule, couture, fente, trou, anneau);
}

/** Point d'un profil à tourner autour de l'axe vertical. */
type PointTourne = [rayon: number, y: number];

/** Petite bouteille d'alcool de 5 cm. */
export function mignonnette(metal: Material): Group {
    // Profils en mm : rayon, distance au bouchon
    const tourner = (profil: PointTourne[], matiere: Material) =>
        new Mesh(
            new LatheGeometry(
                profil.map(([r, y]) => new Vector2(r / 1000, -y / 1000)),
                28,
            ),
            matiere,
        );
    const verre = new MeshPhysicalMaterial({
        color: 0x7a3a0c,
        roughness: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        side: DoubleSide,
    });
    const papier = new MeshStandardMaterial({ color: 0xeee4cc, roughness: 0.8, side: DoubleSide });
    return new Group().add(
        tourner(
            [
                [0, 0],
                [3.4, 0],
                [3.4, 6],
                [0, 6],
            ],
            metal,
        ),
        tourner(
            [
                [2.8, 6],
                [2.8, 14],
                [4.5, 18],
                [8, 22],
                [8.4, 25],
                [8.4, 47],
                [7.6, 49],
                [0, 49],
            ],
            verre,
        ),
        tourner(
            [
                [8.55, 28],
                [8.55, 43],
            ],
            papier,
        ),
    );
}
/** Pied du mannequin, tourné autour de l'axe vertical. */
export const pied = () =>
    new LatheGeometry(
        [
            [0, -0.09],
            [0.012, -0.1],
            [0.03, -0.118],
            [0.03, -0.124],
            [0.013, -0.136],
            [0.011, -0.17],
            [0.013, -0.205],
            [0.022, -0.216],
            [0.075, -0.224],
            [0.08, -0.229],
            [0.08, -0.236],
            [0, -0.236],
        ].map(([r, y]) => new Vector2(r, y)),
        48,
    );
