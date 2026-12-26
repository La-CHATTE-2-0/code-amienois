import pages from "./page";

/** Cadrage de la caméra autour de la faluche. */
export interface Vue3D {
    /** Tombé du velours sur l'oreille gauche : 1 par défaut, 0 quand on le relève pour lire dessous. */
    chute?: number;
    /** Tour de tête en degrés : 0 = côté droit, 90 = avant, 180 = côté gauche, 270 = arrière. */
    angle: number;
    /** Hauteur du regard en degrés : 0 = de face, 90 = du dessus. */
    elevation: number;
    /** Largeur de la zone à cadrer, en mètres. */
    cadre: number;
    /** Point visé, en mètres : gauche du porteur, haut, avant. */
    cible: [number, number, number];
}

export interface EtapeLecture {
    id: string;
    titre: string;
    article: string;
    lien: string;
    /** Second lien, sous le premier. */
    suite?: { titre: string; lien: string };
    texte: string[];
    legende?: { image: string; nom: string; sens: string }[];
    vue: Vue3D;
    /** Groupes du modèle 3D qui se posent sur la faluche à cette étape. */
    ajoute: string[];
}

const article = (n: number) => `${pages.code.url}#article-${n}`;
const insigne = (image: string, nom: string, sens: string) => ({
    image: `/images/insigne/${image}.png`,
    nom,
    sens,
});

/** Point du circulaire situé à cet angle, pour y centrer la caméra. */
function surLeCirculaire(
    angle: number,
    rayon = 0.07,
): [number, number, number] {
    const a = ((angle + 180) * Math.PI) / 180;
    return [Math.cos(a) * rayon, 0.025, -Math.sin(a) * rayon];
}

// Les angles ne font qu'augmenter : la faluche tourne toujours dans le même sens
export const etapes: EtapeLecture[] = [
    {
        id: "beret",
        titre: "Un béret de velours noir",
        article: "Article 1",
        lien: article(1),
        texte: [
            "Tout commence par un béret nu. Il est officialisé à Paris le 20 décembre 1888, au retour d'un voyage d'étudiants français à Bologne.",
            "Le reste raconte la vie de la personne qui le porte. Fais défiler : la faluche se remplit au fil de la lecture.",
        ],
        vue: { angle: -110, elevation: 14, cadre: 0.36, cible: [0, -0.05, 0] },
        ajoute: [],
    },
    {
        id: "parties",
        titre: "Les deux parties de la faluche",
        article: "Article 5",
        lien: article(5),
        texte: [
            "La faluche est divisée en deux parties : le velours et le circulaire.",
            "Le circulaire, le ruban qui fait le tour de la tête, porte les emblèmes du cursus étudiant. Le velours noir, au-dessus, porte les autres rubans et insignes.",
        ],
        vue: { angle: -60, elevation: 6, cadre: 0.3, cible: [0, 0.02, 0] },
        ajoute: ["Circulaire"],
    },
    {
        id: "nom",
        titre: "Le surnom et les initiales",
        article: "Article 7",
        lien: article(7),
        texte: [
            "La lecture commence à l'arrière et avance vers la droite, comme une phrase.",
            "Ici, le surnom vient d'abord, en toutes lettres : Le Maraicheh. Puis les initiales, demandées par le code : A et L.",
        ],
        vue: {
            angle: -22,
            elevation: 6,
            cadre: 0.2,
            cible: surLeCirculaire(-22),
        },
        ajoute: ["Insignes_nom"],
    },
    {
        id: "bac",
        titre: "Le baccalauréat",
        article: "Article 7",
        lien: article(7),
        texte: [
            "Une lettre grecque ou des initiales donnent le bac, suivi de son année. L'epsilon est celui du bac scientifique.",
        ],
        vue: {
            chute: 0.35,
            angle: 48,
            elevation: 6,
            cadre: 0.12,
            cible: surLeCirculaire(48),
        },
        ajoute: ["Insignes_bac"],
    },
    {
        id: "filiere",
        titre: "La filière",
        article: "Article 7",
        lien: article(7),
        texte: [
            "Vient ensuite l'emblème de la filière. Pour une lecture correcte il faut préciser la matière du ruban et sa couleur, puis l'emblème de la filière.",
            "Ici satin rose et lettres IUT pour IUT (pas en GMP)",
        ],
        vue: {
            chute: 0.1,
            angle: 87,
            elevation: 7,
            cadre: 0.12,
            cible: surLeCirculaire(87),
        },
        ajoute: ["Insignes_filiere"],
    },
    {
        id: "annees",
        titre: "Les années d'études",
        article: "Article 7",
        lien: article(7),
        texte: [
            "Après l'insigne de filière tu retrouveras les étoiles et les palmes qui indiquent les années d'études et les diplômes obtenus. Précise aussi la couleur du moivre (bleu ou blanc)",
        ],
        legende: [
            insigne("etoile_doree", "Étoile dorée", "Année débutée"),
            insigne("etoile_argentee", "Étoile argentée", "Année redoublée"),
            insigne("double_palme", "Double palme", "Diplôme obtenu"),
            insigne("tete_de_mort", "Tête de mort", "Abandon de filière"),
        ],
        vue: {
            chute: 0,
            angle: 153,
            elevation: 7,
            cadre: 0.155,
            cible: surLeCirculaire(153),
        },
        ajoute: ["Insignes_annees", "Insignes_fin"],
    },
    {
        id: "ville",
        titre: "La ville d'étude",
        article: "Article 10",
        lien: article(10),
        texte: [
            "On passe au velours, vu de l'arrière. À gauche, le ruban de la ville d'étude, surmonté de son écusson : ici Amiens, en rouge et bleu.",
            "À Amiens, les rubans supérieurs sont tous en velours, en hommage au passé tisserand de la ville.",
        ],
        vue: { angle: 256, elevation: 56, cadre: 0.3, cible: [0.045, 0.05, 0] },
        ajoute: ["Ruban_amiens", "Ecusson_amiens"],
    },
    {
        id: "origines",
        titre: "La province et la ville de naissance",
        article: "Article 10",
        lien: pages.couleurs_rubans.url,
        texte: [
            "À droite, les rubans des origines, chacun avec son écusson. On lit ici la Picardie et Saint-Quentin.",
        ],
        vue: {
            angle: 280,
            elevation: 56,
            cadre: 0.32,
            cible: [-0.03, 0.05, 0],
        },
        ajoute: [
            "Ruban_picardie",
            "Ecusson_picardie",
            "Ruban_saint_quentin",
            "Ecusson_saint_quentin",
        ],
    },
    {
        id: "associations",
        titre: "Les associations",
        article: "Article 10",
        lien: pages.couleurs_associations.url,
        texte: [
            "Au centre viennent les rubans des associations, avec leur nom et les années. Ici InfoContact, en blanc et noir, et MIAGE PLUS, en violet et orange.",
            "Le ruban tricolore est celui des administrateurs/membres d'association à échelle nationale.",
        ],
        vue: {
            chute: 0.4,
            angle: 284,
            elevation: 80,
            cadre: 0.29,
            cible: [0.01, 0.05, 0.005],
        },
        ajoute: [
            "Ruban_infocontact",
            "Ruban_miage",
            "Ruban_tricolore",
            "Insignes_associations",
        ],
    },
    {
        id: "devise",
        titre: "La devise",
        article: "Article 8",
        lien: article(8),
        texte: [
            "Elle s'écrit en toutes lettres sur le velours, à gauche du ruban de province. « Dura lex, sed lex » : la loi est dure, mais c'est la loi.",
        ],
        vue: {
            chute: 0.4,
            angle: 318,
            elevation: 76,
            cadre: 0.27,
            cible: [-0.035, 0.06, 0.015],
        },
        ajoute: ["Devise"],
    },
    {
        id: "velours",
        titre: "Les insignes du velours",
        article: "Article 8",
        lien: article(8),
        texte: [
            "Le reste du velours est plus personnel. Beaucoup d'insignes ont un sens précis, certains se reçoivent d'un Grand Maître. Un exemple non exhaustif de ce que tu peux retrouver:",
        ],
        legende: [
            insigne(
                "etoile_et_foudre",
                "Étoile et foudre",
                "Amour de l'informatique",
            ),
            insigne(
                "fourchette",
                "Fourchette",
                "Amour des plaisirs de la table",
            ),
            insigne("fer_a_cheval", "Fer à cheval", "Chanceux"),
            insigne("volant", "Volant", "Conducteur de fin de soirée"),
            insigne("mammouth", "Mammouth", "Gardien des traditions"),
        ],
        vue: {
            angle: 372,
            elevation: 42,
            cadre: 0.215,
            cible: [-0.1, 0.075, 0.025],
        },
        ajoute: ["Insignes_velours"],
    },
    {
        id: "grand-maitre",
        titre: "Les croix",
        article: "Article 13",
        lien: article(13),
        texte: [
            "Les distinctions des postes de Grand Maître, Grand Chambellan, ou bourreau sont soutenues par un ruban aux couleurs de la discipline (ou de la ville du mandat ailleurs).",
            "Ici le violet avec palmes de chêne et de lauriers croisés pour les sciences. Avec une croix émaillée pour le poste de GM",
            "Le côté des croix varie si la personne est encore en mandat ou si elle l'a terminé. Ici le côté gauche, pour un mandat terminé.",
        ],
        vue: {
            angle: 373,
            elevation: 4,
            cadre: 0.215,
            cible: [-0.06, -0.035, 0.014],
        },
        ajoute: ["Croix_violette"],
    },
    {
        id: "fin",
        titre: "À toi de lire",
        article: "Révisions",
        lien: pages.revisions.url,
        suite: {
            titre: "Ouvrir cette faluche dans « Monter sa faluche »",
            lien: `${pages.composer_faluche.url}#maraicheh`,
        },
        texte: [
            "Tu sais lire une faluche : le circulaire pour les études, les rubans pour les villes et les associations, les croix pour les mandats.",
            "Fais-la tourner pour retrouver chaque partie, puis teste-toi avec le quiz.",
        ],
        vue: { angle: 410, elevation: 24, cadre: 0.34, cible: [0, 0, 0] },
        ajoute: [],
    },
];
