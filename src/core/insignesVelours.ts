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
    /** Porté autant de fois qu'il a été reçu. */
    plusieurs?: boolean;
    /** Porté sur le circulaire, avant les initiales. */
    circulaire?: boolean;
    /** Le code le met sur le circulaire sans dire où. */
    placeLibre?: boolean;
    /** Porté sur le ruban d'association. */
    asso?: boolean;
    /** Spécificité d'Amiens. */
    amiens?: boolean;
    source?: string;
}

export interface GroupeInsignes {
    titre: string;
    /** Phrase ajoutée au sens de chaque insigne du groupe. */
    precision?: string;
    insignes: Record<string, InsigneVelours>;
}

/** Insignes de l'article 8. Le potager n'y est pas : il est à la discrétion de chacun. */
export const GROUPES: GroupeInsignes[] = [
    {
        titre: "Symboles",
        insignes: {
            ancre: { piece: "Ancre", nom: "Ancre", sens: "Amour de la mer" },
            aigle: { piece: "Aigle", nom: "Aigle", sens: "Amour de l'aviation", taille: 0.8 },
            cornue: { piece: "Cornue", nom: "Cornue et ballon", sens: "Travail en laboratoire" },
            bacchusTroue: {
                piece: "Bacchus_troue",
                nom: "Bacchus troué",
                sens: "Personne abstème",
                famille: "bacchus",
            },
            chope: { piece: "Chope", nom: "Chope de bière", sens: "Amour de la bonne bière" },
            chouette: { piece: "Hibou", nom: "Chouette", sens: "Oiseau de nuit" },
            cochonBleu: {
                piece: "Cochon",
                nom: "Cochon sur ruban bleu",
                sens: "Mange comme un porc",
                ruban: C.bleuVif,
                taille: 0.806,
                amiens: true,
            },
            cocotte: { piece: "Cocotte", nom: "Cocotte en papier", sens: "Sécheur de cours" },
            cupidon: { piece: "Cupidon", nom: "Cupidon", sens: "Fiancé(e)" },
            ecureuil: { piece: "Ecureuil", nom: "Écureuil", sens: "Junior entreprise" },
            epi: { piece: "Epi", nom: "Épi de blé", sens: "Radin" },
            epiFaucille: { piece: "Epi_faucille", nom: "Épi de blé croisé faucille", sens: "Chanceux aux examens" },
            foudre: {
                piece: "Foudre",
                nom: "Étoile et foudre",
                sens: "Amour des nouvelles technologies, de l'informatique",
            },
            fer: { piece: "Fer", nom: "Fer à cheval", sens: "Chanceux" },
            vigne: {
                piece: "Vigne",
                nom: "Feuille de vigne",
                sens: "Perte de virginité masculine, pendant la vie falucharde",
                taille: 0.95,
                amiens: true,
            },
            lysScout: { piece: "Lys", nom: "Fleur de lys", sens: "Scout" },
            fourchette: { piece: "Fourchette", nom: "Fourchette", sens: "Amour des plaisirs de la table" },
            fraise: { piece: "Fraise", nom: "Fraise", sens: "Femme enceinte" },
            raisin: { piece: "Raisin", nom: "Grappe de raisin", sens: "Amour du bon vin", famille: "raisin" },
            raisinEnvers: {
                piece: "Raisin",
                nom: "Grappe de raisin retournée",
                sens: "Amour de tous les alcools",
                envers: true,
                famille: "raisin",
                amiens: true,
            },
            lyre: { piece: "Lyre", nom: "Lyre", sens: "Amour des arts musicaux" },
            marteaux: { piece: "Marteaux", nom: "Marteau et maillet", sens: "Bricoleur" },
            masques: { piece: "Masques", nom: "Masques de comédie", sens: "Amour des arts de la scène et du cinéma" },
            nounours: { piece: "Nounours", nom: "Nounours", sens: "Gros dormeur" },
            lacet: { piece: "Lacet", nom: "Lacet de cuir", sens: "Sado-maso" },
            lune: { piece: "Lune", nom: "Lune", sens: "Grand Chambellan à la retraite" },
            soleil: { piece: "Soleil", nom: "Soleil", sens: "Grand Maître à la retraite" },
            palette: { piece: "Palette", nom: "Palette vernie", sens: "Amour des arts plastiques" },
            pendu: { piece: "Pendu", nom: "Pendu", sens: "Marié(e) ou pacsé(e)" },
            plume: { piece: "Plume", nom: "Plume", sens: "Amour des arts littéraires" },
            rose: {
                piece: "Rose",
                nom: "Rose",
                sens: "Perte de virginité féminine, pendant la vie falucharde",
                amiens: true,
            },
            raquette: { piece: "Raquette", nom: "Raquette", sens: "Amour du sport" },
            ballon: { piece: "Ballon", nom: "Ballon de football", sens: "Amour du sport" },
            skis: { piece: "Skis", nom: "Skis", sens: "Amour de la montagne" },
            sphinx: { piece: "Sphinx", nom: "Tête de sphinx", sens: "Polyglotte" },
            taureauFille: {
                piece: "Taureau",
                nom: "Tête de taureau sur ruban rose",
                sens: "Géniteur d'une fille",
                ruban: C.roseClair,
                plusieurs: true,
            },
            taureauGarcon: {
                piece: "Taureau",
                nom: "Tête de taureau sur ruban bleu",
                sens: "Géniteur d'un garçon",
                ruban: C.bleuVif,
                plusieurs: true,
            },
            voilier: { piece: "Voilier", nom: "Voilier", sens: "Amour de la navigation", taille: 1.35 },
            faux: {
                piece: "Faux",
                nom: "Faux",
                sens: "Décès d'un patient pendant une garde, pour les étudiants en santé : une seule, même s'il y en a plusieurs",
                source: "Article 9",
            },
        },
    },
    {
        titre: "Décernés par le ou la partenaire",
        precision: "Décerné par le ou la partenaire",
        insignes: {
            epee: { piece: "Epee", nom: "Épée", sens: "Fin baiseur", plusieurs: true },
            orchidee: { piece: "Orchidee", nom: "Orchidée", sens: "Fine baiseuse", amiens: true, plusieurs: true },
            fleche: { piece: "Fleche", nom: "Flèche", sens: "Éjaculateur précoce", plusieurs: true },
            lime: { piece: "Lime", nom: "Lime", sens: "Acte laborieux et difficile", plusieurs: true },
            escargot: { piece: "Escargot", nom: "Escargot", sens: "Lent à la tâche", plusieurs: true },
        },
    },
    {
        titre: "Décernés par un Grand Maître",
        precision: "Décerné par un Grand Maître",
        insignes: {
            abeilleAsso: {
                piece: "Abeille",
                nom: "Abeille, sur le ruban d'association",
                sens: "Minutie dans le travail associatif",
                asso: true,
                taille: 0.85,
            },
            anneaux: { piece: "Anneaux", nom: "Anneaux olympiques", sens: "Excellence sportive universitaire" },
            bacchus: { piece: "Bacchus", nom: "Bacchus", sens: "Dignité dans l'ivresse", famille: "bacchus" },
            bacchusEnvers: {
                piece: "Bacchus",
                nom: "Bacchus retourné",
                sens: "Dignité dans l'ivresse perdue",
                envers: true,
                famille: "bacchus",
            },
            bordeaux: { piece: "Bordeaux", nom: "Bouteille de bordeaux", sens: "Cuite certifiée", plusieurs: true },
            champagne: {
                piece: "Champagne",
                nom: "Bouteille de champagne",
                sens: "Coma éthylique certifié",
                plusieurs: true,
            },
            chauveSouris: {
                piece: "Chauve_souris",
                nom: "Chauve-souris",
                sens: "Nuit blanche pour motif associatif",
                plusieurs: true,
            },
            coq: { piece: "Coq", nom: "Coq", sens: "Grande gueule sachant l'ouvrir" },
            cor: { piece: "Cor", nom: "Cor de chasse", sens: "Chasseur devant l'éternel" },
            cordonBleu: {
                piece: "Fourchette",
                nom: "Fourchette sur ruban bleu",
                sens: "Cordon bleu",
                ruban: C.bleuVif,
            },
            homard: { piece: "Homard", nom: "Homard", sens: "Mène un grand train de vie" },
            limeNoire: {
                piece: "Lime",
                nom: "Lime sur ruban noir",
                sens: "Non-respect envers un Grand Maître",
                ruban: C.noir,
                plusieurs: true,
            },
            pachyderme: { piece: "Pachyderme", nom: "Pachyderme", sens: "Personne lourde" },
            parapluieOuvert: {
                piece: "Parapluie_ouvert",
                nom: "Parapluie ouvert, à l'endroit",
                sens: "A vomi sur sa faluche",
                plusieurs: true,
            },
            parapluieFerme: {
                piece: "Parapluie_envers",
                nom: "Parapluie fermé, à l'endroit",
                sens: "A vomi dans sa faluche",
                envers: true,
                plusieurs: true,
            },
            parapluieEnvers: {
                piece: "Parapluie_envers",
                nom: "Parapluie fermé, à l'envers",
                sens: "A vomi dans sa faluche, puis l'a remise sur la tête",
                plusieurs: true,
            },
            poule: { piece: "Poule", nom: "Poule", sens: "Personne chaude" },
            epingle: {
                piece: "Epingle_nourrice",
                nom: "Épingle à nourrice sur ruban noir",
                sens: "Blâme",
                ruban: C.noir,
                metal: "argent",
                plusieurs: true,
            },
            singe: { piece: "Singe", nom: "Singe", sens: "Quémandeur d'insignes" },
            sou: {
                piece: "Sou",
                nom: "Sou troué",
                sens: "Nuit passée au poste pour motif estudiantin",
                plusieurs: true,
            },
            volant: { piece: "Volant", nom: "Volant", sens: "Conducteur de fin de soirée (SAM)" },
            lyreMort: {
                piece: "Lyre",
                nom: "Lyre et tête de mort sur fémurs",
                sens: "Chanteur minable",
                avec: "Tete_femurs",
                amiens: true,
            },
        },
    },
    {
        titre: "Décernements particuliers",
        precision: "Décerné par un Grand Maître, avec l'accord de ceux qui le portent",
        insignes: {
            cleSol: { piece: "Cle_sol", nom: "Clé de sol", sens: "Digne chanteur de paillardes" },
            mammouth: { piece: "Mammouth", nom: "Mammouth", sens: "Gardien des traditions" },
        },
    },
    {
        titre: "Insignes régionaux",
        insignes: {
            abeilleVille: { piece: "Abeille", nom: "Abeille", sens: "Ville impériale", taille: 0.95 },
            lysVille: { piece: "Lys", nom: "Fleur de lys", sens: "Ville royale" },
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
                sens: "Brevet de pilote",
                taille: 0.6,
                circulaire: true,
                amiens: true,
            },
            capLyre: { piece: "Lyre", nom: "Lyre", sens: "Musicien", taille: 0.85, circulaire: true, amiens: true },
            capPalette: {
                piece: "Palette",
                nom: "Palette vernie",
                sens: "Artiste",
                taille: 0.95,
                circulaire: true,
                amiens: true,
            },
            capPlume: { piece: "Plume", nom: "Plume", sens: "Écrivain", circulaire: true, amiens: true },
            capVoilier: {
                piece: "Voilier",
                nom: "Voilier",
                sens: "Permis bateau",
                taille: 0.9,
                circulaire: true,
                amiens: true,
            },
            squeletteCirc: {
                piece: "Squelette",
                nom: "Squelette à l'endroit",
                sens: "Anatomiste",
                taille: 0.72,
                circulaire: true,
                famille: "squelette",
                placeLibre: true,
                amiens: true,
            },
            squeletteCircEnvers: {
                piece: "Squelette",
                nom: "Squelette à l'envers",
                sens: "A participé à une dissection humaine",
                taille: 0.72,
                circulaire: true,
                envers: true,
                famille: "squelette",
                placeLibre: true,
                amiens: true,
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

export const INSIGNES: Record<string, InsigneVelours & { precision?: string }> = Object.fromEntries(
    GROUPES.flatMap(({ precision, insignes }) =>
        Object.entries(insignes).map(([cle, insigne]) => [cle, { ...insigne, precision }]),
    ),
);
