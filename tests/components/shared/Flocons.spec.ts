import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createVuetify } from "vuetify";
import Flocons from "../../../src/components/shared/Flocons.vue";

// happy-dom ne dessine rien : on remplace le contexte 2D et la boucle d'animation
const ctx = {
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillStyle: "",
};

let images: FrameRequestCallback[] = [];

const mouvementReduit = (reduit: boolean) =>
    // Vuetify écoute aussi matchMedia pour le thème « system »
    vi.stubGlobal(
        "matchMedia",
        vi.fn(() => ({ matches: reduit, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    );

const monter = (theme: "light" | "dark" = "light") =>
    mount(Flocons, {
        global: { plugins: [createVuetify({ theme: { defaultTheme: theme } })] },
    });

// Joue la prochaine image de l'animation
const imageSuivante = (temps = 16) => images.shift()?.(temps);

describe("Flocons", () => {
    beforeEach(() => {
        images = [];
        Object.values(ctx).forEach((v) => typeof v === "function" && v.mockClear());
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
            ctx as unknown as CanvasRenderingContext2D
        );
        vi.stubGlobal("requestAnimationFrame", vi.fn((cb: FrameRequestCallback) => images.push(cb)));
        vi.stubGlobal("cancelAnimationFrame", vi.fn());
        mouvementReduit(false);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("pose un canvas décoratif, ignoré des lecteurs d'écran et de l'impression", () => {
        const conteneur = monter().find(".flocons");
        expect(conteneur.attributes("aria-hidden")).toBe("true");
        expect(conteneur.classes()).toContain("d-print-none");
        expect(conteneur.find("canvas").exists()).toBe(true);
    });

    it("dessine les flocons à chaque image", () => {
        monter();
        imageSuivante();
        expect(ctx.clearRect).toHaveBeenCalled();
        // 70 flocons sur grand écran (happy-dom : 1024 px de large)
        expect(ctx.arc).toHaveBeenCalledTimes(70);
        // L'animation se relance d'elle-même
        expect(images).toHaveLength(1);
    });

    it("allège l'animation sur petit écran", () => {
        vi.stubGlobal("innerWidth", 400);
        monter();
        imageSuivante();
        expect(ctx.arc).toHaveBeenCalledTimes(35);
    });

    it("adapte la couleur au thème", () => {
        monter("light");
        imageSuivante();
        expect(ctx.fillStyle).toContain("120, 144, 170");

        images = [];
        monter("dark");
        imageSuivante();
        expect(ctx.fillStyle).toContain("255, 255, 255");
    });

    it("fait réapparaître en haut un flocon sorti par le bas", () => {
        vi.spyOn(Math, "random").mockReturnValue(0.999);
        monter();
        // Flocons créés tout en bas : ils sortent après quelques images
        for (let i = 0; i < 10; i++) imageSuivante();
        const hauteurs = ctx.arc.mock.calls.map(([, y]) => y as number);
        expect(hauteurs.some((y) => y < 0)).toBe(true);
    });

    it("suit le redimensionnement de la fenêtre", () => {
        const canvas = monter().find("canvas").element as HTMLCanvasElement;
        vi.stubGlobal("innerWidth", 500);
        vi.stubGlobal("innerHeight", 300);
        window.dispatchEvent(new Event("resize"));
        expect(canvas.width).toBe(500);
        expect(canvas.height).toBe(300);
    });

    it("s'arrête au démontage", () => {
        const wrapper = monter();
        wrapper.unmount();
        expect(cancelAnimationFrame).toHaveBeenCalled();
    });

    it("ne s'anime pas quand le système demande moins de mouvement", () => {
        mouvementReduit(true);
        monter();
        expect(images).toHaveLength(0);
    });

    it("ne s'anime pas sans contexte de dessin", () => {
        vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
        monter();
        expect(images).toHaveLength(0);
    });
});
