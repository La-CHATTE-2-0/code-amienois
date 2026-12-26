<script setup lang="ts">
import { computed } from "vue";
import AppHeader from "../components/shared/AppHeader.vue";
import { version } from "../version";
import pages from "../core/page";
import NeigeAuSol from "../components/shared/NeigeAuSol.vue";
import { estPeriodeNoel, decorationsActivees } from "../core/saison";

// Période évaluée une fois au chargement, comme les flocons
const periodeNoel = estPeriodeNoel();
const neige = computed(() => periodeNoel && decorationsActivees.value);

const footerLinks = [
    {
        title: "Code source",
        icon: "mdi-github",
        href: "https://github.com/La-CHATTE-2-0/code-amienois",
    },
    {
        title: "La CHATTE 2.0",
        icon: "mdi-cat",
        href: "https://linktr.ee/lachatte2.0",
    },
    {
        title: "Bréviaire Youtube",
        icon: "mdi-music-clef-treble",
        href: "https://www.youtube.com/@nouveaubreviaireamienois111",
    },
];

function skipToContent() {
    document.getElementById("contenu")?.focus();
}
</script>

<template>
    <!-- Lien d'évitement : visible seulement au clavier -->
    <a href="#contenu" class="skip-link" @click.prevent="skipToContent">
        Aller au contenu
    </a>
    <AppHeader />
    <v-main id="contenu" class="main-content" tabindex="-1">
        <slot></slot>
    </v-main>
    <v-footer class="app-footer d-print-none" :class="{ 'app-footer--neige': neige }">
        <NeigeAuSol v-if="neige" />
        <nav class="app-footer__links" aria-label="Liens externes">
            <v-btn
                v-for="link in footerLinks"
                :key="link.href"
                :href="link.href"
                :prepend-icon="link.icon"
                target="_blank"
                rel="noopener"
                variant="text"
                size="small"
            >
                {{ link.title }}
            </v-btn>
        </nav>
        <p class="app-footer__meta">
            <router-link :to="pages.mentions_legales.url">{{ pages.mentions_legales.name }}</router-link>
            <span aria-hidden="true"> · </span>
            <span>{{ version }}</span>
        </p>
    </v-footer>
</template>

<style scoped>
.app-footer {
    position: relative;
    flex-direction: column;
    gap: 4px;
    padding-block: 16px;
}

/* Place réservée à la congère, sous les liens */
.app-footer--neige {
    --neige-hauteur: 44px;
    padding-bottom: calc(var(--neige-hauteur) + 4px);
}

@media (max-width: 599px) {
    .app-footer--neige {
        --neige-hauteur: 30px;
    }
}

.app-footer__links {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px;
}

.app-footer__links .v-btn {
    text-transform: none;
    letter-spacing: normal;
}

.app-footer__meta {
    margin: 0;
    font-size: 0.75rem;
    color: rgba(var(--v-theme-on-background), var(--v-medium-emphasis-opacity));
}

.app-footer__meta a {
    color: inherit;
}

.skip-link {
    position: fixed;
    top: 8px;
    left: 8px;
    z-index: 2000;
    padding: 8px 16px;
    border-radius: 8px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    transform: translateY(-200%);
}

.skip-link:focus {
    transform: none;
}

.main-content:focus {
    outline: none;
}
</style>
