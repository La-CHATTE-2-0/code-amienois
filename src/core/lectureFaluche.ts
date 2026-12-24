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
    texte: string[];
    legende?: { image: string; nom: string; sens: string }[];
    vue: Vue3D;
    /** Groupes du modèle 3D qui se posent sur la faluche à cette étape. */
    ajoute: string[];
}

const article = (n: number) => `${pages.code.url}#article-${n}`;
const insigne = (image: string, nom: string, sens: string) => ({ image: `/images/insigne/${image}.png`, nom, sens });

/** Point du circulaire situé à cet angle, pour y centrer la caméra. */
function surLeCirculaire(angle: number, rayon = 0.07): [number, number, number] {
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
        id: "circulaire",
        titre: "Le ruban circulaire",
        article: "Articles 5 et 6",
        lien: article(6),
        texte: [
            "Il fait le tour de la tête et raconte le cursus. Sa couleur et sa matière donnent la discipline : satin violet pour les sciences, satin rose pour l'IUT à Amiens.",
            "Quand le parcours change, la couleur change aussi.",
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
        vue: { angle: -22, elevation: 6, cadre: 0.2, cible: surLeCirculaire(-22) },
        ajoute: ["Insignes_nom"],
    },
    {
        id: "bac",
        titre: "Le baccalauréat",
        article: "Article 7",
        lien: article(7),
        texte: ["Une lettre grecque ou des initiales donnent le bac, suivi de son année. L'epsilon est celui du bac scientifique."],
        vue: { chute: 0.35, angle: 48, elevation: 6, cadre: 0.12, cible: surLeCirculaire(48) },
        ajoute: ["Insignes_bac"],
    },
    {
        id: "filiere",
        titre: "La filière",
        article: "Article 7",
        lien: article(7),
        texte: ["Vient ensuite l'emblème de la filière. Ici, les lettres IUT."],
        vue: { chute: 0.1, angle: 87, elevation: 7, cadre: 0.12, cible: surLeCirculaire(87) },
        ajoute: ["Insignes_filiere"],
    },
    {
        id: "annees",
        titre: "Les années d'études",
        article: "Article 7",
        lien: article(7),
        texte: ["Les insignes suivent le parcours, année après année. Le velours tombe sur l'oreille gauche : on le relève pour lire ce côté."],
        legende: [
            insigne("etoile_doree", "Étoile dorée", "Année débutée"),
            insigne("double_palme", "Double palme", "Diplôme obtenu"),
        ],
        vue: { chute: 0, angle: 153, elevation: 7, cadre: 0.155, cible: surLeCirculaire(153) },
        ajoute: ["Insignes_annees"],
    },
    {
        id: "cursus",
        titre: "La fin du circulaire",
        article: "Article 7",
        lien: article(7),
        texte: ["Le tour se termine à l'arrière, là où il a commencé."],
        legende: [insigne("abeille", "Abeille", "Cursus parfait")],
        vue: { chute: 0, angle: 264, elevation: 7, cadre: 0.13, cible: surLeCirculaire(264) },
        ajoute: ["Insignes_fin"],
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
        id: "associations",
        titre: "Les associations",
        article: "Article 10",
        lien: pages.couleurs_associations.url,
        texte: [
            "Au centre viennent les rubans des associations, avec leur nom et les années. Ici InfoContact, en blanc et noir, et MIAGE PLUS, en violet et orange.",
            "Le ruban tricolore est celui des élus au plan national.",
        ],
        vue: { chute: 0.4, angle: 270, elevation: 80, cadre: 0.29, cible: [0.01, 0.05, 0.005] },
        ajoute: ["Ruban_infocontact", "Ruban_miage", "Ruban_tricolore", "Insignes_associations"],
    },
    {
        id: "origines",
        titre: "La province et la ville de naissance",
        article: "Article 10",
        lien: pages.couleurs_rubans.url,
        texte: ["À droite, les rubans des origines, chacun avec son écusson. On lit ici la Picardie et Saint-Quentin."],
        vue: { angle: 305, elevation: 56, cadre: 0.32, cible: [-0.03, 0.05, 0] },
        ajoute: ["Ruban_picardie", "Ecusson_picardie", "Ruban_saint_quentin", "Ecusson_saint_quentin"],
    },
    {
        id: "devise",
        titre: "La devise",
        article: "Article 8",
        lien: article(8),
        texte: ["Elle s'écrit en toutes lettres sur le velours, à gauche du ruban de province. « Dura lex, sed lex » : la loi est dure, mais c'est la loi."],
        vue: { chute: 0.4, angle: 318, elevation: 76, cadre: 0.27, cible: [-0.035, 0.06, 0.015] },
        ajoute: ["Devise"],
    },
    {
        id: "velours",
        titre: "Les insignes du velours",
        article: "Article 8",
        lien: article(8),
        texte: ["Le reste du velours est plus personnel. Beaucoup d'insignes ont un sens précis, certains se reçoivent d'un Grand Maître."],
        legende: [
            insigne("etoile_et_foudre", "Étoile et foudre", "Amour de l'informatique"),
            insigne("fourchette", "Fourchette", "Amour des plaisirs de la table"),
            insigne("fer_a_cheval", "Fer à cheval", "Chanceux"),
            insigne("volant", "Volant", "Conducteur de fin de soirée"),
            insigne("mammouth", "Mammouth", "Gardien des traditions"),
        ],
        vue: { angle: 372, elevation: 42, cadre: 0.215, cible: [-0.1, 0.075, 0.025] },
        ajoute: ["Insignes_velours"],
    },
    {
        id: "grand-maitre",
        titre: "La croix de Grand Maître",
        article: "Article 13",
        lien: article(13),
        texte: ["Une croix du mérite émaillée de blanc, soutenue par un ruban aux couleurs de la discipline ou de la ville du mandat. Ici le violet des sciences."],
        vue: { angle: 373, elevation: 4, cadre: 0.215, cible: [-0.06, -0.035, 0.014] },
        ajoute: ["Croix_violette"],
    },
    {
        id: "grand-chambellan",
        titre: "La croix de Grand Chambellan",
        article: "Article 13",
        lien: article(13),
        texte: [
            "Même croix, mais sans émail : c'est celle du Grand Chambellan, qui assiste le Grand Maître. Ici sur le ruban jaune et rouge de Valenciennes.",
            "À côté, en bleu et blanc, une croix émaillée de Grand Maître pour Saint-Quentin.",
        ],
        vue: { angle: 594, elevation: 4, cadre: 0.2, cible: [0.04, -0.025, -0.05] },
        ajoute: ["Croix_valenciennes", "Croix_saint_quentin"],
    },
    {
        id: "fin",
        titre: "À toi de lire",
        article: "Révisions",
        lien: pages.revisions.url,
        texte: [
            "Tu sais lire une faluche : le circulaire pour les études, les rubans pour les villes et les associations, les croix pour les mandats.",
            "Fais-la tourner pour retrouver chaque partie, puis teste-toi avec le quiz.",
        ],
        vue: { angle: 770, elevation: 24, cadre: 0.34, cible: [0, 0, 0] },
        ajoute: [],
    },
];
