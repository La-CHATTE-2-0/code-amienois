import { COULEURS, type NomCouleur } from "./couleursFaluche";

export interface Province {
    couleurs: string[];
    /** Présente dans la liste de faluche.app, vers laquelle le code renvoie, mais pas à l'article 10. */
    horsCode?: boolean;
    note?: string;
}

export interface Ville extends Province {
    province: string;
    /** Couleurs du ruban de ville d'étude, si elles diffèrent de celles de la ville de naissance. */
    etude?: string[];
}

const teintes = (noms: string) => noms.split(" ").map((nom) => COULEURS[nom as NomCouleur]);

type Precisions = { note?: string; etude?: string[] };
type LigneProvince = [nom: string, couleurs: string, precisions?: Precisions];
type LigneVille = [province: string, couleurs: string, villes: string[], precisions?: Precisions];

const provinces = (lignes: LigneProvince[], horsCode?: boolean) =>
    lignes.map(([nom, couleurs, precisions]): [string, Province] => [
        nom,
        { couleurs: teintes(couleurs), horsCode, ...precisions },
    ]);
const villes = (lignes: LigneVille[], horsCode?: boolean) =>
    lignes.flatMap(([province, couleurs, noms, precisions]) =>
        noms.map((nom): [string, Ville] => [nom, { province, couleurs: teintes(couleurs), horsCode, ...precisions }]),
    );

/** Couleurs de l'article 10, première couleur en haut du ruban. */
const PROVINCES_CODE: LigneProvince[] = [
    ["Artois", "bleuRoi or"],
    ["Champagne", "bleu blanc"],
    ["Flandres", "or noir"],
    ["Île-de-France", "bleuRoi or"],
    ["Normandie", "rouge or"],
    ["Picardie", "bleu blanc"],
];

const VILLES_CODE: LigneVille[] = [
    ["Picardie", "bleuRoi rouge", ["Abbeville"]],
    ["Picardie", "rouge bleuRoi", ["Amiens"]],
    ["Picardie", "rouge blanc", ["Beauvais", "Noyon"]],
    ["Picardie", "bleuRoi or", ["Compiègne", "Creil", "Doullens"]],
    ["Picardie", "bleu blanc", ["Hirson", "Laon", "Soissons"]],
    ["Picardie", "blanc bleu", ["Saint-Quentin"]],
    ["Picardie", "rouge or", ["Senlis"]],
    ["Artois", "rouge or", ["Arras"]],
    ["Flandres", "rouge blanc", ["Lille"]],
    ["Flandres", "rouge or", ["Valenciennes"]],
    ["Île-de-France", "bleuRoi rouge", ["Paris"]],
    ["Champagne", "bleuRoi blanc", ["Reims"]],
    ["Normandie", "bleuRoi rouge", ["Rouen"]],
];

/** Couleurs de la liste de faluche.app, pour les villes et provinces absentes du code. */
const PROVINCES_AUTRES: LigneProvince[] = [
    ["Alsace", "rouge blanc"],
    ["Angoumois", "rouge jaune"],
    ["Anjou", "rouge bleu"],
    ["Aunis", "rouge or"],
    ["Auvergne", "jaune rouge vertFonce"],
    ["Béarn", "jaune rouge"],
    ["Berry", "bleu rouge"],
    ["Bigorre", "rouge jaune"],
    ["Bourbonnais", "jaune rouge bleu"],
    ["Bourgogne", "rouge bleu jaune"],
    ["Bretagne", "blanc noir"],
    ["Catalogne", "rouge or"],
    ["Comté de Nice", "bleu jaune"],
    ["Cornouaille", "bleu blanc"],
    ["Corse", "blanc noir"],
    ["Dauphiné", "bleu jaune"],
    ["Forez", "rouge jaune"],
    ["Franche-Comté", "bleu jaune"],
    ["Guyenne", "rouge jaune"],
    ["Languedoc", "rouge jaune"],
    ["Limousin", "blanc rouge"],
    ["Lorraine", "rouge or"],
    ["Lyonnais", "rouge bleuRoi"],
    ["Maine", "rouge or"],
    ["Occitanie", "rouge jaune"],
    ["Orléanais", "bleu or"],
    ["Poitou", "rouge or", { note: "Rubans tressés à Poitiers" }],
    ["Provence", "jaune rouge"],
    ["Saintonge", "bleu blanc"],
    ["Savoie", "rouge blanc"],
    ["Territoire de Belfort", "bleu jaune"],
    ["Touraine", "bleu rouge"],
];

const VILLES_AUTRES: LigneVille[] = [
    ["Alsace", "rouge vert", ["Colmar"]],
    ["Alsace", "rouge blanc", ["Mulhouse"]],
    ["Alsace", "blanc rouge", ["Strasbourg"]],
    ["Angoumois", "bleu blanc jaune", ["Angoulême"]],
    ["Anjou", "rouge bleuRoi", ["Angers"]],
    ["Aunis", "bleuRoi blanc", ["La Rochelle"]],
    ["Auvergne", "bleu rouge", ["Clermont-Ferrand"]],
    ["Béarn", "bleuRoi or", ["Pau"]],
    ["Berry", "vert jaune rouge", ["Châteauroux"]],
    ["Bigorre", "jaune rouge", ["Tarbes"]],
    ["Bourbonnais", "jaune bleu", ["Vichy"]],
    ["Bourgogne", "rouge bleuRoi", ["Dijon"]],
    ["Bretagne", "or bleu", ["Brest"]],
    ["Bretagne", "rouge bleu", ["Lorient", "Nantes"]],
    ["Bretagne", "blanc noir", ["Rennes"]],
    ["Catalogne", "rouge or", ["Perpignan"]],
    ["Champagne", "bleu jaune", ["Châlons-en-Champagne"]],
    ["Champagne", "rouge bleu", ["Chaumont", "Romilly-sur-Seine"]],
    ["Champagne", "bleu rouge", ["Langres"]],
    ["Champagne", "vert blanc", ["Sedan"]],
    ["Champagne", "bleu blanc", ["Troyes"]],
    ["Comté de Nice", "rouge noir", ["Nice"]],
    ["Cornouaille", "bleu blanc", ["Quimper"]],
    ["Corse", "bleu blanc", ["Bastia"]],
    ["Dauphiné", "jaune rouge", ["Grenoble"]],
    ["Dauphiné", "bleu blanc", ["Romans-sur-Isère"]],
    ["Dauphiné", "blanc rouge", ["Valence"]],
    ["Dauphiné", "vert bleu jaune", ["Voiron"]],
    ["Flandres", "bleu or", ["Lens"]],
    ["Flandres", "bleu jaune", ["Roubaix"]],
    ["Flandres", "blanc noir", ["Tourcoing"]],
    ["Forez", "bleu jaune", ["Saint-Étienne"]],
    ["Franche-Comté", "rouge jaune noir", ["Besançon"]],
    ["Guyenne", "rouge blanc", ["Agen"]],
    ["Guyenne", "bordeaux bleu", ["Bordeaux"]],
    ["Languedoc", "rouge bleuRoi", ["Béziers"]],
    ["Languedoc", "blanc rouge", ["Montpellier"]],
    ["Languedoc", "rouge vert", ["Nîmes"]],
    ["Limousin", "rouge bleu", ["Limoges"]],
    ["Lorraine", "noir blanc", ["Metz"]],
    ["Lorraine", "violet blanc", ["Nancy"]],
    ["Lyonnais", "rouge bleuRoi", ["Lyon"]],
    ["Lyonnais", "rouge jaune", ["Villeurbanne"]],
    ["Maine", "rouge or", ["Le Mans"]],
    ["Normandie", "jaune rouge", ["Caen"]],
    ["Normandie", "bleuRoi blanc", ["Le Havre"]],
    ["Occitanie", "rouge jaune", ["Albi"]],
    ["Occitanie", "bleuRoi rouge", ["Toulouse"]],
    ["Orléanais", "or bleu", ["Blois"]],
    ["Orléanais", "rouge or", ["Orléans"]],
    ["Périgord", "rouge blanc", ["Périgueux"]],
    ["Poitou", "blanc noir", ["Niort"]],
    ["Poitou", "bleuRoi rouge", ["Poitiers"], { etude: teintes("noir blanc bleu"), note: "Rubans tressés à Poitiers" }],
    ["Provence", "jaune rouge", ["Aix-en-Provence"]],
    ["Provence", "rouge or", ["Avignon"]],
    ["Provence", "bleuRoi jaune", ["Cannes"]],
    ["Provence", "rouge blanc", ["Draguignan"]],
    ["Provence", "bleu blanc", ["Marseille"]],
    ["Provence", "bleu jaune", ["Toulon"]],
    ["Provence", "rouge blanc rouge", ["Saint-Tropez"], { note: "Ou bleu et or, selon l'hôpital de naissance" }],
    ["Saintonge", "bleu jaune", ["Royan"]],
    ["Savoie", "rouge jaune", ["Aix-les-Bains"]],
    ["Savoie", "bleu blanc", ["Albertville"]],
    ["Savoie", "blanc rouge", ["Annecy", "Chambéry"]],
    ["Territoire de Belfort", "bleu jaune", ["Belfort"]],
    ["Touraine", "rouge or", ["Chinon"]],
    ["Touraine", "noir bleu", ["Tours"]],
];

export const PROVINCES: Record<string, Province> = Object.fromEntries([
    ...provinces(PROVINCES_CODE),
    ...provinces(PROVINCES_AUTRES, true),
]);
export const VILLES: Record<string, Ville> = Object.fromEntries([
    ...villes(VILLES_CODE),
    ...villes(VILLES_AUTRES, true),
]);

/** Provinces dont l'écusson n'a pas été trouvé. */
const SANS_IMAGE = ["Bigorre", "Lyonnais", "Maine"];

/** Image de l'écusson : photo de l'article 10, ou image de faluche.app pour les autres lieux. */
export function imageEcusson(nom: string): string | null {
    const lieu = VILLES[nom] ?? PROVINCES[nom];
    if (!lieu || SANS_IMAGE.includes(nom)) return null;
    if (lieu.horsCode) {
        const fichier = nom
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/gi, "-");
        return `/images/ecussons/${fichier.toLowerCase()}.webp`;
    }
    return `/images/ecussons/${nom === "Île-de-France" ? "ile de france" : nom.toLowerCase()}.png`;
}
