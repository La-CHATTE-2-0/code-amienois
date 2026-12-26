import { MathUtils } from "three";
import type { EtapeLecture, Vue3D } from "../../../core/lectureFaluche";

export const chuteDe = (vue: Vue3D) => vue.chute ?? 1;
export const melange = (a: number, b: number, t: number) => a + (b - a) * t;

/** Vue à cette position du parcours, entre deux étapes. */
export function vueEntre(etapes: EtapeLecture[], position: number): Vue3D {
    const i = Math.min(Math.floor(position), etapes.length - 1);
    const a = etapes[i].vue;
    const b = etapes[Math.min(i + 1, etapes.length - 1)].vue;
    const t = MathUtils.smoothstep(position - i, 0, 1);
    return {
        angle: melange(a.angle, b.angle, t),
        elevation: melange(a.elevation, b.elevation, t),
        chute: melange(chuteDe(a), chuteDe(b), t),
        // Léger recul entre deux gros plans, pour garder la faluche en vue
        cadre: melange(a.cadre, b.cadre, t) + Math.sin(Math.PI * t) * 0.05,
        cible: [0, 1, 2].map((k) => melange(a.cible[k], b.cible[k], t)) as Vue3D["cible"],
    };
}

/** Avance vers l'étape voulue : départ net, arrivée franche, plus lent quand la faluche doit beaucoup tourner. */
export function avancerVers(etapes: EtapeLecture[], position: number, voulue: number, dt: number): number {
    const reste = voulue - position;
    const i = MathUtils.clamp(reste > 0 ? Math.floor(position) : Math.ceil(position) - 1, 0, etapes.length - 2);
    const tour = Math.abs(etapes[i + 1].vue.angle - etapes[i].vue.angle);
    const allure = MathUtils.clamp(190 / tour, 0.9, 1.6) * Math.max(1, Math.abs(reste) * 1.6);
    return position + Math.sign(reste) * Math.min(Math.abs(reste), allure * dt);
}
