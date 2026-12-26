<script setup lang="ts">
import { type AutresEtudes, autresEtudesVierges } from "../../../core/reponsesFaluche";
import type { SuiteEtudes } from "../../../core/circulaireFaluche";
import { choix } from "./choix";
import EtudesFaluche from "./EtudesFaluche.vue";

/** Toutes les autres filières : seules celles suivies après le baptême, ou seules les autres, sont montrées. */
const parcours = defineModel<AutresEtudes[]>({ required: true });
const props = defineProps<{ suites: SuiteEtudes[]; apres?: boolean }>();

const suiteDe = (rang: number) => props.suites.find(({ id }) => id === `p${rang + 1}_`);
const montree = ({ quand }: AutresEtudes) => (quand === "apres") === props.apres;
const ajouter = () => parcours.value.push({ ...autresEtudesVierges(), quand: props.apres ? "apres" : "avant" });
</script>

<template>
    <div>
        <template v-for="(etudes, i) in parcours" :key="i">
            <div v-if="montree(etudes)" class="formulaire__bloc">
                <EtudesFaluche v-model="parcours[i]" :suite="suiteDe(i)" libelle="Filière">
                    <v-select
                        v-if="!apres"
                        v-model="etudes.quand"
                        :items="choix({ avant: 'Avant le baptême', double: 'En même temps' })"
                        label="Moment"
                    />
                </EtudesFaluche>
                <v-btn variant="text" class="mt-2" @click="parcours.splice(i, 1)">Retirer cette filière</v-btn>
            </div>
        </template>
        <v-btn variant="outlined" prepend-icon="mdi-plus" @click="ajouter">Ajouter une filière</v-btn>
    </div>
</template>
