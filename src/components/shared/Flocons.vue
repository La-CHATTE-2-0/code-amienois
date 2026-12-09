<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useTheme } from "vuetify";

/*
 * Flocons de neige décoratifs, dessinés sur un seul canvas plein écran.
 * Ils ne captent aucun clic, sont ignorés des lecteurs d'écran,
 * disparaissent à l'impression et respectent « réduire les animations ».
 */

interface Flocon {
    x: number;
    y: number;
    rayon: number;
    vitesse: number;
    phase: number;
}

const canvas = ref<HTMLCanvasElement>();
const theme = useTheme();

let raf = 0;
let arreter: (() => void) | undefined;

function creerFlocon(largeur: number, hauteur: number): Flocon {
    return {
        x: Math.random() * largeur,
        y: Math.random() * hauteur,
        rayon: 1 + Math.random() * 2.5,
        vitesse: 0.3 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
    };
}

onMounted(() => {
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const c = canvas.value;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;

    const redimensionner = () => {
        c.width = innerWidth;
        c.height = innerHeight;
    };
    redimensionner();
    addEventListener("resize", redimensionner);

    // Moins de flocons sur petit écran pour ménager la batterie
    const nombre = innerWidth < 600 ? 35 : 70;
    const flocons = Array.from({ length: nombre }, () => creerFlocon(c.width, c.height));

    const dessiner = (temps: number) => {
        ctx.clearRect(0, 0, c.width, c.height);
        // Blanc sur fond sombre, gris bleuté sur fond clair pour rester visible
        ctx.fillStyle = theme.global.current.value.dark
            ? "rgba(255, 255, 255, 0.8)"
            : "rgba(120, 144, 170, 0.55)";

        for (const f of flocons) {
            f.y += f.vitesse;
            f.x += Math.sin(temps / 1500 + f.phase) * 0.3;
            if (f.y - f.rayon > c.height) {
                f.y = -f.rayon;
                f.x = Math.random() * c.width;
            }
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.rayon, 0, Math.PI * 2);
            ctx.fill();
        }
        raf = requestAnimationFrame(dessiner);
    };
    raf = requestAnimationFrame(dessiner);

    arreter = () => {
        cancelAnimationFrame(raf);
        removeEventListener("resize", redimensionner);
    };
});

onBeforeUnmount(() => arreter?.());
</script>

<template>
    <!-- aria-hidden sur le conteneur : la règle d'accessibilité le refuse sur un canvas -->
    <div class="flocons d-print-none" aria-hidden="true">
        <canvas ref="canvas" />
    </div>
</template>

<style scoped>
.flocons {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 2000;
}

.flocons canvas {
    display: block;
}
</style>
