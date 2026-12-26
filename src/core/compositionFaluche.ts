import {
    ANNEES_ASSO,
    ASSOS,
    ASSOS_MAX,
    type Association,
    BROCHES,
    ELUS,
    type Mandat,
    ROLES_ASSO,
} from "./associationsFaluche";
import {
    capitales,
    composerCirculaire,
    deuxChiffres,
    type Dire,
    type GroupeCirculaire,
    type LigneLecture,
    lireAnnee,
    type Lisere,
    minuscule,
    ordinal,
    peutEtreParfait,
    type PieceCirculaire,
    type SectionCirculaire,
} from "./circulaireFaluche";
import { COULEURS as C, type Matiere, type Metal } from "./couleursFaluche";
import {
    BOURREAUX,
    bourreauDe,
    CROIX,
    croixDe,
    GRELOTS,
    ORDRES,
    RUBAN_EVEQUE,
    rubanBourreau,
    type RubanPendu,
} from "./croixFaluche";
import { filiereDe, FILIERES } from "./filieres";
import { INSIGNES } from "./insignesVelours";
import { type Annee, type Reponses, reponsesVierges } from "./reponsesFaluche";
import { ATTACHES, FERMETURES, type Secu } from "./secuFaluche";
import { PROVINCES, type Ville, VILLES } from "./villesFaluche";

/** Place d'un ruban de ville : de l'avant vers l'arrière à gauche, province et naissance à droite. */
export type PlaceVille = "etudeAvant" | "etude" | "etudeArriere" | "province" | "naissance";

export interface RubanVille {
    cle: string;
    place: PlaceVille;
    couleurs: string[];
    /** Écusson cousu sur le ruban : nom de la ville ou de la province. */
    ecusson: string;
    /** Deux chiffres de l'année du changement de ville. */
    annee: string;
}

export interface RubanAsso extends Association {
    cle: string;
    role: string;
    broche: string | null;
    annees: string[];
}

export interface RubanElu {
    mandats: Mandat[];
    initiales: string;
}

/** Insigne de la partie officielle du velours. */
export interface PieceVelours {
    cle: string;
    piece: string;
    taille: number;
    metal: Metal;
    envers: boolean;
    /** Couleur du ruban cousu dessous. */
    ruban?: string;
    /** Seconde pièce, à côté de la première. */
    avec?: string;
    /** Petits chiffres, en bas et en haut à droite. */
    indice?: string;
    exposant?: string;
    /** Couleur de la pierre à la pointe. */
    pierre?: string;
}

export interface CroixPortee {
    cle: "croix" | "retraite";
    /** Émail blanc d'un Grand Maître. */
    email: boolean;
    couleurs: string[];
    matiere: Matiere;
    /** Insignes au milieu du ruban, l'un sous l'autre. */
    insignes: string[];
    /** Écusson de la ville, à la place des insignes. */
    blason: string | null;
}

export interface RubanPorte extends RubanPendu {
    cle: string;
    /** À la retraite : porté à droite. */
    droite: boolean;
}

export interface OrdrePorte {
    cle: string;
    sorte: string;
    /** Couleurs des cordelettes et métal des grelots. */
    cordes: string[];
    grelots: Metal[];
}

/** Tout ce que porte la faluche, et l'explication de chaque pièce. */
export interface Composition {
    /** Couleur du velours d'une faluche Honoris Causa ; « null » : velours noir. */
    velours: string | null;
    circulaire: {
        /** Première couleur de la filière de baptême. */
        couleur: string;
        /** Groupe placé au milieu du front ; vide : tout est centré sur l'avant. */
        front: string;
        groupes: GroupeCirculaire[];
        sections: SectionCirculaire[];
        liseres: Lisere[];
    };
    villes: RubanVille[];
    assos: RubanAsso[];
    elu: RubanElu | null;
    devise: string[];
    /** Bandes cousues chacune de leur côté, angles visibles (pharmacie). */
    separes: boolean;
    officiels: PieceVelours[];
    /** Abeille cousue sur le ruban de la première association. */
    abeille: { cle: string; taille: number } | null;
    croix: CroixPortee | null;
    retraite: CroixPortee | null;
    pendus: RubanPorte[];
    ordres: OrdrePorte[];
    /** Attache de sécurité, à l'arrière. */
    secu: Secu | null;
    lignes: LigneLecture[];
}

/** Villes d'étude en plus de la principale. */
export const VILLES_PLUS = 2;
/** Le modèle fait 27 mm de long, l'insigne 22 mm. */
const TAILLE_COCHON = 0.806;
const EN_LETTRES = ["", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];

/** « d'Amiens », « de Saint-Quentin », « de Picardie ». */
export const de = (nom: string) => (/^[aeiouyhâéîô]/i.test(nom) ? `d'${nom}` : `de ${nom}`);
/** Sans doublon, le premier est gardé. */
const uniques = <T extends { nom: string }>(liste: T[]) =>
    liste.filter((x, i) => liste.findIndex((y) => y.nom === x.nom) === i);

function composerVilles(r: Reponses, dire: Dire): RubanVille[] {
    const rubans: RubanVille[] = [];
    const etude = VILLES[r.villeEtude];
    const naissance = VILLES[r.villeNaissance];

    if (etude) {
        const chiffres = (saisie: Annee) => {
            const annee = lireAnnee(saisie);
            return annee ? deuxChiffres(annee) : "";
        };
        const autres = uniques(r.villes.filter((x) => VILLES[x.nom] && x.nom !== r.villeEtude)).slice(0, VILLES_PLUS);
        const avant = autres.filter((x) => x.quand === "avant");
        // De l'avant vers l'arrière ; l'année est celle de l'arrivée dans la ville
        const suite = [
            ...avant.map(({ nom }, i) => ({ nom, annee: i ? avant[i - 1].annee : "" })),
            { nom: r.villeEtude, annee: avant.length ? avant[avant.length - 1].annee : "" },
            ...autres.filter((x) => x.quand === "apres"),
        ];
        const places: PlaceVille[] = suite.length === 1 ? ["etude"] : ["etudeAvant", "etude", "etudeArriere"];
        suite.forEach(({ nom, annee }, i) => {
            const cle = nom === r.villeEtude ? "etude" : `ville_${nom}`;
            const ville: Ville = VILLES[nom];
            rubans.push({
                cle,
                place: places[i],
                couleurs: ville.etude ?? ville.couleurs,
                ecusson: nom,
                annee: chiffres(annee),
            });
            const rang = suite.length > 1 ? `${ordinal(i + 1)} ville` : "ville";
            const arrivee = lireAnnee(annee);
            dire(cle, "rubans", nom, `sa ${rang} d'étude${arrivee ? `, à partir de ${arrivee}` : ""}`);
        });
    }
    if (naissance) {
        const nom = naissance.province;
        const province = PROVINCES[nom];
        if (province) {
            rubans.push({ cle: "province", place: "province", couleurs: province.couleurs, ecusson: nom, annee: "" });
            dire("province", "rubans", nom, "sa province de naissance");
        } else {
            const sens = "couleurs pas trouvées, ruban non monté. À demander à tes croix";
            dire("", "rubans", `Province : ${nom}`, sens, true);
        }
        const { couleurs } = naissance;
        rubans.push({ cle: "naissance", place: "naissance", couleurs, ecusson: r.villeNaissance, annee: "" });
        dire("naissance", "rubans", r.villeNaissance, "sa ville de naissance");
    }
    return rubans;
}

/** Années passées dans une association. */
function anneesAsso(premiere: Annee, derniere: Annee): number[] {
    const fin = lireAnnee(derniere);
    const debut = lireAnnee(premiere) ?? fin;
    if (!debut) return [];
    const nombre = Math.max(1, Math.min(ANNEES_ASSO, (fin ?? debut) - debut + 1));
    return Array.from({ length: nombre }, (_, i) => debut + i);
}

function composerAssos(r: Reponses, dire: Dire): RubanAsso[] {
    return uniques(r.assos.filter((x) => ASSOS[x.nom]))
        .slice(0, ASSOS_MAX)
        .map(({ nom, role, de: premiere, a }) => {
            const cle = `asso_${nom}`;
            const broche = BROCHES[role] ?? null;
            const annees = anneesAsso(premiere, a);
            if (role) {
                const [debut, fin] = [annees[0], annees[annees.length - 1]];
                const quand = debut === fin ? `, en ${debut}` : `, de ${debut} à ${fin}`;
                dire(cle, "rubans", nom, minuscule(ROLES_ASSO[role]) + (debut ? quand : ""));
            } else dire(cle, "rubans", nom, "choisis ton rôle, il donne la broche ou l'étoile du ruban", true);
            return { ...ASSOS[nom], cle, role, broche, annees: annees.map(deuxChiffres) };
        });
}

function composerElu(r: Reponses, dire: Dire): RubanElu | null {
    const mandats = Object.keys(ELUS)
        .filter((cle) => r.elus.includes(cle))
        .map((cle) => ELUS[cle]);
    const initiales = capitales(r.eluInitiales, 6);
    if (!mandats.length && !initiales) return null;
    for (const { insigne, nom } of mandats) dire("elu", "rubans", insigne, minuscule(nom));
    if (initiales) dire("elu", "rubans", `Ruban d'élu, ${initiales}`, "élu dans un autre conseil");
    return { mandats, initiales };
}

function composerDevise(r: Reponses, dire: Dire): string[] {
    const mots = r.devise
        .split(/[\s'’-]+/)
        .map((mot) => capitales(mot, 40))
        .filter(Boolean);
    if (mots.length) dire("devise", "rubans", "Devise", mots.join(" "));
    if (/[^\u0000-\u024f\u2018\u2019]/.test(r.devise)) {
        const sens = "le code l'autorise, mais l'outil n'a que les lettres latines";
        dire("", "rubans", "Devise en grec ou en hébreu", sens, true);
    }
    return mots;
}

/** À Amiens, toute faluche a ses ciseaux, avec l'année du baptême : c'est aussi celle de la couture. */
export const aCiseauxDOffice = ({ type, villeEtude }: Reponses) => type !== "honoris" && villeEtude === "Amiens";

/** Insignes du velours, dans l'ordre de la lecture, et ceux qui passent en tête du circulaire (article 8). */
function composerOfficiels(r: Reponses, dire: Dire) {
    const officiels: PieceVelours[] = [];
    const enTete: GroupeCirculaire[] = [];
    let abeille: Composition["abeille"] = null;
    const poser = (cle: string, piece: string, plus: Partial<PieceVelours> = {}, nombre = 1) => {
        for (let i = 0; i < nombre; i++) {
            officiels.push({ cle, piece, taille: 1, metal: "or", envers: false, ...plus });
        }
    };
    const poserEnTete = (cle: string, piece: Omit<PieceCirculaire, "metal"> & { metal?: Metal }) =>
        enTete.push({ cle, pieces: [{ metal: "or", ...piece }] });

    const amienois = aCiseauxDOffice(r);
    if (r.cousue || amienois) {
        const anneeCousue = lireAnnee(r.cousueAnnee);
        const annee = anneeCousue ? deuxChiffres(anneeCousue) : "";
        const nombre = Math.min(9, +r.cousueNombre || 1);
        const exposant = nombre > 1 ? String(nombre) : "";
        poser("ciseaux", "Ciseaux", { indice: annee, exposant, ruban: r.cousueBizut ? C.bleuVif : undefined });
        const quand = annee && ` en ${anneeCousue}${amienois ? ", l'année de son baptême" : ""}`;
        const sens = `a cousu ses rubans${quand}${r.cousueBizut ? ", encore bizut" : ""}`;
        dire("ciseaux", "velours", "Ciseaux", sens + (exposant && `, ${exposant} faluches cousues en tout`));
        if (amienois && !annee) dire("ciseaux", "velours", "Ciseaux", "indique ton année de baptême", true);
    }
    if (r.anatomie) {
        const [sens, pierre] = {
            oppose: ["du sexe opposé", undefined],
            meme: ["du même sexe", "#dff1ff"],
            deux: ["des deux sexes", "#c0122c"],
        }[r.anatomie];
        poser("squelette", "Squelette", { envers: true, pierre });
        dire("squelette", "velours", "Squelette à l'envers", `amour de l'anatomie ${sens}`);
    }
    const direSens = (envers: boolean) => (envers ? "à l'envers" : "à l'endroit");
    if (r.couple) {
        const envers = r.couple === "couple";
        poser("chameau", "Chameau", { envers });
        dire("chameau", "velours", `Chameau ${direSens(envers)}`, envers ? "en couple" : "célibataire");
    }

    // Un cochon par sens : à l'envers, intégré (code) ; à l'endroit, intégrateur (usage)
    const cochons = [
        ...(r.integre === "oui" ? [{ cle: "cochon", envers: true, sens: "a été intégré(e)" }] : []),
        ...(r.integre === "non" ? [{ cle: "cochon", envers: false, sens: "n'a pas été intégré(e)" }] : []),
        ...(r.integrateur && r.integre !== "non" ? [{ cle: "integrateur", envers: false, sens: "intégrateur" }] : []),
    ];
    const filiere = FILIERES[r.filiere];
    for (const { cle, envers, sens } of cochons) {
        const surCirculaire = filiere?.sante && !filiere.pharma;
        if (surCirculaire) poserEnTete(cle, { piece: "Cochon", taille: TAILLE_COCHON, envers });
        else poser(cle, "Cochon", { envers, taille: TAILLE_COCHON });
        dire(cle, surCirculaire ? "circulaire" : "velours", `Cochon ${direSens(envers)}`, sens);
    }
    if (r.guerre) {
        const nombre = r.nombres.hache ?? 1;
        const prises = nombre > 1 ? `${EN_LETTRES[nombre]} prises de guerre` : "une prise de guerre";
        poser("hache", "Hache", {}, nombre);
        dire("hache", "velours", nombre > 1 ? `${nombre} haches` : "Hache", prises);
    }

    const choisis = [...new Set(r.insignes)].filter((cle) => INSIGNES[cle]);
    for (const choix of choisis) {
        const { piece, nom, sens, taille = 1, metal = "or", envers = false, ruban, avec, ...x } = INSIGNES[choix];
        const cle = `ins_${choix}`;
        if (x.circulaire) {
            poserEnTete(cle, { piece, taille, metal, envers });
            dire(cle, "circulaire", nom, sens);
        } else if (!x.asso) {
            const nombre = (x.pluriel && r.nombres[choix]) || 1;
            poser(cle, piece, { taille, metal, envers, ruban, avec }, nombre);
            dire(cle, "velours", nombre > 1 ? `${nombre} ${x.pluriel}` : nom, sens);
        } else if (r.assos.some((asso) => ASSOS[asso.nom])) {
            abeille = { cle, taille };
            dire(cle, "rubans", nom, sens);
        } else dire("", "velours", nom, "choisis d'abord une association, l'abeille se coud sur son ruban", true);
    }
    return { officiels, enTete, abeille };
}

/** Croix en activité (à gauche) ou à la retraite (à droite), article 13. */
function composerCroix(r: Reponses, cle: CroixPortee["cle"], dire: Dire): CroixPortee | null {
    const retraite = cle === "retraite";
    const sorte = retraite ? r.retraite : r.role;
    if (sorte !== "gm" && sorte !== "gc") return null;
    const email = sorte === "gm";
    const titre = email ? "Grand Maître" : "Grand Chambellan";
    const choix = (retraite ? r.retraiteRuban : r.croixRuban) || croixDe(r.filiere);
    const croix = CROIX[choix];
    const ville = choix === "ville" ? VILLES[r.villeEtude] : undefined;
    if (!croix && !ville) {
        dire(
            "",
            "croix",
            `Croix de ${titre}${retraite ? " à la retraite" : ""}`,
            choix === "ville"
                ? "choisis d'abord ta ville d'étude, le ruban prend ses couleurs"
                : "choisis de quelle filière",
            true,
        );
        return null;
    }

    const rubanFiliere = croix && FILIERES[croix.ruban];
    const nom = croix ? croix.nom : de(r.villeEtude);
    dire(cle, "croix", "Croix", `${titre} ${nom}, ${retraite ? "à la retraite" : "en activité"}`);

    let insignes: string[] = [];
    if (retraite) {
        const pharmacie = choix === "pharmacie" || (!!ville && FILIERES[r.filiere]?.pharma);
        const mort = pharmacie ? "Tete_femurs" : "Tete_mort";
        insignes = [!email ? "Lune" : r.retraiteGC ? "Soleil" : mort];
        if (email) {
            const quoi = r.retraiteGC ? "Soleil" : "Tête de mort";
            dire(cle, "croix", quoi, `${r.retraiteGC ? "a été" : "n'a pas été"} Grand Chambellan avant`);
        }
    } else if (rubanFiliere) {
        // Emblème de sa filière, sur le ruban de la croix
        const sien = croix.filieres.includes(r.filiere) ? FILIERES[r.filiere].embleme.pieces : [];
        insignes = sien.length ? sien : rubanFiliere.embleme.pieces;
    }
    return {
        cle,
        email,
        couleurs: rubanFiliere?.couleurs ?? ville!.etude ?? ville!.couleurs,
        matiere: rubanFiliere?.matiere ?? "velours",
        insignes,
        blason: ville && !retraite ? r.villeEtude : null,
    };
}

/** Rubans de bourreau et d'évêque : à gauche en activité, à droite à la retraite (article 13). */
function composerPendus(r: Reponses, dire: Dire): RubanPorte[] {
    const pendus: RubanPorte[] = [];
    const port = (droite: boolean) => (droite ? "à la retraite" : "en activité");
    const poserBourreau = (cle: string, choix: string, droite: boolean) => {
        const bourreau = BOURREAUX[choix];
        if (!bourreau) {
            return dire("", "croix", "Ruban de bourreau", "choisis son modèle, le code n'en montre que cinq", true);
        }
        pendus.push({ cle, droite, ...rubanBourreau(bourreau) });
        dire(cle, "croix", "Ruban de bourreau", `bourreau ${bourreau.nom}, ${port(droite)}`);
    };
    const poserEveque = (cle: string, droite: boolean) => {
        pendus.push({ cle, droite, ...RUBAN_EVEQUE });
        dire(cle, "croix", "Ruban d'évêque", `évêque du Nord, ${port(droite)}, pour marier les faluchards`);
    };
    if (r.role === "bourreau") poserBourreau("bourreau", r.bourreau || bourreauDe(r.filiere), false);
    if (r.role === "eveque") poserEveque("eveque", false);
    if (r.bourreauRetraite) poserBourreau("bourreauRetraite", r.bourreauRetraite, true);
    if (r.evequeRetraite) poserEveque("evequeRetraite", true);
    return pendus;
}

/** Ordres de la page « Ordres » du code. */
function composerOrdres(r: Reponses, dire: Dire): OrdrePorte[] {
    const portes: OrdrePorte[] = [];
    if (GRELOTS[r.grelot]) {
        const filiere = filiereDe(r.filiere, r.rattachement);
        const autre = FILIERES[r.grelotFiliere];
        const grand = r.grelot === "grand";
        if (filiere.nom && autre) {
            portes.push({
                cle: "grelot",
                sorte: "grelot",
                cordes: [...(grand ? [C.blanc] : []), filiere.couleurs[0], autre.couleurs[0]],
                grelots: grand ? ["or", "argent", "or"] : ["or"],
            });
            dire(
                "grelot",
                "ordres",
                GRELOTS[r.grelot],
                `cordelettes aux couleurs de ${filiere.nom} et de ${autre.nom}`,
            );
        } else {
            const sens = "choisis ta filière et celle du Grand Grelotteur, elles donnent la couleur des cordelettes";
            dire("", "ordres", GRELOTS[r.grelot], sens, true);
        }
    }
    const choisis = Object.keys(ORDRES).filter((cle) => r.ordres.includes(cle));
    for (const sorte of choisis) {
        const { nom, sens } = ORDRES[sorte];
        portes.push({ cle: `ordre_${sorte}`, sorte, cordes: [], grelots: [] });
        dire(`ordre_${sorte}`, "ordres", nom, sens);
    }
    return portes;
}

/** Sécu à l'arrière, comme dans le « Guide Sécu' ». */
function composerSecu({ secu: attache, secuFermeture: fermeture }: Reponses, dire: Dire): Secu | null {
    if (!ATTACHES[attache]) return null;
    const [ou, ferme] = [ATTACHES[attache], FERMETURES[fermeture]].map(({ nom }) => minuscule(nom));
    dire("secu", "circulaire", "Sécu", `chaîne sur ${ou}, avec ${ferme}`);
    return { attache, fermeture };
}

/** Une faluche Honoris Causa ne porte ni études, ni croix, ni vie falucharde. */
function garderHonoris(r: Reponses): Reponses {
    const { type, couleurVelours, villeNaissance, villeEtude, assos, devise, ordres, nombres, secu, secuFermeture } = r;
    const insignes = r.insignes.filter((cle) => !INSIGNES[cle]?.circulaire);
    const vierge = reponsesVierges();
    return {
        ...vierge,
        ...{ type, couleurVelours, villeNaissance, villeEtude, assos, devise, ordres, insignes, nombres },
        ...{ secu, secuFermeture },
    };
}

function composerHonoris(dire: Dire): Composition["circulaire"] {
    const mot = (texte: string): GroupeCirculaire => ({
        cle: texte.toLowerCase(),
        pieces: [...texte].map((c) => ({ piece: `L_${c}`, taille: 0.92, metal: "or" })),
    });
    const sens = "faluche remise au mérite, à une personne qui n'est pas étudiante";
    dire("circulaire", "circulaire", "Circulaire en satin blanc", sens);
    dire("honoris", "circulaire", "Honoris Causa", "pour l'honneur");
    return {
        couleur: C.blanc,
        front: "",
        groupes: [mot("HONORIS"), mot("CAUSA")],
        sections: [{ cle: "circulaire", matiere: "satin", couleurs: [C.blanc], de: null }],
        liseres: [],
    };
}

/** Des réponses du formulaire vers la faluche, selon le code amiénois. */
export function composer(reponses: Reponses): Composition {
    const honoris = reponses.type === "honoris";
    const r = honoris ? garderHonoris(reponses) : reponses;
    let lignes: LigneLecture[] = [];
    const dire: Dire = (cle, zone, quoi, sens, aConfirmer = false) =>
        lignes.push({ cle, zone, quoi, sens, aConfirmer });

    // Les insignes en tête du circulaire se lisent avant les initiales
    const officiel = composerOfficiels(r, dire);
    let circulaire: Composition["circulaire"];
    if (honoris) circulaire = composerHonoris(dire);
    else {
        const { principale, groupes, sections, liseres } = composerCirculaire(r, dire);
        if (r.parfait && peutEtreParfait(r)) {
            groupes.push({ cle: "parfait", pieces: [{ piece: "Abeille", taille: 1, metal: "or" }] });
            dire("parfait", "circulaire", "Abeille", "cursus parfait");
        }
        groupes.unshift(...officiel.enTete);
        // Initiales et bac sur la couleur du baptême, puis les études dans l'ordre
        const { matiere, couleurs } = principale.teinte;
        if (sections[0]?.de === groupes[0]?.cle && sections[0]) sections[0].de = null;
        else if (sections[0]?.de) sections.unshift({ cle: "circulaire", matiere, couleurs, de: null });
        const front = principale.prepa ? "concours" : "embleme";
        // Le ruban se lit avant les insignes posés en tête
        lignes.sort((a, b) => Number(b.cle === "circulaire") - Number(a.cle === "circulaire"));
        circulaire = { couleur: couleurs[0], front, groupes, sections, liseres };
    }

    const secu = composerSecu(r, dire);
    const composition: Composition = {
        velours: honoris && r.couleurVelours !== "noir" ? C.amarante : null,
        circulaire,
        villes: composerVilles(r, dire),
        assos: composerAssos(r, dire),
        elu: composerElu(r, dire),
        devise: composerDevise(r, dire),
        separes: !!FILIERES[r.filiere]?.pharma,
        officiels: officiel.officiels,
        abeille: officiel.abeille,
        croix: composerCroix(r, "croix", dire),
        retraite: composerCroix(r, "retraite", dire),
        pendus: composerPendus(r, dire),
        ordres: composerOrdres(r, dire),
        secu,
        lignes,
    };

    // Le singe reste seul : les autres insignes de la partie officielle sont retirés le temps de la sanction
    const singe = composition.officiels.find(({ cle }) => cle === "ins_singe");
    const pendALArriere = ({ sorte }: OrdrePorte) => sorte === "grelot" || sorte === "charlottes";
    const ordres = composition.ordres.filter((ordre) => !pendALArriere(ordre));
    const retires = composition.officiels.length - 1 + ordres.length;
    if (singe && retires) {
        const caches = new Set([...composition.officiels, ...ordres].filter((x) => x !== singe).map(({ cle }) => cle));
        composition.officiels = [singe];
        composition.ordres = composition.ordres.filter(pendALArriere);
        lignes = lignes.filter(({ cle }) => !caches.has(cle));
        const s = retires > 1 ? "s" : "";
        dire("ins_singe", "velours", `${retires} insigne${s} retiré${s}`, "seul le singe reste pendant la sanction");
        composition.lignes = lignes;
    }
    return composition;
}
