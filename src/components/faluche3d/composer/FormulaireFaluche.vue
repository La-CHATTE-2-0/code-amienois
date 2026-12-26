<script setup lang="ts">
import { computed } from "vue";
import { ASSOS, ASSOS_MAX, ELUS, ROLES_ASSO } from "../../../core/associationsFaluche";
import { BACS, enchainer, peutEtreParfait, SURNOM_MAX } from "../../../core/circulaireFaluche";
import { aCiseauxDOffice, VILLES_PLUS } from "../../../core/compositionFaluche";
import { BOURREAUX, bourreauDe, CROIX, croixDe, GRELOTS, ORDRES, ROLES_ACTIFS } from "../../../core/croixFaluche";
import { FILIERES } from "../../../core/filieres";
import { GROUPES, INSIGNES } from "../../../core/insignesVelours";
import { associationVierge, type Reponses, villeVierge } from "../../../core/reponsesFaluche";
import { ATTACHES, FERMETURES } from "../../../core/secuFaluche";
import { VILLES } from "../../../core/villesFaluche";
import { chercher, choix, choixFilieres, choixNommes } from "./choix";
import EtudesFaluche from "./EtudesFaluche.vue";
import NombreInsigne from "./NombreInsigne.vue";
import ParcoursFaluche from "./ParcoursFaluche.vue";

const reponses = defineModel<Reponses>({ required: true });

const etudiant = computed(() => reponses.value.type !== "honoris");
const amienois = computed(() => aCiseauxDOffice(reponses.value));
const suites = computed(() => enchainer(reponses.value));
const principale = computed(() => suites.value.find((suite) => suite.principale));
const parfaitPossible = computed(() => peutEtreParfait(reponses.value));

const filieres = choixFilieres();
const bacs = choixNommes(BACS);
const roles = choix(ROLES_ASSO);
/** Premières villes des listes ; ensuite la Picardie, puis les autres. */
const EN_TETE = ["Amiens", "Saint-Quentin", "Beauvais", "Abbeville", "Compiègne"];
const rangVille = (nom: string) =>
    EN_TETE.includes(nom) ? EN_TETE.indexOf(nom) : EN_TETE.length + Number(VILLES[nom].province !== "Picardie");
const villes = Object.entries(VILLES)
    .map(([title, { province }]) => ({ title, value: title, props: { subtitle: province } }))
    .sort((a, b) => rangVille(a.title) - rangVille(b.title) || a.title.localeCompare(b.title, "fr"));
/** Chaque association ne se choisit qu'une fois. */
const associations = (rang: number) =>
    Object.entries(ASSOS)
        .filter(([nom]) => !reponses.value.assos.some((asso, i) => i !== rang && asso.nom === nom))
        .map(([nom, { filiere }]) => ({ title: nom, value: nom, props: { subtitle: filiere } }));

const croixProposees = computed(() => {
    const sienne = CROIX[croixDe(reponses.value.filiere)];
    return [
        ...choixNommes(CROIX, sienne ? `Ton groupe : ${sienne.nom}` : "À choisir"),
        { title: "Ta ville d'étude", value: "ville" },
    ];
});
const bourreaux = computed(() => {
    const sien = BOURREAUX[bourreauDe(reponses.value.filiere)];
    return choixNommes(BOURREAUX, sien ? `Ton groupe : ${sien.nom}` : "À choisir");
});

function cocherInsigne(cle: string, coche: boolean) {
    const { famille } = INSIGNES[cle];
    const autres = reponses.value.insignes.filter(
        (autre) => autre !== cle && !(coche && famille && INSIGNES[autre].famille === famille),
    );
    reponses.value.insignes = coche ? [...autres, cle] : autres;
    if (!coche) compterFois(cle, 1);
}
/** Un seul exemplaire ne s'écrit pas : le lien de partage reste court. */
function compterFois(cle: string, nombre: number) {
    const { [cle]: _, ...autres } = reponses.value.nombres;
    reponses.value.nombres = nombre > 1 ? { ...autres, [cle]: nombre } : autres;
}
const compter = (cles: string[]) => cles.filter((cle) => reponses.value.insignes.includes(cle)).length;

const champs = { density: "comfortable", variant: "outlined", hideDetails: true } as const;
const champAnnee = { inputmode: "numeric", maxlength: 4, placeholder: "17 ou 2017" } as const;
const defauts = {
    VSelect: champs,
    VAutocomplete: { ...champs, autoSelectFirst: true, customFilter: chercher, noDataText: "Aucun résultat" },
    VTextField: champs,
    VCheckbox: { density: "compact", hideDetails: true },
};
</script>

<template>
    <v-defaults-provider :defaults="defauts">
        <form autocomplete="off" @submit.prevent>
            <div class="formulaire__grille mb-4">
                <v-select
                    v-model="reponses.type"
                    :items="choix({ honoris: 'Honoris Causa' }, 'Étudiante')"
                    label="Faluche"
                />
                <v-select
                    v-if="!etudiant"
                    v-model="reponses.couleurVelours"
                    :items="choix({ amarante: 'Amarante', noir: 'Noir' })"
                    label="Velours"
                />
            </div>

            <v-expansion-panels multiple :model-value="['etudes']">
                <v-expansion-panel v-if="etudiant" value="etudes" title="Études">
                    <v-expansion-panel-text>
                        <div class="formulaire__grille mb-3">
                            <v-text-field
                                v-model="reponses.surnom"
                                label="Surnom"
                                :maxlength="SURNOM_MAX"
                                class="formulaire__large"
                            />
                            <v-text-field v-model="reponses.initiales" label="Tes initiales" maxlength="4" />
                            <v-select
                                v-model="reponses.bac"
                                :items="[{ title: 'Non affiché', value: '' }, ...bacs]"
                                label="Bac"
                            />
                            <template v-if="reponses.bac">
                                <v-text-field
                                    v-if="reponses.bac === 'autre'"
                                    v-model="reponses.bacInitiales"
                                    label="Initiales du bac"
                                    placeholder="STMG"
                                    maxlength="6"
                                />
                                <v-text-field v-model="reponses.bacAnnee" v-bind="champAnnee" label="Année du bac" />
                                <v-select
                                    v-model="reponses.bacPlus"
                                    :items="choix({ I: 'Bac international (I)', C: 'Capacitaire (C)' }, 'Aucune')"
                                    label="Particularité du bac"
                                />
                            </template>
                        </div>
                        <EtudesFaluche v-model="reponses" :suite="principale" libelle="Filière de baptême">
                            <v-checkbox
                                v-if="FILIERES[reponses.filiere].concours"
                                v-model="reponses.concours"
                                label="Entrée par la PACES ou le PASS"
                                class="formulaire__large"
                            />
                        </EtudesFaluche>
                        <template v-if="reponses.filiere">
                            <v-divider class="my-4" />
                            <p class="mb-3">Autre filière suivie avant le baptême ou en même temps</p>
                            <ParcoursFaluche v-model="reponses.parcours" :suites="suites" />
                        </template>
                        <v-checkbox
                            v-if="reponses.filiere"
                            :model-value="reponses.parfait && parfaitPossible"
                            :disabled="!parfaitPossible"
                            :label="
                                parfaitPossible
                                    ? 'Cursus parfait (abeille)'
                                    : 'Cursus parfait (abeille) : impossible, une année a été refaite ou passée au rattrapage'
                            "
                            class="mt-3"
                            @update:model-value="(coche) => (reponses.parfait = !!coche)"
                        />
                    </v-expansion-panel-text>
                </v-expansion-panel>

                <v-expansion-panel v-if="etudiant && reponses.filiere" title="Autres études">
                    <v-expansion-panel-text>
                        <p class="mb-3">
                            Filières suivies après celle du baptême : réorientation ou reprise d'études. La filière de
                            baptême reste au milieu du front.
                        </p>
                        <ParcoursFaluche v-model="reponses.parcours" :suites="suites" apres />
                    </v-expansion-panel-text>
                </v-expansion-panel>

                <v-expansion-panel title="Villes et associations">
                    <v-expansion-panel-text>
                        <div class="formulaire__grille">
                            <v-autocomplete
                                :model-value="reponses.villeNaissance || null"
                                :items="villes"
                                label="Ville de naissance"
                                clearable
                                @update:model-value="(ville) => (reponses.villeNaissance = ville ?? '')"
                            />
                            <v-autocomplete
                                :model-value="reponses.villeEtude || null"
                                :items="villes"
                                label="Ville d'étude"
                                clearable
                                @update:model-value="(ville) => (reponses.villeEtude = ville ?? '')"
                            />
                        </div>
                        <template v-if="etudiant && reponses.villeEtude">
                            <div
                                v-for="(ville, i) in reponses.villes"
                                :key="i"
                                class="formulaire__bloc formulaire__grille mt-3"
                            >
                                <v-autocomplete
                                    :model-value="ville.nom || null"
                                    :items="villes"
                                    label="Autre ville d'étude"
                                    class="formulaire__large"
                                    @update:model-value="(nom) => (ville.nom = nom ?? '')"
                                />
                                <v-select
                                    v-model="ville.quand"
                                    :items="choix({ avant: 'Avant la principale', apres: 'Après la principale' })"
                                    label="Moment"
                                />
                                <v-text-field v-model="ville.annee" v-bind="champAnnee" label="Année du changement" />
                                <v-btn variant="text" @click="reponses.villes.splice(i, 1)">Retirer cette ville</v-btn>
                            </div>
                            <v-btn
                                v-if="reponses.villes.length < VILLES_PLUS"
                                variant="outlined"
                                prepend-icon="mdi-plus"
                                class="mt-3"
                                @click="reponses.villes.push(villeVierge())"
                            >
                                Ajouter une ville d'étude
                            </v-btn>
                        </template>

                        <v-divider class="my-4" />
                        <div v-for="(asso, i) in reponses.assos" :key="i" class="formulaire__bloc formulaire__grille">
                            <v-autocomplete
                                :model-value="asso.nom || null"
                                :items="associations(i)"
                                :label="i ? `Association ${i + 1}` : 'Association'"
                                class="formulaire__large"
                                @update:model-value="(nom) => (asso.nom = nom ?? '')"
                            />
                            <template v-if="asso.nom">
                                <v-select
                                    :model-value="asso.role || null"
                                    :items="roles"
                                    :label="asso.role ? 'Rôle' : 'Choisis ton rôle'"
                                    class="formulaire__large"
                                    @update:model-value="(role) => (asso.role = role ?? '')"
                                />
                                <v-text-field v-model="asso.de" v-bind="champAnnee" label="Première année" />
                                <v-text-field v-model="asso.a" v-bind="champAnnee" label="Dernière année" />
                            </template>
                            <v-btn variant="text" @click="reponses.assos.splice(i, 1)">Retirer cette association</v-btn>
                        </div>
                        <v-btn
                            v-if="reponses.assos.length < ASSOS_MAX"
                            variant="outlined"
                            prepend-icon="mdi-plus"
                            @click="reponses.assos.push(associationVierge())"
                        >
                            Ajouter une association
                        </v-btn>

                        <template v-if="etudiant">
                            <v-divider class="my-4" />
                            <p>Ruban d'élu étudiant</p>
                            <v-checkbox
                                v-for="(mandat, cle) in ELUS"
                                :key="cle"
                                v-model="reponses.elus"
                                :value="cle"
                                :label="`${mandat.nom} : ${mandat.insigne.toLowerCase()}`"
                            />
                            <v-text-field
                                v-model="reponses.eluInitiales"
                                label="Autre conseil, initiales"
                                placeholder="CNESER"
                                maxlength="6"
                                class="mt-2"
                            />
                        </template>
                        <v-divider class="my-4" />
                        <v-text-field
                            v-model="reponses.devise"
                            label="Devise"
                            placeholder="Dura lex sed lex"
                            maxlength="48"
                        />
                    </v-expansion-panel-text>
                </v-expansion-panel>

                <template v-if="etudiant">
                    <v-expansion-panel title="Croix, bourreau et évêque">
                        <v-expansion-panel-text>
                            <p class="mb-3">
                                Un seul rôle actif à la fois, porté à gauche. Les rôles à la retraite restent, à droite.
                            </p>
                            <div class="formulaire__grille">
                                <v-select
                                    v-model="reponses.role"
                                    :items="choix(ROLES_ACTIFS, 'Aucun')"
                                    label="Rôle actif"
                                />
                                <v-select
                                    v-if="reponses.role === 'gm' || reponses.role === 'gc'"
                                    v-model="reponses.croixRuban"
                                    :items="croixProposees"
                                    label="Croix de"
                                />
                                <v-select
                                    v-if="reponses.role === 'bourreau'"
                                    v-model="reponses.bourreau"
                                    :items="bourreaux"
                                    label="Ruban de bourreau"
                                />
                                <v-divider class="formulaire__large" />
                                <v-select
                                    v-model="reponses.retraite"
                                    :items="choix({ gm: 'Ancien GM', gc: 'Ancien GC' }, 'Aucune')"
                                    label="Croix à la retraite"
                                />
                                <v-select
                                    v-if="reponses.retraite"
                                    v-model="reponses.retraiteRuban"
                                    :items="croixProposees"
                                    label="Ancienne croix de"
                                />
                                <v-checkbox
                                    v-if="reponses.retraite === 'gm'"
                                    v-model="reponses.retraiteGC"
                                    label="A été GC avant d'être GM"
                                    class="formulaire__large"
                                />
                                <v-select
                                    v-model="reponses.bourreauRetraite"
                                    :items="choixNommes(BOURREAUX, 'Non')"
                                    label="Bourreau à la retraite"
                                />
                                <v-checkbox v-model="reponses.evequeRetraite" label="Évêque à la retraite" />
                            </div>
                        </v-expansion-panel-text>
                    </v-expansion-panel>

                    <v-expansion-panel title="Vie falucharde">
                        <v-expansion-panel-text>
                            <div class="formulaire__grille">
                                <v-select
                                    v-model="reponses.anatomie"
                                    :items="
                                        choix(
                                            { oppose: 'Sexe opposé', meme: 'Même sexe', deux: 'Les deux' },
                                            'Non affichée',
                                        )
                                    "
                                    label="Attirance"
                                />
                                <v-select
                                    v-model="reponses.couple"
                                    :items="choix({ celibataire: 'Célibataire', couple: 'En couple' }, 'Non affichée')"
                                    label="Situation"
                                />
                                <v-select
                                    v-model="reponses.integre"
                                    :items="choix({ oui: 'Intégré(e)', non: 'Pas intégré(e)' }, 'Non affichée')"
                                    label="Intégration"
                                />
                                <v-checkbox v-model="reponses.integrateur" label="Intégrateur" />
                                <v-checkbox
                                    v-if="!amienois"
                                    v-model="reponses.cousue"
                                    label="A cousu ses rubans"
                                    class="formulaire__large"
                                />
                                <template v-if="reponses.cousue || amienois">
                                    <v-text-field
                                        v-model="reponses.cousueAnnee"
                                        v-bind="champAnnee"
                                        :label="amienois ? 'Année de baptême et de couture' : 'En quelle année'"
                                    />
                                    <v-text-field
                                        v-model="reponses.cousueNombre"
                                        type="number"
                                        min="1"
                                        max="9"
                                        label="Faluches cousues"
                                    />
                                    <v-checkbox
                                        v-model="reponses.cousueBizut"
                                        label="Cousue en tant que bizut"
                                        class="formulaire__large"
                                    />
                                </template>
                                <v-checkbox
                                    v-model="reponses.guerre"
                                    label="Prise de guerre"
                                    @update:model-value="compterFois('hache', 1)"
                                />
                                <NombreInsigne
                                    v-if="reponses.guerre"
                                    nom="Prises de guerre"
                                    :model-value="reponses.nombres.hache"
                                    @update:model-value="(nombre) => compterFois('hache', nombre)"
                                />
                            </div>
                        </v-expansion-panel-text>
                    </v-expansion-panel>
                </template>

                <v-expansion-panel title="Insignes du velours">
                    <v-expansion-panel-text>
                        <p class="mb-3">
                            Ceux de l'article 8. Ils se rangent tout seuls sur la partie officielle, à droite vers
                            l'avant.
                        </p>
                        <v-expansion-panels variant="accordion">
                            <v-expansion-panel v-for="{ titre, precision, insignes } in GROUPES" :key="titre">
                                <v-expansion-panel-title>
                                    {{ titre }}
                                    <v-chip
                                        v-if="compter(Object.keys(insignes))"
                                        size="small"
                                        color="secondary"
                                        class="ml-2"
                                    >
                                        {{ compter(Object.keys(insignes)) }}
                                    </v-chip>
                                </v-expansion-panel-title>
                                <v-expansion-panel-text>
                                    <p v-if="precision">{{ precision }}</p>
                                    <template v-for="(insigne, cle) in insignes" :key="cle">
                                        <v-checkbox
                                            :model-value="reponses.insignes.includes(cle)"
                                            @update:model-value="(coche) => cocherInsigne(cle, !!coche)"
                                        >
                                            <template #label>
                                                <span
                                                    ><strong>{{ insigne.nom }}</strong> : {{ insigne.sens }}</span
                                                >
                                            </template>
                                        </v-checkbox>
                                        <NombreInsigne
                                            v-if="insigne.pluriel && reponses.insignes.includes(cle)"
                                            :nom="insigne.nom"
                                            :model-value="reponses.nombres[cle]"
                                            @update:model-value="(nombre) => compterFois(cle, nombre)"
                                        />
                                    </template>
                                </v-expansion-panel-text>
                            </v-expansion-panel>
                        </v-expansion-panels>
                    </v-expansion-panel-text>
                </v-expansion-panel>

                <v-expansion-panel title="Ordres">
                    <v-expansion-panel-text>
                        <div v-if="etudiant" class="formulaire__grille mb-2">
                            <v-select
                                v-model="reponses.grelot"
                                :items="choix(GRELOTS, 'Non')"
                                label="Ordre du Grelot"
                            />
                            <v-autocomplete
                                v-if="reponses.grelot"
                                :model-value="reponses.grelotFiliere || null"
                                :items="filieres"
                                :label="
                                    reponses.grelot === 'grand'
                                        ? 'Autre couleur, d\'une filière'
                                        : 'Filière du Grand Grelotteur'
                                "
                                @update:model-value="(cle) => (reponses.grelotFiliere = cle ?? '')"
                            />
                        </div>
                        <v-checkbox v-for="(ordre, cle) in ORDRES" :key="cle" v-model="reponses.ordres" :value="cle">
                            <template #label>
                                <span
                                    ><strong>{{ ordre.nom }}</strong> : {{ ordre.sens }}</span
                                >
                            </template>
                        </v-checkbox>
                    </v-expansion-panel-text>
                </v-expansion-panel>

                <v-expansion-panel title="Sécu">
                    <v-expansion-panel-text>
                        <div class="formulaire__grille">
                            <v-select
                                v-model="reponses.secu"
                                :items="choixNommes(ATTACHES, 'Aucune')"
                                label="Attache"
                            />
                            <v-select
                                v-if="reponses.secu"
                                v-model="reponses.secuFermeture"
                                :items="choixNommes(FERMETURES)"
                                label="Fermeture"
                            />
                        </div>
                    </v-expansion-panel-text>
                </v-expansion-panel>
            </v-expansion-panels>
        </form>
    </v-defaults-provider>
</template>

<style scoped>
:deep(.v-expansion-panel-title) {
    font-size: 1rem;
    font-weight: 600;
}

.formulaire__grille {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    gap: 12px;
    align-items: center;
}

.formulaire__large {
    grid-column: 1 / -1;
}

:deep(.formulaire__bloc) {
    margin-bottom: 16px;
    padding: 12px;
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 12px;
}
</style>
