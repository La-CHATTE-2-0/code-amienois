import { type Group, type Object3D, Quaternion, Vector3 } from "three";
import type { Article } from "../../../core/boutiques";
import type { PieceMontee } from "../assembly/etabli";
import { maillesDe } from "../rendering/mailles";
import { Balanciers } from "./balanciers";

/** Durée d'une pose, et attente avant la première, en secondes. */
const DUREE_POSE = 0.45;
const ATTENTE = 0.12;

/** Ce qui se pose d'un coup : une pièce, ou les insignes d'un ruban. */
interface Pose {
    objets: { objet: Object3D; echelle: Vector3 }[];
    /** De 0 à 1. */
    avance: number;
    /** Attente avant de se poser, en secondes. */
    retard: number;
}

const estRuban = ({ userData }: Object3D) => !!userData.ruban;
const porteRuban = ({ children }: Object3D) => children.some(estRuban);
/** Ce qu'un ruban porte dans sa pièce : ses insignes, sa croix, son écusson. */
const surLeRuban = ({ children }: Object3D) =>
    children.flatMap((objet) => (porteRuban(objet) ? objet.children : [objet])).filter((objet) => !estRuban(objet));

/** Pose des pièces l'une après l'autre : tous les rubans, puis les insignes. */
function ordonner(groupes: Group[]): Pose[] {
    const avecRuban = (groupe: Group) => porteRuban(groupe) || groupe.children.some(porteRuban);
    const rubans = groupes.filter(avecRuban);
    const insignes = groupes.map((groupe) => (avecRuban(groupe) ? surLeRuban(groupe) : [groupe]));
    const poser = (objets: Object3D[], retard: number): Pose => ({
        objets: objets.map((objet) => ({ objet, echelle: objet.scale.clone() })),
        avance: 0,
        retard,
    });
    const debut = rubans.length ? ATTENTE + Math.min(rubans.length - 1, 8) * 0.06 + DUREE_POSE : ATTENTE;
    const pas = rubans.length ? 0.04 : 0.11;
    return [
        ...rubans.map((ruban, rang) => poser([ruban], ATTENTE + Math.min(rang, 8) * 0.06)),
        ...insignes
            .filter((objets) => objets.length)
            .map((objets, rang) => poser(objets, debut + Math.min(rang, 14) * pas)),
    ];
}

function avancer({ objets, avance }: Pose) {
    for (const { objet, echelle } of objets) {
        objet.visible = avance > 0;
        objet.scale.copy(echelle).multiplyScalar(1 + (1 - avance) ** 3 * 0.22);
    }
}

/** Libère les géométries faites pour cette pièce. Les insignes gardent leur modèle partagé. */
function jeter({ groupe }: PieceMontee) {
    groupe.removeFromParent();
    for (const maille of maillesDe(groupe)) if (maille.userData.jetable) maille.geometry.dispose();
}

/** Pièces montrées sur la faluche. */
export class PiecesPosees {
    private pieces = new Map<string, PieceMontee>();
    /** Ce qui n'est pas encore posé. */
    private poses: Pose[] = [];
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

    /**
     * Remplace toutes les pièces. Rend les clés posées pour la première fois.
     * entiere : une autre faluche, dont toutes les pièces se posent.
     */
    remplacer(montees: Map<string, PieceMontee>, entiere = false): string[] {
        const nouvelles = [...montees.keys()].filter((cle) => !this.pieces.has(cle));
        this.vider();
        for (const [cle, piece] of montees) {
            piece.groupe.traverse((objet) => (objet.userData.cle = cle));
            this.faluche.add(piece.groupe);
            this.pieces.set(cle, piece);
        }
        this.balanciers.remplacer(this.pieces.values());
        const aPoser = this.mouvementReduit ? [] : entiere ? [...montees.keys()] : nouvelles;
        this.poses = ordonner(aPoser.map((cle) => montees.get(cle)!.groupe));
        this.poses.forEach(avancer);
        return nouvelles;
    }

    /**
     * Fait avancer la pose des pièces, et balance ce qui pend. Rend vrai tant que l'une d'elles bouge.
     * angle : celui de la caméra autour de la faluche, en radians.
     */
    animer(dt: number, angle: number): boolean {
        const balance = this.balanciers.animer(dt, angle);
        if (!this.poses.length) return balance;
        for (const pose of this.poses) {
            if (pose.retard > 0) pose.retard -= dt;
            else pose.avance = Math.min(1, pose.avance + dt / DUREE_POSE);
            avancer(pose);
        }
        this.poses = this.poses.filter(({ avance }) => avance < 1);
        return true;
    }

    /** Pose d'un coup les pièces qui attendent, et arrête ce qui se balance. */
    finir() {
        for (const pose of this.poses) avancer({ ...pose, avance: 1 });
        this.poses = [];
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
        this.poses = [];
    }
}
