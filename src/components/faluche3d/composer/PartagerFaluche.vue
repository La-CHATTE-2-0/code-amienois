<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import { lienFaluche, nomFichier } from "../../../core/fichierFaluche";
import type { Reponses } from "../../../core/reponsesFaluche";
import { telecharger } from "../../../core/telecharger";
import { FORMATS, type FormatImage, imageFaluche, type Photographier } from "./imageFaluche";

const props = defineProps<{ reponses: Reponses; photographier: Photographier }>();
const emit = defineEmits<{ dire: [message: string] }>();

const ouvert = ref(false);
const choix = ref<"lien" | FormatImage>("lien");
const lien = ref("");
const image = shallowRef<{ fichier: File; adresse: string }>();
const rate = ref(false);

function jeterImage() {
    if (image.value) URL.revokeObjectURL(image.value.adresse);
    image.value = undefined;
}
onBeforeUnmount(jeterImage);

let demande = 0;
watch([ouvert, choix], async () => {
    const numero = ++demande;
    jeterImage();
    rate.value = false;
    if (!ouvert.value) return;
    lien.value = lienFaluche(props.reponses, location.origin + location.pathname);
    if (choix.value === "lien") return;
    const { type, extension } = FORMATS[choix.value];
    try {
        const blob = await imageFaluche(props.photographier, choix.value);
        if (numero !== demande) return;
        const fichier = new File([blob], nomFichier(props.reponses, extension), { type });
        image.value = { fichier, adresse: URL.createObjectURL(fichier) };
    } catch {
        if (numero === demande) rate.value = true;
    }
});

const aEnvoyer = computed<ShareData>(() =>
    image.value ? { files: [image.value.fichier] } : { title: "Ma faluche en 3D", url: lien.value },
);
const pret = computed(() => choix.value === "lien" || !!image.value);
const peutEnvoyer = computed(() => pret.value && !!navigator.canShare?.(aEnvoyer.value));

function finir(message: string) {
    ouvert.value = false;
    emit("dire", message);
}
async function envoyer() {
    try {
        await navigator.share(aEnvoyer.value);
        ouvert.value = false;
    } catch (erreur) {
        // Fermer le menu de partage n'est pas une panne
        if ((erreur as Error).name !== "AbortError") await garder();
    }
}
/** Copie le lien, ou enregistre l'image. */
async function garder() {
    if (image.value) {
        telecharger(image.value.fichier);
        return finir("Image enregistrée.");
    }
    try {
        await navigator.clipboard.writeText(lien.value);
        finir("Lien copié.");
    } catch {
        emit("dire", "Le lien n'a pas pu être copié. Appuie longuement dessus pour le copier.");
    }
}
</script>

<template>
    <v-btn variant="outlined" prepend-icon="mdi-share-variant" @click="ouvert = true">Partager</v-btn>
    <v-dialog v-model="ouvert" max-width="400">
        <v-card title="Partager ta faluche">
            <v-card-text>
                <v-tabs v-model="choix" grow color="secondary" density="compact" class="partage__choix mb-4">
                    <v-tab value="lien">Lien</v-tab>
                    <v-tab value="story">Story</v-tab>
                    <v-tab value="transparent">Détourée</v-tab>
                </v-tabs>
                <template v-if="choix === 'lien'">
                    <p class="mb-4">
                        Le lien contient ton surnom, tes initiales et tous tes choix : toute personne qui l'a peut les
                        voir.
                    </p>
                    <v-text-field
                        :model-value="lien"
                        label="Lien"
                        variant="outlined"
                        density="comfortable"
                        readonly
                        hide-details
                    />
                </template>
                <div v-else class="partage__image" :class="{ 'est-detouree': choix === 'transparent' }">
                    <img v-if="image" :src="image.adresse" alt="Image de ta faluche, avec le nom du site" />
                    <p v-else-if="rate" role="alert">
                        L'image n'a pas pu être faite. Attends que la faluche s'affiche, puis réessaie.
                    </p>
                    <v-progress-circular v-else indeterminate color="secondary" aria-label="Préparation de l'image" />
                </div>
                <p v-if="choix !== 'lien'" class="mt-3 text-medium-emphasis">
                    Tourne la faluche avant de partager pour choisir le côté montré.
                </p>
            </v-card-text>
            <v-card-actions>
                <v-btn color="on-surface" @click="ouvert = false">Fermer</v-btn>
                <v-spacer />
                <v-btn :color="peutEnvoyer ? 'on-surface' : 'secondary'" :disabled="!pret" @click="garder">
                    {{ choix === "lien" ? "Copier" : "Enregistrer" }}
                </v-btn>
                <v-btn v-if="peutEnvoyer" color="secondary" @click="envoyer">Envoyer</v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<style scoped>
.partage__choix .v-tab {
    min-width: 0;
    padding-inline: 8px;
}

.partage__image {
    display: grid;
    place-items: center;
    height: min(44svh, 420px);
}

.partage__image img {
    max-width: 100%;
    max-height: 100%;
    min-height: 0;
    border-radius: 12px;
}

/* Le damier montre ce qui est transparent */
.partage__image.est-detouree img {
    background: repeating-conic-gradient(rgba(var(--v-theme-on-surface), 0.12) 0 25%, transparent 0 50%) 0 / 20px 20px;
}
</style>
