<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from "vue";
import { ecrireFaluche, ErreurFichier, lireFaluche, nomFichier, TAILLE_MAX } from "../../core/fichierFaluche";
import { type Reponses, reponsesExemple, reponsesVierges } from "../../core/reponsesFaluche";

const props = defineProps<{ reponses: Reponses }>();
const emit = defineEmits<{ ouvrir: [reponses: Reponses] }>();

const champ = useTemplateRef("champ");
const message = ref("");
const visible = ref(false);
function dire(texte: string) {
    message.value = texte;
    visible.value = true;
}

function enregistrer() {
    const adresse = URL.createObjectURL(new Blob([ecrireFaluche(props.reponses)], { type: "application/json" }));
    const lien = Object.assign(document.createElement("a"), { href: adresse, download: nomFichier(props.reponses) });
    document.body.append(lien);
    lien.click();
    lien.remove();
    // Laisse au navigateur le temps de lire le fichier
    setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
    dire("Faluche enregistrée dans un fichier. Il contient tous tes choix : penses-y avant de l'envoyer à quelqu'un.");
}

/** Rien à perdre : faluche vierge, ou exemple. */
const intacte = computed(() =>
    [reponsesVierges(), reponsesExemple()].some((x) => ecrireFaluche(x) === ecrireFaluche(props.reponses)),
);

/** Faluche lue, en attente d'accord pour remplacer celle qui est affichée. */
const lue = shallowRef<ReturnType<typeof lireFaluche>>();
const demande = ref(false);

async function lire() {
    const fichier = champ.value?.files?.[0];
    if (!fichier) return;
    try {
        if (fichier.size > TAILLE_MAX) throw new ErreurFichier("Ce fichier est trop gros pour être une faluche.");
        lue.value = lireFaluche(await fichier.text());
        if (intacte.value) ouvrir();
        else demande.value = true;
    } catch (erreur) {
        dire(erreur instanceof ErreurFichier ? erreur.message : "Ce fichier n'a pas pu être lu.");
    } finally {
        // Le même fichier peut être choisi deux fois de suite
        if (champ.value) champ.value.value = "";
    }
}

function ouvrir() {
    demande.value = false;
    if (!lue.value) return;
    const { reponses, incomplet } = lue.value;
    emit("ouvrir", reponses);
    dire(incomplet ? "Faluche ouverte. Des choix inconnus ont été laissés de côté." : "Faluche ouverte.");
}
</script>

<template>
    <div class="fichier d-print-none">
        <v-btn variant="outlined" prepend-icon="mdi-folder-open-outline" @click="champ?.click()"
            >Ouvrir un fichier</v-btn
        >
        <v-btn variant="outlined" prepend-icon="mdi-download" @click="enregistrer">Enregistrer</v-btn>
        <!-- Reçu par messagerie, un fichier JSON perd parfois son type : son contenu est vérifié à la lecture -->
        <input
            ref="champ"
            type="file"
            hidden
            accept=".json,application/json,text/plain,application/octet-stream"
            aria-label="Fichier d'une faluche"
            @change="lire"
        />

        <v-dialog v-model="demande" max-width="400">
            <v-card title="Remplacer ta faluche ?">
                <v-card-text>
                    Celle du fichier va prendre la place de celle qui est affichée. Pour la garder, annule et
                    enregistre-la d'abord.
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <v-btn variant="text" @click="demande = false">Annuler</v-btn>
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
</style>
