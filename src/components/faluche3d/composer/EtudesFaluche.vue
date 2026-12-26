<script setup lang="ts">
import { computed, ref } from "vue";
import { estPrive, FOIS_MAX, niveauAtteint, ordinal, type SuiteEtudes } from "../../../core/circulaireFaluche";
import { ANNEES_MAX, SUITE_MAX, sigleAnnee } from "../../../core/cursus";
import { DRAPEAUX } from "../../../core/drapeaux";
import { estEnLettres, FILIERES, RATTACHEMENTS, SPECIALITES } from "../../../core/filieres";
import type { AutresEtudes, Etudes, SignesAnnee } from "../../../core/reponsesFaluche";
import { choixFilieres } from "./choix";

/** Études dans une filière : celles du baptême, ou d'autres. */
const etudes = defineModel<Etudes | AutresEtudes>({ required: true });
const props = defineProps<{
    /** Place de ces études dans le parcours, si la filière est choisie. */
    suite?: SuiteEtudes;
    libelle: string;
}>();

const filiere = computed(() => FILIERES[etudes.value.filiere]);
const enDouble = computed(() => "quand" in etudes.value && etudes.value.quand === "double");
const debut = computed(() => props.suite?.debut ?? 1);
const derniere = computed(() => (etudes.value.annee ? Math.max(debut.value, etudes.value.annee) : 0));

const filieres = choixFilieres();
const specialites = [
    { title: "Non affichée", value: "" },
    ...Object.entries(SPECIALITES).map(([value, nom]) => ({ title: `${nom} (${value})`, value })),
    { title: "Autre (initiales)", value: "autre" },
];
const rattachements = choixFilieres(RATTACHEMENTS);

const entrees = computed(() =>
    filiere.value.cycles.map(({ nom }, value) => ({ title: value ? nom : `${nom} (début)`, value })),
);
const nomAnnee = (annee: number) => {
    const sigle = sigleAnnee(filiere.value, annee);
    return `${ordinal(annee)} année${sigle && ` (${sigle})`}`;
};
const annees = computed(() => {
    const choix = Array.from({ length: ANNEES_MAX - debut.value + 1 }, (_, i) => debut.value + i);
    const habituelles = choix.filter((annee) => annee <= Math.max(debut.value, filiere.value.duree));
    const enPlus = choix.slice(habituelles.length);
    const item = (value: number) => ({ title: nomAnnee(value), value });
    return [
        ...habituelles.map(item),
        { type: "subheader", title: "Au-delà de la durée habituelle" },
        ...enPlus.map(item),
    ];
});
/** Années déjà débutées. */
const faites = computed(() =>
    Array.from({ length: Math.max(0, derniere.value - debut.value + 1) }, (_, i) => debut.value + i),
);
/** Années déjà débutées, ou validées par une équivalence. */
const validees = computed(() => {
    const annees: number[] = [];
    let fin = derniere.value;
    for (let annee = debut.value; annee <= fin; annee++) {
        annees.push(annee);
        fin = Math.max(fin, niveauAtteint(annee, etudes.value.signes[annee] ?? {}));
    }
    return annees;
});

function changerFiliere(cle: string) {
    const { duree } = FILIERES[cle];
    Object.assign(etudes.value, { filiere: cle, entree: 0, annee: Math.min(etudes.value.annee, duree) });
}

const fois = (annee: number) => etudes.value.fois[annee] ?? 1;
const refaire = (annee: number) => (etudes.value.fois[annee] = (fois(annee) % FOIS_MAX) + 1);

const prive = (annee: number) => estPrive(etudes.value, debut.value, annee);
/** Passe du public au privé, ou l'inverse, à partir de cette année. */
function changerEtablissement(annee: number) {
    const choix = !prive(annee);
    if (annee === debut.value) {
        etudes.value.prive = choix;
        return;
    }
    const { prive: _, ...notes } = etudes.value.signes[annee] ?? {};
    etudes.value.signes[annee] = choix === prive(annee - 1) ? notes : { ...notes, prive: choix };
}

const SIGNES: {
    cle: Exclude<keyof SignesAnnee, "etranger" | "sabbatique" | "equivalences" | "niveau" | "prive">;
    nom: string;
}[] = [
    { cle: "major", nom: "Major de promotion" },
    { cle: "rattrapage", nom: "Obtenue aux rattrapages" },
    { cle: "alternance", nom: "En alternance" },
    { cle: "equivalence", nom: "Validée par équivalence" },
    { cle: "perte", nom: "Faluche perdue ou volée" },
    { cle: "quille", nom: "Service militaire ou civique" },
];
const pays = [{ title: "Non", value: "" }, ...Object.keys(DRAPEAUX).map((nom) => ({ title: nom, value: nom }))];
const anneeVoulue = ref(0);
/** Année dont on choisit les signes. */
const anneeSignes = computed({
    get: () => (validees.value.includes(anneeVoulue.value) ? anneeVoulue.value : derniere.value),
    set: (annee) => (anneeVoulue.value = annee),
});
const signes = computed(() => etudes.value.signes[anneeSignes.value] ?? {});
const noter = (signe: SignesAnnee) => (etudes.value.signes[anneeSignes.value] = { ...signes.value, ...signe });
const suites = (aucune: string) =>
    Array.from({ length: SUITE_MAX + 1 }, (_, value) => ({
        title: value ? `${value} an${value > 1 ? "s" : ""}` : aucune,
        value,
    }));
/** Une équivalence de trois ans après une L1 ratée valide la licence : on propose la fin d'un cycle. */
function noterEquivalence(equivalences: number) {
    const finCycle = (annee: number) => filiere.value.cycles.some(({ a }) => a === annee);
    const suivie = anneeSignes.value + equivalences;
    const depuisLeDebut = debut.value + equivalences - 1;
    const refaite = !finCycle(suivie) && finCycle(depuisLeDebut) && depuisLeDebut >= anneeSignes.value;
    noter({ equivalences, niveau: refaite ? depuisLeDebut : suivie });
}
const niveaux = computed(() =>
    Array.from({ length: (signes.value.equivalences ?? 0) + 1 }, (_, i) => anneeSignes.value + i)
        .filter((value) => value <= ANNEES_MAX)
        .map((value) => ({ title: nomAnnee(value), value })),
);
const anneesSignes = computed(() =>
    validees.value.map((value) => {
        const { niveau: _, prive: __, ...notes } = etudes.value.signes[value] ?? {};
        const nombre = Object.values(notes).filter(Boolean).length;
        const suite = nombre ? `, ${nombre} signe${nombre > 1 ? "s" : ""}` : "";
        return { title: nomAnnee(value) + suite, value };
    }),
);
</script>

<template>
    <div class="etudes">
        <v-autocomplete
            :model-value="etudes.filiere || null"
            :items="filieres"
            :label="libelle"
            class="etudes__large"
            @update:model-value="(cle) => cle && changerFiliere(cle)"
        />
        <template v-if="filiere">
            <v-select
                v-if="filiere.rattache"
                v-model="etudes.rattachement"
                :items="rattachements"
                label="Discipline ou UFR de rattachement"
                class="etudes__large"
            />
            <v-text-field
                v-if="filiere.regiment"
                v-model="etudes.regiment"
                label="Initiales du régiment"
                maxlength="5"
                class="etudes__large"
            />
            <v-checkbox
                v-if="estEnLettres(filiere) && !enDouble"
                v-model="etudes.lettres"
                true-value="petites"
                false-value=""
                label="Petites lettres, pour gagner de la place"
                class="etudes__large"
            />
            <template v-if="filiere.specialite">
                <v-select v-model="etudes.specialite" :items="specialites" label="Spécialité" class="etudes__large" />
                <v-text-field
                    v-if="etudes.specialite === 'autre'"
                    v-model="etudes.specialiteInitiales"
                    label="Initiales de la spécialité"
                    maxlength="5"
                    class="etudes__large"
                />
            </template>
            <slot />
            <v-select
                v-if="!filiere.sante && entrees.length > 1"
                v-model="etudes.entree"
                :items="entrees"
                label="Entrée en"
            />
            <v-select
                :model-value="derniere || null"
                :items="annees"
                label="Dernière année débutée"
                @update:model-value="(annee) => (etudes.annee = annee ?? 0)"
            />
            <template v-if="derniere">
                <div class="etudes__large" role="group" aria-label="Années refaites">
                    <p class="mb-1">Années refaites : appuie pour passer à 2, 3 ou 4 fois</p>
                    <v-chip
                        v-for="annee in faites"
                        :key="annee"
                        class="mr-2 mb-2"
                        :class="{ 'est-choisi': fois(annee) > 1 }"
                        :aria-label="`${ordinal(annee)} année, faite ${fois(annee)} fois`"
                        @click="refaire(annee)"
                    >
                        {{ ordinal(annee) }}<template v-if="fois(annee) > 1"> ×{{ fois(annee) }}</template>
                    </v-chip>
                </div>
                <div v-if="etudes.filiere !== 'prepaSante'" class="etudes__large">
                    <p>Diplômes obtenus à la fin de ces années</p>
                    <v-chip-group v-model="etudes.diplomes" multiple filter column aria-label="Diplômes obtenus">
                        <v-chip v-for="annee in validees" :key="annee" :value="annee">
                            {{ ordinal(annee)
                            }}<template v-if="filiere.diplomes[annee]"> : {{ filiere.diplomes[annee] }}</template>
                        </v-chip>
                    </v-chip-group>
                </div>
                <div v-if="!enDouble" class="etudes__large" role="group" aria-label="Établissement public ou privé">
                    <p class="mb-1">Établissement : appuie sur une année pour passer du public au privé</p>
                    <v-chip
                        v-for="annee in faites"
                        :key="annee"
                        class="mr-2 mb-2"
                        :class="{ 'est-choisi': prive(annee) }"
                        @click="changerEtablissement(annee)"
                    >
                        {{ ordinal(annee) }} : {{ prive(annee) ? "privé" : "public" }}
                    </v-chip>
                </div>
                <v-expansion-panels class="etudes__large" variant="accordion">
                    <v-expansion-panel title="Équivalence, année sabbatique, autres signes">
                        <v-expansion-panel-text>
                            <div class="etudes">
                                <v-select
                                    v-model="anneeSignes"
                                    :items="anneesSignes"
                                    label="Signes de l'année"
                                    class="etudes__large"
                                />
                                <v-select
                                    :model-value="signes.sabbatique ?? 0"
                                    :items="suites('Aucune')"
                                    label="Années sabbatiques ensuite"
                                    @update:model-value="(sabbatique) => noter({ sabbatique })"
                                />
                                <v-select
                                    :model-value="signes.equivalences ?? 0"
                                    :items="suites('Aucune')"
                                    label="Équivalence obtenue ensuite"
                                    @update:model-value="noterEquivalence"
                                />
                                <v-select
                                    v-if="signes.equivalences"
                                    :model-value="niveauAtteint(anneeSignes, signes)"
                                    :items="niveaux"
                                    label="Dernière année validée par cette équivalence"
                                    class="etudes__large"
                                    @update:model-value="(niveau) => noter({ niveau })"
                                />
                                <v-checkbox
                                    v-for="{ cle, nom } in anneeSignes > derniere ? [] : SIGNES"
                                    :key="cle"
                                    :model-value="!!signes[cle]"
                                    :label="nom"
                                    @update:model-value="(coche) => noter({ [cle]: !!coche })"
                                />
                                <v-select
                                    v-if="anneeSignes <= derniere"
                                    :model-value="signes.etranger ?? ''"
                                    :items="pays"
                                    label="Année à l'étranger"
                                    @update:model-value="(etranger) => noter({ etranger })"
                                />
                                <div v-if="!filiere.sante && !enDouble" class="etudes__large">
                                    <p>Concours de santé tenté pendant (LAS)</p>
                                    <v-chip-group
                                        v-model="etudes.las"
                                        multiple
                                        filter
                                        column
                                        aria-label="Années de LAS"
                                    >
                                        <v-chip v-for="annee in faites" :key="annee" :value="annee">{{
                                            ordinal(annee)
                                        }}</v-chip>
                                    </v-chip-group>
                                </div>
                                <v-select
                                    v-model="etudes.fin"
                                    :items="[
                                        { title: 'Rien à signaler', value: '' },
                                        { title: 'Fin de cycle, sans diplôme', value: 'cycle' },
                                        { title: 'Abandon ou échec', value: 'abandon' },
                                    ]"
                                    label="Fin de ces études"
                                    class="etudes__large"
                                />
                                <v-checkbox v-model="etudes.agregation" label="Agrégation" />
                                <v-checkbox v-model="etudes.capes" label="CAPES" />
                            </div>
                        </v-expansion-panel-text>
                    </v-expansion-panel>
                </v-expansion-panels>
            </template>
        </template>
    </div>
</template>

<style scoped>
.etudes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    gap: 12px;
    align-items: center;
}

.etudes__large {
    grid-column: 1 / -1;
}
</style>
