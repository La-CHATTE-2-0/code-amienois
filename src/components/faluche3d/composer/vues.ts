import { MathUtils, type PerspectiveCamera, Vector3 } from "three";

/** Point de vue. angle : 0 = droite du porteur, 90 = avant ; cible dans le repère de la coiffe, en mètres. */
export interface Vue {
    angle: number;
    elevation: number;
    distance: number;
    cible: [x: number, y: number, z: number];
    /** Largeur à garder dans l'image : la caméra recule autant qu'il faut sur un écran étroit. */
    largeur?: number;
}

/** Largeur de la coiffe, avec un peu d'air. */
const ENTIERE = 0.33;

export const VUES = {
    /** Avec tout le pied. */
    ensemble: { angle: 42, elevation: 20, distance: 0.84, cible: [0, 0, -0.068], largeur: ENTIERE },
    avant: { angle: 90, elevation: 8, distance: 0.5, cible: [0, 0, 0.02], largeur: ENTIERE },
    droite: { angle: 14, elevation: 16, distance: 0.5, cible: [0, 0, 0.02], largeur: ENTIERE },
    arriere: { angle: 270, elevation: 34, distance: 0.55, cible: [0, 0, 0.03], largeur: ENTIERE },
    gauche: { angle: 192, elevation: 6, distance: 0.52, cible: [0, 0, -0.02], largeur: ENTIERE },
    dessus: { angle: 270, elevation: 84, distance: 0.6, cible: [0, 0, 0.05], largeur: ENTIERE },
} satisfies Record<string, Vue>;

/** « Ensemble » resserré sur la coiffe. */
export const VUE_BASSE: Vue = { ...VUES.ensemble, distance: 0.52, cible: [0, 0, 0.01] };

/** Avec tout le pied, pour les images à partager. */
export const VUE_PHOTO: Vue = { ...VUES.ensemble, distance: 0.74, cible: [0, 0, -0.062], largeur: 0.345 };

export type NomVue = keyof typeof VUES;

/** Vues des rubans, trop grands pour être cadrés d'après leur taille. */
const VUES_RUBANS: [cle: RegExp, vue: Vue][] = [
    [/^circulaire$/, VUES.avant],
    [/^asso_/, VUES.dessus],
    [/^devise$/, { angle: 270, elevation: 62, distance: 0.55, cible: [-0.02, 0, 0.05] }],
    [/^ville_/, { angle: 215, elevation: 48, distance: 0.55, cible: [0.04, 0.01, 0.03] }],
    [/^etude$/, { angle: 232, elevation: 48, distance: 0.52, cible: [0.03, 0.02, 0.03] }],
    [/^province$/, { angle: 300, elevation: 46, distance: 0.52, cible: [-0.03, 0.01, 0.04] }],
    [/^naissance$/, { angle: 340, elevation: 46, distance: 0.52, cible: [-0.03, 0.01, 0.04] }],
];
export const vueDuRuban = (cle: string) => VUES_RUBANS.find(([modele]) => modele.test(cle))?.[1];

/** Côté où se trouve un ruban du velours. */
const ANGLES_RUBANS: [cle: RegExp, angle: number][] = [
    [/^(etude$|ville_)/, 215],
    [/^province$/, 300],
    [/^naissance$/, 340],
    [/^devise$/, 270],
    [/^asso_/, 90],
];
export const angleDuRuban = (cle: string) => ANGLES_RUBANS.find(([modele]) => modele.test(cle))?.[1];

/** Place de la caméra autour de ce qu'elle regarde. */
export interface Orbite {
    cible: Vector3;
    /** En radians. */
    angle: number;
    elevation: number;
    distance: number;
}

export function orbiteDe(vue: Vue, camera: PerspectiveCamera): Orbite {
    const { angle, elevation, distance, cible, largeur = distance * 0.48 } = vue;
    const [x, y, z] = cible;
    const recul = largeur / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    return {
        cible: new Vector3(x, z, -y),
        angle: MathUtils.degToRad(angle + 180),
        elevation: MathUtils.degToRad(elevation),
        distance: Math.max(distance, recul),
    };
}

export function lireOrbite({ position }: PerspectiveCamera, cible: Vector3): Orbite {
    const ecart = position.clone().sub(cible);
    const distance = ecart.length();
    return {
        cible: cible.clone(),
        angle: Math.atan2(-ecart.z, ecart.x),
        elevation: Math.asin(ecart.y / distance),
        distance,
    };
}

export function placerCamera(camera: PerspectiveCamera, { cible, angle, elevation, distance }: Orbite) {
    camera.position
        .set(Math.cos(angle) * Math.cos(elevation), Math.sin(elevation), -Math.sin(angle) * Math.cos(elevation))
        .multiplyScalar(distance)
        .add(cible);
    camera.lookAt(cible);
}

/** Écart entre deux angles, par le chemin le plus court. */
export const ecartAngle = (de: number, a: number) => Math.atan2(Math.sin(a - de), Math.cos(a - de));

/** Étape d'un trajet d'une orbite à l'autre, de 0 à 1. */
export function orbiteEntre(de: Orbite, a: Orbite, x: number): Orbite {
    const t = MathUtils.smootherstep(x, 0, 1);
    return {
        cible: de.cible.clone().lerp(a.cible, t),
        angle: de.angle + ecartAngle(de.angle, a.angle) * t,
        elevation: MathUtils.lerp(de.elevation, a.elevation, t),
        distance: MathUtils.lerp(de.distance, a.distance, t),
    };
}
