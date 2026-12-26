<script setup lang="ts">
import { type Article, BOUTIQUES, liensArticle } from "../../../core/boutiques";

defineProps<{ articles: Article[] }>();
defineEmits<{ fermer: [] }>();

/** Sans lien connu vers l'article, les deux catalogues. */
function boutiques(article: Article) {
    const liens = liensArticle(article);
    return liens.length ? liens : BOUTIQUES.map(({ nom, accueil }) => ({ boutique: nom, url: accueil }));
}
</script>

<template>
    <v-card class="ou-trouver" role="region" aria-label="Où le trouver" @keydown.esc="$emit('fermer')">
        <v-btn
            class="ou-trouver__fermer"
            icon="mdi-close"
            variant="text"
            density="comfortable"
            aria-label="Fermer"
            @click="$emit('fermer')"
        />
        <div v-for="article in articles" :key="article.id" class="mb-2">
            <p class="font-weight-bold">{{ article.nom }}</p>
            <template v-if="article.guide">
                <p>Comment la poser et choisir ses pièces :</p>
                <v-btn
                    :href="article.guide.url"
                    target="_blank"
                    rel="noopener"
                    size="small"
                    variant="outlined"
                    class="mt-1"
                    :aria-label="`${article.guide.nom}, nouvel onglet`"
                >
                    {{ article.guide.nom }}
                </v-btn>
            </template>
            <p v-else-if="!liensArticle(article).length">Pas trouvé dans ces boutiques, voir leurs catalogues :</p>
            <v-btn
                v-for="{ boutique, url } in article.guide ? [] : boutiques(article)"
                :key="boutique"
                :href="url"
                target="_blank"
                rel="noopener noreferrer"
                size="small"
                variant="outlined"
                class="mr-2 mt-1"
                :aria-label="`${article.nom} chez ${boutique}, nouvel onglet`"
            >
                {{ boutique }}
            </v-btn>
        </div>
        <p v-if="articles.some(({ guide }) => !guide)" class="text-medium-emphasis">
            À voir aussi : « À la chapellerie ».
        </p>
    </v-card>
</template>

<style scoped>
.ou-trouver {
    padding: 12px 16px;
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 12px;
    font-size: 0.875rem;
    line-height: 1.4;
}

.ou-trouver p {
    margin: 0;
}

.ou-trouver__fermer {
    float: right;
    margin: -4px -8px 0 0;
}
</style>
