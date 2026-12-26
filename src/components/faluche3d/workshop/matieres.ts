import {
    CanvasTexture,
    Color,
    DoubleSide,
    type Material,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
    RepeatWrapping,
    SRGBColorSpace,
    type Texture,
    TextureLoader,
    Vector2,
} from "three";
import type { Association } from "../../../core/associationsFaluche";
import type { Matiere } from "../../../core/couleursFaluche";
import { DRAPEAUX } from "../../../core/drapeaux";
import { arcEnCiel, biais, dessiner, dessinerDrapeau, ecossais } from "./motifs";

export type Alliage = "or" | "argent" | "cuivre";

const TEINTES: Record<Alliage, number> = { or: 0xffca68, argent: 0xf4f2ee, cuivre: 0xc9835a };

/** Reflet d'un tissu : la même teinte, éclaircie. */
function reflet(couleur: Color, base: number, part: number): Color {
    const { r, g, b } = couleur.getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);
    const eclaircir = (x: number) => Math.min(1, base + part * x);
    return new Color().setRGB(eclaircir(r), eclaircir(g), eclaircir(b), SRGBColorSpace);
}

export function textureDe(toile: HTMLCanvasElement): CanvasTexture {
    const texture = new CanvasTexture(toile);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

/** Libère une matière et ses images. */
function liberer(matiere: Material) {
    for (const valeur of Object.values(matiere)) if (valeur?.isTexture) valeur.dispose();
    matiere.dispose();
}

/** Métaux, émail et tissus. Chaque matière n'est créée qu'une fois. */
export class Matieres {
    private readonly cache = new Map<string, Material>();
    /** Velours de la coiffe et du bandeau. */
    readonly coiffe: MeshPhysicalMaterial;
    readonly bandeau: MeshPhysicalMaterial;
    readonly tete = new MeshStandardMaterial({
        color: new Color(0.045, 0.028, 0.022),
        roughness: 0.38,
        side: DoubleSide,
    });
    readonly email = new MeshPhysicalMaterial({
        color: 0xf1ede3,
        roughness: 0.14,
        clearcoat: 0.6,
        clearcoatRoughness: 0.08,
    });
    readonly vernis = new MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.25,
        clearcoat: 0.6,
        clearcoatRoughness: 0.1,
    });
    /** Nœud noir des Charlottes. */
    readonly noeud = new MeshPhysicalMaterial({
        color: 0x16161b,
        roughness: 0.4,
        sheen: 1,
        sheenRoughness: 0.4,
        sheenColor: new Color(0.35, 0.35, 0.4),
        vertexColors: true,
    });

    /** Texture de chaque velours, retirée quand il est teint. */
    private readonly cartes: Map<Material, Texture>;

    private constructor(
        couleurVelours: Texture,
        private readonly reliefVelours: Texture,
    ) {
        const serrer = (texture: Texture) => {
            const serree = texture.clone();
            serree.repeat.set(4.1, 4.1);
            return serree;
        };
        this.bandeau = new MeshPhysicalMaterial({
            map: couleurVelours,
            normalMap: reliefVelours,
            roughness: 0.9,
            sheen: 1,
            sheenRoughness: 0.45,
            specularIntensity: 0.12,
            side: DoubleSide,
        });
        this.coiffe = this.bandeau.clone();
        this.coiffe.normalMap = serrer(reliefVelours);
        this.cartes = new Map([
            [this.bandeau, couleurVelours],
            [this.coiffe, serrer(couleurVelours)],
        ]);
        this.teindreVelours(null);
    }

    static async charger(dossier: string): Promise<Matieres> {
        const [couleur, relief] = await Promise.all(
            ["velours", "velours-relief"].map((nom) => new TextureLoader().loadAsync(`${dossier}/${nom}.webp`)),
        );
        couleur.colorSpace = SRGBColorSpace;
        for (const texture of [couleur, relief]) texture.wrapS = texture.wrapT = RepeatWrapping;
        return new Matieres(couleur, relief);
    }

    /** Couleur d'une faluche Honoris Causa, ou « null » pour le velours noir. */
    teindreVelours(couleur: string | null) {
        for (const matiere of [this.coiffe, this.bandeau]) {
            matiere.map = couleur ? null : this.cartes.get(matiere)!;
            matiere.color.set(couleur ?? 0xffffff);
            if (couleur) matiere.sheenColor.set("#4a1424");
            else matiere.sheenColor.setRGB(0.5, 0.5, 0.55);
            matiere.needsUpdate = true;
        }
    }

    private garder<T extends Material>(cle: string, creer: () => T): T {
        if (!this.cache.has(cle)) this.cache.set(cle, creer());
        return this.cache.get(cle) as T;
    }

    /** creuse : les gravures du modèle sont noircies par la couleur de ses points. */
    metal(alliage: Alliage, creuse = true): Material {
        return this.garder(`metal ${alliage} ${creuse}`, () => {
            const couleurs = { color: TEINTES[alliage], vertexColors: creuse };
            return new MeshStandardMaterial({ ...couleurs, metalness: 1, roughness: 0.24 });
        });
    }

    /** Diamant ou rubis à la pointe du squelette. */
    pierre(couleur: string): Material {
        const brillant = { roughness: 0.05, metalness: 0.1, clearcoat: 1, envMapIntensity: 2.2 };
        return this.garder(`pierre ${couleur}`, () => new MeshPhysicalMaterial({ color: couleur, ...brillant }));
    }

    tissu(couleur: string, matiere: Matiere = "velours"): MeshPhysicalMaterial {
        return this.garder(`${matiere} ${couleur}`, () => {
            const color = new Color(couleur);
            const commun = { color, sheen: 1, sheenRoughness: 0.45, side: DoubleSide };
            if (matiere === "satin") {
                return new MeshPhysicalMaterial({ ...commun, roughness: 0.42, sheenColor: reflet(color, 0.28, 0.71) });
            }
            return new MeshPhysicalMaterial({
                ...commun,
                roughness: 0.85,
                normalMap: this.reliefVelours,
                normalScale: new Vector2(0.6, 0.6),
                sheenColor: reflet(color, 0.22, 0.92),
                specularIntensity: 0.12,
            });
        });
    }

    /** Tissu dont les couleurs viennent d'un dessin. */
    private imprime(matiere: Matiere, toile: HTMLCanvasElement, eclat: number): MeshPhysicalMaterial {
        const tissu = this.tissu("#ffffff", matiere).clone();
        tissu.map = textureDe(toile);
        tissu.sheenColor.set(eclat);
        return tissu;
    }

    torsade(ruban: Association): Material {
        const { motif, couleurs, inverse } = ruban;
        return this.garder(`${motif} ${couleurs} ${inverse}`, () => {
            const matiere = this.imprime("velours", biais(ruban), 0x444444);
            const texture = matiere.map!;
            texture.wrapS = texture.wrapT = RepeatWrapping;
            if (inverse) texture.repeat.x = -1;
            return matiere;
        });
    }

    rubanOrdre(ordre: "odt" | "bisounours"): Material {
        return this.garder(ordre, () => this.imprime("satin", ordre === "odt" ? ecossais() : arcEnCiel(), 0x333333));
    }

    drapeau(pays: string): Material {
        return this.garder(`drapeau ${pays}`, () => {
            const toile = dessiner(192, 128, (p) => dessinerDrapeau(p, DRAPEAUX[pays], 192, 128));
            return new MeshPhysicalMaterial({
                map: textureDe(toile),
                roughness: 0.3,
                clearcoat: 0.7,
                clearcoatRoughness: 0.1,
                side: DoubleSide,
            });
        });
    }

    /** Face et tranche d'un écusson. */
    ecusson(nom: string, texture: Texture): { face: Material; tranche: Material } {
        const decoupe = { map: texture, alphaTest: 0.4, alphaToCoverage: true };
        return {
            face: this.garder(`face ${nom}`, () => new MeshStandardMaterial({ ...decoupe, roughness: 0.7 })),
            tranche: this.garder(
                `tranche ${nom}`,
                () => new MeshStandardMaterial({ ...decoupe, color: 0x0c0b0d, roughness: 0.95 }),
            ),
        };
    }

    oublierEcusson(nom: string) {
        for (const cle of [`face ${nom}`, `tranche ${nom}`]) {
            const matiere = this.cache.get(cle);
            if (matiere) liberer(matiere);
            this.cache.delete(cle);
        }
    }

    detruire() {
        const matieres = [this.coiffe, this.bandeau, this.tete, this.email, this.vernis, this.noeud];
        for (const matiere of [...matieres, ...this.cache.values()]) liberer(matiere);
        for (const carte of this.cartes.values()) carte.dispose();
    }
}
