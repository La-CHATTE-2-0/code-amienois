<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import Faluche3D from "../../components/faluche3d/reading/Faluche3D.vue";
import { etapes } from "../../core/lectureFaluche";

const active = ref(0);
const sections = ref<HTMLElement[]>([]);
const scene = ref<HTMLElement>();
let demande = 0;

// Étape active = celle qui occupe le milieu de la zone de lecture. La faluche reste fixe tant qu'elle ne change pas
function mesurer() {
    demande = 0;
    const cadre = scene.value?.getBoundingClientRect();
    if (!cadre) return;
    // Sur téléphone la faluche occupe le haut de l'écran : le texte se lit dessous
    const pleineLargeur = cadre.width > window.innerWidth * 0.8;
    const ligne = pleineLargeur ? (cadre.bottom + window.innerHeight) / 2 : window.innerHeight / 2;
    const passees = sections.value.filter((section) => section.getBoundingClientRect().top <= ligne).length;
    active.value = Math.max(0, passees - 1);
}
function planifier() {
    demande ||= requestAnimationFrame(mesurer);
}

onMounted(() => {
    window.addEventListener("scroll", planifier, { passive: true });
    window.addEventListener("resize", planifier);
    mesurer();
});
onBeforeUnmount(() => {
    window.removeEventListener("scroll", planifier);
    window.removeEventListener("resize", planifier);
    cancelAnimationFrame(demande);
});
</script>

<template>
    <v-container>
        <p class="text-medium-emphasis">Une faluche se lit comme un livre. Fais défiler pour la découvrir partie par partie. On prend ici en exemple la faluche de Le MaraiCHEH. Chaque faluche est différente : la tienne ne portera pas les mêmes rubans ni les mêmes insignes.</p>

        <div class="lecture">
            <div ref="scene" class="lecture__scene d-print-none">
                <Faluche3D :etapes="etapes" :position="active" />
                <div class="lecture__avance" aria-hidden="true">
                    <span v-for="(etape, i) in etapes" :key="etape.id" :class="{ 'est-active': i === active }" />
                </div>
            </div>
            <div class="lecture__textes">
                <section
                    v-for="(etape, i) in etapes"
                    :id="etape.id"
                    :key="etape.id"
                    ref="sections"
                    class="lecture__etape"
                    :class="{ 'est-active': i === active }"
                    :aria-labelledby="`${etape.id}-titre`"
                >
                    <h2 :id="`${etape.id}-titre`" class="mb-3">{{ etape.titre }}</h2>
                    <p v-for="phrase in etape.texte" :key="phrase" class="mb-3">{{ phrase }}</p>
                    <ul v-if="etape.legende" class="lecture__legende fiche-cadre">
                        <li v-for="item in etape.legende" :key="item.nom">
                            <img :src="item.image" alt="" width="40" height="40" loading="lazy" />
                            <span><strong>{{ item.nom }}</strong> <span class="lecture__sens">{{ item.sens }}</span></span>
                        </li>
                    </ul>
                    <router-link :to="etape.lien">{{ etape.article }}</router-link>
                    <router-link v-if="etape.suite" :to="etape.suite.lien" class="mt-3">{{ etape.suite.titre }}</router-link>
                </section>
            </div>
        </div>

        <p class="lecture-credit">
            Merci à GreenPeace Sciences Amiens pour cette page
        </p>
    </v-container>
</template>

<style scoped>
.lecture {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 32px;
}

.lecture__scene {
    position: sticky;
    top: var(--v-layout-top, 64px);
    height: calc(100vh - var(--v-layout-top, 64px));
    height: calc(100dvh - var(--v-layout-top, 64px));
}

.lecture__etape {
    display: flex;
    flex-direction: column;
    justify-content: center;
    /* Assez court pour que le texte soit visible dès que son étape devient active */
    min-height: 64vh;
    padding-block: 24px;
    opacity: 0.15;
    transition: opacity 300ms ease;
}

/* La dernière étape doit pouvoir monter au milieu de l'écran */
.lecture__textes {
    padding-bottom: 18vh;
}

.lecture__etape.est-active {
    opacity: 1;
}

.lecture__legende {
    margin-bottom: 12px;
    padding: 0;
    list-style: none;
}

.lecture__sens {
    display: block;
}

.lecture__legende li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    line-height: 1.35;
}

.lecture__legende li + li {
    border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.lecture__legende img {
    flex: none;
    object-fit: contain;
}

.lecture__avance {
    position: absolute;
    left: 0;
    top: 50%;
    display: grid;
    gap: 8px;
    transform: translateY(-50%);
}

.lecture__avance span {
    width: 6px;
    height: 6px;
    border-radius: 3px;
    background: rgba(var(--v-theme-on-background), 0.25);
    transition: height 250ms ease, background-color 250ms ease;
}

.lecture__avance span.est-active {
    height: 20px;
    background: rgb(var(--v-theme-secondary));
}

.lecture-credit {
    margin-top: 1.5rem;
    font-size: 0.8125rem;
    font-style: italic;
    text-align: right;
    color: rgba(var(--v-theme-on-background), var(--v-medium-emphasis-opacity));
}

@media (max-width: 959px) {
    .lecture {
        display: block;
    }

    .lecture__scene {
        z-index: 1;
        height: 44vh;
        height: 44svh;
        margin-inline: -16px;
        background: rgb(var(--v-theme-background));
        border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    }

    .lecture__avance {
        left: 10px;
    }

    .lecture__textes {
        padding-bottom: 0;
    }

    .lecture__etape {
        min-height: 50vh;
        min-height: 50svh;
    }

    /* Le texte tient sous la faluche, sans cacher le titre */
    .lecture__legende {
        font-size: 0.875rem;
    }

    .lecture__legende li {
        padding-block: 4px;
    }

    .lecture__legende img {
        width: 30px;
        height: 30px;
    }

    .lecture__sens {
        display: inline;
    }
}

@media print {
    .lecture {
        display: block;
    }

    .lecture__etape {
        min-height: 0;
        margin-bottom: 16px;
        opacity: 1;
    }
}
</style>
