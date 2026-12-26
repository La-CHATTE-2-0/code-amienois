import { Matrix4, Vector3 } from "three";
import { planMoyen } from "./maillage";
import { type Point, RAYON_PATRON } from "./patron";

/** Insigne rigide à poser à plat sur le velours. */
export interface Assise {
    /** Sur le patron. */
    centre: Point;
    /** Direction du bord, depuis le centre de la coiffe. */
    vers: Point;
    /** En mètres. */
    largeur: number;
    longueur: number;
    /** En radians. 0 : haut de l'insigne vers le centre. */
    rotation: number;
    /** Hauteur ajoutée au-dessus du velours, en mètres. */
    cale: number;
}

/** Place d'un insigne sur le velours. surface : point du velours à cet endroit du patron. */
export function asseoir(
    surface: (point: Point) => Vector3,
    { centre, vers, largeur, longueur, rotation, cale }: Assise,
): Matrix4 {
    const e = 0.4 / RAYON_PATRON;
    const pres = (dx: number, dy: number) => surface([centre[0] + dx, centre[1] + dy]);
    const parX = pres(e, 0)
        .sub(pres(-e, 0))
        .divideScalar(2 * e);
    const parY = pres(0, e)
        .sub(pres(0, -e))
        .divideScalar(2 * e);
    const [xx, xy, yy] = [parX.dot(parX), parX.dot(parY), parY.dot(parY)];
    const determinant = xx * yy - xy * xy;
    const milieu = pres(0, 0);
    const normale = parX.clone().cross(parY).normalize();
    const [axeX, axeY] = [new Vector3(), new Vector3()];

    /** Velours sous l'insigne, sur cette largeur, dans le repère de l'insigne. */
    const sonder = (large: number) => {
        axeY.set(0, 0, 0).addScaledVector(parX, vers[0]).addScaledVector(parY, vers[1]);
        axeY.addScaledVector(normale, -axeY.dot(normale)).normalize().applyAxisAngle(normale, rotation);
        axeX.copy(axeY).cross(normale);
        const points: number[][] = [];
        for (let i = -2; i <= 2; i++) {
            for (let j = -3; j <= 3; j++) {
                const d = axeX
                    .clone()
                    .multiplyScalar((i / 4) * large)
                    .addScaledVector(axeY, (j / 6) * longueur);
                const [dx, dy] = [d.dot(parX), d.dot(parY)];
                const q = pres((dx * yy - dy * xy) / determinant, (dy * xx - dx * xy) / determinant).sub(milieu);
                points.push([q.dot(axeX), q.dot(axeY), q.dot(normale)]);
            }
        }
        return points;
    };

    // Le plan de l'insigne se rapproche du plan moyen du velours, mesuré assez large pour qu'un insigne fin ne bascule pas
    const appui = Math.max(largeur, longueur / 3);
    for (let essai = 0; essai < 4; essai++) {
        const [hauteur, penteX, penteY] = planMoyen(sonder(appui));
        const incline = normale
            .clone()
            .addScaledVector(axeX, -penteX * 0.9)
            .addScaledVector(axeY, -penteY * 0.9);
        normale.copy(incline.normalize());
        milieu.addScaledVector(normale, hauteur * 0.9);
    }
    const hauteurs = sonder(largeur)
        .map(([, , z]) => z)
        .sort((p, q) => p - q);
    milieu.addScaledVector(normale, hauteurs[Math.floor(hauteurs.length * 0.93)] + cale);
    return new Matrix4().makeBasis(axeX, axeY, normale).setPosition(milieu);
}
