import type { Matrix4 } from "three";

/** Point du plan de couture en cm (u vers la droite du porteur, v vers l'avant), ou du patron (disque de rayon 1). */
export type Point = [number, number];
/** Une matrice par pose : velours droit, velours tombé sur l'oreille gauche. */
export type Poses = [Matrix4, Matrix4];

/** Rayon du patron, en cm de tissu. */
export const RAYON_PATRON = 21.5;
