import { COULEURS as C, type Metal } from "./couleursFaluche";

export interface InsigneVelours {
    piece: string;
    nom: string;
    sens: string;
    /** Rapport à la taille du modèle. */
    taille?: number;
    metal?: Metal;
    /** Porté tête en bas. */
    envers?: boolean;
    /** Couleur du ruban cousu dessous. */
    ruban?: string;
    /** Seconde pièce, à côté de la première. */
    avec?: string;
    /** Un seul insigne par famille. */
    famille?: string;
    /** Son nom au pluriel, s'il se porte autant de fois qu'il a été reçu. */
    pluriel?: string;
    /** Porté sur le circulaire, avant les initiales. */
    circulaire?: boolean;
    /** Porté sur le ruban d'association. */
    asso?: boolean;
}

export interface GroupeInsignes {
    titre: string;
    precision?: string;
    insignes: Record<string, InsigneVelours>;
}

/** Insignes de l'article 8. Le potager n'y est pas : il est à la discrétion de chacun. */
export const GROUPES: GroupeInsignes[] = [
    {
        titre: "Symboles",
        insignes: {
            ancre: { piece: "Ancre", nom: "Ancre", sens: "amour de la mer" },
            aigle: { piece: "Aigle", nom: "Aigle", sens: "amour de l'aviation", taille: 0.8 },
            cornue: { piece: "Cornue", nom: "Cornue et ballon", sens: "travail en laboratoire" },
            bacchusTroue: {
                piece: "Bacchus_troue",
                nom: "Bacchus troué",
                sens: "personne abstème",
                famille: "bacchus",
            },
            chope: { piece: "Chope", nom: "Chope de bière", sens: "amour de la bonne bière" },
            chouette: { piece: "Hibou", nom: "Chouette", sens: "oiseau de nuit" },
            cochonBleu: {
                piece: "Cochon",
                nom: "Cochon sur ruban bleu",
                sens: "mange comme un porc",
                ruban: C.bleuVif,
                taille: 0.806,
            },
            cocotte: { piece: "Cocotte", nom: "Cocotte en papier", sens: "sécheur de cours" },
            cupidon: { piece: "Cupidon", nom: "Cupidon", sens: "fiancé(e)" },
            ecureuil: { piece: "Ecureuil", nom: "Écureuil", sens: "junior entreprise" },
            epi: { piece: "Epi", nom: "Épi de blé", sens: "radin" },
            epiFaucille: { piece: "Epi_faucille", nom: "Épi de blé croisé faucille", sens: "chanceux aux examens" },
            foudre: {
                piece: "Foudre",
                nom: "Étoile et foudre",
                sens: "amour des nouvelles technologies, de l'informatique",
            },
            fer: { piece: "Fer", nom: "Fer à cheval", sens: "chanceux" },
            vigne: {
                piece: "Vigne",
                nom: "Feuille de vigne",
                sens: "perte de virginité masculine, pendant la vie falucharde",
                taille: 0.95,
            },
            lysScout: { piece: "Lys", nom: "Fleur de lys", sens: "scout" },
            fourchette: { piece: "Fourchette", nom: "Fourchette", sens: "amour des plaisirs de la table" },
            fraise: { piece: "Fraise", nom: "Fraise", sens: "femme enceinte" },
            raisin: { piece: "Raisin", nom: "Grappe de raisin", sens: "amour du bon vin", famille: "raisin" },
            raisinEnvers: {
                piece: "Raisin",
                nom: "Grappe de raisin retournée",
                sens: "amour de tous les alcools",
                envers: true,
                famille: "raisin",
            },
            lyre: { piece: "Lyre", nom: "Lyre", sens: "amour des arts musicaux" },
            marteaux: { piece: "Marteaux", nom: "Marteau et maillet", sens: "bricoleur" },
            masques: { piece: "Masques", nom: "Masques de comédie", sens: "amour des arts de la scène et du cinéma" },
            nounours: { piece: "Nounours", nom: "Nounours", sens: "gros dormeur" },
            lacet: { piece: "Lacet", nom: "Lacet de cuir", sens: "sado-maso" },
            lune: { piece: "Lune", nom: "Lune", sens: "Grand Chambellan à la retraite" },
            soleil: { piece: "Soleil", nom: "Soleil", sens: "Grand Maître à la retraite" },
            palette: { piece: "Palette", nom: "Palette vernie", sens: "amour des arts plastiques" },
            pendu: { piece: "Pendu", nom: "Pendu", sens: "marié(e) ou pacsé(e)" },
            plume: { piece: "Plume", nom: "Plume", sens: "amour des arts littéraires" },
            rose: {
                piece: "Rose",
                nom: "Rose",
                sens: "perte de virginité féminine, pendant la vie falucharde",
            },
            raquette: { piece: "Raquette", nom: "Raquette", sens: "amour du sport" },
            ballon: { piece: "Ballon", nom: "Ballon de football", sens: "amour du sport" },
            skis: { piece: "Skis", nom: "Skis", sens: "amour de la montagne" },
            sphinx: { piece: "Sphinx", nom: "Tête de sphinx", sens: "polyglotte" },
            taureauFille: {
                piece: "Taureau",
                nom: "Tête de taureau sur ruban rose",
                sens: "géniteur d'une fille",
                ruban: C.roseClair,
                pluriel: "têtes de taureau sur ruban rose",
            },
            taureauGarcon: {
                piece: "Taureau",
                nom: "Tête de taureau sur ruban bleu",
                sens: "géniteur d'un garçon",
                ruban: C.bleuVif,
                pluriel: "têtes de taureau sur ruban bleu",
            },
            voilier: { piece: "Voilier", nom: "Voilier", sens: "amour de la navigation", taille: 1.35 },
            faux: {
                piece: "Faux",
                nom: "Faux",
                sens: "décès d'un patient pendant une garde",
            },
        },
    },
    {
        titre: "Décernés par le ou la partenaire",
        precision: "Décerné par le ou la partenaire",
        insignes: {
            epee: { piece: "Epee", nom: "Épée", sens: "fin baiseur", pluriel: "épées" },
            orchidee: { piece: "Orchidee", nom: "Orchidée", sens: "fine baiseuse", pluriel: "orchidées" },
            fleche: { piece: "Fleche", nom: "Flèche", sens: "éjaculateur précoce", pluriel: "flèches" },
            lime: { piece: "Lime", nom: "Lime", sens: "acte laborieux et difficile", pluriel: "limes" },
            escargot: { piece: "Escargot", nom: "Escargot", sens: "lent à la tâche", pluriel: "escargots" },
        },
    },
    {
        titre: "Décernés par un Grand Maître",
        precision: "Décerné par un Grand Maître",
        insignes: {
            abeilleAsso: {
                piece: "Abeille",
                nom: "Abeille, sur le ruban d'association",
                sens: "minutie dans le travail associatif",
                asso: true,
                taille: 0.85,
            },
            anneaux: { piece: "Anneaux", nom: "Anneaux olympiques", sens: "excellence sportive universitaire" },
            bacchus: { piece: "Bacchus", nom: "Bacchus", sens: "dignité dans l'ivresse", famille: "bacchus" },
            bacchusEnvers: {
                piece: "Bacchus",
                nom: "Bacchus retourné",
                sens: "dignité dans l'ivresse perdue",
                envers: true,
                famille: "bacchus",
            },
            bordeaux: {
                piece: "Bordeaux",
                nom: "Bouteille de bordeaux",
                sens: "cuite certifiée",
                pluriel: "bouteilles de bordeaux",
            },
            champagne: {
                piece: "Champagne",
                nom: "Bouteille de champagne",
                sens: "coma éthylique certifié",
                pluriel: "bouteilles de champagne",
            },
            chauveSouris: {
                piece: "Chauve_souris",
                nom: "Chauve-souris",
                sens: "nuit blanche pour motif associatif",
                pluriel: "chauves-souris",
            },
            coq: { piece: "Coq", nom: "Coq", sens: "grande gueule sachant l'ouvrir" },
            cor: { piece: "Cor", nom: "Cor de chasse", sens: "chasseur devant l'éternel" },
            cordonBleu: {
                piece: "Fourchette",
                nom: "Fourchette sur ruban bleu",
                sens: "cordon bleu",
                ruban: C.bleuVif,
            },
            homard: { piece: "Homard", nom: "Homard", sens: "mène un grand train de vie" },
            limeNoire: {
                piece: "Lime",
                nom: "Lime sur ruban noir",
                sens: "non-respect envers un Grand Maître",
                ruban: C.noir,
                pluriel: "limes sur ruban noir",
            },
            pachyderme: { piece: "Pachyderme", nom: "Pachyderme", sens: "personne lourde" },
            parapluieOuvert: {
                piece: "Parapluie_ouvert",
                nom: "Parapluie ouvert, à l'endroit",
                sens: "a vomi sur sa faluche",
                pluriel: "parapluies ouverts, à l'endroit",
            },
            parapluieFerme: {
                piece: "Parapluie_envers",
                nom: "Parapluie fermé, à l'endroit",
                sens: "a vomi dans sa faluche",
                envers: true,
                pluriel: "parapluies fermés, à l'endroit",
            },
            parapluieEnvers: {
                piece: "Parapluie_envers",
                nom: "Parapluie fermé, à l'envers",
                sens: "a vomi dans sa faluche, puis l'a remise sur la tête",
                pluriel: "parapluies fermés, à l'envers",
            },
            poule: { piece: "Poule", nom: "Poule", sens: "personne chaude" },
            epingle: {
                piece: "Epingle_nourrice",
                nom: "Épingle à nourrice sur ruban noir",
                sens: "blâme",
                ruban: C.noir,
                metal: "argent",
                pluriel: "épingles à nourrice sur ruban noir",
            },
            singe: { piece: "Singe", nom: "Singe", sens: "quémandeur d'insignes" },
            sou: {
                piece: "Sou",
                nom: "Sou troué",
                sens: "nuit passée au poste pour motif estudiantin",
                pluriel: "sous troués",
            },
            volant: { piece: "Volant", nom: "Volant", sens: "conducteur de fin de soirée (SAM)" },
            lyreMort: {
                piece: "Lyre",
                nom: "Lyre et tête de mort sur fémurs",
                sens: "chanteur minable",
                avec: "Tete_femurs",
            },
        },
    },
    {
        titre: "Décernements particuliers",
        precision: "Décerné par un Grand Maître, avec l'accord de ceux qui le portent",
        insignes: {
            cleSol: { piece: "Cle_sol", nom: "Clé de sol", sens: "digne chanteur de paillardes" },
            mammouth: { piece: "Mammouth", nom: "Mammouth", sens: "gardien des traditions" },
        },
    },
    {
        titre: "Insignes régionaux",
        insignes: {
            abeilleVille: { piece: "Abeille", nom: "Abeille", sens: "ville impériale", taille: 0.95 },
            lysVille: { piece: "Lys", nom: "Fleur de lys", sens: "ville royale" },
            chardon: { piece: "Chardon", nom: "Chardon", sens: "Lorrain" },
            cigale: { piece: "Cigale", nom: "Cigale", sens: "Provençal" },
            cigogne: { piece: "Cigogne", nom: "Cigogne", sens: "Alsacien", taille: 0.85 },
            hermine: { piece: "Hermine", nom: "Hermine", sens: "Breton" },
            houe: { piece: "Houe", nom: "Houe", sens: "Limousin" },
            lionDresse: { piece: "Lion_dresse", nom: "Lion rampant (dressé)", sens: "Lyonnais" },
            lionPassant: { piece: "Lion_passant", nom: "Léopard ou lion passant", sens: "Normand" },
            sabot: { piece: "Sabot", nom: "Sabot", sens: "Breton monté à Paris" },
            sanglier: { piece: "Sanglier", nom: "Sanglier", sens: "Ardennais" },
            tasteVin: { piece: "Taste_vin", nom: "Taste-vin", sens: "Bourguignon" },
        },
    },
    {
        titre: "Sur le circulaire, avant les initiales",
        insignes: {
            capAigle: {
                piece: "Aigle",
                nom: "Aigle",
                sens: "brevet de pilote",
                taille: 0.6,
                circulaire: true,
            },
            capLyre: { piece: "Lyre", nom: "Lyre", sens: "musicien", taille: 0.85, circulaire: true },
            capPalette: {
                piece: "Palette",
                nom: "Palette vernie",
                sens: "artiste",
                taille: 0.95,
                circulaire: true,
            },
            capPlume: { piece: "Plume", nom: "Plume", sens: "écrivain", circulaire: true },
            capVoilier: {
                piece: "Voilier",
                nom: "Voilier",
                sens: "permis bateau",
                taille: 0.9,
                circulaire: true,
            },
            squeletteCirc: {
                piece: "Squelette",
                nom: "Squelette à l'endroit",
                sens: "anatomiste",
                taille: 0.72,
                circulaire: true,
                famille: "squelette",
            },
            squeletteCircEnvers: {
                piece: "Squelette",
                nom: "Squelette à l'envers",
                sens: "a participé à une dissection humaine",
                taille: 0.72,
                circulaire: true,
                envers: true,
                famille: "squelette",
            },
        },
    },
];

/** Pièces dont le sens de port change la signification (article 8) : elles restent bien droites. */
export const SENS_IMPORTANT = new Set([
    "Bacchus",
    "Bacchus_troue",
    "Chameau",
    "Cochon",
    "Parapluie_envers",
    "Parapluie_ouvert",
    "Raisin",
    "Squelette",
]);

/** Exemplaires d'un même insigne. */
export const EXEMPLAIRES_MAX = 9;

export const INSIGNES: Record<string, InsigneVelours> = Object.assign({}, ...GROUPES.map(({ insignes }) => insignes));
