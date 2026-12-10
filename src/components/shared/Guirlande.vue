<script setup lang="ts">
/*
 * Guirlande lumineuse accrochée en haut de l'écran.
 * Reprise du motif « Pure CSS Christmas Lights » de Toby J (codepen.io/tobyj/pen/QjvEex) :
 * chaque ampoule est un <li>, sa douille un ::before et le fil qui pend
 * jusqu'à la suivante un ::after arrondi.
 * Décorative : aucun clic capté, ignorée des lecteurs d'écran et de l'impression,
 * sans clignotement quand le système demande moins de mouvement.
 */

// Assez d'ampoules pour couvrir un écran large ; le surplus est masqué
const AMPOULES = 60;
</script>

<template>
    <ul class="guirlande d-print-none" aria-hidden="true">
        <li v-for="n in AMPOULES" :key="n" />
    </ul>
</template>

<style scoped>
.guirlande {
    --ampoule-l: 9px;
    --ampoule-h: 18px;
    --ecart: 30px;
    --fil: #3a3a3a;

    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 2001;
    margin: 0;
    padding: 0;
    overflow: hidden;
    white-space: nowrap;
    text-align: center;
    pointer-events: none;
    /* Laisse la place aux douilles et au fil sous le bord de l'écran */
    height: calc(var(--ampoule-h) + 16px);
}

.guirlande li {
    --couleur: 0, 247, 165;

    position: relative;
    display: inline-block;
    list-style: none;
    width: var(--ampoule-l);
    height: var(--ampoule-h);
    margin: 4px calc(var(--ecart) / 2) 0;
    border-radius: 50%;
    background: rgb(var(--couleur));
    box-shadow: 0 3px 14px 2px rgba(var(--couleur), 0.9);
    animation: scintiller 2s infinite both;
}

/* Douille */
.guirlande li::before {
    content: "";
    position: absolute;
    top: -4px;
    left: 1px;
    width: calc(var(--ampoule-l) - 2px);
    height: 7px;
    border-radius: 2px;
    background: var(--fil);
}

/* Fil jusqu'à l'ampoule suivante */
.guirlande li::after {
    content: "";
    position: absolute;
    top: -10px;
    left: calc(var(--ampoule-l) - 2px);
    width: calc(var(--ecart) + 4px);
    height: 12px;
    border-bottom: 2px solid var(--fil);
    border-radius: 50%;
}

.guirlande li:nth-child(2n + 1) {
    --couleur: 255, 60, 60;
    animation-duration: 0.9s;
}

.guirlande li:nth-child(4n + 2) {
    --couleur: 60, 170, 255;
    animation-duration: 1.3s;
}

.guirlande li:nth-child(3n + 1) {
    animation-duration: 1.7s;
}

.guirlande li:nth-child(5n + 3) {
    --couleur: 255, 204, 0;
}

@keyframes scintiller {
    50% {
        background: rgba(var(--couleur), 0.4);
        box-shadow: 0 3px 14px 2px rgba(var(--couleur), 0.2);
    }
}

@media (prefers-reduced-motion: reduce) {
    .guirlande li {
        animation: none;
    }
}

@media (max-width: 599px) {
    .guirlande {
        --ampoule-l: 7px;
        --ampoule-h: 14px;
        --ecart: 22px;
    }
}
</style>
