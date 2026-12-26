import {
    type IUniform,
    MathUtils,
    Matrix4,
    type Mesh,
    MeshDepthMaterial,
    type MeshStandardMaterial,
    type Object3D,
    RGBADepthPacking,
    Vector3,
    Vector4,
} from "three";

/** Ruban qui pend : point d'accroche et longueur jusqu'à la croix, en mètres. */
export interface RubanLibre {
    accroche: [number, number, number];
    longueur: number;
}

const LIMITE = 0.55;

/** Ressort amorti, intégré à pas fixe pour rester stable quand l'affichage ralentit. */
export class Ressort {
    valeur = 0;
    vitesse = 0;
    constructor(
        private raideur: number,
        private frein: number,
    ) {}
    pas(dt: number, but: number, pousse = 0) {
        this.vitesse += ((but - this.valeur) * this.raideur - this.vitesse * this.frein + pousse) * dt;
        this.valeur += this.vitesse * dt;
    }
    calme(but: number) {
        return Math.abs(this.valeur - but) < 0.0008 && Math.abs(this.vitesse) < 0.004;
    }
}

// Le ruban se courbe de plus en plus vers le bas, puis la croix suit d'un bloc, avec la boucle cousue dans son anneau.
// uPlis : côté du ruban, côté de la croix, écart du ruban, écart de la croix (radians).
const FONCTIONS = /* glsl */ `
uniform mat4 uVers;
uniform mat4 uRetour;
uniform vec4 uPlis;
uniform float uLongueur;
float angleRuban(float bas, vec2 pli) {
    return pli.x * min(bas / uLongueur, 1.0) + pli.y * smoothstep(uLongueur * 0.84, uLongueur * 0.975, bas);
}
vec2 plieRuban(vec2 p, vec2 pli) {
    float bas = max(-p.y, 0.0);
    float ruban = min(bas, uLongueur);
    float angle = angleRuban(bas, pli);
    vec2 axe = vec2(pli.x * ruban * ruban / (2.0 * uLongueur), -ruban + pli.x * pli.x * ruban * ruban * ruban / (6.0 * uLongueur * uLongueur));
    axe += (bas - ruban) * vec2(sin(angle), -cos(angle));
    return axe + p.x * vec2(cos(angle), sin(angle)) + vec2(0.0, max(p.y, 0.0));
}
vec2 tourneRuban(vec2 n, float angle) {
    return vec2(n.x * cos(angle) - n.y * sin(angle), n.x * sin(angle) + n.y * cos(angle));
}
`;
const NORMALE = /* glsl */ `
#include <beginnormal_vertex>
{
    float bas = max(-(uVers * vec4(position, 1.0)).y, 0.0);
    vec3 n = mat3(uVers) * objectNormal;
    n.xy = tourneRuban(n.xy, angleRuban(bas, uPlis.xy));
    n.zy = tourneRuban(n.zy, angleRuban(bas, uPlis.zw));
    objectNormal = mat3(uRetour) * n;
}
`;
const POSITION = /* glsl */ `
#include <begin_vertex>
{
    vec3 p = (uVers * vec4(transformed, 1.0)).xyz;
    p.xy = plieRuban(p.xy, uPlis.xy);
    p.zy = plieRuban(p.zy, uPlis.zw);
    transformed = (uRetour * vec4(p, 1.0)).xyz;
}
`;

/** Fait balancer un ruban et sa croix. La déformation se fait sur la carte graphique. */
export class Balancement {
    private plis: IUniform<Vector4> = { value: new Vector4() };
    private cote = new Ressort(75, 3.2);
    private croixCote = new Ressort(150, 5);
    private ecart = new Ressort(75, 4.5);
    private croixEcart = new Ressort(150, 6);
    private phase: number;

    constructor(piece: Object3D, mailles: Mesh[], ruban: RubanLibre) {
        const [x, y, z] = ruban.accroche;
        this.phase = x * 40;
        // Repère du ruban : x le long du bandeau, y vers le haut, z vers l'extérieur
        const dehors = new Vector3(x, 0, z).normalize();
        const haut = new Vector3(0, 1, 0);
        const cote = new Vector3().crossVectors(haut, dehors);
        const repere = new Matrix4().makeBasis(cote, haut, dehors).setPosition(x, y, z);
        const versRuban = repere.invert();
        piece.updateWorldMatrix(true, true);
        const versPiece = piece.matrixWorld.clone().invert();
        for (const maille of mailles) {
            const vers = versRuban.clone().multiply(versPiece).multiply(maille.matrixWorld);
            const uniformes = {
                uVers: { value: vers },
                uRetour: { value: vers.clone().invert() },
                uPlis: this.plis,
                uLongueur: { value: ruban.longueur },
            };
            const brancher = (materiau: MeshStandardMaterial | MeshDepthMaterial) => {
                materiau.onBeforeCompile = (s) => {
                    Object.assign(s.uniforms, uniformes);
                    s.vertexShader = s.vertexShader
                        .replace("#include <common>", `#include <common>\n${FONCTIONS}`)
                        .replace("#include <beginnormal_vertex>", NORMALE)
                        .replace("#include <begin_vertex>", POSITION);
                };
            };
            brancher(maille.material as MeshStandardMaterial);
            // L'ombre doit suivre le même mouvement
            const ombre = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
            brancher(ombre);
            maille.customDepthMaterial = ombre;
            maille.frustumCulled = false;
        }
    }

    /** @param acceleration rotation apparente de la faluche, en rad/s² ; @param vitesse en rad/s ; @param brise de 0 à 1 */
    pas(dt: number, temps: number, acceleration: number, vitesse: number, brise: number) {
        const souffle = brise * (Math.sin(temps * 1.7 + this.phase) + 0.6 * Math.sin(temps * 2.9 + this.phase * 2));
        const pousse = MathUtils.clamp(acceleration * 0.9, -30, 30);
        this.cote.pas(dt, souffle * 0.035, pousse);
        this.croixCote.pas(dt, this.cote.valeur * 0.35, pousse * 0.8);
        // La tête empêche le ruban de reculer : il ne peut que s'écarter
        const flottement = brise * 0.03 * (1 + Math.sin(temps * 1.3 + this.phase));
        this.ecart.pas(dt, flottement + Math.min(0.35, vitesse * vitesse * 0.03));
        this.croixEcart.pas(dt, 0, -this.ecart.vitesse * 6);
        if (this.ecart.valeur < 0) {
            this.ecart.valeur = 0;
            this.ecart.vitesse = Math.abs(this.ecart.vitesse) * 0.3;
        }
        const borne = (v: number) => MathUtils.clamp(v, -LIMITE, LIMITE);
        this.plis.value.set(
            borne(this.cote.valeur),
            borne(this.croixCote.valeur),
            borne(this.ecart.valeur),
            Math.max(-this.ecart.valeur, borne(this.croixEcart.valeur)),
        );
    }

    calme() {
        return this.cote.calme(0) && this.croixCote.calme(0) && this.ecart.calme(0) && this.croixEcart.calme(0);
    }
}
