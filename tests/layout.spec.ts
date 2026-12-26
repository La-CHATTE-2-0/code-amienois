import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { VApp } from "vuetify/components";
import App from "../src/App.vue";
import MainLayout from "../src/layout/MainLayout.vue";
import AppHeader from "../src/components/shared/AppHeader.vue";
import router from "../src/router";
import pages from "../src/core/page";
import { version } from "../src/version";
import { decorationsActivees } from "../src/core/saison";
import { mountWithRouter } from "./helpers/mountPage";

// AppHeader et MainLayout utilisent la mise en page Vuetify : ils doivent vivre dans un <v-app>
const inApp = (component: any) =>
    defineComponent({ render: () => h(VApp, () => h(component)) });

describe("MainLayout", () => {
    it("affiche le menu, le contenu et la version", async () => {
        const { wrapper } = await mountWithRouter(inApp(MainLayout), { attachTo: document.body });
        expect(wrapper.text()).toContain("Aller au contenu");
        expect(wrapper.text()).toContain(version);
        expect(wrapper.find("#contenu").exists()).toBe(true);
        wrapper.unmount();
    });

    it("place le focus sur le contenu via le lien d'évitement", async () => {
        const { wrapper } = await mountWithRouter(inApp(MainLayout), { attachTo: document.body });
        await wrapper.get(".skip-link").trigger("click");
        expect(document.activeElement?.id).toBe("contenu");
        wrapper.unmount();
    });

    describe("neige au sol", () => {
        afterEach(() => {
            vi.useRealTimers();
        });

        const monterLe = async (date: Date) => {
            vi.useFakeTimers({ toFake: ["Date"] });
            vi.setSystemTime(date);
            return (await mountWithRouter(inApp(MainLayout), { attachTo: document.body })).wrapper;
        };

        it("couvre le pied de page pendant les fêtes", async () => {
            const wrapper = await monterLe(new Date(2026, 11, 24, 12));
            expect(wrapper.find(".app-footer--neige .neige-au-sol").exists()).toBe(true);
            wrapper.unmount();
        });

        it("disparaît le reste de l'année", async () => {
            const wrapper = await monterLe(new Date(2026, 6, 14, 12));
            expect(wrapper.find(".neige-au-sol").exists()).toBe(false);
            expect(wrapper.find(".app-footer--neige").exists()).toBe(false);
            wrapper.unmount();
        });
    });
});

describe("AppHeader", () => {
    it("affiche un lien de retour hors de l'accueil", async () => {
        const home = await mountWithRouter(inApp(AppHeader), { attachTo: document.body }, "/");
        const other = await mountWithRouter(inApp(AppHeader), { attachTo: document.body }, "/monome");
        expect(other.wrapper.html().length).toBeGreaterThan(home.wrapper.html().length);
        home.wrapper.unmount();
        other.wrapper.unmount();
    });

    it("ouvre et ferme le menu", async () => {
        const { wrapper } = await mountWithRouter(inApp(AppHeader), { attachTo: document.body });
        const toggle = wrapper.get(".v-app-bar-nav-icon");
        await toggle.trigger("click");
        await toggle.trigger("click");
        expect(wrapper.find(".v-navigation-drawer").exists()).toBe(true);
        wrapper.unmount();
    });

    it("enregistre le thème choisi", async () => {
        const { wrapper } = await mountWithRouter(inApp(AppHeader), { attachTo: document.body });
        const group = wrapper.findComponent({ name: "VBtnToggle" });
        group.vm.$emit("update:modelValue", "dark");
        await flushPromises();
        expect(localStorage.getItem("theme")).toBe("dark");
        wrapper.unmount();
    });
});

describe("App", () => {
    const mountApp = async (path: string) => {
        await router.push(path);
        await router.isReady();
        const wrapper = mount(App, {
            attachTo: document.body,
            global: { plugins: [router], components: { MainLayout } },
        });
        await flushPromises();
        return wrapper;
    };

    it("initialise le thème au premier lancement", async () => {
        const wrapper = await mountApp("/");
        expect(localStorage.getItem("theme")).toBe("system");
        wrapper.unmount();
    });

    it("conserve le thème déjà choisi", async () => {
        localStorage.setItem("theme", "dark");
        const wrapper = await mountApp("/");
        expect(localStorage.getItem("theme")).toBe("dark");
        expect(document.documentElement.style.colorScheme).toBe("dark");
        wrapper.unmount();
    });

    it("accroche la guirlande pendant les fêtes seulement", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 24, 12));
        const noel = await mountApp("/");
        expect(noel.find(".guirlande").exists()).toBe(true);
        noel.unmount();

        vi.setSystemTime(new Date(2026, 6, 14, 12));
        const ete = await mountApp("/");
        expect(ete.find(".guirlande").exists()).toBe(false);
        ete.unmount();
        vi.useRealTimers();
    });

    describe("bouton des décorations", () => {
        afterEach(() => {
            vi.useRealTimers();
            decorationsActivees.value = true;
        });

        const monterLe = (date: Date) => {
            vi.useFakeTimers({ toFake: ["Date"] });
            vi.setSystemTime(date);
            return mountApp("/");
        };

        it("coupe et remet la guirlande, les flocons et la neige au sol", async () => {
            const wrapper = await monterLe(new Date(2026, 11, 24, 12));
            const bouton = wrapper.get(".app-drawer__decorations");
            expect(bouton.text()).toBe("Désactiver les décorations");
            expect(wrapper.find(".flocons").exists()).toBe(true);

            await bouton.trigger("click");
            expect(bouton.text()).toBe("Activer les décorations");
            expect(wrapper.find(".flocons").exists()).toBe(false);
            expect(wrapper.find(".neige-au-sol").exists()).toBe(false);
            expect(wrapper.find(".guirlande").exists()).toBe(false);
            expect(localStorage.getItem("neige")).toBe("off");

            await bouton.trigger("click");
            expect(wrapper.find(".guirlande").exists()).toBe(true);
            expect(wrapper.find(".flocons").exists()).toBe(true);
            expect(wrapper.find(".neige-au-sol").exists()).toBe(true);
            expect(localStorage.getItem("neige")).toBe("on");
            wrapper.unmount();
        });

        it("retient le choix au chargement suivant", async () => {
            localStorage.setItem("neige", "off");
            vi.resetModules();
            const saison = await import("../src/core/saison");
            expect(saison.decorationsActivees.value).toBe(false);
        });

        it("n'apparaît pas le reste de l'année", async () => {
            const wrapper = await monterLe(new Date(2026, 6, 14, 12));
            expect(wrapper.find(".app-drawer__decorations").exists()).toBe(false);
            wrapper.unmount();
        });
    });

    it("affiche la page d'erreur sur une route inconnue", async () => {
        const wrapper = await mountApp("/nimporte-quoi");
        expect(document.title).toBe("Page introuvable · Code Amiénois");
        wrapper.unmount();
    });
});

describe("router", () => {
    it("nomme l'onglet d'après la page", async () => {
        await router.push(pages.monome.url);
        expect(document.title).toBe(`${pages.monome.name} · Code Amiénois`);
        await router.push(pages.code.url);
        expect(document.title).toBe("Code Amiénois");
    });

    it("déclare une route pour chaque page interne", async () => {
        for (const page of Object.values(pages)) {
            if (!page.url.startsWith("/")) continue;
            const { matched } = router.resolve(page.url);
            expect(matched[0]?.name, page.url).toBe(page.name);
        }
    });

    it("charge chaque page à la demande", async () => {
        for (const route of router.getRoutes()) {
            if (route.redirect) continue;
            const component = route.components?.default as any;
            const resolved = typeof component === "function" ? await component() : component;
            expect(resolved, route.path).toBeTruthy();
        }
    });

    it("garde les faluches partagées avec l'ancienne adresse", async () => {
        await router.push("/monter-sa-faluche#f1abc");
        expect(router.currentRoute.value.fullPath).toBe(`${pages.composer_faluche.url}#f1abc`);
        await router.push(pages.code.url);
    });

    it("gère la position de défilement", () => {
        const scroll = router.options.scrollBehavior!;
        const to = (hash = "") => ({ hash }) as any;
        expect(scroll(to(), to(), { left: 0, top: 42 })).toEqual({ left: 0, top: 42 });
        expect(scroll(to("#art-1"), to(), null)).toEqual({ el: "#art-1", top: 120, behavior: "smooth" });
        expect(scroll(to(), to(), null)).toEqual({ top: 0 });
    });
});
