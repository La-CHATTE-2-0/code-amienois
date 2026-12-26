import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushPromises, type VueWrapper } from "@vue/test-utils";
import Nouveautes from "../../../src/components/shared/Nouveautes.vue";
import pages from "../../../src/core/page";
import { body, buttons } from "../../helpers/dom";
import { mountWithRouter } from "../../helpers/mountPage";

describe("fenêtre des nouveautés", () => {
    let wrapper: VueWrapper<any>;
    const monter = async () => {
        const monte = await mountWithRouter(Nouveautes, { attachTo: document.body });
        wrapper = monte.wrapper;
        return monte.router;
    };
    const ouverte = () => wrapper.findComponent({ name: "VDialog" }).props("modelValue");

    beforeEach(() => (document.body.innerHTML = ""));
    afterEach(() => wrapper.unmount());

    it("présente les nouvelles pages à la première visite", async () => {
        await monter();
        expect(ouverte()).toBe(true);
        for (const page of [pages.composer_faluche, pages.lecture_faluche, pages.ordres]) {
            expect(body()).toContain(page.name);
            expect(document.querySelector(`a[href="${page.url}"]`)).not.toBeNull();
        }
    });

    it("revient tant qu'elle n'a pas été fermée, puis plus jamais", async () => {
        await monter();
        wrapper.unmount();
        await monter();
        expect(ouverte()).toBe(true);

        buttons("Fermer")[0].click();
        await flushPromises();
        expect(ouverte()).toBe(false);

        wrapper.unmount();
        await monter();
        expect(ouverte()).toBe(false);
    });

    it("se ferme en ouvrant la page choisie", async () => {
        const router = await monter();
        document.querySelector<HTMLElement>(`a[href="${pages.ordres.url}"]`)!.click();
        await flushPromises();
        expect(router.currentRoute.value.path).toBe(pages.ordres.url);
        expect(ouverte()).toBe(false);
    });
});
