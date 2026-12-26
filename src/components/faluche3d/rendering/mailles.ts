import { Mesh, type Object3D } from "three";

/** Toutes les mailles d'un objet, dans l'ordre du modèle. */
export function maillesDe(objet: Object3D): Mesh[] {
    const mailles: Mesh[] = [];
    objet.traverse((o) => {
        if (o instanceof Mesh) mailles.push(o);
    });
    return mailles;
}
