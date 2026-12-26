<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from "vue";
import type { Article } from "../../../core/boutiques";
import type { Composition } from "../../../core/compositionFaluche";
import { useScene } from "../rendering/useScene";
import OuTrouver from "./OuTrouver.vue";
import type { Bilan } from "./sceneComposeur";
import type { NomVue } from "./vues";

const props = defineProps<{ composition: Composition }>();
/** Pièce montrée, partagée avec la lecture. */
const choisie = defineModel<string>("choisie", { required: true });

const articles = shallowRef<Article[]>([]);
const bilan = shallowRef<Bilan>();
/** Velours redressé, pour voir le côté gauche du circulaire. */
const droit = ref(false);
/** Sur téléphone, la faluche laisse la place au formulaire, sauf si on l'agrandit. */
const grande = ref(false);
/** Vue choisie, jusqu'à ce qu'on tourne la faluche à la main ou qu'on montre une pièce. */
const vueActive = ref<NomVue | "">("ensemble");

const VUES: Record<NomVue, string> = {
    ensemble: "Ensemble",
    avant: "Avant",
    droite: "Droite",
    arriere: "Arrière",
    gauche: "Gauche",
    dessus: "Dessus",
};

const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
const { etat, scene } = useScene(
    canvas,
    async (toile, mouvementReduit) => {
        // three.js n'est téléchargé que sur les pages en 3D
        const { creerScene } = await import("./sceneComposeur");
        return creerScene(toile, toucher, mouvementReduit);
    },
    async (creee) => {
        bilan.value = await creee.composer(props.composition);
    },
);

watch(droit, (redresse) => scene()?.redresser(redresse));

/** Le velours, qui tombe à gauche, cache le haut de ces rubans. */
const estCache = (cle: string) => /^(bourreau|eveque)/.test(cle);
/** Exemple ou remise à zéro : la faluche entière change, elle ne tourne pas vers une pièce. */
let entiere = false;

watch(
    () => props.composition,
    async (composition) => {
        articles.value = [];
        const resultat = await scene()?.composer(composition, entiere);
        if (!resultat) return;
        bilan.value = resultat;
        const { nouvelles } = resultat;
        if ((entiere ? composition.pendus.map(({ cle }) => cle) : nouvelles).some(estCache)) droit.value = true;
        const premiere = nouvelles.find((cle) => cle !== "circulaire");
        if (premiere && !entiere) {
            vueActive.value = "";
            scene()?.tournerVers(premiere);
        }
        entiere = false;
    },
);

function toucher(cle: string, article: Article | null) {
    choisie.value = cle;
    articles.value = article ? [article] : [];
}
function voir(vue: NomVue) {
    choisie.value = "";
    articles.value = [];
    vueActive.value = vue;
    scene()?.aller(vue);
}

const etatBouton = (choisi: boolean) => ({ class: { "est-choisi": choisi }, "aria-pressed": choisi });

defineExpose({
    montrer(cle: string) {
        choisie.value = cle;
        if (estCache(cle)) droit.value = true;
        vueActive.value = "";
        scene()?.montrer(cle);
        articles.value = scene()?.articles(cle) ?? [];
    },
    photographier: (largeur: number, hauteur: number) => scene()?.photographier(largeur, hauteur),
    voirEntiere() {
        entiere = true;
        droit.value = false;
        voir("ensemble");
    },
});

const avis = computed(() => {
    if (!bilan.value) return "";
    const { velours, circulaire, deborde, absents, incomplet } = bilan.value;
    const { lignes, officiels, assos, elu, devise } = props.composition;
    const nom = (cle: string) => {
        const quoi = lignes.find((ligne) => ligne.cle === cle)?.quoi ?? cle;
        const manquants = absents.filter((x) => x === cle).length;
        const portes = officiels.filter((x) => x.cle === cle).length;
        return manquants < portes ? `${quoi} (${manquants} sans place)` : quoi;
    };
    const pourcent = (echelle: number) => `${Math.round(echelle * 100)} %`;
    const rubans = assos.length + (elu ? 1 : 0);
    return [
        absents.length && `Plus de place sur la partie officielle pour : ${[...new Set(absents)].map(nom).join(", ")}.`,
        velours < 1 && `Insignes montrés à ${pourcent(velours)} de leur taille pour tenir.`,
        deborde &&
            `Circulaire plein : la suite pend au bout${circulaire < 1 ? `, à ${pourcent(circulaire)} de sa taille` : ""}.`,
        circulaire < 1 &&
            !deborde &&
            `Circulaire très rempli : ses insignes sont montrés à ${pourcent(circulaire)} de leur taille.`,
        rubans > (devise.length ? 2 : 3) &&
            `${rubans} rubans d'association : montrés plus fins pour tenir côte à côte.`,
        incomplet && "Une pièce n'a pas pu être chargée. Vérifie ta connexion.",
    ]
        .filter(Boolean)
        .join(" ");
});
</script>

<template>
    <div class="composee" :class="{ 'est-grande': grande, 'avec-article': articles.length }">
        <div class="composee__image">
            <canvas
                v-show="etat !== 'indisponible'"
                ref="canvas"
                class="composee__canvas"
                :class="{ 'est-pret': etat === 'pret' }"
                role="img"
                @pointermove="(e) => e.buttons && (vueActive = '')"
                @wheel.passive="vueActive = ''"
                aria-label="Faluche en 3D montée d'après le formulaire, décrite dans la lecture"
            />
            <v-progress-circular
                v-if="etat === 'chargement'"
                class="composee__etat"
                indeterminate
                color="secondary"
                aria-label="Chargement de la faluche"
            />
            <p v-else-if="etat === 'indisponible'" class="composee__etat text-medium-emphasis">
                La vue 3D n'est pas disponible sur cet appareil. La lecture reste valable.
            </p>
            <p class="composee__avis" role="status">{{ avis }}</p>
            <v-btn
                v-if="etat === 'pret'"
                class="composee__taille"
                variant="outlined"
                size="44"
                :icon="grande ? 'mdi-arrow-collapse-vertical' : 'mdi-arrow-expand-vertical'"
                :aria-label="grande ? 'Réduire la faluche' : 'Agrandir la faluche'"
                @click="grande = !grande"
            />
        </div>
        <OuTrouver v-if="articles.length" class="composee__ou" :articles="articles" @fermer="articles = []" />
        <p v-if="etat === 'pret'" class="composee__aide" :class="{ 'est-lue': avis || choisie }">
            Touche une pièce<span class="composee__long"> pour savoir où la trouver.</span>
        </p>
        <div v-if="etat === 'pret'" class="composee__vues" role="group" aria-label="Point de vue">
            <v-btn
                v-for="(nom, vue) in VUES"
                :key="vue"
                size="small"
                variant="outlined"
                v-bind="etatBouton(vue === vueActive)"
                @click="voir(vue)"
                >{{ nom }}</v-btn
            >
            <v-btn
                class="composee__circulaire"
                size="small"
                variant="outlined"
                v-bind="etatBouton(droit)"
                @click="droit = !droit"
            >
                <span class="composee__long">Voir tout le circulaire</span>
                <span class="composee__court">Circulaire</span>
            </v-btn>
        </div>
    </div>
</template>

<style scoped>
.composee {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
}

.composee__image {
    position: relative;
    flex: 1;
    min-height: 0;
}

.composee__canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    opacity: 0;
    transition: opacity 500ms ease;
}

.composee__canvas.est-pret {
    opacity: 1;
}

.composee__canvas:active {
    cursor: grabbing;
}

@media (min-width: 960px) {
    /* L'image continue sous l'aide et les boutons */
    .composee__image {
        position: static;
    }

    .composee__canvas {
        position: absolute;
        inset: 0;
    }

    /* Elle s'efface avant le formulaire */
    .composee__image::after {
        content: "";
        position: absolute;
        inset: 0 0 0 auto;
        width: 48px;
        background: linear-gradient(to right, rgba(var(--v-theme-background), 0), rgb(var(--v-theme-background)));
        pointer-events: none;
    }
}

.composee__etat {
    position: absolute;
    inset: 0;
    margin: auto;
    height: fit-content;
    text-align: center;
}

.composee__avis {
    position: absolute;
    top: 8px;
    inset-inline: 8px;
    margin: 0;
    font-size: 0.8125rem;
    line-height: 1.4;
    pointer-events: none;
}

.composee__aide {
    position: relative;
    align-self: center;
    margin: 0;
    padding: 2px 10px;
    border-radius: 12px;
    background: rgba(var(--v-theme-background), 0.7);
    font-size: 0.8125rem;
    color: rgba(var(--v-theme-on-background), var(--v-medium-emphasis-opacity));
    pointer-events: none;
}

.composee__ou {
    position: absolute;
    top: 8px;
    right: 8px;
    width: min(320px, calc(100% - 16px));
    max-height: calc(100% - 64px);
    overflow-y: auto;
}

.composee__vues {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    padding: 8px;
    /* Entre les boutons, on tourne la faluche */
    pointer-events: none;
}

.composee__vues .v-btn {
    background-color: rgb(var(--v-theme-surface));
    pointer-events: auto;
}

.composee__taille,
.composee__court {
    display: none;
}

@media (max-width: 959px) {
    /* Le formulaire garde plus de la moitié de l'écran, sauf quand on agrandit la faluche */
    .composee {
        height: 32vh;
        height: max(32svh, min(230px, 46svh));
    }

    .composee.avec-article {
        height: 50vh;
        height: 50svh;
    }

    .composee.est-grande {
        height: 66vh;
        height: 66svh;
    }

    /* À la place des avis, dans le coin que la faluche laisse vide */
    .composee__aide {
        position: absolute;
        top: 8px;
        left: 0;
        background: none;
    }

    .composee__aide.est-lue {
        display: none;
    }

    .composee__court {
        display: inline;
    }

    /* La fiche de la pièce touchée prend cette place */
    .composee__long,
    .avec-article .composee__circulaire {
        display: none;
    }

    .composee__taille {
        position: absolute;
        right: 8px;
        bottom: 4px;
        display: inline-grid;
    }

    /* Sous la faluche, qui se réduit : la pièce montrée reste visible */
    .composee__ou {
        position: static;
        flex: none;
        width: auto;
        max-height: 45%;
        margin-inline: 8px;
    }

    /* Les six vues tiennent dans la largeur, à la taille du doigt */
    .composee__vues {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 4px;
        padding: 4px;
    }

    .composee__vues .v-btn {
        min-width: 0;
        height: 44px;
        padding-inline: 0;
        font-size: 0.75rem;
        letter-spacing: 0;
    }

    /* Posé sur l'image, à gauche */
    .composee__vues .composee__circulaire {
        position: absolute;
        left: 8px;
        bottom: calc(100% + 4px);
        padding-inline: 14px;
    }

    .composee__taille,
    .composee__circulaire {
        background-color: rgb(var(--v-theme-surface));
    }
}

@media (max-width: 359px) {
    .composee__vues .v-btn {
        font-size: 0.6875rem;
    }
}
</style>
