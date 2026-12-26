import { COULEURS as C, type Matiere, type Metal } from "./couleursFaluche";
import { ANNEES_MAX, sigleAnnee } from "./cursus";
import { DRAPEAUX } from "./drapeaux";
import { estEnLettres, type Filiere, FILIERES, filiereDe, nomTissu, SPECIALITES } from "./filieres";
import type { Annee, AutresEtudes, Etudes, Reponses, SignesAnnee } from "./reponsesFaluche";

/** Insigne du circulaire. */
export interface PieceCirculaire {
    piece: string;
    /** Rapport à la taille du modèle. */
    taille: number;
    metal: Metal;
    envers?: boolean;
    /** Petit chiffre posé en bas du ruban. */
    bas?: boolean;
    /** Première lettre d'un mot, après une espace. */
    espace?: boolean;
}

/** Drapeau posé sous une étoile. */
export interface DrapeauCirculaire {
    drapeau: string;
    taille: number;
}

/** Insignes qui se lisent ensemble. */
export interface GroupeCirculaire {
    cle: string;
    pieces: PieceCirculaire[];
    /** Initiales logées dans le creux de l'emblème, avec leur propre ligne de lecture. */
    dans?: { cle: string; texte: string };
    /** Écart réduit avec le voisin, s'il est serré lui aussi. */
    serre?: boolean;
    /** Couleur du moivre cousu sous l'étoile. */
    moivre?: string;
    /** Ruban noir sous l'étoile : faluche perdue ou volée. */
    noir?: boolean;
    /** Quille pendue au ruban. */
    quille?: boolean;
    /** Petits signes sous l'étoile, ou deuxième ligne du surnom. */
    sous?: (PieceCirculaire | DrapeauCirculaire)[];
}

/** Partie du ruban circulaire, depuis un groupe d'insignes ; « null » : depuis la couture. */
export interface SectionCirculaire {
    cle: string;
    matiere: Matiere;
    couleurs: string[];
    de: string | null;
}

/** Ruban mince sur le bord supérieur : tout le tour, ou d'un groupe d'insignes à un autre. */
export interface Lisere {
    cle: string;
    matiere: Matiere;
    couleurs: string[];
    entre?: [de: string, a: string];
}

export type Zone = "circulaire" | "rubans" | "velours" | "croix" | "ordres";

export interface LigneLecture {
    /** Ce que la ligne décrit sur la faluche, vide si rien n'est posé. */
    cle: string;
    zone: Zone;
    quoi: string;
    /** Ce que ça raconte de la personne, en une phrase courte. */
    sens: string;
    /** Il manque un choix, ou deux choix ne vont pas ensemble. */
    aConfirmer: boolean;
}

export type Dire = (cle: string, zone: Zone, quoi: string, sens: string, aConfirmer?: boolean) => void;

/** Une suite d'études, avec sa place sur le circulaire. */
export interface SuiteEtudes extends Etudes {
    /** Début des clés de ses insignes. */
    id: string;
    quand: "" | AutresEtudes["quand"];
    /** Études du baptême : leur emblème est au milieu du front. */
    principale: boolean;
    description: Filiere;
    /** Filière qui donne sa couleur au ruban. */
    teinte: Filiere;
    /** Première et dernière année marquées. */
    debut: number;
    derniere: number;
    /** Première année de santé marquée par une tête de mort sur fémurs. */
    concours: boolean;
    /** Première année de santé non marquée. */
    cachee: boolean;
    /** Encore en première année de santé. */
    prepa: boolean;
    /** Filière de santé où mène une LAS réussie. */
    recu?: Filiere;
}

/** Longueur du surnom, espaces compris. */
export const SURNOM_MAX = 24;
/** Une année peut être faite jusqu'à quatre fois. */
export const FOIS_MAX = 4;

export const ordinal = (n: number) => (n === 1 ? "1re" : `${n}e`);
/** Lettres et chiffres seuls, sans accent, en capitales. */
export const capitales = (texte: string, max: number) =>
    texte
        .normalize("NFD")
        .replace(/[^a-z0-9]/gi, "")
        .toUpperCase()
        .slice(0, max);
/** Année en entier, de 1950 à 2099, ou null. Deux chiffres suffisent : 17 pour 2017, 98 pour 1998. */
export function lireAnnee(saisie: Annee): number | null {
    const chiffres = String(saisie).trim();
    if (!/^(\d{2}|\d{4})$/.test(chiffres)) return null;
    const annee = chiffres.length === 4 ? +chiffres : +chiffres + (+chiffres < 50 ? 2000 : 1900);
    return annee >= 1950 && annee <= 2099 ? annee : null;
}
/** Sans majuscule au début, sauf pour un sigle. */
export const minuscule = (texte: string) => texte.replace(/^\p{Lu}(?!\p{Lu})/u, (lettre) => lettre.toLowerCase());
export const deuxChiffres = (annee: number) => String(annee).slice(-2);

const lettres = (texte: string, taille: number, plus: Partial<PieceCirculaire> = {}) =>
    [...texte].map((c): PieceCirculaire => ({ piece: `L_${c}`, taille, metal: "or", ...plus }));

const estPass = (x?: SuiteEtudes) => x?.filiere === "prepaSante" && x.fin !== "abandon";
const aConcours = (x?: SuiteEtudes) => !!x?.description.concours;
const aTenteLas = (x?: SuiteEtudes) => !!x && x.las.length > 0 && !x.description.sante;

function suiteDe(etudes: Etudes, id: string, quand: SuiteEtudes["quand"], concours = false): SuiteEtudes {
    const description = filiereDe(etudes.filiere, etudes.rattachement);
    return {
        ...etudes,
        id,
        quand,
        principale: !quand,
        description,
        teinte: description,
        // Entrée directe en master ou en doctorat
        debut: description.sante ? 1 : (description.cycles[etudes.entree]?.de ?? 1),
        derniere: 0,
        concours,
        cachee: false,
        prepa: false,
    };
}

/** Une PACES ou un PASS validé juste avant une filière de santé devient la première année de cette filière. */
function reunirPass(suites: SuiteEtudes[]): SuiteEtudes[] {
    return suites.filter((x, i) => {
        const suivante = suites[i + 1];
        if (x.principale || !estPass(x) || !aConcours(suivante)) return true;
        suivante.concours = true;
        suivante.fois = { ...suivante.fois, 1: x.fois[1] ?? 1 };
        suivante.annee = suivante.annee ? Math.max(2, suivante.annee) : 0;
        suivante.prive = x.prive;
        return false;
    });
}

/** Les études dans l'ordre, avec les règles du schéma PASS/LAS (article 7). Les doubles cursus sont à la fin. */
export function enchainer(reponses: Reponses): SuiteEtudes[] {
    const autres = (quand: AutresEtudes["quand"]) =>
        reponses.parcours
            .map((x, i) => suiteDe(x, `p${i + 1}_`, x.quand))
            .filter((x) => x.quand === quand && FILIERES[x.filiere]);
    const chaine = reunirPass([...autres("avant"), suiteDe(reponses, "", "", reponses.concours), ...autres("apres")]);

    chaine.forEach((x, i) => {
        const avant = chaine[i - 1];
        const suivante = chaine[i + 1];
        const lasReussie = aTenteLas(avant) && aConcours(x);
        if (lasReussie) avant.recu = x.description;
        const enPremiere = aConcours(x) && x.concours && !lasReussie && !estPass(avant);
        x.cachee = enPremiere && !!x.description.concoursCache;
        x.concours = enPremiere && !x.cachee;
        if (lasReussie || estPass(avant) || x.cachee) x.debut = Math.max(2, x.debut);
        if (estPass(x) && aConcours(suivante) && !suivante.description.concoursCache) x.teinte = suivante.description;
    });

    const suites = [...chaine, ...autres("double")];
    for (const x of suites) {
        // Année pas encore choisie : aucune étoile
        x.derniere = x.annee ? Math.max(x.debut, Math.min(ANNEES_MAX, x.annee)) : x.debut - 1;
        x.prepa = x.concours && x.derniere === 1;
        if (x.prepa) x.teinte = FILIERES.prepaSante;
        x.las = x.description.sante ? [] : x.las.filter((annee) => annee >= x.debut && annee <= x.derniere);
    }
    return suites;
}

export const BACS: Record<string, { nom: string; pieces: string[]; signe: string; min?: number; max?: number }> = {
    "S-SVT": {
        nom: "Scientifique, spécialité SVT",
        pieces: ["Phi", "Epsilon"],
        signe: "φε",
        max: 2020,
    },
    S: { nom: "Scientifique, autre spécialité", pieces: ["Epsilon"], signe: "ε", max: 2020 },
    ES: { nom: "Économique et social", pieces: ["Beta"], signe: "β", max: 2020 },
    L: { nom: "Littéraire", pieces: ["Phi"], signe: "φ", max: 2020 },
    G: { nom: "Général (depuis 2021)", pieces: ["Gamma"], signe: "γ", min: 2021 },
    autre: { nom: "Autre bac (initiales)", pieces: [], signe: "" },
};

/** Un surnom de plusieurs mots tient sur deux lignes, aussi courtes que possible. */
function composerSurnom(mots: string[]): Pick<GroupeCirculaire, "pieces" | "sous"> {
    const ligne = (suite: string[]) =>
        suite.flatMap((mot, rang) =>
            lettres(mot, 0.45).map((lettre, i) => (rang && !i ? { ...lettre, espace: true } : lettre)),
        );
    if (mots.length < 2) return { pieces: ligne(mots) };
    const largeur = (coupe: number) =>
        Math.max(mots.slice(0, coupe).join(" ").length, mots.slice(coupe).join(" ").length);
    const coupe = mots.map((_, i) => i + 1).reduce((a, b) => (b < mots.length && largeur(b) < largeur(a) ? b : a));
    return { pieces: ligne(mots.slice(0, coupe)), sous: ligne(mots.slice(coupe)) };
}

/** Surnom, initiales et bac, avant les études. */
export function composerIdentite(r: Reponses, dire: Dire): GroupeCirculaire[] {
    const groupes: GroupeCirculaire[] = [];
    const surnom = r.surnom
        .split(/[\s'’-]+/)
        .map((mot) => capitales(mot, SURNOM_MAX))
        .filter(Boolean);
    if (surnom.length) {
        groupes.push({ cle: "surnom", ...composerSurnom(surnom) });
        dire("surnom", "circulaire", surnom.join(" "), "son surnom de faluchard");
    }
    const initiales = capitales(r.initiales, 4);
    if (initiales) {
        groupes.push({ cle: "initiales", pieces: lettres(initiales, 1) });
        dire("initiales", "circulaire", `Initiales ${initiales}`, "son nom");
    }

    const bac = BACS[r.bac];
    if (!bac) return groupes;
    const annee = lireAnnee(r.bacAnnee);
    const signe = bac.signe || capitales(r.bacInitiales, 6);
    if (signe) {
        const pieces: PieceCirculaire[] = bac.pieces.length
            ? bac.pieces.map((piece) => ({ piece, taille: 1, metal: "or" }))
            : lettres(signe, 0.6);
        const serie = bac.signe && ` ${minuscule(bac.nom).replace(/,? (autre spécialité|\().*/, "")}`;
        const quoi = `Bac ${signe}${annee ? ` ${deuxChiffres(annee)}` : ""}`;
        dire("bac", "circulaire", quoi, `bac${serie}${annee ? ` obtenu en ${annee}` : ""}`);
        if (r.bacPlus) {
            pieces.push(...lettres(r.bacPlus, 0.6));
            dire("bac", "circulaire", `Lettre ${r.bacPlus}`, r.bacPlus === "I" ? "bac international" : "capacitaire");
        }
        if (annee) pieces.push(...lettres(deuxChiffres(annee), 0.5, { bas: true }));
        groupes.push({ cle: "bac", pieces });
    }
    if (annee && ((bac.max && annee > bac.max) || (bac.min && annee < bac.min))) {
        const sens = bac.max
            ? "ce bac s'arrête en 2020, puis vient le bac général (gamma)"
            : "le gamma ne vaut que depuis 2021";
        dire("bac", "circulaire", "Bac et année ne vont pas ensemble", sens, true);
    }
    return groupes;
}

function direRuban(x: SuiteEtudes, seule: boolean, dire: Dire) {
    const { description: f, teinte } = x;
    let sens = f.nom;
    if (x.prepa) sens = `première année de santé, pour entrer en ${f.nom}`;
    else if (teinte !== f) sens = `${f.nom}, réussie pour entrer en ${teinte.nom}`;
    dire(
        x.principale ? "circulaire" : `${x.id}ruban`,
        "circulaire",
        `${seule ? "Circulaire" : "Partie du circulaire"} en ${nomTissu(teinte)}`,
        sens,
    );
}

interface Contexte {
    dire: Dire;
    groupes: GroupeCirculaire[];
    liseres: Lisere[];
    /** Une seule suite d'études : inutile de rappeler la filière à chaque étoile. */
    unique: boolean;
    /** La PACES est devenue le PASS en 2020. */
    bacDepuis2020: boolean;
    /** Établissement du dernier moivre posé. */
    prive: boolean | null;
}

/** Dernière année validée par une équivalence : celle qui la suit, ou celle d'où l'on part si elle n'était pas validée. */
export const niveauAtteint = (annee: number, { equivalences = 0, niveau = 0 }: SignesAnnee) =>
    Math.min(ANNEES_MAX, Math.max(annee, Math.min(niveau || Infinity, annee + equivalences)));

/** Établissement privé cette année-là, pour des études commencées à l'année debut. */
export function estPrive({ prive, signes }: Etudes, debut: number, annee: number): boolean {
    for (let x = annee; x > debut; x--) {
        const change = signes[x]?.prive;
        if (change !== undefined) return change;
    }
    return prive;
}

/** Étoiles et signes d'une suite d'études, année par année. */
function composerEtudes(x: SuiteEtudes, contexte: Contexte) {
    const { dire, groupes, liseres } = contexte;
    const { description: f, id, debut, derniere } = x;
    const petit = x.quand === "double";
    const taille = petit ? 0.62 : 1;
    const signesDe = (annee: number): SignesAnnee => x.signes[annee] ?? {};

    const poser = (cle: string, pieces: PieceCirculaire[], plus: Partial<GroupeCirculaire> = {}) => {
        const groupe = { cle: `${id}${cle}`, pieces, ...plus };
        groupes.push(groupe);
        return groupe;
    };
    const piece = (nom: string, rapport = 1, metal: Metal = "or"): PieceCirculaire => ({
        piece: nom,
        taille: rapport * taille,
        metal,
    });
    const signe = (cle: string, nom: string, quoi: string, sens: string) => {
        poser(cle, [piece(nom)], { serre: true });
        dire(`${id}${cle}`, "circulaire", quoi, sens);
    };

    const regiment = f.regiment ? capitales(x.regiment, 5) : "";
    // En double cursus, les lettres sont déjà petites
    const petitesLettres = x.lettres === "petites" && !petit && estEnLettres(f);
    const poserEmbleme = (cle = "embleme", cleSpecialite = "specialite") => {
        const pieces = f.regiment ? [...regiment].map((c) => `L_${c}`) : f.embleme.pieces;
        if (pieces.length)
            poser(
                cle,
                pieces.map((nom) => piece(nom, petitesLettres ? 0.5 : f.embleme.taille)),
                initiales ? { dans: { cle: `${id}${cleSpecialite}`, texte: initiales } } : {},
            );
        return pieces.length > 0;
    };

    const specialite = SPECIALITES[x.specialite] ?? "";
    const initiales = !f.specialite
        ? ""
        : specialite
          ? x.specialite
          : x.specialite
            ? capitales(x.specialiteInitiales, 5)
            : "";
    /** Dans chaque emblème. */
    const direSpecialite = (cle = "specialite") => {
        if (!initiales) return;
        const sens = specialite ? `spécialité ${minuscule(specialite)}` : `sa spécialité en ${f.nom.toLowerCase()}`;
        dire(`${id}${cle}`, "circulaire", `Lettre${initiales.length > 1 ? "s" : ""} ${initiales}`, sens);
    };

    if (!x.prepa) {
        const pose = poserEmbleme();
        const quoi = regiment ? `Initiales du régiment : ${regiment}` : f.embleme.nom;
        const sens = `filière ${f.nom}${petit ? ", en double cursus" : ""}`;
        dire(`${id}embleme`, "circulaire", quoi, pose ? sens : "à remplir dans le formulaire", !pose);
    }
    if (!x.prepa) direSpecialite();
    if (x.concours) {
        poser("concours", [piece("Tete_femurs")]);
        const examen = contexte.bacDepuis2020 ? "PASS" : "PACES";
        dire(`${id}concours`, "circulaire", "Tête de mort sur fémurs croisés", `première année en ${examen}`);
    }

    let lisere: Lisere | undefined;
    /** Dernière année validée ou débutée. */
    let atteinte = debut;
    for (let annee = debut; annee <= derniere; annee = atteinte + 1) {
        const signes = signesDe(annee);
        const nieme = ordinal(annee);
        const cycle = f.cycles.find(({ insigne, de }) => insigne && de > atteinte && de <= annee);
        if (cycle) {
            poserEmbleme(`embleme${annee}`, `specialite${annee}`);
            const quoi = f.regiment ? `Initiales du régiment : ${regiment}` : f.embleme.nom;
            dire(`${id}embleme${annee}`, "circulaire", quoi, `passage en ${minuscule(cycle.nom)}`);
            direSpecialite(`specialite${annee}`);
        }

        const cle = `${id}annee${annee}`;
        const etoile = poser(`annee${annee}`, [signes.equivalence ? piece("L_E", 0.5) : piece("Etoile")], {
            serre: true,
            ...signesSous(signes, taille),
        });
        // Le moivre suit toujours l'emblème de baptême ; ensuite, un nouveau si l'établissement change
        const prive = estPrive(x, debut, annee);
        const premier = x.principale && annee === debut;
        if (premier || (!petit && contexte.prive !== null && contexte.prive !== prive)) {
            etoile.moivre = prive ? C.blanc : C.bleuMoivre;
            const secteur = prive ? "privé" : "public";
            const sens = contexte.prive === null ? `études dans le ${secteur}` : `passage dans le ${secteur}`;
            dire(cle, "circulaire", `Moivre ${prive ? "blanc" : "bleu"}`, sens);
            contexte.prive = prive;
        }
        direAnnee(annee);

        const refaite = Math.min(FOIS_MAX, x.fois[annee] ?? 1);
        for (let i = 1; !signes.equivalence && i < refaite; i++) {
            const suffixe = `annee${annee}r${i > 1 ? i : ""}`;
            poser(suffixe, [piece("Etoile", 1, "argent")], { serre: true });
            const refait = ["redoublé", "triplé", "quadruplé"][i - 1];
            dire(`${id}${suffixe}`, "circulaire", "Étoile argentée", `a ${refait} sa ${nieme} année`);
        }
        if (signes.major) {
            signe(`major${annee}`, "Large_palme", "Large palme", `major de promo en ${nieme} année`);
        }
        if (signes.rattrapage) {
            signe(`rattrapage${annee}`, "Vache", "Tête de vache", `a eu sa ${nieme} année aux rattrapages`);
        }
        // LAS : liseré au-dessus des étoiles des années où le concours est tenté
        if (x.las.includes(annee)) {
            const fin = groupes[groupes.length - 1].cle;
            if (lisere?.entre && x.las.includes(annee - 1)) lisere.entre[1] = fin;
            else {
                const { couleurs, matiere } = x.recu ?? FILIERES.prepaSante;
                lisere = { cle: `${id}las${annee}`, couleurs, matiere, entre: [cle, fin] };
                liseres.push(lisere);
            }
        }
        atteinte = poserSuite(annee);
    }
    if (x.fin === "cycle" && !x.diplomes.includes(atteinte)) {
        signe("fin", "Simple_palme", "Simple palme", "fin de cycle, sans diplôme");
    }
    if (x.fin === "abandon") {
        const pass = x.filiere === "prepaSante";
        const sens = pass ? "première année de santé non validée" : `a abandonné la filière ${f.nom}`;
        signe("fin", "Tete_mort", "Tête de mort", sens);
    }
    if (x.agregation || x.capes) {
        const reussis = [
            ...(x.agregation ? [{ lettre: "a", nom: "l'agrégation" }] : []),
            ...(x.capes ? [{ lettre: "c", nom: "le CAPES" }] : []),
        ];
        const petites = reussis.map(({ lettre }) => piece(`Petit_${lettre}`));
        poser("prof", [...petites, piece("Simple_palme", 0.8)], { serre: true });
        dire(
            `${id}prof`,
            "circulaire",
            `Petit ${reussis.map(({ lettre }) => lettre).join(" et petit ")}`,
            `a réussi ${reussis.map(({ nom }) => nom).join(" et ")}`,
        );
    }
    for (const { cle } of liseres.filter((l) => l.entre && l.cle.startsWith(`${id}las`))) {
        dire(
            cle,
            "circulaire",
            `Liseré ${x.recu ? `en ${nomTissu(x.recu)}` : "marron"}`,
            x.recu ? `concours de santé réussi en LAS, entrée en ${x.recu.nom}` : "concours de santé tenté en LAS",
        );
    }

    function poserDiplome(annee: number) {
        if (!x.diplomes.includes(annee)) return;
        const nom = f.diplomes[annee] ? ` (${minuscule(f.diplomes[annee])})` : ` en ${ordinal(annee)} année`;
        signe(`diplome${annee}`, "Double_palme", "Double palme", `a eu son diplôme${nom}`);
    }

    /** Après une année : diplôme, années sabbatiques, puis équivalence. Rend la dernière année validée. */
    function poserSuite(annee: number): number {
        const { sabbatique = 0, equivalences = 0 } = signesDe(annee);
        const niveau = equivalences ? niveauAtteint(annee, signesDe(annee)) : annee;
        // Une équivalence peut aussi valider l'année d'où l'on part : le diplôme vient alors après
        if (!equivalences || niveau > annee) poserDiplome(annee);
        if (sabbatique) {
            poser(`sabbatique${annee}`, Array(sabbatique).fill(piece("L_0", 0.5)), { serre: true });
            const [quoi, combien] =
                sabbatique > 1
                    ? [`${sabbatique} petits 0`, `${sabbatique} années sabbatiques`]
                    : ["Petit 0", "année sabbatique"];
            dire(`${id}sabbatique${annee}`, "circulaire", quoi, `${combien} après la ${ordinal(annee)} année`);
        }
        if (!equivalences) return annee;
        poser(`equivalence${annee}`, Array(equivalences).fill(piece("L_E", 0.5)), { serre: true });
        const [quoi, ans] = equivalences > 1 ? [`${equivalences} petits E`, "ans"] : ["Petit E", "an"];
        dire(`${id}equivalence${annee}`, "circulaire", quoi, `équivalence de ${equivalences} ${ans}`);
        for (let passee = annee + 1; passee < niveau; passee++) poserDiplome(passee);
        if (niveau > annee) return poserSuite(niveau);
        poserDiplome(annee);
        return annee;
    }

    /** Lecture d'une étoile et de ce qui l'accompagne. */
    function direAnnee(annee: number) {
        const cle = `${id}annee${annee}`;
        const nieme = ordinal(annee);
        const { equivalence, perte, alternance, etranger, quille } = signesDe(annee);
        if (equivalence) dire(cle, "circulaire", "Petit E", `${nieme} année obtenue par équivalence`);
        else {
            const sigle = sigleAnnee(f, annee);
            const filiere = contexte.unique ? "" : `, ${f.nom}`;
            // En pharmacie, la première année ne se marque pas
            const apres = x.cachee && annee === debut ? ", après la PACES ou le PASS" : "";
            const sens = `${nieme} année${sigle ? ` (${sigle})` : ""}${filiere}${apres}`;
            dire(cle, "circulaire", "Étoile dorée", sens);
        }
        if (perte) dire(cle, "circulaire", "Ruban noir", `faluche perdue ou volée en ${nieme} année`);
        if (alternance) dire(cle, "circulaire", "Petit A", `${nieme} année en alternance`);
        if (etranger && DRAPEAUX[etranger]) {
            dire(cle, "circulaire", `Drapeau, ${etranger}`, `${nieme} année à l'étranger`);
        }
        if (quille) {
            const sens = `service militaire ou civique en ${nieme} année`;
            dire(`${id}quille${annee}`, "circulaire", "Quille", sens);
        }
    }
}

/** Ce qui se pose sous l'étoile d'une année. */
function signesSous({ alternance, etranger, perte, quille }: SignesAnnee, taille: number): Partial<GroupeCirculaire> {
    const sous: GroupeCirculaire["sous"] = [];
    if (alternance) sous.push({ piece: "L_A", taille: 0.42 * taille, metal: "or" });
    if (etranger && DRAPEAUX[etranger]) sous.push({ drapeau: etranger, taille });
    return { ...(sous.length ? { sous } : {}), ...(perte ? { noir: true } : {}), ...(quille ? { quille: true } : {}) };
}

export interface CirculaireEtudes {
    /** Filière de baptême. */
    principale: SuiteEtudes;
    groupes: GroupeCirculaire[];
    sections: SectionCirculaire[];
    liseres: Lisere[];
}

/** Pas d'abeille avec une année refaite ou passée au rattrapage, dans n'importe laquelle des études. */
export function peutEtreParfait(r: Reponses): boolean {
    const ratee = ({ fois, signes }: Etudes, annee: number) => (fois[annee] ?? 1) > 1 || !!signes[annee]?.rattrapage;
    const suites = enchainer(r).some((x) => {
        for (let annee = x.debut; annee <= x.derniere; annee++) if (ratee(x, annee)) return true;
        return false;
    });
    // Un PASS peut avoir été réuni à la filière qui le suit
    return !suites && !r.parcours.some((x) => x.filiere === "prepaSante" && x.annee && ratee(x, 1));
}

/** Études du circulaire, dans l'ordre de lecture (articles 6 et 7). */
export function composerCirculaire(r: Reponses, dire: Dire): CirculaireEtudes {
    const suites = enchainer(r);
    const principale = suites.find((x) => x.principale)!;
    if (!FILIERES[r.filiere]) {
        return { principale, groupes: composerIdentite(r, dire), sections: [], liseres: [] };
    }
    const chaine = suites.filter((x) => x.quand !== "double");
    const doubles = suites.filter((x) => x.quand === "double");

    direRuban(principale, chaine.length === 1, dire);
    const contexte: Contexte = {
        dire,
        groupes: composerIdentite(r, dire),
        liseres: [],
        unique: suites.length === 1,
        bacDepuis2020: (lireAnnee(r.bacAnnee) ?? 0) >= 2020,
        prive: null,
    };
    const { groupes, liseres } = contexte;
    const sections: SectionCirculaire[] = [];

    for (const x of chaine) {
        if (!x.principale) direRuban(x, false, dire);
        const premier = groupes.length;
        composerEtudes(x, contexte);
        const { matiere, couleurs } = x.teinte;
        const de = x === chaine[0] && x.principale ? null : (groupes[premier]?.cle ?? null);
        if (groupes[premier] || (x.principale && !sections.length)) {
            sections.push({ cle: x.principale ? "circulaire" : `${x.id}ruban`, matiere, couleurs, de });
        }
        if (!x.principale) continue;
        for (const double of doubles) {
            const { description: f, id } = double;
            dire(`${id}ruban`, "circulaire", `Ruban mince en ${nomTissu(f)}`, `double cursus en ${f.nom}`);
            liseres.push({ cle: `${id}ruban`, couleurs: f.couleurs, matiere: f.matiere });
            composerEtudes(double, contexte);
        }
    }
    return { principale, groupes, sections, liseres };
}
