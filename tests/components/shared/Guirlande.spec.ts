import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import Guirlande from "../../../src/components/shared/Guirlande.vue";

describe("Guirlande", () => {
    it("pose une guirlande décorative, ignorée des lecteurs d'écran et de l'impression", () => {
        const guirlande = mount(Guirlande).find(".guirlande");
        expect(guirlande.attributes("aria-hidden")).toBe("true");
        expect(guirlande.classes()).toContain("d-print-none");
    });

    it("aligne assez d'ampoules pour couvrir un écran large", () => {
        expect(mount(Guirlande).findAll("li")).toHaveLength(60);
    });
});
