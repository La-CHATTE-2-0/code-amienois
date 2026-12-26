<script setup lang="ts">
import { computed } from "vue";
import { BOUTIQUES, liensArticle } from "../../../core/boutiques";
import type { Composition } from "../../../core/compositionFaluche";
import { type Achat, listeCourses, type Rayon } from "../../../core/coursesFaluche";

const props = defineProps<{ composition: Composition }>();

const RAYONS: Record<Rayon, string> = {
    rubans: "Rubans",
    insignes: "Insignes",
    lettres: "Lettres et chiffres",
    ecussons: "Écussons",
    secu: "Sécu",
};
const achats = computed(() => listeCourses(props.composition));
const rayons = computed(() =>
    Object.entries(RAYONS)
        .map(([rayon, titre]) => ({ titre, achats: achats.value.filter((achat) => achat.rayon === rayon) }))
        // Lettres et chiffres dans l'ordre, pour s'y retrouver dans la boutique
        .map(({ titre, achats: contenu }) => ({
            titre,
            achats:
                titre === RAYONS.lettres ? contenu.sort((a, b) => a.article.nom.localeCompare(b.article.nom)) : contenu,
        }))
        .filter(({ achats: contenu }) => contenu.length),
);

/** Un ruban s'achète à la longueur : seul le nombre de morceaux est connu. */
const quantite = ({ rayon, nombre }: Achat) =>
    nombre === 1 ? "" : rayon === "rubans" ? `en ${nombre} morceaux` : `× ${nombre}`;
</script>

<template>
    <div class="courses">
        <p v-if="!achats.length" class="text-medium-emphasis">
            Ta faluche est vierge. La liste se remplit au fil de tes choix.
        </p>
        <template v-else>
            <p class="text-medium-emphasis">
                Tout ce qui est sur ta faluche, avec les liens connus. Regarde les prix, les tailles et ce qui reste
                dans chaque boutique. La longueur des rubans dépend de ta faluche.
            </p>
            <template v-for="{ titre, achats: contenu } in rayons" :key="titre">
                <h2 class="courses__rayon">{{ titre }}</h2>
                <ul class="courses__liste fiche-cadre">
                    <li v-for="achat in contenu" :key="achat.article.id">
                        <span class="courses__nom"
                            >{{ achat.article.nom }}
                            <strong v-if="achat.nombre > 1">{{ quantite(achat) }}</strong></span
                        >
                        <span v-if="!liensArticle(achat.article).length" class="courses__absent text-medium-emphasis"
                            >Pas de lien connu</span
                        >
                        <span v-else class="courses__liens d-print-none">
                            <v-btn
                                v-for="{ boutique, url } in liensArticle(achat.article)"
                                :key="boutique"
                                :href="url"
                                target="_blank"
                                rel="noopener noreferrer"
                                size="small"
                                variant="outlined"
                                :aria-label="`${achat.article.nom} chez ${boutique}, nouvel onglet`"
                                >{{ boutique }}</v-btn
                            >
                        </span>
                    </li>
                </ul>
            </template>
            <p class="mt-4">
                Pour le reste, vois les catalogues de
                <template v-for="({ nom, accueil }, i) in BOUTIQUES" :key="nom"
                    ><template v-if="i"> et de </template
                    ><a :href="accueil" target="_blank" rel="noopener noreferrer">{{ nom }}</a></template
                >, ou « À la chapellerie ».
            </p>
        </template>
    </div>
</template>

<style scoped>
.courses__rayon {
    margin: 1.5rem 0 0.5rem;
    font-size: 1.1rem;
    font-weight: 600;
}

.courses__liste {
    margin: 0;
    padding: 0;
    list-style: none;
}

.courses__liste li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
}

.courses__liste li + li {
    border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.courses__nom {
    flex: 1 1 10rem;
    line-height: 1.35;
}

.courses__absent {
    font-size: 0.8125rem;
}

.courses__liens {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.courses__liens .v-btn {
    min-height: 40px;
}
</style>
