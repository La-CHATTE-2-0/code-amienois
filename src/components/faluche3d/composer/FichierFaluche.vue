<script setup lang="ts">
import { ref, shallowRef, useTemplateRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
    ANCRE_FALUCHE,
    ecrireFaluche,
    ErreurFichier,
    type FalucheLue,
    lireFaluche,
    lireLien,
    nomFichier,
    TAILLE_MAX,
} from "../../../core/fichierFaluche";
import { type Reponses, reponsesMaraicheh, reponsesVierges } from "../../../core/reponsesFaluche";
import { telecharger } from "../../../core/telecharger";
import type { Photographier } from "./imageFaluche";
import PartagerFaluche from "./PartagerFaluche.vue";

const props = defineProps<{
    reponses: Reponses;
    /** Dernier exemple affiché, tel qu'il était avant les changements. */
    exemple?: Reponses;
    photographier: Photographier;
}>();
const emit = defineEmits<{ ouvrir: [reponses: Reponses] }>();

const champ = useTemplateRef("champ");
const message = ref("");
const visible = ref(false);
function dire(texte: string) {
    message.value = texte;
    visible.value = true;
}

function enregistrer() {
    telecharger(new File([ecrireFaluche(props.reponses)], nomFichier(props.reponses), { type: "application/json" }));
    dire("Faluche enregistrée dans un fichier. Il contient tous tes choix : penses-y avant de l'envoyer à quelqu'un.");
}

/** Faluche lue, en attente d'accord pour remplacer celle qui est affichée. */
const lue = shallowRef<FalucheLue>();
const demande = ref(false);

async function recevoir(lire: () => FalucheLue | Promise<FalucheLue>) {
    try {
        lue.value = await lire();
        // Rien à perdre : faluche vierge, exemple, ou même faluche
        const actuelle = ecrireFaluche(props.reponses);
        const connues = [reponsesVierges(), props.exemple, reponsesMaraicheh(), lue.value.reponses];
        if (connues.some((x) => x && ecrireFaluche(x) === actuelle)) ouvrir();
        else demande.value = true;
    } catch (erreur) {
        dire(erreur instanceof ErreurFichier ? erreur.message : "Cette faluche n'a pas pu être lue.");
    }
}

async function lireFichier() {
    const fichier = champ.value?.files?.[0];
    if (!fichier) return;
    await recevoir(async () => {
        if (fichier.size > TAILLE_MAX) throw new ErreurFichier("Ce fichier est trop gros pour être une faluche.");
        return lireFaluche(await fichier.text());
    });
    // Le même fichier peut être choisi deux fois de suite
    if (champ.value) champ.value.value = "";
}

const maraicheh = () => ({
    reponses: reponsesMaraicheh(),
    incomplet: false,
    message: "Faluche de Le MaraiCHEH ouverte. La vraie a plus de pièces, dont son surnom et sa croix.",
});

// Lien reçu. L'adresse est vidée ensuite : recharger la page ou la copier ne reprend pas l'ancienne faluche
const route = useRoute();
const router = useRouter();
watch(
    () => route.hash,
    (ancre) => {
        if (ancre === "#maraicheh") void recevoir(maraicheh);
        else if (ancre.startsWith(ANCRE_FALUCHE)) void recevoir(() => lireLien(ancre));
        else return;
        void router.replace({ hash: "" });
    },
    { immediate: true },
);

function ouvrir() {
    demande.value = false;
    if (!lue.value) return;
    const { reponses, incomplet, message: accueil = "Faluche ouverte." } = lue.value;
    emit("ouvrir", reponses);
    dire(incomplet ? "Faluche ouverte. Des choix inconnus ont été laissés de côté." : accueil);
}
</script>

<template>
    <div class="fichier d-print-none">
        <PartagerFaluche :reponses="reponses" :photographier="photographier" @dire="dire" />
        <v-btn
            variant="outlined"
            prepend-icon="mdi-folder-open-outline"
            aria-label="Ouvrir un fichier"
            @click="champ?.click()"
            >Ouvrir</v-btn
        >
        <v-btn variant="outlined" prepend-icon="mdi-download" @click="enregistrer">Enregistrer</v-btn>
        <!-- Reçu par messagerie, un fichier JSON perd parfois son type : son contenu est vérifié à la lecture -->
        <input
            ref="champ"
            type="file"
            hidden
            accept=".json,application/json,text/plain,application/octet-stream"
            aria-label="Fichier d'une faluche"
            @change="lireFichier"
        />

        <v-dialog v-model="demande" max-width="400">
            <v-card title="Remplacer ta faluche ?">
                <v-card-text>
                    Celle que tu ouvres va prendre la place de celle qui est affichée. Pour la garder, annule et
                    enregistre-la d'abord.
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <v-btn color="on-surface" @click="demande = false">Annuler</v-btn>
                    <v-btn color="primary" @click="ouvrir">Remplacer</v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>
        <!-- La clé relance le délai quand un message en remplace un autre -->
        <v-snackbar :key="message" v-model="visible" color="surface-light" :timeout="8000">
            {{ message }}
            <template #actions>
                <v-btn variant="text" @click="visible = false">Fermer</v-btn>
            </template>
        </v-snackbar>
    </div>
</template>

<style scoped>
.fichier {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

/* Les trois boutons tiennent sur une ligne de téléphone */
@media (max-width: 599px) {
    .fichier :deep(.v-btn) {
        flex: 1 0 auto;
        min-height: 44px;
        padding-inline: 8px;
        letter-spacing: 0;
    }
}
</style>
