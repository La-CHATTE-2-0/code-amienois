import { type CanvasTexture, ImageLoader, type Material } from "three";
import { imageEcusson, PROVINCES, VILLES } from "../../core/villesFaluche";
import { type Matieres, textureDe } from "./matieres";
import { detourer, ecussonSimple } from "./motifs";

export interface Ecusson {
    face: Material;
    tranche: Material;
    /** Largeur pour une hauteur de 1. */
    ratio: number;
}

/** Écussons des villes et des provinces : image du site, sinon écusson simplifié. Chacun n'est chargé qu'une fois. */
export class Ecussons {
    private readonly prets = new Map<string, Ecusson>();
    private readonly demandes = new Map<string, Promise<void>>();

    constructor(private readonly matieres: Matieres) {}

    async charger(lieux: string[]) {
        await Promise.all(
            lieux.map((lieu) => {
                if (!this.demandes.has(lieu)) this.demandes.set(lieu, this.preparer(lieu));
                return this.demandes.get(lieu);
            }),
        );
    }

    private async preparer(lieu: string) {
        const adresse = imageEcusson(lieu);
        const photo = adresse ? await new ImageLoader().loadAsync(adresse).catch(() => null) : null;
        const { couleurs } = VILLES[lieu] ?? PROVINCES[lieu];
        const texture: CanvasTexture = textureDe(photo ? detourer(photo) : ecussonSimple(lieu, couleurs));
        const { width, height } = texture.image as HTMLCanvasElement;
        this.prets.set(lieu, { ...this.matieres.ecusson(lieu, texture), ratio: width / height });
    }

    lire(lieu: string) {
        return this.prets.get(lieu);
    }
}
