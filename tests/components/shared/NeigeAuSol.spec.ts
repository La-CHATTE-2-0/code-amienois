import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createVuetify } from "vuetify";
import NeigeAuSol from "../../../src/components/shared/NeigeAuSol.vue";

const monter = (theme: "light" | "dark") =>
    mount(NeigeAuSol, {
        global: { plugins: [createVuetify({ theme: { defaultTheme: theme } })] },
    });

const teintes = (theme: "light" | "dark") =>
    monter(theme)
        .findAll("path")
        .map((p) => p.attributes("fill"));

describe("NeigeAuSol", () => {
    it("pose une congère décorative, ignorée des lecteurs d'écran et de l'impression", () => {
        const neige = monter("light").find(".neige-au-sol");
        expect(neige.attributes("aria-hidden")).toBe("true");
        expect(neige.classes()).toContain("d-print-none");
        expect(neige.findAll("path")).toHaveLength(2);
    });

    it("adapte la teinte au thème pour rester visible sur fond clair", () => {
        expect(teintes("light")).toEqual(["#b4c5d7", "#dae5ef"]);
        expect(teintes("dark")).toEqual(["#b9c8d6", "#f4f8fb"]);
    });
});
