import { COULEURS, type Matiere, type Metal, type NomCouleur } from "./couleursFaluche";

interface References {
    /** Adresse de l'article à La CHATTE 2.0. */
    chatte?: string | null;
    /** Numéro de l'article chez Folygraphie. */
    folygraphie?: number;
}

export interface Article extends References {
    id: string;
    nom: string;
    /** Page du site qui l'explique, à la place des boutiques. */
    guide?: { nom: string; url: string };
}

export const BOUTIQUES = [
    {
        cle: "chatte",
        nom: "La CHATTE 2.0",
        accueil: "https://la-chatte-2-0.sumupstore.com/produits",
        article: "https://la-chatte-2-0.sumupstore.com/product/",
    },
    {
        cle: "folygraphie",
        nom: "Folygraphie",
        accueil: "https://www.folygraphie.com/",
        article: "https://www.folygraphie.com/PBSCProduct.asp?ItmID=",
    },
] as const;

type Ligne = [nom: string, chatte?: string | null, folygraphie?: number];

/** Insignes, par nom de pièce. */
const INSIGNES: Record<string, Ligne> = {
    Etoile: ["Étoile dorée", null, 4040568],
    Etoile_argent: ["Étoile argentée", "etoile-argente", 4040566],
    Etoile_petite: ["Petite étoile dorée", null, 4040569],
    Etoile_petite_argent: ["Petite étoile argentée", "etoile-argente", 4040567],
    Cochon: ["Cochon", "cochon", 4040211],
    Chameau: ["Chameau", "chameau", 11058650],
    Ciseaux: ["Ciseaux", "ciseaux", 4040176],
    Hache: ["Hache", null, 4040222],
    Caducee_pharma: ["Caducée Pharmacie", "caducee-pharmacie", 4040174],
    Squelette: ["Squelette", "squelette", 4040238],
    Squelette_diamant: ["Squelette au diamant", null, 23299479],
    Squelette_rubis: ["Squelette au rubis", null, 26617512],
    Tete_femurs: ["Tête de mort sur fémurs", null, 4040195],
    Epsilon: ["Epsilon", "epsilon", 4040589],
    Phi: ["Phi", "phi", 4040590],
    Beta: ["Beta", "beta", 4040588],
    Gamma: ["Gamma", null, 24521408],
    Croix_GM: ["Croix de Grand Maître", null, 4040593],
    Molaire: ["Molaire", null, 4040188],
    Caducee_medecine: ["Caducée Médecine", "caducee-medecine", 4040172],
    Caducee_infirmier: ["Caducée infirmier", "caducee-infirmier", 26737442],
    Caducee_mercure: ["Caducée de Mercure", "caducee-mercure", 4040173],
    Sphenoide: ["Sphénoïde", null, 14490601],
    Mortier: ["Mortier et pilon"],
    Ankh: ["Ânkh", "croix-de-ankh", 4040180],
    Cheval: ["Tête de cheval", "tete-de-cheval", 4040194],
    Palette: ["Palette et pinceau", null, 4040189],
    Arobase: ["Arobase", "arobase"],
    Sphinx: ["Tête de sphinx", null, 4040237],
    Equerre: ["Équerre et compas", null, 4040181],
    Double_palme: ["Double palme", "double-palme", 4040570],
    Simple_palme: ["Simple palme", null, 4040572],
    Large_palme: ["Large palme", null, 4040571],
    Vache: ["Tête de vache", "tete-de-vache", 4154883],
    Abeille: ["Abeille", "abeille", 4040200],
    Quille: ["Quille"],
    Petit_a: ["Petite lettre a"],
    Petit_c: ["Petite lettre c"],
    Tete_mort: ["Tête de mort", null, 4040573],
    Clap: ["Clap de cinéma", "clap-de-cinema"],
    Chouette: ["Chouette bicéphale", "chouette-bicephale", 4040175],
    Palmes_sciences: ["Palme croisée de chêne et laurier", "palme-croisee-chene-et-laurier", 4040190],
    Foudre: ["Étoile et foudre", null, 4040182],
    Epi: ["Épi de blé", "epi-de-ble", 4040214],
    Balance: ["Glaive et balance", "balance-et-glaive", 4040171],
    Globe: ["Globe terrestre", "globe-terrestre", 4040184],
    Casque: ["Casque de Périclès", "casque-de-pericles"],
    Livre: ["Livre ouvert et plume", null, 4040186],
    Lyre: ["Lyre", null, 4040224],
    Raisin: ["Grappe de raisin", "grappe-de-raisin", 4040185],
    Psi: ["Psi", null, 4040591],
    Parapluie: ["Parapluie", null, 4040191],
    Grenouille: ["Grenouille", "grenouille-doree", 4040197],
    Coq: ["Coq", "coq", 4040196],
    Masques: ["Masques de comédie"],
    Croix_latine: ["Croix latine"],
    Croix_huguenote: ["Croix huguenote"],
    Etoile_david: ["Étoile de David"],
    Main_fatma: ["Main de Fatma"],
    Ancre: ["Ancre", "ancre", 4040201],
    Aigle: ["Aigle", "aigle"],
    Bacchus: ["Bacchus", "bacchus", 4040202],
    Bacchus_troue: ["Bacchus troué", "bacchus-troue"],
    Cornue: ["Cornue et ballon", null, 4040179],
    Chope: ["Chope de bière", "chope-de-biere"],
    Hibou: ["Chouette", "chouette", 4040209],
    Cocotte: ["Cocotte en papier"],
    Cupidon: ["Cupidon"],
    Ecureuil: ["Écureuil", "ecureuil", 4040241],
    Epi_faucille: ["Épi et faucille", "epi-et-faucille", 4040215],
    Fer: ["Fer à cheval", "fer-a-cheval", 4040217],
    Vigne: ["Feuille de vigne", "feuille-de-vigne", 4154983],
    Lys: ["Fleur de lys", "fleur-de-lys", 4040219],
    Fourchette: ["Fourchette", "fourchette", 4040220],
    Fraise: ["Fraise"],
    Marteaux: ["Marteau et maillet", null, 4040187],
    Nounours: ["Nounours", null, 4154985],
    Lacet: ["Lacet de cuir"],
    Lune: ["Lune"],
    Soleil: ["Soleil"],
    Pendu: ["Pendu", "pendu", 4040229],
    Plume: ["Plume", null, 4040230],
    Rose: ["Rose", "rose", 4040233],
    Raquette: ["Raquette de tennis", null, 4040232],
    Ballon: ["Ballon de football", "ballon-de-foot", 4040203],
    Skis: ["Skis"],
    Taureau: ["Tête de taureau"],
    Voilier: ["Voilier", "voilier", 4040240],
    Epee: ["Épée", null, 4040213],
    Fleche: ["Flèche", "fleche", 4040218],
    Lime: ["Lime", null, 4040223],
    Escargot: ["Escargot"],
    Orchidee: ["Orchidée", null, 4154986],
    Bordeaux: ["Bouteille de bordeaux", "bouteille-de-bordeaux", 4040204],
    Champagne: ["Bouteille de champagne", "bouteille-de-champagne", 4040205],
    Chauve_souris: ["Chauve-souris", "chauve-souris", 4040208],
    Cor: ["Cor de chasse", null, 4154982],
    Homard: ["Homard"],
    Pachyderme: ["Pachyderme", null, 4040227],
    Parapluie_ouvert: ["Parapluie ouvert"],
    Parapluie_envers: ["Parapluie fermé", null, 4040191],
    Poule: ["Poule", null, 4040231],
    Epingle_nourrice: ["Épingle à nourrice"],
    Singe: ["Singe", null, 4040235],
    Sou: ["Sou troué", "sous-troue", 4040236],
    Volant: ["Volant"],
    Cle_sol: ["Clé de sol", "cle-de-sol", 4040178],
    Mammouth: ["Mammouth", "mammouth", 4040225],
    Chardon: ["Chardon", "chardon", 4040207],
    Cigale: ["Cigale"],
    Cigogne: ["Cigogne", null, 4040210],
    Hermine: ["Hermine"],
    Houe: ["Houe"],
    Lion_dresse: ["Lion dressé", "lion-dresse", 4154984],
    Lion_passant: ["Lion passant"],
    Sabot: ["Sabot"],
    Sanglier: ["Sanglier", "sanglier", 4040234],
    Taste_vin: ["Taste-vin", null, 4040239],
    Anneaux: ["Anneaux olympiques", "anneaux-olympique"],
    Broche_president: ["Broche président", "broche-president", 4040556],
    Broche_vpg: ["Broche vice-président", "broche-vice-president", 4040557],
    Broche_secretaire: ["Broche secrétaire", "broche-secretaire", 4040558],
    Broche_tresorier: ["Broche trésorier", "broche-tresorier", 4040560],
    Faux: ["Faux", null, 4040216],
    Tortue: ["Tortue dorée", null, 4040565],
    Tortue_argent: ["Tortue argentée", "tortue-argentee", 4040564],
    Grenouille_argent: ["Grenouille argentée", null, 4040561],
    Croix_GC: ["Croix de Grand Chambellan", null, 4040594],
};

const ECUSSONS: Record<string, [chatte: string | null, folygraphie?: number]> = {
    "Aix-en-Provence": [null, 4154898],
    Alsace: [null, 4154940],
    Angers: [null, 4154900],
    Angoulême: [null, 4154901],
    Angoumois: [null, 4154941],
    Anjou: [null, 4154942],
    Aunis: [null, 4154945],
    Auvergne: [null, 4154946],
    Avignon: [null, 4154902],
    Berry: [null, 4154948],
    Besançon: [null, 4154903],
    Bordeaux: ["blason-bordeaux", 4154904],
    Bourbonnais: [null, 4154949],
    Bourgogne: [null, 4154950],
    Brest: [null, 4154905],
    Bretagne: [null, 4154951],
    Béarn: [null, 4154947],
    Caen: ["blason-caen", 4154906],
    Chambéry: [null, 4154907],
    Chaumont: ["blason-chaumont"],
    "Clermont-Ferrand": [null, 4154908],
    "Comté de Nice": [null, 4154968],
    Corse: ["blason-corse", 4154954],
    Dauphiné: [null, 4154955],
    Dijon: [null, 4154909],
    "Franche-Comté": [null, 4154958],
    Grenoble: [null, 4154911],
    Guyenne: [null, 4154960],
    "La Rochelle": [null, 4154912],
    Languedoc: [null, 4154962],
    "Le Mans": [null, 4154913],
    Lens: ["blason-lens"],
    Limoges: [null, 4154916],
    Lorraine: [null, 13485184],
    Lyon: [null, 4154917],
    Marseille: [null, 4154918],
    Metz: [null, 4154920],
    Montpellier: [null, 4154921],
    Nancy: [null, 13484947],
    Nantes: [null, 4154923],
    Nice: [null, 4154924],
    Orléanais: [null, 4154972],
    Orléans: [null, 4154925],
    Pau: ["blason-pau"],
    Perpignan: [null, 4154927],
    Poitiers: ["blason-poitier", 4154928],
    Provence: ["blason-provence", 4154975],
    Rennes: [null, 4154930],
    "Saint-Étienne": [null, 4154932],
    Saintonge: [null, 4154977],
    Savoie: [null, 4154978],
    Strasbourg: [null, 4154933],
    Toulon: [null, 4154934],
    Toulouse: [null, 4154935],
    Touraine: ["blason-touraine", 4154979],
    Tours: ["blason-tours", 4154936],
    Troyes: [null, 35850803],
    Amiens: ["blason-amiens", 4154899],
    Arras: ["blason-arras", 15873641],
    Artois: ["blason-artois", 4154943],
    Champagne: [null, 4154952],
    Compiègne: ["blason-compiegne"],
    Flandres: [null, 4154956],
    "Île-de-France": [null, 4154961],
    Lille: [null, 4154915],
    Normandie: [null, 4154971],
    Paris: [null, 4154926],
    Picardie: ["blason-picardie", 4154973],
    Reims: [null, 4154929],
    Rouen: [null, 4154931],
    Senlis: ["blason-senlis"],
    Valenciennes: [null, 15873675],
};

/** Velours étroit, pour les villes, les provinces et les associations. */
const VELOURS: Partial<Record<NomCouleur, Ligne>> = {
    vert: ["vert", "vert-16mm", 4040536],
    vertFonce: ["vert foncé", "vert-bouteille-16mm"],
    rouge: ["rouge", "rouge-16mm", 4040533],
    bleuRoi: ["bleu roi", "bleu-roi-16mm", 38794301],
    bleu: ["bleu clair", "bleu-clair-16mm"],
    bleuFonce: ["bleu foncé", null, 23071857],
    blanc: ["blanc", "blanc-16mm", 23071841],
    or: ["jaune", "jaune-16mm", 33532668],
    jaune: ["jaune", "jaune-16mm", 33532668],
    noir: ["noir", "noir-16mm", 29459701],
    violet: ["violet", "violet-16mm", 4040537],
    fuchsia: ["fuchsia", null, 4040531],
    roseClair: ["rose", "rose-16mm", 4040532],
};

/** Velours large, pour le circulaire et les croix. */
const VELOURS_LARGE: Partial<Record<NomCouleur, Ligne>> = {
    vert: ["vert", "vert-36mm", 4155052],
    marron: ["marron", "marron-36mm"],
    bordeaux: ["bordeaux", null, 4155048],
    rouge: ["rouge", "rouge-36mm", 4155051],
    violet: ["violet", null, 4155053],
    rose: ["rose", "rose-36mm", 43031493],
    bleuRoi: ["bleu roi", null, 38794311],
    noir: ["noir", null, 33532391],
};

/** Satin du circulaire. Le dernier numéro est celui du ruban étroit, pour un circulaire à deux couleurs. */
const SATIN: Partial<Record<NomCouleur, [nom: string, chatte: string | null, large?: number, etroit?: number]>> = {
    jaune: ["jaune", "jaune-25mm", 4155038, 4040493],
    orange: ["orange", "orange-25mm"],
    violet: ["violet", "violet-25mm", 4155047, 4040500],
    bleuRoi: ["bleu", null, 4155035, 4040490],
    bleu: ["bleu", null, 4155035, 4040490],
    blanc: ["blanc", null, 4155034, 4040488],
    marron: ["marron", null, 4155039, 4040494],
    rouge: ["rouge", null, 4155043, 4040496],
    argent: ["argenté", null, 4155032, 4040487],
    saumon: ["saumon", null, 4155044, 4040497],
    rose: ["rose", null, 4155042, 4040495],
    vertClair: ["vert clair", null, 4155045, 4040498],
    vertSport: ["vert foncé", null, 4155046, 4040499],
    noir: ["noir", null, 4040513, 26458541],
};

/** Numéros des lettres et des chiffres chez Folygraphie. */
const LETTRES: Record<"grand" | "petit", Record<string, number>> = {
    grand: {
        0: 4040246,
        1: 4040247,
        2: 4040248,
        3: 4040249,
        4: 4040250,
        5: 4040251,
        7: 4040253,
        8: 4040254,
        9: 4040255,
        A: 4040256,
        B: 4040257,
        C: 4040258,
        D: 4040259,
        E: 4040260,
        F: 4040261,
        G: 4040262,
        H: 4040263,
        I: 4040264,
        J: 4040265,
        K: 4040266,
        L: 4040267,
        M: 4040268,
        N: 4040269,
        O: 4040270,
        P: 4040271,
        Q: 4040272,
        R: 4040273,
        S: 4040274,
        T: 4040275,
        U: 4040276,
        V: 4040277,
        W: 4040278,
        X: 4040280,
        Y: 4040281,
        Z: 4040282,
    },
    petit: {
        0: 4040283,
        1: 4040284,
        2: 4040285,
        3: 4040286,
        4: 4040287,
        5: 4040288,
        6: 4040289,
        7: 4040290,
        8: 4040291,
        9: 4040292,
        A: 4040293,
        B: 4040294,
        C: 4040295,
        D: 4040296,
        E: 4040298,
        F: 4040299,
        G: 4040300,
        H: 4040301,
        I: 4040302,
        J: 4040304,
        K: 4040305,
        L: 4040306,
        M: 4040307,
        N: 4040308,
        O: 4040309,
        P: 4040310,
        Q: 4040311,
        R: 4040312,
        S: 4040313,
        T: 4040314,
        U: 4040316,
        V: 4040317,
        W: 4040318,
        X: 4040320,
        Y: 4040321,
        Z: 4040322,
    },
};

const article = (id: string, [nom, chatte, folygraphie]: Ligne): Article => ({ id, nom, chatte, folygraphie });

/** Article d'une pièce, selon son métal et sa hauteur en mm. */
export function articleInsigne(piece: string, metal: Metal = "or", mm = 20): Article | null {
    const [, caractere] = /^L_(\w)$/.exec(piece) ?? [];
    if (caractere) {
        const modele = mm < 14 ? "petit" : "grand";
        const sorte = /\d/.test(caractere) ? "Chiffre" : "Lettre";
        return article(`${piece} ${modele}`, [
            `${sorte} ${caractere}, ${modele} modèle`,
            `${sorte}-${caractere}`.toLowerCase(),
            LETTRES[modele][caractere],
        ]);
    }
    const cle = [
        piece,
        ...(piece === "Etoile" && mm < 15 ? ["petite"] : []),
        ...(metal === "argent" ? ["argent"] : []),
    ].join("_");
    const trouvee = INSIGNES[cle] ? cle : piece;
    return INSIGNES[trouvee] ? article(trouvee, INSIGNES[trouvee]) : null;
}

export const articleDrapeau = (pays: string) => article(`drapeau ${pays}`, [`Drapeau : ${pays}`]);
export const articleEcusson = (nom: string) => article(`écusson ${nom}`, [`Écusson ${nom}`, ...(ECUSSONS[nom] ?? [])]);

/** Article d'un ruban. « demi » : bande étroite d'un circulaire à plusieurs couleurs. */
export function articleRuban(
    teinte: string,
    matiere: Matiere = "velours",
    largeur: "etroit" | "large" | "demi" = "etroit",
) {
    const couleur = (Object.keys(COULEURS) as NomCouleur[]).find((nom) => COULEURS[nom] === teinte);
    const id = `ruban ${couleur} ${matiere} ${largeur}`;
    const satin = couleur && SATIN[couleur];
    if (matiere === "satin" && satin && largeur !== "etroit") {
        const [nom, chatte, large, etroit] = satin;
        return largeur === "demi"
            ? article(id, [`Ruban de satin ${nom}, étroit`, null, etroit])
            : article(id, [`Ruban de satin ${nom}`, chatte && `rubans-satin-${chatte}`, large]);
    }
    const velours = couleur && (largeur === "etroit" ? VELOURS : VELOURS_LARGE)[couleur];
    if (matiere === "velours" && velours) {
        const [nom, chatte, folygraphie] = velours;
        const suite = largeur === "etroit" ? "" : ", large";
        return article(id, [`Ruban de velours ${nom}${suite}`, chatte && `rubans-velour-${chatte}`, folygraphie]);
    }
    if (couleur === "bleuMoivre") return article(id, ["Ruban moivre bleu"]);
    if (couleur === "blanc" && matiere === "satin") return article(id, ["Ruban moivre blanc"]);
    const nom = couleur?.replace(/[A-Z]/g, (lettre) => ` ${lettre.toLowerCase()}`).replace("fonce", "foncé");
    return article(id, [`Ruban de ${matiere}${nom ? ` ${nom}` : ""}`]);
}

/** Liens directs vers un article, dans l'ordre des boutiques. */
export const liensArticle = (articleCherche: Article) =>
    BOUTIQUES.flatMap(({ cle, nom, article: adresse }) =>
        articleCherche[cle] ? [{ boutique: nom, url: `${adresse}${articleCherche[cle]}` }] : [],
    );
