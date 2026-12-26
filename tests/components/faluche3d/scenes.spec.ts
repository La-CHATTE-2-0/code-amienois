import { type BoxGeometry, Group, Matrix4, Mesh, type Object3D, PlaneGeometry, Vector3 } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Balanciers } from "../../../src/components/faluche3d/composer/balanciers";
import { creerScene as creerComposeur } from "../../../src/components/faluche3d/composer/sceneComposeur";
import { creerScene as creerLecture } from "../../../src/components/faluche3d/reading/sceneLecture";
import { Matieres } from "../../../src/components/faluche3d/workshop/matieres";
import { composer } from "../../../src/core/compositionFaluche";
import { etapes } from "../../../src/core/lectureFaluche";
import type { Reponses } from "../../../src/core/reponsesFaluche";
import { affichage, creerCanvas, simulerPinceau, simulerReseau } from "../../helpers/faluche3d";
import { VILLES } from "../../../src/core/villesFaluche";
import { reponsesExemple } from "../../helpers/reponses";

vi.mock("three", async (original) =>
    (await import("../../helpers/faluche3d")).sansCarteGraphique(original as () => Promise<typeof import("three")>),
);

let reseau: ReturnType<typeof simulerReseau>;
beforeEach(() => {
    simulerPinceau();
    reseau = simulerReseau();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

/** Laisse passer ce temps, en secondes. */
const attendre = (secondes: number) => void vi.advanceTimersByTime(secondes * 1000);
/** Plus aucune image demandée : la batterie est ménagée. */
const auRepos = () => vi.getTimerCount() === 0;
const camera = () => affichage.camera!.position.clone();
const objets = (garder: (objet: Object3D) => boolean) => {
    const trouves: Object3D[] = [];
    affichage.scene!.traverse((objet) => void (garder(objet) && trouves.push(objet)));
    return trouves;
};
const chuteDuVelours = () => (objets((o) => !!(o as Mesh).morphTargetInfluences)[0] as Mesh).morphTargetInfluences![0];

describe("scène de la faluche à créer", () => {
    const composition = (reponses: Partial<Reponses> = {}) => composer({ ...reponsesExemple(), ...reponses });
    /** degagee : hauteur de l'image que les boutons ne recouvrent pas. */
    async function ouvrir({ reduit = false, hauteur = 600, degagee = 0 } = {}) {
        const canvas = creerCanvas(800, hauteur);
        const image = document.createElement("div");
        Object.defineProperty(image, "clientHeight", { value: degagee || hauteur });
        image.append(canvas);
        const toucher = vi.fn();
        const scene = await creerComposeur(canvas, toucher, reduit);
        const bilan = await scene.composer(composition());
        return { canvas, toucher, scene, bilan };
    }
    const cliquer = (canvas: HTMLCanvasElement, x: number, y: number, versX = x) => {
        const geste = { isPrimary: true, pointerId: 1, pointerType: "mouse", clientY: y, bubbles: true };
        canvas.dispatchEvent(new PointerEvent("pointerdown", { ...geste, clientX: x }));
        canvas.dispatchEvent(new PointerEvent("pointerup", { ...geste, clientX: versX }));
    };

    it("les pièces se posent l'une après l'autre, puis l'affichage s'arrête", async () => {
        const { bilan } = await ouvrir();
        expect(bilan).toMatchObject({ incomplet: false, absents: [] });
        const posees = () => objets((o) => bilan!.nouvelles.includes(o.userData.cle) && o.parent?.userData.cle === undefined);
        attendre(0.3);
        const visibles = posees().filter((o) => o.visible).length;
        expect(visibles).toBeGreaterThan(0);
        expect(visibles).toBeLessThan(posees().length);
        attendre(10);
        for (const { visible, scale } of posees()) expect([visible, scale.x]).toEqual([true, 1]);
        expect(auRepos()).toBe(true);
    });

    it("à l'arrivée d'une autre faluche, tous les rubans se posent avant le premier insigne", async () => {
        const { scene } = await ouvrir();
        attendre(5);
        await scene.composer(composition({ annee: 5, role: "gc", elus: ["crous"] }), true);
        const estRuban = (o: Object3D) => !!o.userData.ruban;
        const montre = (o: Object3D | null): boolean => !o || (o.visible && montre(o.parent));
        const mailles = objets((o) => (o as Mesh).isMesh && !!o.userData.cle);
        // Le fond de satin d'un insigne se pose avec lui
        const rubans = mailles.filter((o) => estRuban(o) && !(o as Mesh<BoxGeometry>).geometry.type.startsWith("Box"));
        const insignes = mailles.filter((o) => !estRuban(o));
        expect(rubans.length).toBeGreaterThan(5);
        expect(mailles.some(montre)).toBe(false);
        const vus = { rubans: false, insignes: false };
        for (let t = 0; t < 2.5; t += 0.05) {
            attendre(0.05);
            vus.rubans ||= rubans.every(montre);
            vus.insignes ||= insignes.some(montre);
            if (vus.insignes) expect(vus.rubans).toBe(true);
        }
        expect(mailles.every(montre)).toBe(true);
    });

    it("seul ce qui change est annoncé comme nouveau", async () => {
        const { scene } = await ouvrir();
        expect((await scene.composer(composition()))!.nouvelles).toEqual([]);
        expect((await scene.composer(composition({ devise: "In vino veritas" })))!.nouvelles).toEqual(["devise"]);
    });

    it("une demande dépassée par une autre ne rend rien", async () => {
        const { scene } = await ouvrir();
        const [ancienne, recente] = await Promise.all([
            scene.composer(composition({ devise: "Ancienne" })),
            scene.composer(composition({ devise: "Recente" })),
        ]);
        expect(ancienne).toBeUndefined();
        expect(recente).toBeDefined();
    });

    it("des demandes en rafale ne montent que la dernière, sans charger les autres", async () => {
        const { scene } = await ouvrir();
        reseau.mockClear();
        const insignes = ["ancre", "coq", "volant", "homard"];
        const bilans = await Promise.all(insignes.map((cle) => scene.composer(composition({ insignes: [cle] }))));
        expect(bilans.slice(0, -1)).toEqual([undefined, undefined, undefined]);
        expect(bilans[3]!.nouvelles).toEqual(["ins_homard"]);
        const charges = reseau.mock.calls.map(([adresse]) => String(adresse));
        expect(charges.some((adresse) => adresse.includes("homard"))).toBe(true);
        expect(charges.some((adresse) => /ancre|coq|volant/.test(adresse))).toBe(false);
    });

    it("la mémoire ne grossit pas avec le nombre de villes", async () => {
        const { scene } = await ouvrir();
        const oubliee = vi.spyOn(Matieres.prototype, "oublierEcusson");
        const villes = Object.keys(VILLES).slice(0, 24);
        for (const villeNaissance of villes) await scene.composer(composition({ villeNaissance }));
        expect(oubliee).toHaveBeenCalled();
        // La faluche affichée garde les siens, et une ville oubliée revient
        const oubliees = oubliee.mock.calls.map(([lieu]) => lieu);
        expect(oubliees).not.toContain(villes[23]);
        expect((await scene.composer(composition({ villeNaissance: oubliees[0] })))!.incomplet).toBe(false);
    });

    it("un modèle qui manque est signalé", async () => {
        const { scene } = await ouvrir();
        vi.spyOn(console, "warn").mockImplementation(() => {});
        reseau.mockRejectedValue(new Error("réseau"));
        expect((await scene.composer(composition({ insignes: ["mammouth"] })))!.incomplet).toBe(true);
    });

    it("la caméra va à la vue demandée, puis cadre une pièce", async () => {
        const { scene } = await ouvrir();
        attendre(10);
        const ensemble = camera();
        scene.aller("dessus");
        attendre(3);
        expect(camera().y).toBeGreaterThan(ensemble.y);
        const [x, y] = [camera().x, camera().y];
        for (const cle of ["embleme", "etude", "elu", "circulaire", "croix"]) scene.montrer(cle);
        scene.montrer("inconnue");
        attendre(5);
        expect(Math.hypot(camera().x - x, camera().y - y)).toBeGreaterThan(0.05);
        expect(auRepos()).toBe(true);
    });

    it("la faluche ne tourne vers une pièce que si elle est hors de vue", async () => {
        const { scene } = await ouvrir({ reduit: true });
        scene.aller("avant");
        attendre(0.1);
        const avant = camera();
        scene.tournerVers("asso_0");
        scene.tournerVers("inconnue");
        attendre(0.1);
        expect(camera().distanceTo(avant)).toBeCloseTo(0);
        scene.tournerVers("devise");
        attendre(0.1);
        expect(camera().distanceTo(avant)).toBeGreaterThan(0.1);
    });

    it("le velours se redresse et retombe", async () => {
        const { scene } = await ouvrir();
        attendre(5);
        expect(chuteDuVelours()).toBe(1);
        scene.redresser(true);
        attendre(5);
        expect(chuteDuVelours()).toBe(0);
        scene.redresser(false);
        attendre(5);
        expect(chuteDuVelours()).toBe(1);
    });

    it("toucher une pièce la désigne, tourner la faluche ne désigne rien", async () => {
        const { canvas, toucher, scene } = await ouvrir({ reduit: true });
        scene.montrer("embleme");
        attendre(0.1);
        cliquer(canvas, 400, 300, 440);
        expect(toucher).not.toHaveBeenCalled();
        // L'emblème est au milieu de l'image, avec un peu de vide entre ses feuilles
        for (let x = 380; x <= 420; x += 5) for (let y = 280; y <= 320; y += 5) cliquer(canvas, x, y);
        const emblemes = toucher.mock.calls.filter(([cle, article]) => cle === "embleme" && article);
        expect(emblemes.length).toBeGreaterThan(0);
        expect(scene.articles("embleme")).toContainEqual(emblemes[0][1]);
        scene.aller("ensemble");
        attendre(0.1);
        toucher.mockClear();
        cliquer(canvas, 2, 2);
        expect(toucher).toHaveBeenCalledWith("", null);
    });

    it("la photo ne déplace pas la vue affichée", async () => {
        const { scene } = await ouvrir({ reduit: true });
        scene.aller("dessus");
        attendre(0.1);
        const avant = camera();
        const photo = scene.photographier(1080, 1260)!;
        expect([photo.width, photo.height]).toEqual([1080, 1260]);
        expect(camera().distanceTo(avant)).toBeCloseTo(0);
    });

    it("sur une image basse, la vue d'ensemble est plus serrée", async () => {
        const distance = async (hauteur: number) => {
            await ouvrir({ reduit: true, hauteur });
            attendre(0.1);
            return camera().distanceTo(new Vector3());
        };
        expect(await distance(280)).toBeLessThan(await distance(600));
    });

    it("la faluche garde sa place et sa taille quand l'image continue sous les boutons", async () => {
        const hauteurs = async (options: { hauteur: number; degagee?: number }) => {
            await ouvrir({ reduit: true, ...options });
            attendre(0.1);
            const enPixels = (y: number) => ((1 - new Vector3(0, y, 0).project(affichage.camera!).y) / 2) * options.hauteur;
            return [enPixels(0.05), enPixels(-0.2)];
        };
        const seule = await hauteurs({ hauteur: 600 });
        const recouverte = await hauteurs({ hauteur: 680, degagee: 600 });
        recouverte.forEach((y, i) => expect(y).toBeCloseTo(seule[i]));
    });

    it("zoomer s'arrête avant de traverser la faluche, et reculer la garde au milieu", async () => {
        const { canvas } = await ouvrir({ reduit: true });
        const zoomer = (deltaY: number) => {
            for (let i = 0; i < 80; i++) {
                const souris = { clientX: { value: 700 }, clientY: { value: 100 } };
                canvas.dispatchEvent(Object.defineProperties(new WheelEvent("wheel", { deltaY }), souris));
                attendre(0.02);
            }
        };
        const milieu = () => new Vector3().project(affichage.camera!);
        attendre(0.1);
        const depart = camera().length();
        zoomer(-100);
        expect(camera().length()).toBeLessThan(depart / 2);
        zoomer(100);
        expect(Math.hypot(milieu().x, milieu().y)).toBeLessThan(0.5);
    });

    it("l'image est refaite quand la mémoire graphique revient, et tout s'arrête à la fin", async () => {
        const { canvas, scene } = await ouvrir();
        attendre(10);
        const { images, jete } = affichage;
        canvas.dispatchEvent(new Event("webglcontextrestored"));
        attendre(0.1);
        expect(affichage.images).toBeGreaterThan(images);
        scene.detruire();
        scene.redimensionner();
        expect(affichage.jete).toBe(jete + 1);
        expect(auRepos()).toBe(true);
        expect(scene.photographier(10, 10)).toBeUndefined();
        expect(await scene.composer(composition())).toBeUndefined();
    });
});

describe("ce qui pend", () => {
    it("le ruban et sa croix se balancent quand on tourne, même sur un appareil lent, puis reviennent en place", () => {
        const ruban = new Mesh(new PlaneGeometry(0.025, 0.09, 1, 9).translate(0, -0.045, 0));
        const croix = new Group().add(new Mesh(new PlaneGeometry(0.03, 0.03).translate(0, -0.11, 0)));
        const groupe = new Group().add(ruban, croix);
        const pendant = { cadre: new Matrix4(), longueur: 0.08, maillons: [{ objet: croix, hauteur: -0.093 }] };
        const piece = { cle: "croix", groupe, souples: [], rigides: [], pendants: [{ ...pendant, objets: [ruban, croix] }] };
        const { position } = ruban.geometry.attributes;
        const [haut, bas] = [0, position.count - 1];
        const depart = position.clone();
        const ecart = (i: number) => Math.abs(position.getX(i) - depart.getX(i));

        const balanciers = new Balanciers(false);
        balanciers.remplacer([piece]);
        for (const pas of [0.05, 0.01]) {
            let [angle, ampleur, tour] = [0, 0, 0];
            balanciers.animer(pas, angle);
            for (let t = 0; t < 0.5; t += pas) {
                expect(balanciers.animer(pas, (angle += 2 * pas))).toBe(true);
                ampleur = Math.max(ampleur, ecart(bas));
                tour = Math.max(tour, Math.abs(croix.rotation.z));
            }
            expect(ampleur).toBeGreaterThan(0.004);
            expect(tour).toBeGreaterThan(0.1);
            expect(ecart(haut)).toBeLessThan(0.0001);
            let images = 0;
            while (balanciers.animer(pas, angle)) expect(++images * pas).toBeLessThan(5);
            expect(ecart(bas)).toBeLessThan(0.00001);
            expect(croix.rotation.z).toBeCloseTo(0);
        }
    });
});

describe("scène de la faluche à lire", () => {
    const ouvrir = (reduit = false) => creerLecture(creerCanvas(), "faluche-maraicheh", etapes, reduit);
    const piece = (nom: string) => objets((o) => o.name === nom)[0];
    const [premiere, derniere] = [etapes.find((e) => e.ajoute.length)!, etapes.filter((e) => e.ajoute.length).pop()!];

    it.each([false, true])("les pièces se posent au fil des étapes (mouvement réduit : %s)", async (reduit) => {
        const scene = await ouvrir(reduit);
        for (const { ajoute } of etapes) for (const nom of ajoute) expect(piece(nom).visible, nom).toBe(false);
        scene.avancer(etapes.indexOf(premiere));
        attendre(6);
        expect(piece(premiere.ajoute[0]).visible).toBe(true);
        expect(piece(derniere.ajoute[0]).visible).toBe(false);
        scene.avancer(etapes.length + 5);
        attendre(30);
        for (const { ajoute } of etapes) for (const nom of ajoute) expect(piece(nom).visible, nom).toBe(true);
        scene.avancer(0);
        attendre(30);
        expect(piece(premiere.ajoute[0]).visible).toBe(false);
        expect(auRepos()).toBe(true);
        scene.detruire();
    });

    it("tourner à la main déplace la caméra, changer d'étape la ramène", async () => {
        const scene = await ouvrir(true);
        const avant = camera();
        scene.tourner(90);
        attendre(0.1);
        expect(camera().distanceTo(avant)).toBeGreaterThan(0.1);
        scene.avancer(0);
        attendre(0.1);
        expect(camera().distanceTo(avant)).toBeCloseTo(0);
        scene.detruire();
    });

    it("si le modèle ne vient pas, tout est libéré", async () => {
        reseau.mockRejectedValue(new Error("réseau"));
        const { jete } = affichage;
        await expect(ouvrir()).rejects.toThrow("réseau");
        expect(affichage.jete).toBe(jete + 1);
    });
});
