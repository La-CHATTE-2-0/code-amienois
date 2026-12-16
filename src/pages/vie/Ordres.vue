<template>
    <v-container>
        <article data-fal-article class="ordres">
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
                    class="ordre-sou"
                    src="/images/ordres/buffalo.webp"
                    alt="Sou cuivré orné d’une tête de vache dorée, insigne des Buffalos"
                    width="500"
                    height="500"
                    loading="lazy"
                />

                <div>
                    <h2>L’ordre des Buffalos</h2>
                    <p class="ordre-serment">
                        Les Buffalos ont promis de toujours boire de leur mauvaise
                        main.
                    </p>

                    <h3>Le sou troué</h3>
                    <p>
                        Les Buffalos se distinguent par un sou troué orné d’une tête
                        de vache. À Amiens, ils portent aussi trois cordelettes
                        tressées, vert bouteille, orge et argent, au bout desquelles
                        est fixée une mignonnette de l’alcool de leur intronisation.
                    </p>

                    <h3>Le pardon</h3>
                    <p>
                        Celui qui se trompe de main finit cul sec ce qu’il avait
                        commencé, puis implore à genoux le pardon de Rabelais et de
                        Bacchus.
                    </p>
                </div>
            </section>

            <section id="odt" class="ordre">
                <img
                    class="ordre-ruban"
                    src="/images/ordres/odt.webp"
                    alt="Ruban tartan rouge à carreaux écossais, brodé des lettres dorées ODT"
                    width="500"
                    height="100"
                    loading="lazy"
                />

                <h2>L’ordre des Tocards</h2>
                <p class="ordre-serment">
                    L’ODT porte bien son nom : il rassemble ceux qui assument
                    d’être de véritables tocards.
                </p>
                <p class="mt-4">
                    On y croise les adeptes de l’absurde et les habitués des
                    boulettes dans la vie quotidienne.
                </p>

                <h3>Faire ses preuves</h3>
                <p>
                    Tout faluchard qui veut entrer dans l’ordre raconte des
                    anecdotes prouvant qu’il en est digne.
                </p>

                <h3>Le ruban tartan</h3>
                <p>
                    Les membres se reconnaissent à leur ruban tartan, à carreaux
                    écossais, qui porte les lettres «&nbsp;ODT&nbsp;».
                </p>
            </section>

            <section id="bisounours" class="ordre">
                <img
                    class="ordre-ruban"
                    src="/images/ordres/bisounours.webp"
                    alt="Nounours doré posé sur un ruban arc-en-ciel"
                    width="1120"
                    height="340"
                    loading="lazy"
                />

                <h2>L’ordre des Bisounours</h2>
                <p class="ordre-serment">
                    Les amoureux des câlins, incapables d’en refuser un seul.
                </p>
                <p class="mt-4">
                    C’est l’ordre de la tendresse et de l’amour, à en vomir. Pas
                    besoin d’en dire plus sur les conditions pour en faire
                    partie. On reconnaît ses membres à leur nounours, porté sur
                    un ruban arc-en-ciel.
                </p>
            </section>
        </article>
    </v-container>
</template>

<style scoped>
.ordres {
    max-width: 880px;
    margin-inline: auto;
}

/* Contient l'image flottante */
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

.ordre-sou {
    display: block;
    width: 200px;
    height: auto;
    /* Rogne les marges transparentes du fichier */
    aspect-ratio: 4 / 5;
    object-fit: cover;
    margin: 0 auto 1.5rem;
}

/* Ruban horizontal, posé en travers au-dessus du titre */
.ordre-ruban {
    display: block;
    width: 100%;
    max-width: 560px;
    height: auto;
    margin-bottom: 1.5rem;
}

.ordre-grelot {
    display: block;
    width: auto;
    height: 300px;
    margin: 0 auto 1.5rem;
}

.ordre h2 {
    margin-bottom: 1rem;
    font-size: 2rem;
    font-weight: 600;
    line-height: 1.2;
}

.ordre-serment {
    padding-left: 16px;
    border-left: 3px solid rgb(var(--v-theme-secondary));
    font-size: 1.25rem;
    line-height: 1.5;
}

.ordre h3 {
    margin-top: 2rem;
    margin-bottom: 0.5rem;
    font-size: 1.125rem;
    font-weight: 600;
}

/* Le grelot pend à droite et le texte épouse la courbe de la cordelette */
@media (min-width: 600px) {
    .ordre-grelot {
        float: right;
        height: 480px;
        margin: 0 0 1rem;
        shape-outside: url("/images/ordres/grelot-chevalier.webp");
        shape-margin: 32px;
    }

    /* Le sou passe à gauche, en alternance avec le grelot */
    .ordre--colonnes {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        column-gap: 40px;
        align-items: center;
    }

    .ordre-sou {
        margin: 0;
    }
}

@media (min-width: 960px) {
    .ordre-grelot {
        height: 600px;
    }

    .ordre-sou {
        width: 280px;
    }

    .ordre h2 {
        font-size: 2.5rem;
    }
}
</style>
