import { type Object3D, type PerspectiveCamera, Raycaster, Vector2 } from "three";

/** Déplacement permis entre l'appui et le relâchement, en pixels. */
const MARGE = { doigt: 12, souris: 5 };

interface Reactions {
    /** Un doigt ou la souris se pose. */
    appuyer(): void;
    /** Une pièce, ou rien, vient d'être touchée. */
    toucher(objet: Object3D | undefined): void;
}

/**
 * Écoute les touches sur les objets, sans les confondre avec un geste pour tourner ou zoomer.
 * Rend une fonction qui arrête l'écoute.
 */
export function ecouterTouches(
    canvas: HTMLCanvasElement,
    camera: PerspectiveCamera,
    objets: Object3D[],
    reactions: Reactions,
): () => void {
    const rayon = new Raycaster();
    let appui: PointerEvent | null = null;

    function appuyer(e: PointerEvent) {
        reactions.appuyer();
        appui = e.isPrimary ? e : null;
    }
    function relacher(e: PointerEvent) {
        const marge = e.pointerType === "touch" ? MARGE.doigt : MARGE.souris;
        if (!appui || Math.hypot(e.clientX - appui.clientX, e.clientY - appui.clientY) > marge) return;
        const cadre = canvas.getBoundingClientRect();
        const x = ((e.clientX - cadre.left) / cadre.width) * 2 - 1;
        const y = 1 - ((e.clientY - cadre.top) / cadre.height) * 2;
        rayon.setFromCamera(new Vector2(x, y), camera);
        reactions.toucher(rayon.intersectObjects(objets, true)[0]?.object);
    }
    canvas.addEventListener("pointerdown", appuyer);
    canvas.addEventListener("pointerup", relacher);
    return () => {
        canvas.removeEventListener("pointerdown", appuyer);
        canvas.removeEventListener("pointerup", relacher);
    };
}
