<script setup lang="ts">
import { useTheme } from "vuetify";
import { RouterView, useRoute } from "vue-router";
import { computed, onMounted, watchEffect } from "vue";
import Flocons from "./components/shared/Flocons.vue";
import Guirlande from "./components/shared/Guirlande.vue";
import Nouveautes from "./components/shared/Nouveautes.vue";
import { estPeriodeNoel, decorationsActivees } from "./core/saison";

const theme = useTheme();
const route = useRoute();

// Barres de défilement et contrôles natifs alignés sur le thème courant
watchEffect(() => {
    document.documentElement.style.colorScheme = theme.global.current.value.dark
        ? "dark"
        : "light";
});

onMounted(() => {
    const darkmode = localStorage.getItem("theme");

    if (darkmode == null) {
        localStorage.setItem("theme", "system");
    }

    // La transition de thème est purement visuelle : rien à attendre
    void theme.change(darkmode ?? "system");
});

/*
 * Get the route layout
 */
const layout = computed(() => {
    const layout: string = route?.meta?.layout as string;
    if (layout) {
        return `${layout}Layout`;
    }
    return "div";
});

// Évalué une fois au chargement : suffit pour une PWA rouverte chaque jour
const periodeNoel = estPeriodeNoel();
</script>

<template>
    <v-app>
        <v-theme-provider>
            <component :is="layout">
                <RouterView v-slot="{ Component }">
                    <Transition name="page" mode="out-in" appear>
                        <component :is="Component" />
                    </Transition>
                </RouterView>
            </component>
        </v-theme-provider>
        <Nouveautes />
        <template v-if="periodeNoel && decorationsActivees">
            <Guirlande />
            <Flocons />
        </template>
    </v-app>
</template>

<style lang="scss">
.v-main {
    min-height: 90%;
}
</style>
