import { type BufferGeometry, CylinderGeometry, Group, type Material, Mesh, type Object3D, PlaneGeometry } from "three";
import { type Article, articleDrapeau, articleInsigne, articleRuban } from "../../../core/boutiques";
import type { DrapeauCirculaire, PieceCirculaire } from "../../../core/circulaireFaluche";
import type { Matiere } from "../../../core/couleursFaluche";
import type { Bibliotheque } from "./bibliotheque";
import type { Alliage, Matieres } from "./matieres";

/** Objet centré sur l'origine, avec son encombrement à plat en mètres. */
export interface Objet {
    objet: Object3D;
    largeur: number;
    hauteur: number;
}

/** Toile d'un drapeau d'année à l'étranger, en mètres. */
const DRAPEAU = { largeur: 0.0135, hauteur: 0.009 };

/** Fabrique les insignes et les rubans. Chaque maille garde l'article à montrer quand on la touche. */
export class Fabrique {
    private readonly toile = this.onduler();
    private readonly hampe = new CylinderGeometry(0.00045, 0.00045, DRAPEAU.hauteur * 1.18, 8);

    constructor(
        readonly matieres: Matieres,
        readonly bibliotheque: Bibliotheque,
    ) {}

    /** Maille faite pour une seule faluche : sa géométrie est libérée avec elle. */
    maille(geometrie: BufferGeometry, matiere: Material, article: Article | null = null): Mesh {
        const maille = this.partagee(geometrie, matiere, article);
        maille.userData.jetable = true;
        return maille;
    }

    private partagee(geometrie: BufferGeometry, matiere: Material, article: Article | null): Mesh {
        const maille = new Mesh(geometrie, matiere);
        maille.castShadow = maille.receiveShadow = true;
        maille.userData.article = article;
        return maille;
    }

    ruban(
        geometrie: BufferGeometry,
        couleur: string,
        matiere: Matiere = "velours",
        largeur?: Parameters<typeof articleRuban>[2],
    ): Mesh {
        const article = articleRuban(couleur, matiere, largeur);
        const ruban = this.maille(geometrie, this.matieres.tissu(couleur, matiere), article);
        ruban.userData.ruban = true;
        return ruban;
    }

    taille(piece: string) {
        return this.bibliotheque.modele(piece).taille;
    }

    /** Insigne à la place de son modèle. sansEmail : croix de Grand Chambellan. */
    insigne(
        piece: string,
        alliage: Alliage | "noeud" = "or",
        echelle = 1,
        article = articleInsigne(piece, alliage === "argent" ? "argent" : "or", this.taille(piece).y * echelle * 1000),
        sansEmail = false,
    ): Group {
        const { email, vernis, noeud } = this.matieres;
        const metal = alliage === "noeud" ? noeud : this.matieres.metal(alliage);
        const groupe = new Group();
        for (const { geometrie, matiere } of this.bibliotheque.modele(piece).morceaux) {
            const choisie = { metal, vernis, email: sansEmail ? metal : email }[matiere];
            groupe.add(this.partagee(geometrie, choisie, article));
        }
        groupe.scale.setScalar(echelle);
        return groupe;
    }

    /** Insigne dont le milieu est à l'origine. */
    centrer(piece: string, alliage: Alliage | "noeud" = "or", echelle = 1, article?: Article | null): Objet {
        const { taille, centre } = this.bibliotheque.modele(piece);
        const insigne = this.insigne(piece, alliage, echelle, article);
        insigne.position.set(-centre.x * echelle, -centre.y * echelle, 0);
        return { objet: new Group().add(insigne), largeur: taille.x * echelle, hauteur: taille.y * echelle };
    }

    enHauteur(piece: string, hauteur: number, alliage: Alliage | "noeud" = "or"): Objet {
        return this.centrer(piece, alliage, hauteur / this.taille(piece).y);
    }

    enLargeur(piece: string, largeur: number, alliage: Alliage | "noeud" = "or"): Objet {
        return this.centrer(piece, alliage, largeur / this.taille(piece).x);
    }

    /** Aussi haut que possible, sans dépasser cette largeur. */
    tenir(piece: string, hauteur: number, largeur: number, alliage: Alliage = "or"): Objet {
        const { x, y } = this.taille(piece);
        return this.enHauteur(piece, Math.min(hauteur, (largeur * y) / x), alliage);
    }

    /** Lettres ou chiffres côte à côte. */
    mot(texte: string, hauteur: number): Objet {
        const lettres = [...texte].map((c) => this.enHauteur(`L_${c}`, hauteur));
        const ecart = hauteur * 0.12;
        const largeur = lettres.reduce((s, x) => s + x.largeur, ecart * (lettres.length - 1));
        const groupe = new Group();
        let x = -largeur / 2;
        for (const lettre of lettres) {
            lettre.objet.position.x = x + lettre.largeur / 2;
            x += lettre.largeur + ecart;
            groupe.add(lettre.objet);
        }
        return { objet: groupe, largeur, hauteur };
    }

    private onduler(): PlaneGeometry {
        const { largeur, hauteur } = DRAPEAU;
        const toile = new PlaneGeometry(largeur, hauteur, 16, 1);
        const { position } = toile.attributes;
        for (let i = 0; i < position.count; i++) {
            const u = position.getX(i) / largeur;
            position.setZ(i, 0.0009 + 0.00035 * Math.sin(u * 7));
            position.setY(i, position.getY(i) - 0.0004 * Math.sin(u * 6));
        }
        toile.computeVertexNormals();
        return toile;
    }

    /** Petit drapeau en émail sur sa hampe dorée. */
    private drapeau(pays: string, echelle: number): Group {
        const article = articleDrapeau(pays);
        const toile = this.partagee(this.toile, this.matieres.drapeau(pays), article);
        const hampe = this.partagee(this.hampe, this.matieres.metal("or", false), article);
        hampe.position.set(-DRAPEAU.largeur / 2, -DRAPEAU.hauteur * 0.05, 0.0009);
        const groupe = new Group().add(toile, hampe);
        groupe.scale.setScalar(echelle);
        return groupe;
    }

    /** Largeur et hauteur d'une pièce du circulaire. */
    mesurer(piece: PieceCirculaire | DrapeauCirculaire): { largeur: number; hauteur: number } {
        const { x, y } =
            "drapeau" in piece ? { x: DRAPEAU.largeur + 0.001, y: DRAPEAU.hauteur + 0.001 } : this.taille(piece.piece);
        return { largeur: x * piece.taille, hauteur: y * piece.taille };
    }

    duCirculaire(piece: PieceCirculaire | DrapeauCirculaire, echelle: number): Object3D {
        if ("drapeau" in piece) return new Group().add(this.drapeau(piece.drapeau, piece.taille * echelle));
        return this.centrer(piece.piece, piece.metal, piece.taille * echelle).objet;
    }

    /** Range des objets l'un sous l'autre, centrés en hauteur sur « milieu » ou à partir de « haut ». */
    empiler(objets: Objet[], ecart: number, repere: { milieu: number } | { haut: number }, dessus: number): Object3D[] {
        const total = objets.reduce((s, x) => s + x.hauteur, ecart * (objets.length - 1));
        let y = "haut" in repere ? repere.haut : repere.milieu + total / 2;
        return objets.map(({ objet, hauteur }) => {
            objet.position.set(0, y - hauteur / 2, dessus);
            y -= hauteur + ecart;
            return objet;
        });
    }

    detruire() {
        this.toile.dispose();
        this.hampe.dispose();
    }
}
