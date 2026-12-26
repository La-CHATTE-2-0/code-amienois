<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import type { LigneLecture, Zone } from "../../../core/circulaireFaluche";
import pages from "../../../core/page";

const props = defineProps<{
    lignes: LigneLecture[];
    /** Ce qui est montré sur la faluche. */
    choisie: string;
}>();
const emit = defineEmits<{ choisir: [cle: string] }>();

const ZONES: Record<Zone, string> = {
    circulaire: "Circulaire, dans l'ordre de lecture",
    rubans: "Rubans",
    velours: "Velours, partie officielle",
    croix: "Croix, bourreau et évêque",
    ordres: "Ordres",
};
const blocs = computed(() => {
    const aVoir = props.lignes.filter(({ aConfirmer }) => aConfirmer);
    const zones = Object.entries(ZONES).map(([zone, titre]) => ({
        titre,
        lignes: props.lignes.filter((ligne) => ligne.zone === zone && !aVoir.includes(ligne)),
    }));
    return [{ titre: "À confirmer", lignes: aVoir }, ...zones].filter(({ lignes }) => lignes.length);
});

// Toucher un insigne amène à sa ligne
const liste = ref<HTMLElement>();
watch(
    () => props.choisie,
    async (cle) => {
        await nextTick();
        if (cle) liste.value?.querySelector(".v-list-item--active")?.scrollIntoView({ block: "nearest" });
    },
);
</script>

<template>
    <div ref="liste">
        <p v-if="!lignes.length" class="text-medium-emphasis">
            Ta faluche est vierge. Choisis ta filière, puis chaque ruban et chaque insigne se pose au fil de tes choix.
        </p>
        <template v-for="{ titre, lignes: contenu } in blocs" :key="titre">
            <h2 class="lecture__zone">{{ titre }}</h2>
            <v-list density="compact" bg-color="transparent" class="fiche-cadre py-0">
                <v-list-item
                    v-for="(ligne, i) in contenu"
                    :key="`${ligne.cle} ${i}`"
                    :active="!!ligne.cle && ligne.cle === choisie"
                    v-on="ligne.cle ? { click: () => emit('choisir', ligne.cle) } : {}"
                >
                    <p class="lecture__sens">
                        <strong>{{ ligne.quoi }}</strong> : {{ ligne.sens }}.
                        <!-- Dans un nouvel onglet : la faluche en cours n'est pas perdue -->
                        <a
                            v-if="ligne.cle === 'secu'"
                            :href="pages.guide_secu.url"
                            target="_blank"
                            rel="noopener"
                            @click.stop
                            @keydown.enter.stop
                            >{{ pages.guide_secu.name }}</a
                        >
                    </p>
                </v-list-item>
            </v-list>
        </template>
    </div>
</template>

<style scoped>
.lecture__zone {
    margin: 1.5rem 0 0.5rem;
    font-size: 1.1rem;
    font-weight: 600;
}

.lecture__sens {
    margin: 4px 0;
    line-height: 1.5;
}
</style>
