<script setup lang="ts">
import { computed } from "vue";
import { useTheme } from "vuetify";

/*
 * Congère tout en bas de la page, sous les liens du pied de page : deux
 * bandes ondulées en SVG, étirées sur toute la largeur. Le pied de page lui
 * réserve sa hauteur : plutôt que fixée en bas de l'écran, elle ne masque
 * jamais le contenu.
 * Décorative : ignorée des lecteurs d'écran et de l'impression.
 */

const theme = useTheme();

// Sur fond clair, la neige blanche disparaîtrait : on la teinte de bleu-gris
const couleurs = computed(() =>
    theme.global.current.value.dark
        ? { fond: "#b9c8d6", devant: "#f4f8fb" }
        : { fond: "#b4c5d7", devant: "#dae5ef" },
);
</script>

<template>
    <div class="neige-au-sol d-print-none" aria-hidden="true">
        <svg viewBox="0 0 1200 60" preserveAspectRatio="none" focusable="false">
            <path
                :fill="couleurs.fond"
                d="M0 30 C 70 8, 170 4, 260 22 C 330 34, 380 10, 470 8 C 560 6, 610 30, 700 26 C 790 22, 830 2, 930 6 C 1020 10, 1060 30, 1130 22 C 1170 18, 1190 16, 1200 18 V 60 H 0 Z"
            />
            <path
                :fill="couleurs.devant"
                d="M0 42 C 90 24, 150 22, 230 36 C 300 48, 360 26, 450 26 C 540 26, 580 46, 680 42 C 770 38, 820 20, 910 24 C 1000 28, 1050 46, 1120 38 C 1160 34, 1185 32, 1200 34 V 60 H 0 Z"
            />
        </svg>
    </div>
</template>

<style scoped>
.neige-au-sol {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: var(--neige-hauteur);
    pointer-events: none;
}

.neige-au-sol svg {
    display: block;
    width: 100%;
    height: 100%;
}
</style>
