<script setup lang="ts">
import { useTemplateRef, watch } from "vue";
import type { EtapeLecture } from "../../../core/lectureFaluche";
import { useScene } from "../rendering/useScene";

const props = defineProps<{
    etapes: EtapeLecture[];
    /** Rang de l'étape lue. */
    position: number;
}>();

const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
const { etat, scene } = useScene(
    canvas,
    async (toile, mouvementReduit) => {
        // three.js n'est téléchargé que sur cette page
        const { creerScene } = await import("./sceneLecture");
        return creerScene(toile, "faluche-maraicheh", props.etapes, mouvementReduit);
    },
    (creee) => creee.avancer(props.position),
);

watch(
    () => props.position,
    (position) => scene()?.avancer(position),
);

// Glisser à l'horizontale fait tourner la faluche, à la verticale la page défile
let dernierX: number | undefined;
function saisir(e: PointerEvent) {
    dernierX = e.clientX;
    canvas.value?.setPointerCapture(e.pointerId);
}
function glisser(e: PointerEvent) {
    if (dernierX === undefined) return;
    scene()?.tourner((e.clientX - dernierX) * 0.5);
    dernierX = e.clientX;
}
function lacher() {
    dernierX = undefined;
}
</script>

<template>
    <div class="faluche-3d">
        <canvas
            v-show="etat !== 'indisponible'"
            ref="canvas"
            class="faluche-3d__canvas"
            :class="{ 'est-pret': etat === 'pret' }"
            role="img"
            aria-label="Faluche en 3D posée sur un mannequin, décrite par le texte de chaque étape"
            @pointerdown="saisir"
            @pointermove="glisser"
            @pointerup="lacher"
            @pointercancel="lacher"
        />
        <v-progress-circular v-if="etat === 'chargement'" class="faluche-3d__etat" indeterminate color="primary" aria-label="Chargement de la faluche" />
        <p v-else-if="etat === 'indisponible'" class="faluche-3d__etat text-medium-emphasis">
            La vue 3D n'est pas disponible sur cet appareil. Le texte se lit sans elle.
        </p>
    </div>
</template>

<style scoped>
.faluche-3d {
    position: relative;
    width: 100%;
    height: 100%;
}

.faluche-3d__canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: pan-y;
    opacity: 0;
    transition: opacity 500ms ease;
    /* Bords fondus : un gros plan ne s'arrête pas net */
    mask-image: linear-gradient(to right, transparent 1%, #000 12%, #000 86%, transparent 97%), linear-gradient(transparent 1%, #000 6%, #000 90%, transparent 99%);
    mask-composite: intersect;
}

.faluche-3d__canvas.est-pret {
    opacity: 1;
}

.faluche-3d__canvas:active {
    cursor: grabbing;
}

.faluche-3d__etat {
    position: absolute;
    inset: 0;
    margin: auto;
    height: fit-content;
    text-align: center;
}
</style>
