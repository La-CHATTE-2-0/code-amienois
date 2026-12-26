/** Valeur lue sur une ligne brisée. */
function interpoler(x: number, xs: number[], ys: number[]): number {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) {
        if (x <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1] || 1);
    }
    return ys[ys.length - 1];
}

/** Profil moyen de la coiffe, du centre vers le bord : le tissu s'y mesure en cm. */
export class Profil {
    private readonly patrons = [0];
    private readonly rayons = [0];
    private readonly longueurs = [0];
    /** Longueur de tissu du centre au bord. */
    readonly longueur: number;

    /** rayonPatron : distance d'un sommet au centre du patron, de 0 à 1. */
    constructor(positions: Float32Array, rayonPatron: (sommet: number) => number) {
        const pas = 48;
        const anneaux = Array.from({ length: pas + 1 }, () => ({ rayon: 0, hauteur: 0, nombre: 0 }));
        for (let i = 0; i < positions.length / 3; i++) {
            const anneau = anneaux[Math.round(Math.min(1, rayonPatron(i)) * pas)];
            anneau.rayon += Math.hypot(positions[3 * i], positions[3 * i + 1]) * 100;
            anneau.hauteur += positions[3 * i + 2] * 100;
            anneau.nombre++;
        }
        const { rayons, longueurs, patrons } = this;
        let hauteurAvant: number | null = null;
        let total = 0;
        anneaux.forEach((anneau, k) => {
            if (!anneau.nombre) return;
            const r = anneau.rayon / anneau.nombre;
            const h = anneau.hauteur / anneau.nombre;
            if (k > 0) {
                total += Math.hypot(r - rayons[rayons.length - 1], hauteurAvant === null ? 0 : h - hauteurAvant);
                patrons.push(k / pas);
                rayons.push(r);
                longueurs.push(total);
            }
            hauteurAvant = h;
        });
        this.longueur = total;
    }

    /** Rayon réel, en cm, à cette longueur de tissu du centre. */
    rayon(longueur: number) {
        return interpoler(longueur, this.longueurs, this.rayons);
    }

    /** Rayon sur le patron, de 0 à 1, à cette longueur de tissu du centre. */
    patron(longueur: number) {
        return interpoler(longueur, this.longueurs, this.patrons);
    }
}
