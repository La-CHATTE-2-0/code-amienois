import { onBeforeUnmount, onMounted, type Ref, ref } from "vue";

// Ce fichier ne doit pas importer three.js, téléchargé seulement avec la scène

interface SceneAffichee {
    redimensionner(): void;
    detruire(): void;
}

/**
 * Lie une scène 3D à la vie d'un composant et à la taille de son canvas.
 * preparer : ce qu'il reste à faire avant de la montrer.
 */
export function useScene<S extends SceneAffichee>(
    canvas: Readonly<Ref<HTMLCanvasElement | null>>,
    creer: (canvas: HTMLCanvasElement, mouvementReduit: boolean) => Promise<S>,
    preparer: (scene: S) => void | Promise<void>,
) {
    const etat = ref<"chargement" | "pret" | "indisponible">("chargement");
    let scene: S | undefined;
    let taille: ResizeObserver | undefined;
    let demonte = false;

    onMounted(async () => {
        if (!canvas.value || !window.WebGL2RenderingContext) {
            etat.value = "indisponible";
            return;
        }
        try {
            const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const creee = await creer(canvas.value, reduit);
            if (demonte) return creee.detruire();
            scene = creee;
            await preparer(creee);
            if (demonte) return;
            taille = new ResizeObserver(() => creee.redimensionner());
            taille.observe(canvas.value);
            etat.value = "pret";
        } catch {
            etat.value = "indisponible";
        }
    });

    onBeforeUnmount(() => {
        demonte = true;
        taille?.disconnect();
        scene?.detruire();
    });

    return { etat, scene: () => scene };
}
