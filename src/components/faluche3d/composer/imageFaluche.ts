export const FORMATS = {
    story: { largeur: 1080, hauteur: 1920, type: "image/jpeg", extension: "jpg" },
    transparent: { largeur: 1080, hauteur: 1420, type: "image/png", extension: "png" },
} as const;
export type FormatImage = keyof typeof FORMATS;

/** Prend la faluche en photo, à cette taille. */
export type Photographier = (largeur: number, hauteur: number) => HTMLCanvasElement | undefined;

const PHOTO = { largeur: 1080, hauteur: 1260 };
/** Dans une story, les boutons de l'application recouvrent le haut et le bas de l'image. */
const HAUT_STORY = 180;

/** Image à partager, avec le nom du site. */
export async function imageFaluche(photographier: Photographier, format: FormatImage): Promise<Blob> {
    const { largeur, hauteur, type } = FORMATS[format];
    const story = format === "story";
    const photo = photographier(PHOTO.largeur, PHOTO.hauteur);
    const image = document.createElement("canvas");
    Object.assign(image, { width: largeur, height: hauteur });
    const dessin = image.getContext("2d");
    if (!photo || !dessin) throw new Error("La vue 3D n'est pas disponible");

    const haut = story ? HAUT_STORY : 0;
    if (story) {
        // Velours noir et bordeaux du thème sombre du site
        const fond = dessin.createRadialGradient(largeur / 2, 800, 100, largeur / 2, 800, 1200);
        fond.addColorStop(0, "#3A0F17");
        fond.addColorStop(1, "#121011");
        dessin.fillStyle = fond;
        dessin.fillRect(0, 0, largeur, hauteur);
    }
    dessin.drawImage(photo, 0, haut);

    const police = getComputedStyle(document.documentElement).getPropertyValue("--app-font-body") || "sans-serif";
    const ecrire = (texte: string, graisse: number, corps: number, y: number, couleur: string) => {
        dessin.font = `${graisse} ${corps}px ${police}`;
        if (!story) {
            // Lisible sur n'importe quel fond
            dessin.strokeStyle = "#121011";
            dessin.lineWidth = corps / 5;
            dessin.strokeText(texte, largeur / 2, y);
        }
        dessin.fillStyle = couleur;
        dessin.fillText(texte, largeur / 2, y);
    };
    dessin.textAlign = "center";
    dessin.lineJoin = "round";
    const texte = haut + PHOTO.hauteur;
    ecrire("Code Amiénois", 700, 60, texte + 76, "#E2B862");
    ecrire("code-amienois.app/monter-sa-faluche", 500, 36, texte + 134, "#FFFFFF");

    return new Promise((fini, rate) =>
        image.toBlob((blob) => (blob ? fini(blob) : rate(new Error("Image vide"))), type, 0.92),
    );
}
