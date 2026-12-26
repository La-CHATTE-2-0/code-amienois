<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from "vue";
import { useDisplay } from "vuetify";
import FalucheComposee3D from "../../components/faluche3d/composer/FalucheComposee3D.vue";
import FichierFaluche from "../../components/faluche3d/composer/FichierFaluche.vue";
import FormulaireFaluche from "../../components/faluche3d/composer/FormulaireFaluche.vue";
import ListeCourses from "../../components/faluche3d/composer/ListeCourses.vue";
import LectureComposee from "../../components/faluche3d/composer/LectureComposee.vue";
import { composer } from "../../core/compositionFaluche";
import { exempleAuHasard } from "../../core/exempleFaluche";
import { type Reponses, reponsesVierges } from "../../core/reponsesFaluche";

/** Boutons neutres : l'or du site marque seulement ce qui est choisi. */
const defauts = {
    VBtn: { color: "on-surface" },
    VExpansionPanel: { elevation: 0 },
    VChip: { variant: "outlined" },
    VChipGroup: { variant: "outlined" },
};

const reponses = ref<Reponses>(reponsesVierges());
const composition = computed(() => composer(reponses.value));
const choisie = ref("");
const onglet = ref<"formulaire" | "lecture" | "courses">("formulaire");
const faluche = useTemplateRef("faluche");

/** Réponses d'avant l'exemple ou la remise à zéro, pour pouvoir y revenir. */
const precedentes = ref<Reponses | null>(null);
function remplacer(nouvelles: Reponses, garder: Reponses | null) {
    precedentes.value = garder;
    reponses.value = nouvelles;
    choisie.value = "";
    faluche.value?.voirEntiere();
}

const exemple = shallowRef<Reponses>();
function montrerExemple() {
    exemple.value = exempleAuHasard(reponses.value.filiere);
    remplacer(structuredClone(exemple.value), reponses.value);
}

// Sur téléphone, toucher la faluche ne fait pas quitter le formulaire
const { mdAndUp } = useDisplay();
const pieceTouchee = computed({
    get: () => choisie.value,
    set: (cle) => {
        choisie.value = cle;
        if (cle && mdAndUp.value) onglet.value = "lecture";
    },
});
</script>

<template>
    <!-- Le conteneur reste à la racine : la transition entre les pages a besoin d'un seul élément -->
    <v-container class="page-composer">
        <v-defaults-provider :defaults="defauts">
            <div class="composer">
                <FichierFaluche
                    class="composer__fichier"
                    :reponses="reponses"
                    :exemple="exemple"
                    :photographier="(largeur, hauteur) => faluche?.photographier(largeur, hauteur)"
                    @ouvrir="(lues) => remplacer(lues, reponses)"
                />
                <div class="composer__scene d-print-none">
                    <FalucheComposee3D ref="faluche" v-model:choisie="pieceTouchee" :composition="composition" />
                </div>
                <div class="composer__textes">
                    <v-tabs v-model="onglet" grow color="secondary" class="mb-4 d-print-none">
                        <v-tab value="formulaire">Formulaire</v-tab>
                        <v-tab value="lecture">Lecture</v-tab>
                        <v-tab value="courses">Courses</v-tab>
                    </v-tabs>
                    <v-window v-model="onglet" :touch="false">
                        <v-window-item value="formulaire" class="pt-2">
                            <FormulaireFaluche v-model="reponses" />
                            <div class="composer__actions">
                                <v-btn variant="outlined" @click="remplacer(reponsesVierges(), reponses)"
                                    >Tout réinitialiser</v-btn
                                >
                                <v-btn variant="outlined" @click="montrerExemple">Exemple aléatoire</v-btn>
                                <v-btn v-if="precedentes" variant="text" @click="remplacer(precedentes, null)"
                                    >Annuler</v-btn
                                >
                            </div>
                        </v-window-item>
                        <v-window-item value="lecture" eager>
                            <LectureComposee
                                :lignes="composition.lignes"
                                :choisie="choisie"
                                @choisir="(cle) => faluche?.montrer(cle)"
                            />
                        </v-window-item>
                        <v-window-item value="courses">
                            <ListeCourses :composition="composition" />
                        </v-window-item>
                    </v-window>
                </div>
            </div>

            <p class="composer__credit">Merci à GreenPeace Sciences Amiens pour cette page</p>
        </v-defaults-provider>
    </v-container>
</template>

<style scoped>
/* Même filet que les cadres et les pastilles du site */
.page-composer :deep(.v-btn--variant-outlined) {
    border-color: rgba(var(--v-border-color), var(--v-border-opacity));
}

/* Le texte garde sa couleur : en or, il se lirait mal sur fond doré en thème clair */
.page-composer :deep(.est-choisi),
.page-composer :deep(.v-chip--selected) {
    border-color: rgb(var(--v-theme-secondary));
    background-image: linear-gradient(rgba(var(--v-theme-secondary), 0.18) 0 100%);
    font-weight: 700;
}

.composer {
    display: grid;
    grid-template: auto 1fr / minmax(0, 1fr) min(40%, 680px);
}

.composer__fichier {
    grid-column: 2;
}

/* Du bandeau au bas de l'écran, et du menu au formulaire : la faluche n'est pas coupée quand on zoome */
.composer__scene {
    grid-area: 1 / 1 / span 2;
    position: sticky;
    top: var(--v-layout-top, 64px);
    height: calc(100vh - var(--v-layout-top, 64px));
    height: calc(100dvh - var(--v-layout-top, 64px));
    margin-top: -16px;
}

@media (min-width: 960px) {
    .page-composer {
        padding-left: 0;
        /* Sur un très grand écran, le formulaire reste près de la faluche */
        padding-right: max(16px, (100% - 2000px) / 2);
    }
}

.composer__textes {
    padding-block: 16px;
}

.composer__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
}

.composer__credit {
    margin-top: 1.5rem;
    font-size: 0.8125rem;
    font-style: italic;
    text-align: right;
    color: rgba(var(--v-theme-on-background), var(--v-medium-emphasis-opacity));
}

@media (max-width: 959px) {
    .composer {
        display: block;
    }

    .composer__fichier {
        margin-bottom: 12px;
    }

    .composer__scene {
        z-index: 2;
        height: auto;
        margin-top: 0;
        margin-inline: -16px;
        background: rgb(var(--v-theme-background));
        border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    }
}

@media print {
    .composer {
        display: block;
    }
}
</style>
