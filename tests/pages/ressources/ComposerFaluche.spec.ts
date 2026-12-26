import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount, type VueWrapper } from "@vue/test-utils";
import { reactive } from "vue";
import FormulaireFaluche from "../../../src/components/faluche3d/composer/FormulaireFaluche.vue";
import LectureComposee from "../../../src/components/faluche3d/composer/LectureComposee.vue";
import OuTrouver from "../../../src/components/faluche3d/composer/OuTrouver.vue";
import { articleEcusson, articleInsigne } from "../../../src/core/boutiques";
import { composer } from "../../../src/core/compositionFaluche";
import { ecrireFaluche, lienFaluche } from "../../../src/core/fichierFaluche";
import { autresEtudesVierges, reponsesVierges } from "../../../src/core/reponsesFaluche";
import { etapes } from "../../../src/core/lectureFaluche";
import ComposerFaluche from "../../../src/pages/ressources/ComposerFaluche.vue";
import { mountWithRouter } from "../../helpers/mountPage";
import { ARTICLE_SECU } from "../../../src/core/secuFaluche";
import { reponsesExemple } from "../../helpers/reponses";

enableAutoUnmount(afterEach);
beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
});

const appuyer = (wrapper: VueWrapper, texte: string) =>
    wrapper
        .findAll("button")
        .find((bouton) => bouton.text() === texte)!
        .trigger("click");

describe("page « Monter sa faluche »", () => {
    // happy-dom n'a pas WebGL : la page se comporte comme sur un appareil sans 3D
    it("sans 3D, la lecture suit quand même le formulaire", async () => {
        const { wrapper } = await mountWithRouter(ComposerFaluche);
        expect(wrapper.text()).toContain("La vue 3D n'est pas disponible");
        expect(wrapper.text()).toContain("Ta faluche est vierge");

        const lecture = () => wrapper.findComponent(LectureComposee).text();
        await appuyer(wrapper, "Exemple aléatoire");
        const premier = lecture();
        expect(premier).toContain("filière");
        await appuyer(wrapper, "Exemple aléatoire");
        const second = lecture();
        expect(second).not.toBe(premier);

        await appuyer(wrapper, "Tout réinitialiser");
        expect(wrapper.text()).toContain("Ta faluche est vierge");

        await appuyer(wrapper, "Annuler");
        expect(lecture()).toBe(second);
    });
});

describe("fichier d'une faluche", () => {
    const monter = async () => {
        const { wrapper } = await mountWithRouter(ComposerFaluche);
        const champ = wrapper.find<HTMLInputElement>("input[type=file]");
        const ouvrir = async (contenu: string) => {
            const files = [new File([contenu], "faluche.json")];
            Object.defineProperty(champ.element, "files", { value: files, configurable: true });
            await champ.trigger("change");
            await vi.waitFor(() =>
                expect(document.body.textContent).toMatch(/Remplacer ta|Faluche ouverte|ne contient pas/),
            );
        };
        return { wrapper, ouvrir, lecture: () => wrapper.findComponent(LectureComposee).text() };
    };
    beforeEach(() => (document.body.innerHTML = ""));

    it("sur une faluche vierge, elle s'ouvre tout de suite", async () => {
        const { ouvrir, lecture } = await monter();
        await ouvrir(ecrireFaluche({ ...reponsesVierges(), filiere: "pharmacie" }));
        expect(lecture()).toContain("Caducée Pharmacie");
    });

    it("un exemple qui n'a pas changé est remplacé sans demander", async () => {
        const { wrapper, ouvrir, lecture } = await monter();
        await appuyer(wrapper, "Exemple aléatoire");
        await ouvrir(ecrireFaluche({ ...reponsesVierges(), initiales: "ZZ" }));
        expect(lecture()).toContain("Initiales ZZ");
    });

    it("sinon, la page demande avant de remplacer", async () => {
        const { wrapper, ouvrir, lecture } = await monter();
        await ouvrir(ecrireFaluche({ ...reponsesVierges(), initiales: "AB" }));
        document.body.innerHTML = "";
        await ouvrir(ecrireFaluche({ ...reponsesVierges(), initiales: "CD" }));
        expect(lecture()).toContain("Initiales AB");
        const remplacer = [...document.querySelectorAll("button")].find((x) => x.textContent?.trim() === "Remplacer")!;
        remplacer.click();
        await wrapper.vm.$nextTick();
        expect(lecture()).toContain("Initiales CD");
    });

    it("un mauvais fichier ne change rien", async () => {
        const { ouvrir, lecture } = await monter();
        await ouvrir("bonjour");
        expect(lecture()).toContain("Ta faluche est vierge");
    });
});

describe("lien d'une faluche", () => {
    const lien = (initiales: string) => lienFaluche({ ...reponsesVierges(), initiales }, "/monter-sa-faluche");
    beforeEach(() => (document.body.innerHTML = ""));

    it("s'ouvre à l'arrivée, et demande avant de remplacer une faluche commencée", async () => {
        const { wrapper, router } = await mountWithRouter(ComposerFaluche, {}, lien("AB"));
        const lecture = () => wrapper.findComponent(LectureComposee).text();
        await vi.waitFor(() => expect(lecture()).toContain("Initiales AB"));

        await router.push(lien("CD"));
        await vi.waitFor(() => expect(document.body.textContent).toContain("Remplacer ta faluche"));
        expect(lecture()).toContain("Initiales AB");
        expect(router.currentRoute.value.hash).toBe("");
    });

    it("celle de Maraicheh s'ouvre depuis « Lire une faluche »", async () => {
        const { suite } = etapes[etapes.length - 1];
        const { wrapper } = await mountWithRouter(ComposerFaluche, {}, suite?.lien);
        const lecture = () => wrapper.findComponent(LectureComposee).text();
        await vi.waitFor(() => expect(lecture()).toContain("Initiales AL"));
        expect(lecture()).toContain("LE MARAICHEH : son surnom de faluchard.");
        expect(lecture()).toContain("MIAGE PLUS");
    });

    it("la page prévient que les initiales sont dans le lien", async () => {
        const { wrapper } = await mountWithRouter(ComposerFaluche);
        await appuyer(wrapper, "Partager");
        await vi.waitFor(() =>
            expect(document.body.textContent).toContain("Le lien contient ton surnom, tes initiales"),
        );
    });
});

describe("image d'une faluche", () => {
    it("sans vue 3D, la page le dit et ne propose rien à enregistrer", async () => {
        document.body.innerHTML = "";
        const { wrapper } = await mountWithRouter(ComposerFaluche);
        await appuyer(wrapper, "Partager");
        const onglet = () =>
            [...document.querySelectorAll<HTMLElement>("[role=tab]")].find((x) => x.textContent === "Story");
        await vi.waitFor(() => expect(onglet()).toBeTruthy());
        onglet()!.click();
        await vi.waitFor(() => expect(document.body.textContent).toContain("L'image n'a pas pu être faite"));
        const garder = [...document.querySelectorAll("button")].find(
            (x) => x.textContent?.trim() === "Enregistrer" && x.disabled,
        );
        expect(garder).toBeTruthy();
    });
});

describe("formulaire", () => {
    it.each([
        ["vierge", reponsesVierges()],
        ["d'exemple", reponsesExemple()],
        [
            "avec d'autres études",
            { ...reponsesExemple(), parcours: [{ ...autresEtudesVierges(), filiere: "droit", annee: 2 }] },
        ],
        ["Honoris Causa", { ...reponsesVierges(), type: "honoris" as const }],
        ["à la retraite", { ...reponsesVierges(), filiere: "droit", retraite: "gm" as const, role: "bourreau" }],
    ])("s'affiche en entier : faluche %s", async (_nom, modelValue) => {
        const wrapper = mount(FormulaireFaluche, { props: { modelValue } });
        for (const titre of wrapper.findAll(".v-expansion-panel-title")) await titre.trigger("click");
        expect(wrapper.findAll("input").length).toBeGreaterThan(3);
    });

    it("les filières suivies après le baptême sont dans « Autres études », les autres dans « Études »", async () => {
        const parcours = (["avant", "apres", "double"] as const).map((quand) => ({
            ...autresEtudesVierges(),
            filiere: { avant: "droit", apres: "lettres", double: "psychologie" }[quand],
            quand,
        }));
        const modelValue = { ...reponsesVierges(), filiere: "pharmacie", parcours };
        const wrapper = mount(FormulaireFaluche, { props: { modelValue } });
        const volets = wrapper.findAll(".v-expansion-panel");
        const autres = volets.find((volet) => volet.text().startsWith("Autres études"))!;
        await autres.find(".v-expansion-panel-title").trigger("click");
        expect(volets[0].findAll(".formulaire__bloc")).toHaveLength(2);
        expect(autres.findAll(".formulaire__bloc")).toHaveLength(1);

        const bouton = (texte: string) => autres.findAll("button").find((x) => x.text() === texte)!;
        await bouton("Ajouter une filière").trigger("click");
        expect(modelValue.parcours.map(({ quand }) => quand)).toEqual(["avant", "apres", "double", "apres"]);
        await bouton("Retirer cette filière").trigger("click");
        expect(modelValue.parcours.map(({ filiere }) => filiere)).toEqual(["droit", "psychologie", ""]);
    });

    it("un insigne qui se cumule a un nombre, remis à un quand on le décoche", async () => {
        const modelValue = reactive({ ...reponsesVierges(), insignes: ["champagne", "ancre"], guerre: true });
        const wrapper = mount(FormulaireFaluche, { props: { modelValue } });
        for (const titre of wrapper.findAll(".v-expansion-panel-title")) await titre.trigger("click");
        for (const titre of wrapper.findAll(".v-expansion-panels .v-expansion-panels .v-expansion-panel-title")) {
            if (!titre.classes("v-expansion-panel-title--active")) await titre.trigger("click");
        }
        const nombre = (nom: string) => wrapper.find(`[aria-label="Nombre : ${nom}"]`);
        const plus = (nom: string) => nombre(nom).find('[aria-label="Un de plus"]').trigger("click");
        expect(nombre("Ancre").exists()).toBe(false);
        await plus("Bouteille de champagne");
        await plus("Bouteille de champagne");
        await plus("Prises de guerre");
        expect(modelValue.nombres).toEqual({ champagne: 3, hache: 2 });
        await nombre("Bouteille de champagne").find('[aria-label="Un de moins"]').trigger("click");
        expect(modelValue.nombres.champagne).toBe(2);

        const champagne = wrapper.findAll(".v-checkbox").find((x) => x.text().includes("Bouteille de champagne"))!;
        await champagne.find("input").setValue(false);
        expect(modelValue).toMatchObject({ insignes: ["ancre"], nombres: { hache: 2 } });
    });

    it("cocher un insigne remplace celui de la même famille", async () => {
        const modelValue = reponsesVierges();
        const wrapper = mount(FormulaireFaluche, { props: { modelValue } });
        for (let i = 0; i < 2; i++) {
            for (const titre of wrapper.findAll(".v-expansion-panel-title[aria-expanded=false]"))
                await titre.trigger("click");
        }
        const cases = wrapper.findAll<HTMLInputElement>("input[type=checkbox]");
        for (const element of cases) await element.setValue(true);
        const { officiels } = composer(modelValue);
        expect(modelValue.insignes.length).toBeGreaterThan(5);
        expect(new Set(modelValue.insignes).size).toBe(modelValue.insignes.length);
        expect(officiels.length).toBeGreaterThan(0);
    });
});

describe("lecture et boutiques", () => {
    it("toucher une ligne demande de la montrer", async () => {
        const { lignes } = composer(reponsesExemple());
        const wrapper = mount(LectureComposee, { props: { lignes, choisie: "" } });
        const ligne = wrapper.findAll(".v-list-item").find((item) => item.text().includes("Caducée Pharmacie"))!;
        await ligne.trigger("click");
        expect(wrapper.emitted("choisir")).toEqual([["embleme"]]);

        await wrapper.setProps({ choisie: "embleme" });
        expect(wrapper.find(".v-list-item--active").text()).toContain("Caducée Pharmacie");
    });

    it("chaque lien s'ouvre à part ; sans article connu, les catalogues sont proposés", async () => {
        const articles = [articleInsigne("Cochon")!, articleEcusson("Saint-Quentin")];
        const wrapper = mount(OuTrouver, { props: { articles } });
        const liens = wrapper.findAll("a");
        expect(liens.map((lien) => lien.text())).toEqual([
            "La CHATTE 2.0",
            "Folygraphie",
            "La CHATTE 2.0",
            "Folygraphie",
        ]);
        expect(liens.every((lien) => lien.attributes("rel") === "noopener noreferrer")).toBe(true);
        expect(wrapper.text()).toContain("Pas trouvé dans ces boutiques");
        await wrapper.find("button").trigger("click");
        expect(wrapper.emitted("fermer")).toHaveLength(1);
    });

    it("la sécu mène au « Guide Sécu' », depuis la pièce et depuis sa ligne", async () => {
        const piece = mount(OuTrouver, { props: { articles: [ARTICLE_SECU] } });
        const { lignes } = composer({ ...reponsesExemple(), secu: "oeillet" });
        const lecture = mount(LectureComposee, { props: { lignes, choisie: "" } });
        for (const wrapper of [piece, lecture]) {
            expect(wrapper.findAll("a").map((lien) => lien.attributes("href"))).toEqual(["/guide-secu"]);
        }
        expect(piece.text()).not.toContain("boutiques");
        // Suivre le lien ne change pas la pièce montrée
        const lien = lecture.find("a");
        lien.element.addEventListener("click", (e) => e.preventDefault());
        await lien.trigger("click");
        expect(lecture.emitted("choisir")).toBeUndefined();
    });
});
