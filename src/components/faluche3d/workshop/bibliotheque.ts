import { Box3, BufferAttribute, type BufferGeometry, type Material, type Mesh, Vector3 } from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { maillesDe } from "../rendering/mailles";

/** Morceau d'un insigne : métal, émail blanc ou vernis de couleur. */
export interface Morceau {
    geometrie: BufferGeometry;
    matiere: "metal" | "email" | "vernis";
}

/** Insigne modélisé : y = haut, z = vers l'extérieur, en mètres. */
export interface Modele {
    morceaux: Morceau[];
    taille: Vector3;
    centre: Vector3;
}

/** « L_A » : lettre-a, « L_7 » : chiffre-7, « Caducee_pharma » : caducee-pharma. */
export const fichierPiece = (piece: string) =>
    piece
        .replace(/^L_(?=\d)/, "chiffre-")
        .replace(/^L_/, "lettre-")
        .replace(/_/g, "-")
        .toLowerCase();

/** Les modèles sont compressés sur des entiers : retour aux mètres, avec leur place dans le fichier. */
function enMetres(maille: Mesh): BufferGeometry {
    const geometrie = maille.geometry.clone();
    for (const nom of ["position", "normal"]) {
        const compresse = geometrie.attributes[nom];
        const valeurs = new Float32Array(3 * compresse.count);
        const point = new Vector3();
        for (let i = 0; i < compresse.count; i++) {
            point.fromBufferAttribute(compresse, i).toArray(valeurs, 3 * i);
        }
        geometrie.setAttribute(nom, new BufferAttribute(valeurs, 3));
    }
    return geometrie.applyMatrix4(maille.matrixWorld);
}

function lire({ scene }: GLTF): Modele {
    const morceaux: Morceau[] = [];
    const boite = new Box3();
    scene.updateMatrixWorld(true);
    for (const maille of maillesDe(scene)) {
        const geometrie = enMetres(maille);
        const { name } = maille.material as Material;
        geometrie.computeBoundingBox();
        boite.union(geometrie.boundingBox!);
        const matiere = name === "Vernis" ? "vernis" : name.startsWith("Email") ? "email" : "metal";
        morceaux.push({ geometrie, matiere });
    }
    return { morceaux, taille: boite.getSize(new Vector3()), centre: boite.getCenter(new Vector3()) };
}

/**
 * Hauteurs où la croix s'articule, mesurées sur son modèle : le bas de l'anneau soudé à la barre, où pend un maillon,
 * puis le bas de ce maillon, où pend la croix.
 */
export const ARTICULATIONS_CROIX = { anneau: -0.0984, maillon: -0.1025 };

/** Morceaux de la croix qui bougent séparément : la barre et son anneau soudé, le maillon, puis le reste. */
const PARTIES_CROIX: [nom: string, haut: number, bas: number][] = [
    ["Croix_barre", Infinity, -0.095],
    ["Croix_maillon", -0.095, -0.1],
    ["Croix", -0.1, -Infinity],
];

/** Partie d'un modèle dont le haut est entre ces hauteurs. Une partie est faite de faces qui se touchent. */
function extraire({ morceaux, ...mesures }: Modele, haut: number, bas: number): Modele {
    const garder = ({ geometrie, matiere }: Morceau): Morceau => {
        const { position } = geometrie.attributes;
        const faces = Array.from(geometrie.index!.array);
        // Deux sommets au même endroit n'en font qu'un, et chaque face relie les siens
        const places = new Map<string, number>();
        const lien = Array.from({ length: position.count }, (_, i) => {
            const place = [position.getX(i), position.getY(i), position.getZ(i)].map((x) => Math.round(x * 1e5)).join();
            if (!places.has(place)) places.set(place, i);
            return places.get(place)!;
        });
        const racine = (i: number) => {
            while (lien[i] !== i) i = lien[i] = lien[lien[i]];
            return i;
        };
        faces.forEach((sommet, i) => (lien[racine(sommet)] = racine(faces[i - (i % 3)])));
        const sommets = new Map<number, number>();
        for (const i of faces) sommets.set(racine(i), Math.max(sommets.get(racine(i)) ?? -Infinity, position.getY(i)));
        const gardees = faces.filter((i) => {
            const y = sommets.get(racine(i))!;
            return y <= haut && y > bas;
        });
        return { geometrie: geometrie.clone().setIndex(gardees), matiere };
    };
    return { morceaux: morceaux.map(garder), ...mesures };
}

/** Insignes chargés seulement quand la faluche en a besoin. Un insigne répété partage un seul maillage. */
export class Bibliotheque {
    private readonly modeles = new Map<string, Modele>();
    private readonly demandes = new Map<string, Promise<void>>();
    /** Insignes introuvables : ils laissent un vide au lieu de bloquer la faluche, et seront redemandés. */
    readonly manquants = new Set<string>();

    constructor(private readonly chargerFichier: (fichier: string) => Promise<GLTF>) {}

    async charger(pieces: string[]) {
        await Promise.all([...new Set(pieces)].map((piece) => this.demander(piece)));
    }

    private demander(piece: string) {
        if (!this.demandes.has(piece)) {
            const demande = this.chargerFichier(fichierPiece(piece))
                .then((fichier) => {
                    const modele = lire(fichier);
                    this.modeles.set(piece, modele);
                    if (piece === "Croix") {
                        for (const [nom, ...entre] of PARTIES_CROIX) this.modeles.set(nom, extraire(modele, ...entre));
                    }
                    this.manquants.delete(piece);
                })
                .catch(() => {
                    this.manquants.add(piece);
                    this.demandes.delete(piece);
                });
            this.demandes.set(piece, demande);
        }
        return this.demandes.get(piece)!;
    }

    modele(piece: string): Modele {
        const vide = { morceaux: [], taille: new Vector3(0.01, 0.01, 0.001), centre: new Vector3() };
        return this.modeles.get(piece) ?? vide;
    }

    detruire() {
        for (const { morceaux } of this.modeles.values()) for (const { geometrie } of morceaux) geometrie.dispose();
    }
}
