import { type Group, Quaternion, Vector3 } from "three";
import type { Article } from "../../../core/boutiques";
import type { PieceMontee } from "../assembly/etabli";
import { maillesDe } from "../rendering/mailles";
import { Balanciers } from "./balanciers";

/** Durée de la pose d'une pièce, en secondes. */
const DUREE_POSE = 0.45;

/** Pièce en place, ou en train de se poser. */
interface PieceAnimee extends PieceMontee {
    /** De 0 à 1. */
    pose: number;
    /** Attente avant de se poser, en secondes. */
    retard: number;
}

/** Libère les géométries faites pour cette pièce. Les insignes gardent leur modèle partagé. */
function jeter({ groupe }: PieceMontee) {
    groupe.removeFromParent();
    for (const maille of maillesDe(groupe)) if (maille.userData.jetable) maille.geometry.dispose();
}

/** Pièces montrées sur la faluche. Les nouvelles se posent l'une après l'autre. */
export class PiecesPosees {
    private pieces = new Map<string, PieceAnimee>();
    private readonly balanciers: Balanciers;

    constructor(
        private readonly faluche: Group,
        private readonly mouvementReduit: boolean,
    ) {
        this.balanciers = new Balanciers(mouvementReduit);
    }

    lire(cle: string): PieceMontee | undefined {
        return this.pieces.get(cle);
    }

    /** Remplace toutes les pièces. Rend les clés posées pour la première fois. */
    remplacer(montees: Map<string, PieceMontee>): string[] {
        const nouvelles = [...montees.keys()].filter((cle) => !this.pieces.has(cle));
        this.vider();
        for (const [cle, piece] of montees) {
            const rang = nouvelles.indexOf(cle);
            const pose = rang < 0 || this.mouvementReduit ? 1 : 0;
            piece.groupe.visible = pose > 0;
            piece.groupe.traverse((objet) => (objet.userData.cle = cle));
            this.faluche.add(piece.groupe);
            this.pieces.set(cle, { ...piece, pose, retard: 0.12 + Math.min(rang, 14) * 0.11 });
        }
        this.balanciers.remplacer(this.pieces.values());
        return nouvelles;
    }

    /**
     * Fait avancer la pose des pièces, et balance ce qui pend. Rend vrai tant que l'une d'elles bouge.
     * angle : celui de la caméra autour de la faluche, en radians.
     */
    animer(dt: number, angle: number): boolean {
        let bouge = this.balanciers.animer(dt, angle);
        for (const piece of this.pieces.values()) {
            if (piece.pose >= 1) continue;
            if (piece.retard > 0) piece.retard -= dt;
            else piece.pose = Math.min(1, piece.pose + dt / DUREE_POSE);
            piece.groupe.visible = piece.pose > 0;
            piece.groupe.scale.setScalar(1 + (1 - piece.pose) ** 3 * 0.22);
            bouge = true;
        }
        return bouge;
    }

    /** Pose d'un coup les pièces qui attendent, et arrête ce qui se balance. */
    finir() {
        for (const piece of this.pieces.values()) {
            piece.pose = 1;
            piece.groupe.visible = true;
            piece.groupe.scale.setScalar(1);
        }
        this.balanciers.arreter();
    }

    /** Ce qui est cousu ou posé sur le velours bouge avec lui : 0 = droit, 1 = tombé sur l'oreille gauche. */
    suivreVelours(chute: number) {
        const [position, rotation, echelle] = [new Vector3(), new Quaternion(), new Vector3()];
        for (const { souples, rigides } of this.pieces.values()) {
            for (const maille of souples) maille.morphTargetInfluences![0] = chute;
            for (const { objet, poses } of rigides) {
                poses[0].decompose(objet.position, objet.quaternion, echelle);
                poses[1].decompose(position, rotation, echelle);
                objet.position.lerp(position, chute);
                objet.quaternion.slerp(rotation, chute);
            }
        }
    }

    /** Articles visibles sur une pièce, sans doublon. */
    articles(cle: string): Article[] {
        const vus = new Map<string, Article>();
        this.pieces.get(cle)?.groupe.traverse(({ userData: { article } }) => {
            if (article) vus.set(article.id, article);
        });
        return [...vus.values()];
    }

    vider() {
        for (const piece of this.pieces.values()) jeter(piece);
        this.pieces.clear();
    }
}
