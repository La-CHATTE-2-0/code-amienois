import { MathUtils, Matrix4, Vector3 } from "three";

/** Pas de calcul le long d'un ruban, en cm. */
export const PAS = 0.2;

/** Axes de ce qui pend à l'arrière de la coiffe, vu de face. */
export function axesArriere(bord: Vector3) {
    const dehors = new Vector3(bord.x * 0.6, bord.y, 0).normalize();
    const haut = new Vector3(0, 0, 1);
    return { droite: haut.clone().cross(dehors), haut, dehors };
}

/** Points d'un bord à l'autre d'un ruban. */
export const COINS = 9;

/**
 * Passé ce rang, le ruban n'est plus cousu : il quitte le velours dans son élan, puis pend droit.
 * Les rangs suivants sont déplacés. Rend la place du bas du ruban.
 */
export function laisserTomber(positions: Float32Array, bord: number): Matrix4 {
    const lire = (rang: number, coin: number) => new Vector3().fromArray(positions, 3 * (rang * COINS + coin));
    const milieu = lire(bord, (COINS - 1) / 2);
    const elan = milieu
        .clone()
        .sub(lire(bord - 1, (COINS - 1) / 2))
        .normalize();
    // Le premier et le dernier point rentrent dans le velours : la largeur se lit entre les suivants
    const travers = lire(bord, COINS - 2).sub(lire(bord, 1));
    const largeur = travers.length();
    travers.normalize();
    const { droite, haut, dehors } = axesArriere(milieu);
    const traversFinal = droite.clone().multiplyScalar(Math.sign(droite.dot(travers)));
    const place = (coin: number) => (MathUtils.clamp((coin - 1) / (COINS - 3), 0, 1) - 0.5) * largeur;
    const ecarts = Array.from({ length: COINS }, (_, coin) =>
        lire(bord, coin).sub(milieu).addScaledVector(travers, -place(coin)),
    );
    const pas = PAS / 100;
    const centre = milieu.clone();
    for (let rang = bord + 1; rang < positions.length / 3 / COINS; rang++) {
        const chute = (rang - bord) * pas;
        const t = MathUtils.smoothstep(chute, 0, 0.014);
        const direction = elan.clone().lerp(haut.clone().negate(), t).normalize();
        centre.addScaledVector(direction, pas);
        const cote = travers.clone().lerp(traversFinal, t).normalize();
        for (let coin = 0; coin < COINS; coin++) {
            const x = place(coin);
            const vague = 0.0003 * Math.sin(chute * 90 + 0.4) + 0.0002 * Math.sin(x * 140 + chute * 55);
            centre
                .clone()
                .addScaledVector(cote, x)
                .addScaledVector(ecarts[coin], 1 - t)
                .addScaledVector(dehors, vague * t)
                .toArray(positions, 3 * (rang * COINS + coin));
        }
    }
    return new Matrix4().makeBasis(droite, haut, dehors).setPosition(centre);
}
