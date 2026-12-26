import { describe, expect, it } from "vitest";
import pages from "../../src/core/page";
import router from "../../src/router";

describe("redirections du routeur", () => {
    it("un lien partagé avec l'ancienne adresse garde sa faluche", async () => {
        await router.push("/monter-sa-faluche#faluche=abc");
        expect(router.currentRoute.value.path).toBe(pages.composer_faluche.url);
        expect(router.currentRoute.value.hash).toBe("#faluche=abc");
    });
});
