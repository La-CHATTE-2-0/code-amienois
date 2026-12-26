import { associationVierge, type Reponses, reponsesVierges } from "../../src/core/reponsesFaluche";

/** Faluche de pharmacie, toujours la même. */
export const reponsesExemple = (): Reponses => ({
    ...reponsesVierges(),
    filiere: "pharmacie",
    annee: 4,
    fois: { 3: 2 },
    concours: true,
    initiales: "AD",
    bac: "S-SVT",
    bacAnnee: 2016,
    villeEtude: "Amiens",
    villeNaissance: "Saint-Quentin",
    assos: [{ ...associationVierge(), nom: "AEPA", role: "membre" }],
    role: "gm",
    anatomie: "oppose",
    couple: "celibataire",
    integre: "oui",
    integrateur: true,
    cousue: true,
    cousueAnnee: 2019,
    guerre: true,
});

/** Suite de nombres au hasard, la même à chaque test (mulberry32). */
export function hasard(graine: number) {
    return () => {
        graine = (graine + 0x6d2b79f5) | 0;
        let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
