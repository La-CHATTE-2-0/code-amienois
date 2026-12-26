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
import { filiereDe, FILIERES, nomTissu } from "./filieres";
import { INSIGNES } from "./insignesVelours";
import { type Annee, type Reponses, reponsesVierges } from "./reponsesFaluche";
import { imageEcusson, PROVINCES, type Ville, VILLES } from "./villesFaluche";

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
    lignes: LigneLecture[];
}

/** Villes d'étude en plus de la principale. */
export const VILLES_PLUS = 2;
/** Le modèle fait 27 mm de long, l'insigne 22 mm. */
const TAILLE_COCHON = 0.806;

/** « d'Amiens », « de Saint-Quentin », « de Picardie ». */
export const de = (nom: string) => (/^[aeiouyhâéîô]/i.test(nom) ? `d'${nom}` : `de ${nom}`);
/** Sans doublon, le premier est gardé. */
const uniques = <T extends { nom: string }>(liste: T[]) =>
    liste.filter((x, i) => liste.findIndex((y) => y.nom === x.nom) === i);

function composerVilles(r: Reponses, dire: Dire): RubanVille[] {
    const rubans: RubanVille[] = [];
    const etude = VILLES[r.villeEtude];
    const naissance = VILLES[r.villeNaissance];
    const source = (horsCode?: boolean) => (horsCode ? "faluche.app, liste donnée par le code" : "Article 10");
    const precision = (nom: string, note?: string) =>
        [note, imageEcusson(nom) ? "" : "Écusson simplifié, aux couleurs du ruban"]
            .filter(Boolean)
            .map((phrase) => `. ${phrase}`)
            .join("");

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
            const rang = suite.length > 1 ? `${ordinal(i + 1)} ville d'étude` : "Ville d'étude";
            const sens = `${rang}${precision(nom, ville.note)}`;
            dire(cle, "rubans", `Ruban et écusson ${de(nom)}`, sens, source(ville.horsCode));
            if (chiffres(annee)) {
                dire(cle, "rubans", `Année de changement : ${chiffres(annee)}`, `Arrivée à ${nom}`, "Article 10");
            }
        });
    }
    if (naissance) {
        const nom = naissance.province;
        const province = PROVINCES[nom];
        if (province) {
            rubans.push({ cle: "province", place: "province", couleurs: province.couleurs, ecusson: nom, annee: "" });
            dire(
                "province",
                "rubans",
                `Ruban et écusson ${de(nom)}`,
                `Province de naissance, déduite ${de(r.villeNaissance)}${precision(nom, province.note)}`,
                source(province.horsCode),
            );
        } else {
            const sens = "Couleurs pas trouvées, ruban non monté. À demander à tes croix";
            dire("", "rubans", `Province : ${nom}`, sens, source(true), "choix");
        }
        const { couleurs, note, horsCode } = naissance;
        rubans.push({ cle: "naissance", place: "naissance", couleurs, ecusson: r.villeNaissance, annee: "" });
        dire(
            "naissance",
            "rubans",
            `Ruban et écusson ${de(r.villeNaissance)}`,
            `Ville de naissance${precision(r.villeNaissance, note)}`,
            source(horsCode),
        );
    }
    if (FILIERES[r.filiere]?.pharma) {
        dire(
            "etude",
            "rubans",
            "Angles visibles, bandes non cousues ensemble",
            "Écussons décalés vers le bord pour laisser voir le pli",
            "Article 10 et guide de couture, pharmacie",
        );
    } else if (rubans.length) {
        dire(
            etude ? "etude" : "province",
            "rubans",
            "Bandes cousues ensemble, angles cachés",
            "L'écusson couvre le pli du ruban",
            "Guide de couture",
        );
    }
    return rubans;
}

/** Années passées dans une association, sur deux chiffres. */
function anneesAsso(premiere: Annee, derniere: Annee): string[] {
    const fin = lireAnnee(derniere);
    const debut = lireAnnee(premiere) ?? fin;
    if (!debut) return [];
    const nombre = Math.max(1, Math.min(ANNEES_ASSO, (fin ?? debut) - debut + 1));
    return Array.from({ length: nombre }, (_, i) => deuxChiffres(debut + i));
}

function composerAssos(r: Reponses, dire: Dire): RubanAsso[] {
    return uniques(r.assos.filter((x) => ASSOS[x.nom]))
        .slice(0, ASSOS_MAX)
        .map(({ nom, role, de: premiere, a }) => {
            const cle = `asso_${nom}`;
            const broche = BROCHES[role] ?? null;
            const annees = anneesAsso(premiere, a);
            const { texte } = ASSOS[nom];
            dire(cle, "rubans", `Ruban de l'association ${nom}`, texte, "Article 10 et couleurs des associations");
            if (role) {
                const etoile = role === "membre" ? "Étoile argentée" : "Étoile dorée";
                const quoi = broche ? `Broche ${ROLES_ASSO[role].toLowerCase()}` : etoile;
                dire(cle, "rubans", quoi, `${ROLES_ASSO[role]}, ${nom}`, "Article 10");
            }
            if (annees.length) {
                const quoi = `Année${annees.length > 1 ? "s" : ""} ${annees.join(", ")}`;
                dire(cle, "rubans", quoi, `Années passées dans l'association ${nom}`, "Article 10");
            }
            if (!role && !annees.length) {
                const sens = `Pas de rôle dans l'association ${nom} : ni broche, ni étoile, ni année`;
                dire(cle, "rubans", "Ruban d'association nu", sens, "Article 10");
            }
            return { ...ASSOS[nom], cle, role, broche, annees };
        });
}

function composerElu(r: Reponses, dire: Dire): RubanElu | null {
    const mandats = Object.keys(ELUS)
        .filter((cle) => r.elus.includes(cle))
        .map((cle) => ELUS[cle]);
    const initiales = capitales(r.eluInitiales, 6);
    if (!mandats.length && !initiales) return null;
    const sens = "Élu étudiant. Son bout arrière est laissé libre et porte un insigne par mandat";
    dire("elu", "rubans", "Ruban d'élu, jaune", sens, "Article 10");
    for (const { insigne, nom } of mandats) dire("elu", "rubans", insigne, nom, "Article 10");
    if (initiales) dire("elu", "rubans", `Initiales ${initiales}`, "Élu dans un autre conseil", "Article 10");
    return { mandats, initiales };
}

function composerDevise(r: Reponses, dire: Dire): string[] {
    const mots = r.devise
        .split(/[\s'’-]+/)
        .map((mot) => capitales(mot, 40))
        .filter(Boolean);
    if (mots.length) {
        const sens = "En toutes lettres, du front vers l'arrière, à gauche du ruban de province";
        dire("devise", "rubans", `Devise : ${mots.join(" ")}`, sens, "Article 8");
    }
    if (/[^\u0000-\u024f\u2018\u2019]/.test(r.devise)) {
        const sens = "Le code l'autorise, mais l'outil n'a que les lettres latines";
        dire("", "rubans", "Devise en grec ou en hébreu", sens, "Article 8", "choix");
    }
    return mots;
}

/** Insignes du velours, dans l'ordre de la lecture, et ceux qui passent en tête du circulaire (article 8). */
function composerOfficiels(r: Reponses, dire: Dire) {
    const officiels: PieceVelours[] = [];
    const enTete: GroupeCirculaire[] = [];
    let abeille: Composition["abeille"] = null;
    const amiens = "Article 8, spécificité d'Amiens";
    const poser = (cle: string, piece: string, plus: Partial<PieceVelours> = {}, nombre = 1) => {
        for (let i = 0; i < nombre; i++) {
            officiels.push({ cle, piece, taille: 1, metal: "or", envers: false, ...plus });
        }
    };
    const fois = (nombre: number) => (nombre > 1 ? ` ×${nombre}` : "");
    const poserEnTete = (cle: string, piece: Omit<PieceCirculaire, "metal"> & { metal?: Metal }) =>
        enTete.push({ cle, pieces: [{ metal: "or", ...piece }] });

    if (r.cousue) {
        const anneeCousue = lireAnnee(r.cousueAnnee);
        const annee = anneeCousue ? deuxChiffres(anneeCousue) : "";
        const nombre = Math.min(9, +r.cousueNombre || 1);
        const exposant = nombre > 1 ? String(nombre) : "";
        poser("ciseaux", "Ciseaux", { indice: annee, exposant, ruban: r.cousueBizut ? C.bleuVif : undefined });
        dire(
            "ciseaux",
            "velours",
            `Ciseaux${annee && `, ${annee} en indice`}${exposant && `, ${exposant} en exposant`}`,
            `A cousu ses rubans${annee && ` en ${anneeCousue}`}${r.cousueBizut ? ", en tant que bizut (ruban bleu)" : ""}`,
            amiens,
        );
    }
    if (r.anatomie) {
        const [pointe, sens, pierre] = {
            oppose: ["", "du sexe opposé", undefined],
            meme: [" et pointe de diamant", "du même sexe", "#dff1ff"],
            deux: [" et pointe de rubis", "des deux sexes", "#c0122c"],
        }[r.anatomie];
        poser("squelette", "Squelette", { envers: true, pierre });
        dire("squelette", "velours", `Squelette à l'envers${pointe}`, `Amour de l'anatomie ${sens}`, amiens);
    }
    const direSens = (envers: boolean) => (envers ? "à l'envers" : "à l'endroit");
    if (r.couple) {
        const envers = r.couple === "couple";
        poser("chameau", "Chameau", { envers });
        const sens = envers ? "En couple" : "Célibataire";
        dire("chameau", "velours", `Chameau ${direSens(envers)}`, sens, "Article 8");
    }

    // Un cochon par sens : à l'envers, intégré (code) ; à l'endroit, intégrateur (usage)
    const cochons = [
        ...(r.integre === "oui" ? [{ cle: "cochon", envers: true, sens: "A été intégré(e)" }] : []),
        ...(r.integre === "non" ? [{ cle: "cochon", envers: false, sens: "N'a pas été intégré(e)" }] : []),
        ...(r.integrateur && r.integre !== "non" ? [{ cle: "integrateur", envers: false, sens: "Intégrateur" }] : []),
    ];
    const filiere = FILIERES[r.filiere];
    for (const { cle, envers, sens } of cochons) {
        const quoi = `Cochon ${direSens(envers)}`;
        if (filiere?.sante && !filiere.pharma) {
            poserEnTete(cle, { piece: "Cochon", taille: TAILLE_COCHON, envers });
            dire(cle, "circulaire", quoi, sens, amiens);
            continue;
        }
        const duCode = cle === "cochon";
        poser(cle, "Cochon", { envers, taille: TAILLE_COCHON });
        dire(
            cle,
            "velours",
            quoi,
            `${sens}. ${filiere?.pharma ? "En pharmacie, il reste sur le velours" : "Sur le velours"}`,
            duCode ? "Article 8" : "Usage : pour l'article 8, à l'endroit veut dire « n'a pas été intégré(e) »",
            duCode ? "code" : "usage",
        );
    }
    if (r.guerre) {
        const nombre = r.nombres.hache ?? 1;
        const prises = nombre > 1 ? `${nombre} prises de guerre, décernées` : "Prise de guerre, décernée";
        poser("hache", "Hache", {}, nombre);
        dire("hache", "velours", `Hache${fois(nombre)}`, `${prises} par un Grand Maître`, "Article 8");
    }

    const choisis = [...new Set(r.insignes)].filter((cle) => INSIGNES[cle]);
    for (const choix of choisis) {
        const { piece, nom, precision, taille = 1, metal = "or", envers = false, ruban, avec, ...x } = INSIGNES[choix];
        const cle = `ins_${choix}`;
        const source = x.source ?? (x.amiens ? amiens : "Article 8");
        const sens = precision ? `${x.sens}. ${precision}` : x.sens;
        if (x.circulaire) {
            poserEnTete(cle, { piece, taille, metal, envers });
            const place = ". Le code le met sur le circulaire sans dire où : posé ici avant les initiales";
            const statut = x.placeLibre ? "choix" : "code";
            dire(cle, "circulaire", nom, `${x.sens}${x.placeLibre ? place : ""}`, source, statut);
        } else if (!x.asso) {
            const nombre = (x.plusieurs && r.nombres[choix]) || 1;
            poser(cle, piece, { taille, metal, envers, ruban, avec }, nombre);
            dire(cle, "velours", nom + fois(nombre), sens, source);
        } else if (r.assos.some((asso) => ASSOS[asso.nom])) {
            const portees = r.assos.filter((asso) => ASSOS[asso.nom]);
            const place = portees.length > 1 ? `. Posée sur le ruban de la première : ${portees[0].nom}` : "";
            abeille = { cle, taille };
            dire(cle, "rubans", nom, `${sens}${place}`, source);
        } else {
            const manque = "Il faut d'abord choisir une association : l'abeille se coud sur son ruban";
            dire("", "velours", nom, manque, source, "choix");
        }
    }
    return { officiels, enTete, abeille };
}

/** Croix en activité (à gauche) ou à la retraite (à droite), article 13. */
function composerCroix(r: Reponses, cle: CroixPortee["cle"], dire: Dire): CroixPortee | null {
    const retraite = cle === "retraite";
    const sorte = retraite ? r.retraite : r.role;
    if (sorte !== "gm" && sorte !== "gc") return null;
    const email = sorte === "gm";
    const titre = `${email ? "Grand Maître" : "Grand Chambellan"}`;
    const choix = (retraite ? r.retraiteRuban : r.croixRuban) || croixDe(r.filiere);
    const croix = CROIX[choix];
    const ville = choix === "ville" ? VILLES[r.villeEtude] : undefined;
    if (!croix && !ville) {
        dire(
            "",
            "croix",
            `Croix de ${titre}${retraite ? " à la retraite" : ""}`,
            choix === "ville"
                ? "Choisis d'abord ta ville d'étude : le ruban prend ses couleurs"
                : "Choisis de quelle filière : toutes n'ont pas de croix",
            "Article 13 et historique des croix",
            "choix",
        );
        return null;
    }

    const rubanFiliere = croix && FILIERES[croix.ruban];
    const nom = croix ? croix.nom : de(r.villeEtude);
    const teinte = rubanFiliere ? nomTissu(rubanFiliere) : "aux couleurs de la ville";
    dire(
        cle,
        "croix",
        email ? "Croix émaillée de blanc" : "Croix sans émail",
        `${titre} ${retraite ? "à la retraite" : "en activité"}, ${nom}, portée à ${retraite ? "droite" : "gauche"}, ruban ${teinte}`,
        `Article 13${retraite ? ", spécificité d'Amiens" : " et historique des croix"}`,
    );

    let insignes: string[] = [];
    if (retraite) {
        const pharmacie = choix === "pharmacie" || (!!ville && FILIERES[r.filiere]?.pharma);
        const [piece, quoi] = !email
            ? ["Lune", "Lune"]
            : r.retraiteGC
              ? ["Soleil", "Soleil"]
              : pharmacie
                ? ["Tete_femurs", "Tête de mort sur fémurs croisés"]
                : ["Tete_mort", "Tête de mort"];
        insignes = [piece];
        if (email) {
            const avant = r.retraiteGC ? "A été" : "N'a pas été";
            const suite = r.retraiteGC ? " d'être Grand Maître" : "";
            const sens = `${avant} Grand Chambellan avant${suite}`;
            dire(cle, "croix", quoi, sens, "Article 13, spécificité d'Amiens");
        } else dire(cle, "croix", quoi, "Grand Chambellan à la retraite", "Article 8");
    } else {
        const source = "Vu sur des croix amiénoises";
        if (rubanFiliere) {
            const portee = croix.filieres.includes(r.filiere) ? FILIERES[r.filiere] : rubanFiliere;
            insignes = portee.embleme.pieces;
            const sens = `Emblème de la filière ${portee.nom}, sur le ruban de la croix`;
            dire(cle, "croix", portee.embleme.nom, sens, source);
        } else {
            const sens = "Blason de la ville du mandat, sur le ruban de la croix";
            dire(cle, "croix", `Blason ${de(r.villeEtude)}`, sens, source);
        }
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
    const source = "Article 13, spécificité d'Amiens";
    const poserBourreau = (cle: string, choix: string, droite: boolean) => {
        const bourreau = BOURREAUX[choix];
        if (!bourreau) {
            const sens = "Choisis son modèle : le code n'en montre que cinq";
            return dire("", "croix", "Ruban de bourreau", sens, source, "choix");
        }
        pendus.push({ cle, droite, ...rubanBourreau(bourreau) });
        const pieces = bourreau.pointe
            ? "Hache, bouteille et deux zéros"
            : "Hache, deux bouteilles et tête de mort sur fémurs";
        const port = droite ? "Bourreau à la retraite : porté à droite" : "Bourreau en activité : porté à gauche";
        const sens = `${pieces}, sur ruban ${nomTissu(FILIERES[bourreau.filiere])}. ${port}`;
        dire(cle, "croix", `Ruban de bourreau, ${bourreau.nom}`, sens, source);
    };
    const poserEveque = (cle: string, droite: boolean) => {
        pendus.push({ cle, droite, ...RUBAN_EVEQUE });
        const port = droite ? "À la retraite : porté à droite" : "En activité : porté à gauche";
        const sens = `Évêque du Nord, à Amiens : il marie les faluchards. Ruban de satin violet. ${port}`;
        dire(cle, "croix", "E dans une palme de sciences", sens, source);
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
            const cordes = grand ? "Trois cordelettes tressées, une blanche et deux" : "Deux cordelettes enroulées";
            const grelots = grand ? "deux grelots dorés et un argenté" : "un grelot doré";
            const sens = `${cordes} aux couleurs de ${filiere.nom} et de ${autre.nom}, ${grelots}, à l'arrière. Environ 30 cm en vrai, un peu plus court ici`;
            dire("grelot", "ordres", GRELOTS[r.grelot], sens, "Ordre du Grelot");
        } else {
            const sens = "Choisis ta filière et celle du Grand Grelotteur : elles donnent la couleur des cordelettes";
            dire("", "ordres", GRELOTS[r.grelot], sens, "Ordre du Grelot", "choix");
        }
    }
    const choisis = Object.keys(ORDRES).filter((cle) => r.ordres.includes(cle));
    for (const sorte of choisis) {
        const { nom, port, sens } = ORDRES[sorte];
        portes.push({ cle: `ordre_${sorte}`, sorte, cordes: [], grelots: [] });
        dire(`ordre_${sorte}`, "ordres", nom, `${port}. ${sens}`, "Page des ordres");
    }
    if (choisis.some((sorte) => sorte !== "charlottes")) {
        const sens =
            "Avec les autres insignes du velours. Seuls le grelot, la mignonnette et le nœud des Charlottes pendent à l'arrière";
        dire("", "ordres", "Dans la partie officielle", sens, "Usage à Amiens", "usage");
    }
    return portes;
}

/** Une faluche Honoris Causa ne porte ni études, ni croix, ni vie falucharde. */
function garderHonoris(r: Reponses): Reponses {
    const { type, couleurVelours, villeNaissance, villeEtude, assos, devise, ordres, nombres } = r;
    const insignes = r.insignes.filter((cle) => !INSIGNES[cle]?.circulaire);
    const vierge = reponsesVierges();
    return { ...vierge, type, couleurVelours, villeNaissance, villeEtude, assos, devise, ordres, insignes, nombres };
}

function composerHonoris(noir: boolean, dire: Dire): Composition["circulaire"] {
    const mot = (texte: string): GroupeCirculaire => ({
        cle: texte.toLowerCase(),
        pieces: [...texte].map((c) => ({ piece: `L_${c}`, taille: 0.92, metal: "or" })),
    });
    const source = "Honoris Causa";
    const sens = "Faluche remise au mérite à une personne qui n'est pas étudiante";
    dire("circulaire", "circulaire", "Ruban circulaire en satin blanc", sens, source);
    dire("honoris", "circulaire", "« Honoris Causa »", "Pour l'honneur, écrit en toutes lettres", source);
    dire("", "velours", `Velours ${noir ? "noir" : "amarante"}`, "Noir ou amarante, au choix", source);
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
    const dire: Dire = (cle, zone, quoi, sens, source, statut = "code") =>
        lignes.push({ cle, zone, quoi, sens, source, statut });

    // Les insignes en tête du circulaire se lisent avant les initiales
    const officiel = composerOfficiels(r, dire);
    let circulaire: Composition["circulaire"];
    if (honoris) circulaire = composerHonoris(r.couleurVelours === "noir", dire);
    else {
        const { principale, groupes, sections, liseres } = composerCirculaire(r, dire);
        if (r.parfait && peutEtreParfait(r)) {
            groupes.push({ cle: "parfait", pieces: [{ piece: "Abeille", taille: 1, metal: "or" }] });
            dire("parfait", "circulaire", "Abeille", "Cursus parfait, à la fin du circulaire", "Article 7");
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
        lignes = lignes.filter(({ cle, quoi }) => !caches.has(cle) && quoi !== "Dans la partie officielle");
        const s = retires > 1 ? "s" : "";
        const sens = "Tant que dure la sanction, seul le singe reste sur la partie officielle";
        dire("ins_singe", "velours", `${retires} insigne${s} retiré${s}`, sens, "Article 8, à propos du singe");
        composition.lignes = lignes;
    }
    return composition;
}
