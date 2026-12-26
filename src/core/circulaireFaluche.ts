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

/** D'où vient une ligne : du code, d'un usage non écrit, ou d'une interprétation à confirmer. */
export type Statut = "code" | "usage" | "choix";
export type Zone = "circulaire" | "rubans" | "velours" | "croix" | "ordres";

export interface LigneLecture {
    /** Ce que la ligne décrit sur la faluche, vide si rien n'est posé. */
    cle: string;
    zone: Zone;
    quoi: string;
    sens: string;
    source: string;
    statut: Statut;
}

export type Dire = (cle: string, zone: Zone, quoi: string, sens: string, source: string, statut?: Statut) => void;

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

export const BACS: Record<
    string,
    { nom: string; pieces: string[]; signe: string; min?: number; max?: number; source?: string }
> = {
    "S-SVT": {
        nom: "Scientifique, spécialité SVT",
        pieces: ["Phi", "Epsilon"],
        signe: "φε",
        max: 2020,
        source: "Article 7, spécificité d'Amiens",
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
        const sens = "Le nom de faluchard, en toutes lettres avant les initiales";
        dire("surnom", "circulaire", `Surnom ${surnom.join(" ")}`, sens, "Usage à Amiens", "usage");
    }
    const initiales = capitales(r.initiales, 4);
    if (initiales) {
        groupes.push({ cle: "initiales", pieces: lettres(initiales, 1) });
        dire("initiales", "circulaire", `Initiales ${initiales}`, "Le nom de la personne", "Article 7");
    }

    const bac = BACS[r.bac];
    if (!bac) return groupes;
    const annee = lireAnnee(r.bacAnnee);
    const signe = bac.signe || capitales(r.bacInitiales, 6);
    if (signe) {
        const pieces: PieceCirculaire[] = bac.pieces.length
            ? bac.pieces.map((piece) => ({ piece, taille: 1, metal: "or" }))
            : lettres(signe, 0.6);
        dire("bac", "circulaire", `Bac : ${signe}`, bac.nom, bac.source ?? "Article 7");
        if (r.bacPlus) {
            pieces.push(...lettres(r.bacPlus, 0.6));
            const sens = r.bacPlus === "I" ? "Bac international" : "Capacitaire";
            dire("bac", "circulaire", `Lettre ${r.bacPlus} après le bac`, sens, "Article 7");
        }
        if (annee) {
            const chiffres = deuxChiffres(annee);
            pieces.push(...lettres(chiffres, 0.5, { bas: true }));
            dire(
                "bac",
                "circulaire",
                `Année du bac : ${chiffres}`,
                `Bac obtenu en ${annee}`,
                "Vu sur les faluches, pas écrit à l'article 7",
                "usage",
            );
        }
        groupes.push({ cle: "bac", pieces });
    }
    if (annee && ((bac.max && annee > bac.max) || (bac.min && annee < bac.min))) {
        const sens = bac.max
            ? "Ce bac s'arrête en 2020 : à partir de 2021, c'est le bac général (gamma)"
            : "Le gamma ne vaut que depuis 2021";
        dire("bac", "circulaire", "Bac et année ne vont pas ensemble", sens, "Article 7", "choix");
    }
    return groupes;
}

function direRuban(x: SuiteEtudes, chaine: SuiteEtudes[], dire: Dire) {
    const seule = chaine.length === 1;
    const { description: f, teinte } = x;
    let sens = f.nom;
    if (x.prepa) sens = `Première année de santé, avant l'entrée en ${f.nom}`;
    else if (teinte !== f) sens += `. Année validée : le ruban prend la couleur de ${teinte.nom}`;
    else if (x.concours) sens += ". Il remplace le marron de la première année, une fois celle-ci validée";
    if (!x.prepa && f.note) sens += `. ${f.note}`;
    if (x.principale && x !== chaine[0]) sens += ". Les initiales et le bac sont sur cette couleur";
    const source = x.prepa
        ? "Article 6 et schéma PASS/LAS"
        : (f.source ?? `Article 6${x.concours || !seule ? " et schéma PASS/LAS" : ""}`);
    dire(
        x.principale ? "circulaire" : `${x.id}ruban`,
        "circulaire",
        `${seule ? "Ruban circulaire" : "Partie du circulaire"} en ${nomTissu(teinte)}`,
        sens,
        source,
    );
}

interface Contexte {
    dire: Dire;
    groupes: GroupeCirculaire[];
    liseres: Lisere[];
    /** Une seule suite d'études : inutile de rappeler la filière à chaque étoile. */
    unique: boolean;
    /** Les études du baptême sont les premières. */
    baptemeEnPremier: boolean;
    /** La PACES est devenue le PASS en 2020. */
    bacDepuis2020: boolean;
    /** Établissement du dernier moivre posé. */
    prive: boolean | null;
}

/** Étoiles et signes d'une suite d'études, année par année. */
function composerEtudes(x: SuiteEtudes, contexte: Contexte) {
    const { dire, groupes, liseres } = contexte;
    const { description: f, id, debut, derniere } = x;
    const petit = x.quand === "double";
    const taille = petit ? 0.62 : 1;
    const signesDe = (annee: number): SignesAnnee => x.signes[annee] ?? {};
    const article = "Article 7";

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
    const signe = (cle: string, nom: string, quoi: string, sens: string, source = article) => {
        poser(cle, [piece(nom)], { serre: true });
        dire(`${id}${cle}`, "circulaire", quoi, sens, source);
    };

    const regiment = f.regiment ? capitales(x.regiment, 5) : "";
    // En double cursus, les lettres sont déjà petites
    const petitesLettres = x.lettres === "petites" && !petit && estEnLettres(f);
    const enPetit = petitesLettres ? ", petit modèle" : "";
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
        dire(
            `${id}${cle}`,
            "circulaire",
            `Initiales ${initiales}, dans l'emblème`,
            `Spécialité en ${f.nom.toLowerCase()}${specialite && ` : ${specialite}`}`,
            "Code national, article 7. Le code amiénois n'en parle pas",
            "usage",
        );
    };

    if (!x.prepa) {
        const pose = poserEmbleme();
        let place = "";
        if (x.principale) place = ", au milieu du front";
        else if (petit) place = ", en petit : cursus secondaire";
        dire(
            `${id}embleme`,
            "circulaire",
            (regiment ? `Initiales du régiment : ${regiment}` : f.embleme.nom) + enPetit,
            pose ? `Emblème de la filière ${f.nom}${place}` : "À remplir dans le formulaire",
            `${f.embleme.source ?? article}${x.principale ? " et guide de couture" : ""}`,
        );
    }
    if (!x.prepa) direSpecialite();
    if (x.concours) {
        poser("concours", [piece("Tete_femurs")]);
        const examen = contexte.bacDepuis2020 ? "PASS" : "PACES";
        dire(
            `${id}concours`,
            "circulaire",
            "Tête de mort sur fémurs croisés",
            `Première année en ${examen} : c'est la 1re des ${f.cycles[0].a} années du cursus`,
            x.prepa
                ? "Article 7 et schéma PASS/LAS"
                : "Article 7 ; place vue sur une faluche de médecine, le schéma PASS/LAS la met avant l'emblème",
        );
    }
    if (x.cachee) {
        dire(
            `${id}annee2`,
            "circulaire",
            "PACES ou PASS non marquée",
            `La première étoile est celle de la ${ordinal(debut)} année du cursus, première année en ${f.nom}`,
            "Vu sur les faluches de pharmacie ; l'article 7 prévoit une tête de mort sur fémurs",
            "usage",
        );
    }

    let lisere: Lisere | undefined;
    for (let annee = debut; annee <= derniere; annee++) {
        const signes = signesDe(annee);
        const nieme = ordinal(annee);
        const cycle = annee > debut && f.cycles.find(({ insigne, de }) => insigne && de === annee);
        if (cycle) {
            poserEmbleme(`embleme${annee}`, `specialite${annee}`);
            const nom = cycle.nom === cycle.nom.toUpperCase() ? cycle.nom : cycle.nom.toLowerCase();
            dire(
                `${id}embleme${annee}`,
                "circulaire",
                `Nouvel insigne : ${f.regiment ? "initiales du régiment" : f.embleme.nom}${enPetit}`,
                `Passage en ${nom}, ${f.nom} : compte comme une nouvelle filière`,
                "Usage, pas écrit dans le code",
                "usage",
            );
            direSpecialite(`specialite${annee}`);
        }

        const cle = `${id}annee${annee}`;
        const etoile = poser(`annee${annee}`, [signes.equivalence ? piece("L_E", 0.5) : piece("Etoile")], {
            serre: true,
            ...signesSous(signes, taille),
        });
        // Le moivre suit toujours l'emblème de baptême ; ensuite, un nouveau si l'établissement change
        if (annee === debut && (x.principale || (x.quand === "apres" && contexte.prive !== x.prive))) {
            etoile.moivre = x.prive ? C.blanc : C.bleuMoivre;
            const place =
                contexte.prive === null
                    ? `la première étoile${contexte.baptemeEnPremier ? "" : " de la filière de baptême"} : établissement`
                    : "l'étoile : passage dans un établissement";
            dire(
                cle,
                "circulaire",
                `Moivre ${x.prive ? "blanc" : "bleu"}`,
                `Ruban de biais sous ${place} ${x.prive ? "privé" : "d'État"}`,
                article,
            );
            contexte.prive = x.prive;
        }
        direAnnee(annee);

        const refaite = Math.min(FOIS_MAX, x.fois[annee] ?? 1);
        for (let i = 1; !signes.equivalence && i < refaite; i++) {
            const suffixe = `annee${annee}r${i > 1 ? i : ""}`;
            poser(suffixe, [piece("Etoile", 1, "argent")], { serre: true });
            dire(
                `${id}${suffixe}`,
                "circulaire",
                petit ? "Petite étoile argentée" : "Étoile argentée",
                `${nieme} année ${["redoublée", "triplée", "quadruplée"][i - 1]}`,
                i === 1 ? article : "Usage : une étoile argentée à chaque fois que l'année est refaite",
                i === 1 ? "code" : "usage",
            );
        }
        if (signes.major) {
            const sens = `Major de promotion en ${nieme} année, ${f.nom}`;
            signe(`major${annee}`, "Large_palme", "Large palme", sens);
        }
        if (signes.rattrapage) {
            signe(`rattrapage${annee}`, "Vache", "Tête de vache", `${nieme} année obtenue aux rattrapages`);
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
        if (x.diplomes.includes(annee)) {
            signe(
                `diplome${annee}`,
                "Double_palme",
                f.diplomes[annee] ? `Double palme : ${f.diplomes[annee]}` : "Double palme",
                `Diplôme obtenu après la ${nieme} année, ${f.nom}`,
            );
        }
        if (signes.sabbatique) {
            poser(`sabbatique${annee}`, [piece("L_0", 0.5)], { serre: true });
            const sens = `Année sabbatique après la ${nieme} année`;
            dire(`${id}sabbatique${annee}`, "circulaire", "Petit chiffre 0", sens, article);
        }
    }
    if (x.fin === "cycle" && !x.diplomes.includes(derniere)) {
        signe("fin", "Simple_palme", "Simple palme", `Fin de cycle, ${f.nom}, sans diplôme correspondant`);
    }
    if (x.fin === "abandon") {
        const pass = x.filiere === "prepaSante";
        const sens = pass ? "Première année de santé non validée, réorientation" : `Abandon de la filière ${f.nom}`;
        signe("fin", "Tete_mort", "Tête de mort", sens, pass ? "Article 7 et schéma PASS/LAS" : article);
    }
    if (x.agregation || x.capes) {
        const reussis = [
            ...(x.agregation ? [{ lettre: "a", nom: "agrégation" }] : []),
            ...(x.capes ? [{ lettre: "c", nom: "CAPES" }] : []),
        ];
        const petites = reussis.map(({ lettre }) => piece(`Petit_${lettre}`));
        poser("prof", [...petites, piece("Simple_palme", 0.8)], { serre: true });
        dire(
            `${id}prof`,
            "circulaire",
            `Petit ${reussis.map(({ lettre }) => lettre).join(" et petit ")}, puis petite palme`,
            `Fin du cursus : ${reussis.map(({ nom }) => nom).join(" et ")}`,
            article,
        );
    }
    for (const { cle } of liseres.filter((l) => l.entre && l.cle.startsWith(`${id}las`))) {
        dire(
            cle,
            "circulaire",
            `Liseré ${x.recu ? `en ${nomTissu(x.recu)}` : "marron"}`,
            "Au-dessus des étoiles des années où le concours de santé a été tenté (LAS) : " +
                (x.recu ? `réussi, entrée en ${x.recu.nom}` : "non obtenu"),
            "Article 7, schéma PASS/LAS",
        );
    }

    /** Lecture d'une étoile et de ce qui l'accompagne. */
    function direAnnee(annee: number) {
        const cle = `${id}annee${annee}`;
        const nieme = ordinal(annee);
        const { equivalence, perte, alternance, etranger, quille } = signesDe(annee);
        if (equivalence) {
            const sens = `${nieme} année validée par équivalence, ${f.nom}`;
            dire(cle, "circulaire", "Petite lettre E, à la place de l'étoile", sens, article);
        } else {
            const sigle = sigleAnnee(f, annee);
            const filiere = contexte.unique ? "" : `, ${f.nom}`;
            const sens = `${nieme} année${sigle ? ` (${sigle})` : ""} débutée${filiere}`;
            dire(cle, "circulaire", petit ? "Petite étoile dorée" : "Étoile dorée", sens, article);
        }
        if (perte) {
            const sens = `Faluche perdue ou volée pendant la ${nieme} année`;
            dire(cle, "circulaire", "Ruban noir sous l'étoile", sens, article);
        }
        if (alternance) {
            dire(cle, "circulaire", "Petite lettre A sous l'étoile", `${nieme} année en alternance`, article);
        }
        if (etranger && DRAPEAUX[etranger]) {
            const sens = `${nieme} année passée à l'étranger`;
            dire(cle, "circulaire", `Drapeau sous l'étoile : ${etranger}`, sens, article);
        }
        if (quille) {
            const sens = `Service militaire ou civique, à la ${nieme} année`;
            dire(`${id}quille${annee}`, "circulaire", "Quille pendue au ruban", sens, article);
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

    direRuban(principale, chaine, dire);
    const contexte: Contexte = {
        dire,
        groupes: composerIdentite(r, dire),
        liseres: [],
        unique: suites.length === 1,
        baptemeEnPremier: chaine[0].principale,
        bacDepuis2020: (lireAnnee(r.bacAnnee) ?? 0) >= 2020,
        prive: null,
    };
    const { groupes, liseres } = contexte;
    const sections: SectionCirculaire[] = [];

    for (const x of chaine) {
        if (!x.principale) direRuban(x, chaine, dire);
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
            dire(
                `${id}ruban`,
                "circulaire",
                `Ruban mince en ${nomTissu(f)}`,
                `Double cursus : ${f.nom}, sur le bord supérieur du circulaire`,
                "Article 6",
            );
            liseres.push({ cle: `${id}ruban`, couleurs: f.couleurs, matiere: f.matiere });
            composerEtudes(double, contexte);
        }
    }
    return { principale, groupes, sections, liseres };
}
