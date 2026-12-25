import {
    BufferAttribute,
    BufferGeometry,
    Color,
    Group,
    type Material,
    Matrix3,
    Matrix4,
    Mesh,
    type Object3D,
    Vector3,
} from "three";
import type { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Pièces communes à toutes les faluches, dans le même dossier que le modèle. */
const COMMUNES = ["base", "croix", "epingle", "etoile"] as const;

/** Place d'un insigne, rangée dans le modèle avec son nœud. */
interface Place {
    /** Pièce commune à poser là, ou vide si l'insigne est dans le modèle. */
    insigne: string;
    /** Couleur de chaque matière d'une pièce commune. */
    couleurs?: Record<string, [number, number, number]>;
    /** Déplacement quand le velours tombe sur l'oreille gauche. */
    chute?: number[];
}

function maillesDe(objet: Object3D): Mesh[] {
    const mailles: Mesh[] = [];
    objet.traverse((o) => {
        if (o instanceof Mesh) mailles.push(o);
    });
    return mailles;
}

/** Réunit en une seule maille des insignes de même matière. La chute devient une forme, comme pour le velours. */
function reunir(parties: { maille: Mesh; matrice: Matrix4; place: Place }[], materiau: Material): Mesh {
    const total = parties.reduce((n, { maille }) => n + maille.geometry.attributes.position.count, 0);
    const souple = parties.some(({ place }) => place.chute);
    const champ = () => new Float32Array(total * 3);
    const [positions, normales, couleurs] = [champ(), champ(), champ()];
    const [chutePositions, chuteNormales] = [champ(), champ()];
    const indices: number[] = [];
    const v = new Vector3();
    const w = new Vector3();
    const c = new Color();
    let debut = 0;
    for (const { maille, matrice, place } of parties) {
        const { position, normal, color } = maille.geometry.attributes;
        const teinte = place.couleurs?.[(maille.material as Material).name] ?? [1, 1, 1];
        const chute = place.chute && new Matrix4().fromArray(place.chute);
        const versNormale = new Matrix3().getNormalMatrix(matrice);
        for (let i = 0; i < position.count; i++) {
            const k = (debut + i) * 3;
            v.fromBufferAttribute(position, i).applyMatrix4(matrice).toArray(positions, k);
            if (chute) w.copy(v).applyMatrix4(chute).sub(v).toArray(chutePositions, k);
            v.fromBufferAttribute(normal, i).applyMatrix3(versNormale).normalize().toArray(normales, k);
            if (chute) w.copy(v).transformDirection(chute).sub(v).toArray(chuteNormales, k);
            if (color) c.fromBufferAttribute(color as BufferAttribute, i);
            else c.set(1, 1, 1);
            couleurs.set([c.r * teinte[0], c.g * teinte[1], c.b * teinte[2]], k);
        }
        const index = maille.geometry.index!;
        for (let i = 0; i < index.count; i++) indices.push(debut + index.getX(i));
        debut += position.count;
    }
    const geometrie = new BufferGeometry();
    geometrie.setIndex(indices);
    geometrie.setAttribute("position", new BufferAttribute(positions, 3));
    geometrie.setAttribute("normal", new BufferAttribute(normales, 3));
    geometrie.setAttribute("color", new BufferAttribute(couleurs, 3));
    if (souple) {
        geometrie.morphTargetsRelative = true;
        geometrie.morphAttributes.position = [new BufferAttribute(chutePositions, 3)];
        geometrie.morphAttributes.normal = [new BufferAttribute(chuteNormales, 3)];
    }
    return new Mesh(geometrie, materiau);
}

/** Pose les insignes d'un groupe à leur place : une maille par matière, quel que soit leur nombre. */
export function poserInsignes(groupe: Object3D, communes: Record<string, Object3D>, matieres: Map<string, Material>) {
    const places = groupe.children.filter((o) => o.userData.insigne !== undefined);
    const parMatiere = new Map<string, Parameters<typeof reunir>[0]>();
    const versGroupe = groupe.matrixWorld.clone().invert();
    for (const objet of places) {
        const place = objet.userData as Place;
        for (const maille of maillesDe(place.insigne ? communes[place.insigne] : objet)) {
            const matrice = place.insigne ? objet.matrixWorld.clone().multiply(maille.matrixWorld) : maille.matrixWorld.clone();
            const { name } = maille.material as Material;
            if (!parMatiere.has(name)) parMatiere.set(name, []);
            parMatiere.get(name)!.push({ maille, matrice: matrice.premultiply(versGroupe), place });
        }
    }
    groupe.remove(...places);
    for (const [nom, parties] of parMatiere) {
        groupe.add(reunir(parties, matieres.get(nom) ?? (parties[0].maille.material as Material)));
    }
}

/** Matière rangée dans le modèle sans y être utilisée : elle habille une pièce commune. */
async function matiereDe({ parser }: GLTF, nom: string): Promise<Material> {
    const rang = parser.json.materials.findIndex((m: { name?: string }) => m.name === nom);
    return parser.getDependency("material", rang);
}

/** Charge une faluche et les pièces communes, puis pose chaque insigne à sa place. */
export async function chargerFaluche(chargeur: GLTFLoader, dossier: string, nom: string): Promise<Group> {
    const [modele, ...pieces] = await Promise.all([nom, ...COMMUNES].map((n) => chargeur.loadAsync(`${dossier}/${n}.glb`)));
    const communes = Object.fromEntries(COMMUNES.map((n, i) => [n, pieces[i].scene as Object3D]));
    for (const { scene } of [modele, ...pieces]) scene.updateMatrixWorld(true);

    const matieres = new Map<string, Material>();
    for (const { material } of maillesDe(modele.scene)) matieres.set((material as Material).name, material as Material);
    const faluche = new Group();
    faluche.add(...modele.scene.children);
    for (const groupe of faluche.children) poserInsignes(groupe, communes, matieres);

    const [coiffe, bandeau] = await Promise.all(["Velours_coiffe", "Velours_bandeau"].map((n) => matiereDe(modele, n)));
    const habits: Record<string, [string, Material | undefined]> = {
        Velours: ["Faluche", coiffe],
        VeloursBandeau: ["Faluche", bandeau],
        Tete: ["Mannequin", matieres.get("W_Tete_mat")],
    };
    for (const maille of maillesDe(communes.base)) {
        const [groupe, materiau] = habits[(maille.material as Material).name];
        if (materiau) maille.material = materiau;
        faluche.getObjectByName(groupe)?.add(maille);
    }
    return faluche;
}
