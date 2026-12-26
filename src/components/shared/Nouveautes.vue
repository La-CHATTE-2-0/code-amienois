<script setup lang="ts">
import { ref, watch } from "vue";
import { ICONE_GRELOT } from "../../core/icones";
import pages from "../../core/page";

const CLE = "nouveautes-vues";
/** À changer avec la liste ci-dessous : la fenêtre s'affiche alors une nouvelle fois à tout le monde. */
const EDITION = "2026-12";

const nouveautes = [
    {
        icone: "mdi-hat-fedora",
        page: pages.composer_faluche,
        texte: "Monte ta faluche en 3D selon le code amiénois, puis partage-la.",
    },
    {
        icone: "mdi-rotate-3d-variant",
        page: pages.lecture_faluche,
        texte: "Apprends à lire une faluche en 3D, partie par partie.",
    },
    {
        icone: ICONE_GRELOT,
        page: pages.ordres,
        texte: "Découvre les ordres faluchards, leurs insignes et leurs règles.",
    },
];

const ouvert = ref(localStorage.getItem(CLE) !== EDITION);

// Bouton, page choisie, touche Échap ou clic à côté : toute fermeture compte
watch(ouvert, (visible) => {
    if (!visible) localStorage.setItem(CLE, EDITION);
});
</script>

<template>
    <v-dialog v-model="ouvert" max-width="480" aria-labelledby="nouveautes-titre">
        <v-card>
            <v-card-title id="nouveautes-titre" tag="h2">Quoi de neuf ?</v-card-title>
            <v-list lines="three" class="py-0">
                <v-list-item
                    v-for="{ icone, page, texte } in nouveautes"
                    :key="page.url"
                    :to="page.url"
                    :active="false"
                    :prepend-icon="icone"
                    append-icon="mdi-chevron-right"
                    :title="page.name"
                    :subtitle="texte"
                    @click="ouvert = false"
                />
            </v-list>
            <v-card-actions>
                <v-spacer />
                <v-btn color="secondary" @click="ouvert = false">Fermer</v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>
