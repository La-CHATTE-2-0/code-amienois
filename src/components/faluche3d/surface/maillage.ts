import { BufferGeometry, Float32BufferAttribute, Matrix3, Vector3 } from "three";

/** Faces d'une grille de points rangés ligne par ligne. */
export function quadrillage(lignes: number, colonnes: number): number[] {
    const faces: number[] = [];
    for (let i = 0; i < lignes - 1; i++) {
        for (let j = 0; j < colonnes - 1; j++) {
            const k = i * colonnes + j;
            faces.push(k, k + 1, k + colonnes + 1, k, k + colonnes + 1, k + colonnes);
        }
    }
    return faces;
}

/** Surface aux normales lisses, d'après ses points, sa place dans la texture et ses faces. */
export function surface(positions: number[], uv: number[], faces: number[]): BufferGeometry {
    const geometrie = new BufferGeometry();
    geometrie.setIndex(faces);
    geometrie.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometrie.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometrie.computeVertexNormals();
    return geometrie;
}

/** Normales lisses : les sommets confondus des coutures de texture sont réunis avant le calcul. */
export function normalesLisses(positions: Float32Array, triangles: ArrayLike<number>): Float32Array {
    const n = positions.length / 3;
    const premiers = new Map<string, number>();
    const uniques = Array.from({ length: n }, (_, i) => {
        const cle = [0, 1, 2].map((k) => Math.round(positions[3 * i + k] * 2e4)).join();
        if (!premiers.has(cle)) premiers.set(cle, i);
        return premiers.get(cle)!;
    });
    const sommes = Array.from({ length: n }, () => new Vector3());
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let t = 0; t < triangles.length; t += 3) {
        const coins = [0, 1, 2].map((k) => triangles[t + k]);
        a.fromArray(positions, 3 * coins[0]);
        b.fromArray(positions, 3 * coins[1]).sub(a);
        c.fromArray(positions, 3 * coins[2]).sub(a);
        b.cross(c);
        for (const coin of coins) sommes[uniques[coin]].add(b);
    }
    const normales = new Float32Array(positions.length);
    uniques.forEach((premier, i) =>
        a
            .copy(sommes[premier])
            .normalize()
            .toArray(normales, 3 * i),
    );
    return normales;
}

/** Plan z = a + bx + cy le plus proche des points. */
export function planMoyen(points: number[][]): number[] {
    const somme = [0, 0, 0];
    const carres = Array<number>(9).fill(0);
    for (const [x, y, z] of points) {
        [1, x, y].forEach((p, i, ligne) => {
            somme[i] += p * z;
            ligne.forEach((q, j) => (carres[3 * i + j] += p * q));
        });
    }
    return new Vector3(...somme).applyMatrix3(new Matrix3().fromArray(carres).invert()).toArray();
}

/** Lisse une surface en rapprochant chaque point de ses voisins. */
export function adoucir(positions: Float32Array, faces: number[]): Float32Array {
    const voisins = Array.from({ length: positions.length / 3 }, () => new Set<number>());
    for (let i = 0; i < faces.length; i += 3) {
        const face = faces.slice(i, i + 3);
        for (const a of face) for (const b of face) if (a !== b) voisins[a].add(b);
    }
    let avant = positions;
    for (let tour = 0; tour < 3; tour++) {
        const apres = new Float32Array(avant.length);
        voisins.forEach((liste, i) => {
            for (let k = 0; k < 3; k++) {
                let somme = 0;
                for (const j of liste) somme += avant[3 * j + k];
                apres[3 * i + k] = (avant[3 * i + k] + somme / liste.size) / 2;
            }
        });
        avant = apres;
    }
    return avant;
}
