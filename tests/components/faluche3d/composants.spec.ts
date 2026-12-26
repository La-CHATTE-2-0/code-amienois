import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FalucheComposee3D from "../../../src/components/faluche3d/composer/FalucheComposee3D.vue";
import ListeCourses from "../../../src/components/faluche3d/composer/ListeCourses.vue";
import PartagerFaluche from "../../../src/components/faluche3d/composer/PartagerFaluche.vue";
import Faluche3D from "../../../src/components/faluche3d/reading/Faluche3D.vue";
import { composer } from "../../../src/core/compositionFaluche";
import { etapes } from "../../../src/core/lectureFaluche";
import { reponsesVierges } from "../../../src/core/reponsesFaluche";
import { telecharger } from "../../../src/core/telecharger";
import { simulerPinceau } from "../../helpers/faluche3d";
import { reponsesExemple } from "../../helpers/reponses";

const scenes = vi.hoisted(() => ({ composeur: vi.fn(), lecture: vi.fn() }));
vi.mock("../../../src/components/faluche3d/composer/sceneComposeur", () => ({ creerScene: scenes.composeur }));
vi.mock("../../../src/components/faluche3d/reading/sceneLecture", () => ({ creerScene: scenes.lecture }));
vi.mock("../../../src/core/telecharger", () => ({ telecharger: vi.fn() }));

const composition = composer(reponsesExemple());
const article = { id: "a", nom: "Palme" };
const attendre = async () => {
    await vi.dynamicImportSettled();
    await flushPromises();
};

beforeEach(() => {
    vi.stubGlobal("WebGL2RenderingContext", class {});
    HTMLCanvasElement.prototype.setPointerCapture = () => {};
});
afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
});

describe("vue 3D de la faluche à créer", () => {
    const bilan = { velours: 1, circulaire: 1, absents: [] as string[], nouvelles: [] as string[], incomplet: false };
    async function ouvrir(premier: Partial<typeof bilan> = {}) {
        const scene = {
            composer: vi.fn().mockResolvedValue({ ...bilan, ...premier }),
            aller: vi.fn(),
            montrer: vi.fn(),
            tournerVers: vi.fn(),
            articles: vi.fn(() => [article]),
            redresser: vi.fn(),
            photographier: vi.fn(),
            redimensionner: vi.fn(),
            detruire: vi.fn(),
        };
        scenes.composeur.mockResolvedValue(scene);
        const vue = mount(FalucheComposee3D, { props: { composition, choisie: "" } });
        await attendre();
        const bouton = (nom: string) => vue.findAll("button").find((b) => b.text().startsWith(nom))!;
        const changer = async (nouvelles: string[]) => {
            scene.composer.mockResolvedValue({ ...bilan, nouvelles });
            await vue.setProps({ composition: { ...composition } });
            await attendre();
        };
        return { vue, scene, bouton, changer };
    }

    it("un bouton de vue déplace la caméra et reste enfoncé", async () => {
        const { scene, bouton } = await ouvrir();
        expect(bouton("Ensemble").attributes("aria-pressed")).toBe("true");
        await bouton("Dessus").trigger("click");
        expect(scene.aller).toHaveBeenCalledWith("dessus");
        expect(bouton("Dessus").attributes("aria-pressed")).toBe("true");
        expect(bouton("Ensemble").attributes("aria-pressed")).toBe("false");
    });

    it("la vue tourne vers ce qui vient d'être ajouté, sauf si toute la faluche change", async () => {
        const { vue, scene, changer } = await ouvrir();
        await changer(["circulaire", "devise"]);
        expect(scene.tournerVers).toHaveBeenCalledExactlyOnceWith("devise");
        vue.vm.voirEntiere();
        await changer(["etude"]);
        expect(scene.tournerVers).toHaveBeenCalledOnce();
    });

    it("le velours se redresse pour un ruban qu'il cache", async () => {
        const { vue, scene, changer } = await ouvrir();
        await changer(["bourreau"]);
        expect(scene.redresser).toHaveBeenCalledWith(true);
        vue.vm.montrer("eveque");
        expect(scene.montrer).toHaveBeenCalledWith("eveque");
        expect(vue.emitted("update:choisie")).toEqual([["eveque"]]);
    });

    it("toucher une pièce la choisit et dit où la trouver", async () => {
        const { vue } = await ouvrir();
        const toucher = scenes.composeur.mock.lastCall![1];
        toucher("embleme", article);
        await flushPromises();
        expect(vue.emitted("update:choisie")).toEqual([["embleme"]]);
        expect(vue.text()).toContain("Palme");
        toucher("", null);
        await flushPromises();
        expect(vue.text()).not.toContain("Palme");
    });

    it("la page dit ce qui a été réduit, ce qui manque et ce qui n'a pas chargé", async () => {
        const { vue } = await ouvrir({ velours: 0.84, circulaire: 0.9, absents: ["x"], incomplet: true });
        const avis = vue.get('[role="status"]').text();
        for (const morceau of ["pour : x.", "84 %", "90 %", "connexion"]) expect(avis).toContain(morceau);
    });

    it("la scène est libérée quand on quitte la page", async () => {
        const { vue, scene } = await ouvrir();
        vue.unmount();
        expect(scene.detruire).toHaveBeenCalledOnce();
    });

    it("quitter avant la fin du chargement libère aussi la scène", async () => {
        const scene = { detruire: vi.fn(), composer: vi.fn() };
        let finir = (_: typeof scene) => {};
        scenes.composeur.mockReturnValue(new Promise((suite) => (finir = suite)));
        const vue = mount(FalucheComposee3D, { props: { composition, choisie: "" } });
        await attendre();
        vue.unmount();
        finir(scene);
        await flushPromises();
        expect(scene.detruire).toHaveBeenCalledOnce();
        expect(scene.composer).not.toHaveBeenCalled();
    });

    it("si la scène échoue, la page le dit", async () => {
        scenes.composeur.mockRejectedValue(new Error("réseau"));
        const vue = mount(FalucheComposee3D, { props: { composition, choisie: "" } });
        await attendre();
        expect(vue.text()).toContain("pas disponible");
    });
});

describe("vue 3D de la faluche à lire", () => {
    it("elle suit l'étape lue et tourne quand on glisse", async () => {
        const scene = { avancer: vi.fn(), tourner: vi.fn(), redimensionner: vi.fn(), detruire: vi.fn() };
        scenes.lecture.mockResolvedValue(scene);
        const vue = mount(Faluche3D, { props: { etapes, position: 2 } });
        await attendre();
        expect(scene.avancer).toHaveBeenLastCalledWith(2);
        await vue.setProps({ position: 3 });
        expect(scene.avancer).toHaveBeenLastCalledWith(3);

        const canvas = vue.get("canvas");
        await canvas.trigger("pointermove", { clientX: 50 });
        expect(scene.tourner).not.toHaveBeenCalled();
        await canvas.trigger("pointerdown", { clientX: 100 });
        await canvas.trigger("pointermove", { clientX: 140 });
        await canvas.trigger("pointerup");
        await canvas.trigger("pointermove", { clientX: 200 });
        expect(scene.tourner).toHaveBeenCalledExactlyOnceWith(20);
    });
});

describe("liste de courses", () => {
    it("elle est vide pour une faluche vierge", () => {
        const liste = mount(ListeCourses, { props: { composition: composer(reponsesVierges()) } });
        expect(liste.text()).toContain("Ta faluche est vierge");
    });

    it("les articles sont rangés par rayon, avec leur nombre et leurs liens", () => {
        const liste = mount(ListeCourses, { props: { composition } });
        expect(liste.findAll("h2").map((h) => h.text())).toEqual([
            "Rubans",
            "Insignes",
            "Lettres et chiffres",
            "Écussons",
        ]);
        expect(liste.text()).toMatch(/en \d+ morceaux/);
        expect(liste.text()).toMatch(/× \d+/);
        const lettres = liste.findAll("ul")[2].findAll(".courses__nom").map((l) => l.text().split(/\s*[×]/)[0].trim());
        expect(lettres).toEqual([...lettres].sort((a, b) => a.localeCompare(b)));
        for (const lien of liste.findAll("a[href]")) expect(lien.attributes("rel")).toBe("noopener noreferrer");
    });
});

describe("partage de la faluche", () => {
    async function ouvrir(photo?: HTMLCanvasElement) {
        const props = { reponses: reponsesExemple(), photographier: () => photo };
        const vue = mount(PartagerFaluche, { props, attachTo: document.body });
        await vue.get("button").trigger("click");
        await flushPromises();
        const presser = async (nom: string) => {
            const bouton = [...document.querySelectorAll<HTMLElement>(".v-dialog button")].find(
                (b) => b.textContent!.trim() === nom,
            )!;
            bouton.click();
            await flushPromises();
        };
        return { vue, presser };
    }
    const partager = (share: () => Promise<void>) =>
        vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { canShare: () => true, share }));

    it("une image prête s'enregistre", async () => {
        simulerPinceau();
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((fini) => fini(new Blob(["image"])));
        const { vue, presser } = await ouvrir(document.createElement("canvas"));
        await presser("Story");
        expect(document.querySelector(".partage__image img")).not.toBeNull();
        await presser("Enregistrer");
        expect(vi.mocked(telecharger).mock.lastCall![0]).toMatchObject({ type: "image/jpeg" });
        expect(vue.emitted("dire")).toEqual([["Image enregistrée."]]);
        vue.unmount();
    });

    it("fermer le menu de partage n'est pas une panne", async () => {
        partager(() => Promise.reject(Object.assign(new Error(), { name: "AbortError" })));
        const { vue, presser } = await ouvrir();
        await presser("Envoyer");
        expect(vue.emitted("dire")).toBeUndefined();
        vue.unmount();
    });

    it("si le partage échoue, le lien est copié", async () => {
        const copier = vi.fn().mockResolvedValue(undefined);
        const share = () => Promise.reject(new Error("panne"));
        vi.stubGlobal("navigator", { userAgent: "", canShare: () => true, share, clipboard: { writeText: copier } });
        const { vue, presser } = await ouvrir();
        await presser("Envoyer");
        expect(copier).toHaveBeenCalledOnce();
        expect(vue.emitted("dire")).toEqual([["Lien copié."]]);
        vue.unmount();
    });
});
