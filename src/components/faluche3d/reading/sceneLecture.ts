import { type Material, MathUtils, Vector3 } from "three";
import type { EtapeLecture } from "../../../core/lectureFaluche";
import { Boucle } from "../rendering/boucle";
import { maillesDe } from "../rendering/mailles";
import { CHAMP, creerChargeur, DOSSIER_MODELES, Studio } from "../rendering/studio";
import { chargerFaluche } from "./assembler";
import { avancerVers, chuteDe, melange, vueEntre } from "./parcours";
import { piecesDesEtapes, poserPiece } from "./pieces";
import { Tissus } from "./tissus";

export interface SceneLecture {
    /** Va se poser sur cette étape, et y reste. */
    avancer(etape: number): void;
    tourner(degres: number): void;
    redimensionner(): void;
    detruire(): void;
}

export async function creerScene(
    canvas: HTMLCanvasElement,
    nom: string,
    etapes: EtapeLecture[],
    mouvementReduit: boolean,
): Promise<SceneLecture> {
    const studio = new Studio(canvas, { camera: 5, ombre: 1.6 });
    const { scene, camera, lumiere } = studio;

    function liberer() {
        for (const maille of maillesDe(scene)) {
            maille.geometry.dispose();
            for (const materiau of [maille.material].flat() as Material[]) {
                for (const valeur of Object.values(materiau)) if (valeur?.isTexture) valeur.dispose();
                materiau.dispose();
            }
            maille.customDepthMaterial?.dispose();
        }
        studio.detruire();
    }

    const faluche = await chargerFaluche(creerChargeur(), DOSSIER_MODELES, nom).catch((erreur) => {
        liberer();
        throw erreur;
    });
    scene.add(faluche);

    const pieces = piecesDesEtapes(faluche, etapes);
    const mailles = maillesDe(faluche);
    for (const maille of mailles) maille.castShadow = maille.receiveShadow = true;
    const souples = mailles.filter((maille) => maille.morphTargetInfluences);
    const tissus = new Tissus(souples, pieces, chuteDe(etapes[0].vue), mouvementReduit);

    /** Place dans les étapes, et rotation à la main en degrés. */
    let position = 0;
    let positionVoulue = 0;
    let rotation = 0;
    let rotationVoulue = 0;
    const vise = new Vector3();
    const dir = new Vector3();

    function dessiner() {
        const v = vueEntre(etapes, position);
        const a = MathUtils.degToRad(v.angle + 180 + rotation);
        const e = MathUtils.degToRad(v.elevation);
        dir.set(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
        const demi = Math.tan(MathUtils.degToRad(CHAMP / 2));
        // « cadre » tient en largeur, avec au moins les 3/4 en hauteur
        const distance = Math.max(v.cadre / (2 * demi * camera.aspect), (v.cadre * 0.75) / (2 * demi));
        // Quand on tourne à la main, on revise le centre pour ne pas perdre la faluche
        const tournee = Math.min(1, Math.abs(rotation) / 60);
        vise.set(...v.cible).multiplyScalar(1 - tournee);
        camera.position.copy(vise).addScaledVector(dir, distance + tournee * 0.12);
        camera.lookAt(vise);
        lumiere.position.set(dir.x * 0.75 - dir.z * 0.3, dir.y * 0.6 + 0.3, dir.z * 0.75 + dir.x * 0.3);
        for (const piece of pieces) poserPiece(piece, position);
        tissus.appliquer();
        studio.dessiner();
    }

    /** Rapproche la vue de celle qui est voulue. Rend vrai tant qu'elle n'y est pas. */
    function deplacer(dt: number): boolean {
        if (!mouvementReduit) {
            position = avancerVers(etapes, position, positionVoulue, dt);
            rotation = melange(rotation, rotationVoulue, 1 - Math.exp(-7 * dt));
            const loin = Math.abs(position - positionVoulue) >= 0.0005 || Math.abs(rotation - rotationVoulue) >= 0.02;
            if (loin) return true;
        }
        position = positionVoulue;
        rotation = rotationVoulue;
        return false;
    }

    const boucle = new Boucle((dt) => {
        const avance = deplacer(dt);
        const vue = vueEntre(etapes, position);
        const ondule = tissus.animer(dt, position, chuteDe(vue), MathUtils.degToRad(vue.angle + rotation));
        dessiner();
        return avance || ondule;
    }, 0.25);

    function redimensionner() {
        if (studio.redimensionner()) dessiner();
    }
    redimensionner();
    studio.surveillerContexte(boucle.reveiller);

    return {
        avancer(etape) {
            positionVoulue = MathUtils.clamp(etape, 0, etapes.length - 1);
            rotationVoulue = 0;
            boucle.reveiller();
        },
        tourner(degres) {
            rotationVoulue += degres;
            boucle.reveiller();
        },
        redimensionner,
        detruire() {
            boucle.arreter();
            liberer();
        },
    };
}
