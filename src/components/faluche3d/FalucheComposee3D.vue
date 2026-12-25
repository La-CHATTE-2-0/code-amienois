<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import type { Article } from "../../core/boutiques";
import type { Composition } from "../../core/compositionFaluche";
import OuTrouver from "./OuTrouver.vue";
import type { Bilan, SceneComposeur } from "./sceneComposeur";
import type { NomVue } from "./vues";

const props = defineProps<{ composition: Composition }>();
/** Pièce montrée, partagée avec la lecture. */
const choisie = defineModel<string>("choisie", { required: true });

const canvas = ref<HTMLCanvasElement>();
const etat = ref<"chargement" | "pret" | "indisponible">("chargement");
const articles = shallowRef<Article[]>([]);
const bilan = shallowRef<Bilan>();
/** Velours redressé, pour voir le côté gauche du circulaire. */
const droit = ref(false);
let scene: SceneComposeur | undefined;
let taille: ResizeObserver | undefined;
let demonte = false;

const VUES: Record<NomVue, string> = {
    ensemble: "Ensemble",
    avant: "Avant",
    droite: "Droite",
    arriere: "Arrière",
    gauche: "Gauche",
    dessus: "Dessus",
};

onMounted(async () => {
    if (!canvas.value || !window.WebGL2RenderingContext) {
        etat.value = "indisponible";
        return;
    }
    try {
        // three.js n'est téléchargé que sur les pages en 3D
        const { creerScene } = await import("./sceneComposeur");
        const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const creee = await creerScene(canvas.value, toucher, reduit);
        if (demonte) return creee.detruire();
        scene = creee;
        bilan.value = await scene.composer(props.composition);
        taille = new ResizeObserver(() => scene?.redimensionner());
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

watch(droit, (redresse) => scene?.redresser(redresse));

/** Le velours, qui tombe à gauche, cache le haut de ces rubans. */
const estCache = (cle: string) => /^(bourreau|eveque)/.test(cle);
/** Exemple ou remise à zéro : la faluche entière change, elle ne tourne pas vers une pièce. */
let entiere = false;

watch(
    () => props.composition,
    async (composition) => {
        articles.value = [];
        const resultat = await scene?.composer(composition);
        if (!resultat) return;
        bilan.value = resultat;
        const { nouvelles } = resultat;
        if (nouvelles.some(estCache)) droit.value = true;
        const premiere = nouvelles.find((cle) => cle !== "circulaire");
        if (premiere && !entiere) scene?.tournerVers(premiere);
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
    scene?.aller(vue);
}

defineExpose({
    montrer(cle: string) {
        choisie.value = cle;
        if (estCache(cle)) droit.value = true;
        scene?.montrer(cle);
        articles.value = scene?.articles(cle) ?? [];
    },
    voirEntiere() {
        entiere = true;
        voir("ensemble");
    },
});

const avis = computed(() => {
    if (!bilan.value) return "";
    const { velours, circulaire, absents, incomplet } = bilan.value;
    const { lignes, assos, elu, devise } = props.composition;
    const nom = (cle: string) => lignes.find((ligne) => ligne.cle === cle)?.quoi ?? cle;
    const pourcent = (echelle: number) => `${Math.round(echelle * 100)} %`;
    const rubans = assos.length + (elu ? 1 : 0);
    return [
        absents.length && `Plus de place sur la partie officielle pour : ${absents.map(nom).join(", ")}.`,
        velours < 1 && `Insignes montrés à ${pourcent(velours)} de leur taille pour tenir.`,
        circulaire < 1 &&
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
    <div class="composee">
        <canvas
            v-show="etat !== 'indisponible'"
            ref="canvas"
            class="composee__canvas"
            :class="{ 'est-pret': etat === 'pret' }"
            role="img"
            aria-label="Faluche en 3D montée d'après le formulaire, décrite dans la lecture"
        />
        <v-progress-circular
            v-if="etat === 'chargement'"
            class="composee__etat"
            indeterminate
            color="primary"
            aria-label="Chargement de la faluche"
        />
        <p v-else-if="etat === 'indisponible'" class="composee__etat text-medium-emphasis">
            La vue 3D n'est pas disponible sur cet appareil. La lecture reste valable.
        </p>
        <p class="composee__avis" role="status">{{ avis }}</p>
        <OuTrouver v-if="articles.length" class="composee__ou" :articles="articles" @fermer="articles = []" />
        <div v-if="etat === 'pret'" class="composee__vues" role="group" aria-label="Point de vue">
            <v-btn v-for="(nom, vue) in VUES" :key="vue" size="small" variant="tonal" @click="voir(vue)">{{
                nom
            }}</v-btn>
            <v-btn
                size="small"
                :variant="droit ? 'flat' : 'tonal'"
                color="primary"
                :aria-pressed="droit"
                @click="droit = !droit"
            >
                Voir tout le circulaire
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

.composee__canvas {
    flex: 1;
    display: block;
    width: 100%;
    min-height: 0;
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

.composee__ou {
    position: absolute;
    top: 8px;
    right: 8px;
    width: min(320px, calc(100% - 16px));
    max-height: calc(100% - 64px);
    overflow-y: auto;
}

.composee__vues {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    padding: 8px;
}

@media (max-width: 959px) {
    /* Sous la faluche, qui se réduit : la pièce montrée reste visible */
    .composee__ou {
        position: static;
        flex: none;
        width: auto;
        max-height: 45%;
        margin-inline: 8px;
    }

    /* Une seule rangée, à faire glisser */
    .composee__vues {
        flex-wrap: nowrap;
        justify-content: flex-start;
        overflow-x: auto;
        scrollbar-width: none;
    }

    .composee__vues .v-btn {
        flex: none;
    }
}
</style>
