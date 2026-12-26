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

/** Hauteur où la croix se balance sous sa barre, que tient le ruban, mesurée sur son modèle. */
export const ATTACHE_CROIX = -0.0929;

/** Partie d'un modèle au-dessus, ou au-dessous, de cette hauteur. */
function couper({ morceaux, ...mesures }: Modele, hauteur: number, dessus: boolean): Modele {
    const garder = ({ geometrie, matiere }: Morceau): Morceau => {
        const { position } = geometrie.attributes;
        const faces = Array.from(geometrie.index!.array);
        const milieu = (i: number) => [0, 1, 2].reduce((s, k) => s + position.getY(faces[i - (i % 3) + k]) / 3, 0);
        const gardees = faces.filter((_, i) => milieu(i) > hauteur === dessus);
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
                    this.modeles.set(piece, piece === "Croix" ? couper(modele, ATTACHE_CROIX, false) : modele);
                    if (piece === "Croix") this.modeles.set("Croix_barre", couper(modele, ATTACHE_CROIX, true));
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
