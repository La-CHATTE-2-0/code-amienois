/** Triangles du plan rangés par cases, pour trouver vite celui qui contient un point. */
export class Grille {
    private readonly cases = new Map<number, number[]>();

    constructor(
        private readonly points: ArrayLike<number>,
        private readonly triangles: ArrayLike<number>,
        private readonly pas: number,
        garder: (triangle: number) => boolean = () => true,
    ) {
        for (let t = 0; t < triangles.length; t += 3) {
            if (!garder(t)) continue;
            const coins = [0, 1, 2].map((k) => 2 * triangles[t + k]);
            const [x0, x1] = this.bornes(coins.map((c) => points[c]));
            const [y0, y1] = this.bornes(coins.map((c) => points[c + 1]));
            for (let i = x0; i <= x1; i++) {
                for (let j = y0; j <= y1; j++) {
                    const cle = this.cle(i, j);
                    const liste = this.cases.get(cle);
                    if (liste) liste.push(t);
                    else this.cases.set(cle, [t]);
                }
            }
        }
    }

    private cle(i: number, j: number) {
        return i * 4096 + j;
    }

    private bornes(valeurs: number[]) {
        return [Math.floor(Math.min(...valeurs) / this.pas), Math.floor(Math.max(...valeurs) / this.pas)];
    }

    /** Triangles qui contiennent le point, avec le poids de chaque coin. */
    *chercher(x: number, y: number, marge = 1e-6): Generator<[triangle: number, poids: number[]]> {
        const { points: p, triangles } = this;
        for (const t of this.cases.get(this.cle(Math.floor(x / this.pas), Math.floor(y / this.pas))) ?? []) {
            const [a, b, c] = [0, 1, 2].map((k) => 2 * triangles[t + k]);
            const [bx, by, cx, cy] = [p[b] - p[a], p[b + 1] - p[a + 1], p[c] - p[a], p[c + 1] - p[a + 1]];
            const aire = bx * cy - cx * by;
            if (Math.abs(aire) < 1e-14) continue;
            const v = ((x - p[a]) * cy - cx * (y - p[a + 1])) / aire;
            const w = (bx * (y - p[a + 1]) - (x - p[a]) * by) / aire;
            if (v >= -marge && w >= -marge && v + w <= 1 + marge) yield [t, [1 - v - w, v, w]];
        }
    }

    contient(x: number, y: number): boolean {
        return !this.chercher(x, y, 1e-4).next().done;
    }
}
