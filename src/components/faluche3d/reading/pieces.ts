import { type Group, type Material, MathUtils, type Mesh, type Object3D } from "three";
import type { EtapeLecture } from "../../../core/lectureFaluche";
import { maillesDe } from "../rendering/mailles";

/** Pièce de la faluche, qui se pose à une étape de la lecture. */
export interface Piece {
    nom: string;
    objet: Object3D;
    etape: number;
    materiaux: Material[];
    mailles: Mesh[];
}

/** Pièces ajoutées par chaque étape. Chacune reçoit ses matériaux : elles apparaissent l'une après l'autre. */
export const piecesDesEtapes = (faluche: Group, etapes: EtapeLecture[]): Piece[] =>
    etapes.flatMap(({ ajoute }, etape) =>
        ajoute.flatMap((nom) => {
            const objet = faluche.getObjectByName(nom);
            if (!objet) return [];
            const mailles = maillesDe(objet);
            const materiaux = mailles.map((maille) => (maille.material = (maille.material as Material).clone()));
            return [{ nom, objet, etape, materiaux, mailles }];
        }),
    );

/** Une pièce arrive de l'extérieur et se pose sur la faluche, juste avant que son étape soit centrée. */
export function poserPiece({ objet, etape, materiaux, mailles }: Piece, position: number) {
    const pose = MathUtils.smoothstep(position, etape - 0.75, etape - 0.1);
    objet.visible = pose > 0.001;
    objet.scale.setScalar(1 + (1 - pose) * 0.35);
    // Une pièce encore translucide ne porte pas d'ombre
    for (const maille of mailles) maille.castShadow = pose > 0.95;
    for (const materiau of materiaux) {
        const transparent = pose < 0.999;
        if (materiau.transparent !== transparent) {
            materiau.transparent = transparent;
            materiau.needsUpdate = true;
        }
        materiau.opacity = pose;
    }
}
