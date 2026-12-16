<script setup lang="ts">
import pages from "../../core/page";
</script>

<template>
    <v-container>
        <article data-fal-article>
            <p class="ordres-lead">
                Cette page présentera les ordres faluchards.
            </p>

            <v-alert type="info" variant="tonal" class="mt-4">
                Page en cours de rédaction.
            </v-alert>

            <p class="ordres-pied">
                Voir aussi :
                <router-link :to="`${pages.folklore_francais.url}#bitard`">l’ordre du Bitard</router-link>,
                un autre folklore étudiant, à Poitiers
            </p>
        </article>
    </v-container>
</template>

<style scoped>
.ordres-lead {
    font-size: 1.05rem;
}

.ordres-pied {
    margin-top: 2.5rem;
    font-size: 0.875rem;
    color: rgba(var(--v-theme-on-background), var(--v-medium-emphasis-opacity));
}
</style>
