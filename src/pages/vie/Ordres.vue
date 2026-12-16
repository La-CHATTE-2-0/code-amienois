<script setup lang="ts">
const ordres = [
    { id: "grelot", nom: "Grelot" },
    { id: "buffalos", nom: "Buffalos" },
    { id: "odt", nom: "Tocards (ODT)" },
    { id: "bisounours", nom: "Bisounours" },
    { id: "charlottes", nom: "Charlottes" },
];

function allerA(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}
</script>

<template>
    <v-container>
        <article data-fal-article class="ordres">
            <nav class="ordres-sommaire d-print-none" aria-label="Ordres présentés">
                <v-chip
                    v-for="ordre in ordres"
                    :key="ordre.id"
                    :href="`#${ordre.id}`"
                    variant="outlined"
                    @click.prevent="allerA(ordre.id)"
                >
                    {{ ordre.nom }}
                </v-chip>
            </nav>

            <section id="grelot" class="ordre">
                <img
                    class="ordre-grelot"
                    src="/images/ordres/grelot-chevalier.webp"
                    alt="Grelot doré de Chevalier, suspendu à deux cordelettes, une violette et une dorée, enroulées l’une dans l’autre"
                    width="627"
                    height="1200"
                />

                <h2>L’ordre du Grelot</h2>
                <p class="ordre-serment">
                    Les Chevaliers ont juré de ne plus jamais boire d’eau lors
                    des soirées ou des week-ends estudiantins.
                </p>

                <h3>Le Chevalier du Grelot</h3>
                <p>
                    À l’occipital de sa faluche, le Chevalier suspend deux
                    cordelettes d’environ 30&nbsp;cm, enroulées l’une dans l’autre.
                    La première est à la couleur de sa filière d’étude, la
                    seconde à celle de la filière du Grand Grelotteur. Au bout
                    tinte un grelot doré, de 1,5 à 2&nbsp;cm de diamètre.
                </p>

                <h3>Le Grand Grelotteur</h3>
                <p>
                    Il n’y en a qu’un par ville, et lui seul peut baptiser à
                    l’ordre du Grelot. Ses cordelettes, longues elles aussi
                    d’environ 30&nbsp;cm, sont au nombre de trois et tressées : une
                    blanche, et deux aux mêmes couleurs que celles du Chevalier.
                    Elles portent deux grelots dorés et un grelot argenté.
                </p>

                <h3>La répudiation</h3>
                <p>
                    Tout Chevalier surpris en train de boire un liquide non
                    alcoolisé est immédiatement répudié de l’ordre. La sanction :
                    on rompt les cordelettes qui portent son grelot.
                </p>
            </section>

            <section id="buffalos" class="ordre ordre--colonnes">
                <img
                    class="ordre-image ordre-image--sou"
                    src="/images/ordres/buffalo.webp"
                    alt="Sou cuivré orné d’une tête de vache dorée, insigne des Buffalos"
                    width="500"
                    height="500"
                    loading="lazy"
                />
                <div>
                    <h2>L’ordre des Buffalos</h2>
                    <p class="ordre-serment">
                        Les Buffalos ont promis de toujours boire de leur
                        mauvaise main.
                    </p>
                    <p>
                        Celui qui se trompe de main finit cul sec ce qu’il avait
                        commencé, puis implore à genoux le pardon de Rabelais et
                        de Bacchus.
                    </p>
                    <p>
                        Les Buffalos se distinguent par un sou troué orné d’une
                        tête de vache. À Amiens, ils portent aussi trois
                        cordelettes tressées, vert bouteille, orge et argent, au
                        bout desquelles est fixée une mignonnette de l’alcool de
                        leur intronisation.
                    </p>
                </div>
            </section>

            <section id="odt" class="ordre ordre--colonnes">
                <img
                    class="ordre-image ordre-image--ruban"
                    src="/images/ordres/odt.webp"
                    alt="Ruban tartan rouge à carreaux écossais, brodé des lettres dorées ODT"
                    width="500"
                    height="100"
                    loading="lazy"
                />
                <div>
                    <h2>L’ordre des Tocards</h2>
                    <p class="ordre-serment">
                        L’ODT porte bien son nom : il rassemble ceux qui
                        assument d’être de véritables tocards.
                    </p>
                    <p>
                        On y croise les adeptes de l’absurde et les habitués des
                        boulettes dans la vie quotidienne. Tout faluchard qui
                        veut y entrer raconte des anecdotes prouvant qu’il en est
                        digne.
                    </p>
                    <p>
                        Les membres se reconnaissent à leur ruban tartan, à
                        carreaux écossais, qui porte les lettres
                        «&nbsp;ODT&nbsp;».
                    </p>
                </div>
            </section>

            <section id="bisounours" class="ordre ordre--colonnes">
                <img
                    class="ordre-image ordre-image--ruban"
                    src="/images/ordres/bisounours.webp"
                    alt="Nounours doré posé sur un ruban arc-en-ciel"
                    width="1120"
                    height="340"
                    loading="lazy"
                />
                <div>
                    <h2>L’ordre des Bisounours</h2>
                    <p class="ordre-serment">
                        Les amoureux des câlins, incapables d’en refuser un seul.
                    </p>
                    <p>
                        C’est l’ordre de la tendresse et de l’amour, à en vomir.
                        Pas besoin d’en dire plus sur les conditions pour en
                        faire partie. On reconnaît ses membres à leur nounours,
                        porté sur un ruban arc-en-ciel.
                    </p>
                </div>
            </section>

            <section id="charlottes" class="ordre ordre--colonnes">
                <img
                    class="ordre-image"
                    src="/images/ordres/charlottes.webp"
                    alt="Nœud de satin noir"
                    width="800"
                    height="548"
                    loading="lazy"
                />
                <div>
                    <h2>Les Charlottes</h2>
                    <p class="ordre-serment">
                        Des faluchardes qui portent un nœud noir pour marquer
                        leur refus du potager.
                    </p>
                </div>
            </section>
        </article>
    </v-container>
</template>

<style scoped>
.ordres {
    max-width: 880px;
    margin-inline: auto;
}

.ordres-sommaire {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 2rem;
}

/* flow-root : contient l'image flottante du grelot */
.ordre {
    display: flow-root;
    scroll-margin-top: 80px;
}

/* Un liseré sépare chaque ordre du précédent */
.ordre + .ordre {
    margin-top: 3rem;
    padding-top: 3rem;
    border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.ordre h2 {
    margin-bottom: 1rem;
    font-size: 2rem;
    font-weight: 600;
    line-height: 1.2;
}

.ordre h3 {
    margin-top: 2rem;
    margin-bottom: 0.5rem;
    font-size: 1.125rem;
    font-weight: 600;
}

.ordre-serment {
    padding-left: 16px;
    border-left: 3px solid rgb(var(--v-theme-secondary));
    font-size: 1.25rem;
    line-height: 1.5;
}

.ordre-serment + p {
    margin-top: 1.25rem;
}

/* Téléphone : image centrée au-dessus du titre */
.ordre-grelot {
    display: block;
    width: auto;
    height: 300px;
    margin: 0 auto 1.5rem;
}

.ordre-image {
    display: block;
    width: 240px;
    height: auto;
    margin: 0 auto 1.5rem;
}

/* Rogne les marges transparentes du fichier */
.ordre-image--sou {
    width: 200px;
    aspect-ratio: 4 / 5;
    object-fit: cover;
}

.ordre-image--ruban {
    width: 100%;
    max-width: 400px;
}

/* À partir de la tablette : l'image passe à droite, puis à gauche, d'un ordre à l'autre */
@media (min-width: 600px) {
    /* Le grelot pend à droite et le texte épouse la courbe de la cordelette */
    .ordre-grelot {
        float: right;
        height: 480px;
        margin: 0 0 1rem;
        shape-outside: url("/images/ordres/grelot-chevalier.webp");
        shape-margin: 32px;
    }

    .ordre--colonnes {
        display: grid;
        grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
        column-gap: 48px;
        align-items: center;
    }

    .ordre--colonnes:nth-of-type(odd) {
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    }

    .ordre--colonnes:nth-of-type(odd) > .ordre-image {
        order: 1;
    }

    .ordre-image {
        width: 100%;
        margin: 0;
    }

    .ordre-image--sou {
        max-width: 280px;
        margin-inline: auto;
    }

    /* Rubans posés de biais : ils occupent la hauteur de leur colonne */
    .ordre-image--ruban {
        transform: rotate(-8deg);
    }
}

@media (min-width: 960px) {
    .ordre-grelot {
        height: 600px;
    }

    .ordre h2 {
        font-size: 2.25rem;
    }
}
</style>
