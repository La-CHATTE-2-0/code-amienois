import { COULEURS } from "../../../core/couleursFaluche";
import type { Association } from "../../../core/associationsFaluche";
import type { Drapeau } from "../../../core/drapeaux";

type Pinceau = CanvasRenderingContext2D;
type Point = [x: number, y: number];

/** Dessin gardé en mémoire vive : un téléphone peut vider sa mémoire graphique, les textures se refont d'ici. */
export function dessiner(largeur: number, hauteur: number, dessin: (pinceau: Pinceau) => void): HTMLCanvasElement {
    const toile = document.createElement("canvas");
    toile.width = largeur;
    toile.height = hauteur;
    const pinceau = toile.getContext("2d", { willReadFrequently: true });
    if (pinceau) dessin(pinceau);
    return toile;
}

function rectangle(p: Pinceau, couleur: string, x: number, y: number, largeur: number, hauteur: number) {
    p.fillStyle = couleur;
    p.fillRect(x, y, largeur, hauteur);
}

function disque(p: Pinceau, couleur: string, x: number, y: number, rayon: number) {
    p.fillStyle = couleur;
    p.beginPath();
    p.arc(x, y, rayon, 0, 2 * Math.PI);
    p.fill();
}

function polygone(p: Pinceau, couleur: string, points: Point[]) {
    p.fillStyle = couleur;
    p.beginPath();
    for (const [x, y] of points) p.lineTo(x, y);
    p.fill();
}

const bandesVerticales = (p: Pinceau, couleurs: string[], x: number, y: number, largeur: number, hauteur: number) =>
    couleurs.forEach((couleur, i, { length }) =>
        rectangle(p, couleur, x + (i * largeur) / length, y, largeur / length + 1, hauteur),
    );
const bandesHorizontales = (p: Pinceau, couleurs: string[], x: number, y: number, largeur: number, hauteur: number) =>
    couleurs.forEach((couleur, i, { length }) =>
        rectangle(p, couleur, x, y + (i * hauteur) / length, largeur, hauteur / length + 1),
    );
const rayures = (nombre: number, ...couleurs: string[]) =>
    Array.from({ length: nombre }, (_, i) => couleurs[i % couleurs.length]);

/** Moitié droite de la feuille d'érable, en parts de la hauteur du drapeau. */
const FEUILLE: Point[] = [
    [0, -0.36],
    [0.07, -0.22],
    [0.15, -0.26],
    [0.11, -0.06],
    [0.21, -0.15],
    [0.23, -0.1],
    [0.33, -0.12],
    [0.29, 0.01],
    [0.34, 0.04],
    [0.17, 0.18],
    [0.19, 0.24],
    [0.02, 0.21],
    [0.02, 0.38],
];

/** Drapeau d'une année à l'étranger. */
export function dessinerDrapeau(p: Pinceau, drapeau: Drapeau, l: number, h: number) {
    const { v, h: horizontales, nordique, disque: rond, croix, triangle, etoile, feuille } = drapeau;
    if (v) bandesVerticales(p, v, 0, 0, l, h);
    if (horizontales) bandesHorizontales(p, horizontales, 0, 0, l, h);
    if (nordique) {
        const [fond, grande, petite] = nordique;
        const x = l * 0.36;
        const trait = (couleur: string, e: number) => {
            rectangle(p, couleur, x - e / 2, 0, e, h);
            rectangle(p, couleur, 0, (h - e) / 2, l, e);
        };
        rectangle(p, fond, 0, 0, l, h);
        trait(grande, h * (petite ? 0.25 : 0.2));
        if (petite) trait(petite, h * 0.125);
    }
    if (rond) disque(p, rond, l / 2, h / 2, h * 0.3);
    if (croix) {
        const [bras, e] = [h * 0.62, h * 0.19];
        rectangle(p, croix, (l - bras) / 2, (h - e) / 2, bras, e);
        rectangle(p, croix, (l - e) / 2, (h - bras) / 2, e, bras);
    }
    if (triangle)
        polygone(p, triangle, [
            [0, 0],
            [l / 2, h / 2],
            [0, h],
        ]);
    if (etoile) {
        p.strokeStyle = etoile;
        p.lineWidth = h * 0.05;
        p.beginPath();
        for (let i = 0; i <= 5; i++) {
            const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            p.lineTo(l / 2 + h * 0.28 * Math.cos(a), h / 2 + h * 0.28 * Math.sin(a));
        }
        p.stroke();
    }
    if (feuille) {
        const autre = FEUILLE.map(([x, y]): Point => [-x, y]).reverse();
        polygone(
            p,
            feuille,
            [...FEUILLE, ...autre].map(([x, y]): Point => [l / 2 + x * h, h / 2 + y * h]),
        );
    }
    if (drapeau.damier) {
        const c = h * 0.1;
        for (let i = 0; i < 25; i++) {
            const x = l / 2 + ((i % 5) - 2.5) * c;
            rectangle(p, i % 2 ? "#ffffff" : "#ff0000", x, h * 0.24 + Math.floor(i / 5) * c, c, c);
        }
    }
    if (drapeau.armes) {
        disque(p, "#ffcc00", l * 0.4, h / 2, h * 0.22);
        rectangle(p, "#ff0000", l * 0.4 - h * 0.12, h * 0.36, h * 0.24, h * 0.28);
        rectangle(p, "#ffffff", l * 0.4 - h * 0.07, h * 0.41, h * 0.14, h * 0.18);
    }
    if (drapeau.grece) {
        const c = (5 * h) / 9;
        bandesHorizontales(p, rayures(9, "#0d5eaf", "#ffffff"), 0, 0, l, h);
        rectangle(p, "#0d5eaf", 0, 0, c, c);
        rectangle(p, "#ffffff", 0, c * 0.4, c, c * 0.2);
        rectangle(p, "#ffffff", c * 0.4, 0, c * 0.2, c);
    }
    if (drapeau.usa) {
        const [largeur, hauteur] = [l * 0.4, (7 * h) / 13];
        bandesHorizontales(p, rayures(13, "#b22234", "#ffffff"), 0, 0, l, h);
        rectangle(p, "#3c3b6e", 0, 0, largeur, hauteur);
        for (let i = 0; i < 30; i++) {
            const x = (((i % 6) + 0.5) * largeur) / 6;
            disque(p, "#ffffff", x, ((Math.floor(i / 6) + 0.5) * hauteur) / 5, h * 0.022);
        }
    }
    if (drapeau.union) {
        const diagonales = (couleur: string, e: number) => {
            p.strokeStyle = couleur;
            p.lineWidth = e;
            p.beginPath();
            p.moveTo(0, 0);
            p.lineTo(l, h);
            p.moveTo(l, 0);
            p.lineTo(0, h);
            p.stroke();
        };
        const droites = (couleur: string, e: number) => {
            rectangle(p, couleur, 0, (h - e) / 2, l, e);
            rectangle(p, couleur, (l - e) / 2, 0, e, h);
        };
        rectangle(p, "#012169", 0, 0, l, h);
        diagonales("#ffffff", h * 0.2);
        diagonales("#c8102e", h * 0.07);
        droites("#ffffff", h * 0.34);
        droites("#c8102e", h * 0.2);
    }
}

/** Ruban écossais des ODT : fond rouge, croisillons verts et bleus, filets jaunes et blancs. */
export const ecossais = () =>
    dessiner(1024, 308, (p) => {
        const motif = 154;
        const raies: [debut: number, largeur: number, couleur: string][] = [
            [8, 34, "#0c4a30"],
            [50, 10, "#10224f"],
            [70, 34, "#0c4a30"],
            [26, 3, "#e9d15a"],
            [84, 3, "#e9d15a"],
            [118, 4, "#f1efe8"],
            [130, 4, "#10224f"],
        ];
        rectangle(p, "#9c1220", 0, 0, 1024, 308);
        p.globalAlpha = 0.62;
        for (let debut = 0; debut < 1024; debut += motif) {
            for (const [x, largeur, couleur] of raies) {
                rectangle(p, couleur, debut + x, 0, largeur, 308);
                rectangle(p, couleur, 0, debut + x, 1024, largeur);
            }
        }
    });

/** Ruban des Bisounours. */
export const arcEnCiel = () =>
    dessiner(512, 192, (p) =>
        bandesHorizontales(p, ["#c8202c", "#e0761c", "#e8c526", "#1f8a45", "#1f56a8", "#6b2f90"], 0, 0, 512, 192),
    );

/** Torsade ou tresse d'un ruban d'association : bandes de biais, qui se répètent. */
export const biais = ({ motif, couleurs }: Pick<Association, "motif" | "couleurs">) =>
    dessiner(256, 256, (p) => {
        const pas = 128;
        const tresse = motif === "tresse";
        const bandes = tresse ? couleurs : couleurs.slice(0, -1);
        const largeur = tresse ? pas / couleurs.length : pas / 2 / Math.max(1, bandes.length);
        rectangle(p, couleurs[couleurs.length - 1], 0, 0, 256, 256);
        for (let debut = -2 * 256; debut < 3 * 256; debut += pas) {
            bandes.forEach((couleur, i) => {
                const x = debut + i * largeur;
                polygone(p, couleur, [
                    [x, 0],
                    [x + largeur, 0],
                    [x + largeur + 256, 256],
                    [x + 256, 256],
                ]);
            });
        }
    });

/** Image d'écusson recadrée. Le fond transparent devient sombre, pour ne pas laisser de liseré clair au bord. */
export function detourer(image: HTMLImageElement): HTMLCanvasElement {
    const largeur = Math.min(400, image.naturalWidth);
    const hauteur = Math.round((largeur * image.naturalHeight) / image.naturalWidth);
    let [x0, y0, x1, y1] = [largeur, hauteur, 0, 0];
    const entiere = dessiner(largeur, hauteur, (p) => {
        p.drawImage(image, 0, 0, largeur, hauteur);
        const pixels = p.getImageData(0, 0, largeur, hauteur);
        const { data } = pixels;
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 200) data.set([14, 13, 15], i);
            if (data[i + 3] < 128) continue;
            const [x, y] = [(i / 4) % largeur, Math.floor(i / 4 / largeur)];
            [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
        }
        p.putImageData(pixels, 0, 0);
    });
    const [l, h] = [x1 - x0 + 1, y1 - y0 + 1];
    return dessiner(l, h, (p) => p.drawImage(entiere, x0, y0, l, h, 0, 0, l, h));
}

/** Écusson simplifié, aux couleurs du ruban, pour un lieu sans image. */
export const ecussonSimple = (nom: string, couleurs: string[]) =>
    dessiner(300, 380, (p) => {
        /** Forme d'écu, à cette distance du bord. */
        const ecu = (x: number, y: number, largeur: number, hauteur: number) => {
            p.beginPath();
            p.moveTo(x, y);
            p.lineTo(x + largeur, y);
            p.lineTo(x + largeur, y + hauteur * 0.62);
            p.quadraticCurveTo(x + largeur, y + hauteur * 0.86, x + largeur / 2, y + hauteur);
            p.quadraticCurveTo(x, y + hauteur * 0.86, x, y + hauteur * 0.62);
            p.closePath();
        };
        ecu(4, 4, 292, 372);
        p.fillStyle = "#121014";
        p.fill();
        p.strokeStyle = COULEURS.or;
        p.lineWidth = 7;
        p.stroke();

        const texte = nom.toUpperCase();
        const taille = (corps: number) => (p.font = `700 ${corps}px system-ui, sans-serif`);
        taille(40);
        taille(Math.min(40, (40 * 250) / p.measureText(texte).width));
        p.fillStyle = "#e2e0dc";
        p.textAlign = "center";
        p.textBaseline = "middle";
        p.fillText(texte, 150, 54);

        p.save();
        ecu(68, 96, 164, 210);
        p.clip();
        bandesVerticales(p, couleurs, 68, 96, 164, 210);
        p.restore();
        ecu(68, 96, 164, 210);
        p.lineWidth = 6;
        p.stroke();
    });
