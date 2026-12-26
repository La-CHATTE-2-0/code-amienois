import { CROIX, croixDe } from "../../../core/croixFaluche";
import { DOMAINES, FILIERES } from "../../../core/filieres";

/** Ligne d'une liste déroulante. */
export type Choix = { title: string; value: string };

/** Liste déroulante d'après des noms rangés par clé. vide : nom de la ligne « rien ». */
export const choix = (noms: Record<string, string>, vide?: string): Choix[] => [
    ...(vide ? [{ title: vide, value: "" }] : []),
    ...Object.entries(noms).map(([value, title]) => ({ title, value })),
];

/** Pareil, d'après des objets qui ont un nom. */
export const choixNommes = (liste: Record<string, { nom: string }>, vide?: string) =>
    choix(Object.fromEntries(Object.entries(liste).map(([cle, { nom }]) => [cle, nom])), vide);

/** Filières rangées par matière, avec la croix qu'elles peuvent porter. */
export const choixFilieres = (gardees = Object.keys(FILIERES)) =>
    Object.entries(DOMAINES).flatMap(([title, cles]) => {
        const lignes = cles
            .filter((cle) => gardees.includes(cle))
            .map((value) => {
                const croix = CROIX[croixDe(value)];
                return { title: FILIERES[value].nom, value, props: { subtitle: croix && `Croix : ${croix.nom}` } };
            });
        return lignes.length ? [{ type: "subheader", title }, ...lignes] : [];
    });

const sansAccent = (texte: string) =>
    texte
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

/** Place du texte tapé, ou -1 : « compiegne » trouve Compiègne. */
export const chercher = (texte: string, tape: string) => sansAccent(texte).indexOf(sansAccent(tape.trim()));
