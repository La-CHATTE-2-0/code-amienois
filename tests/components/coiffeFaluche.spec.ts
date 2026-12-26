import { BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Coiffe } from "../../src/components/faluche3d/surface/coiffe";

/** Dôme de 13 cm de rayon qui se referme un peu en bas, comme le velours, avec le patron dans sa texture. */
function dome() {
    const [anneaux, tours] = [24, 48];
    const positions: number[] = [];
    const uv: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i <= anneaux; i++) {
        for (let j = 0; j <= tours; j++) {
            const r = i / anneaux;
            const a = (j / tours) * 2 * Math.PI;
            const pente = r * 2;
            positions.push(
                0.13 * Math.sin(pente) * Math.cos(a),
                0.13 * Math.sin(pente) * Math.sin(a),
                0.13 * Math.cos(pente),
            );
            uv.push(0.5 + 0.492 * r * Math.cos(a), 0.5 - 0.492 * r * Math.sin(a));
            if (i === anneaux || j === tours) continue;
            const k = i * (tours + 1) + j;
            faces.push(k, k + tours + 1, k + tours + 2, k, k + tours + 2, k + 1);
        }
    }
    const geometrie = new BufferGeometry().setIndex(faces);
    geometrie.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometrie.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometrie.morphAttributes.position = [
        new Float32BufferAttribute(
            positions.map(() => 0),
            3,
        ),
    ];
    return new Coiffe(new Mesh(geometrie), new Matrix4());
}

describe("ruban au bout libre", () => {
    const { geometrie, bout } = dome().bande({
        depart: [0, 0],
        cap: 270,
        gauche: 1,
        droite: -1,
        traverse: true,
        libre: 0.06,
    });
    const { position } = geometrie.attributes;
    const rangs = Array.from({ length: position.count / 9 }, (_, i) =>
        new Vector3().fromBufferAttribute(position, 9 * i + 4),
    );

    it("est d'un seul tenant, de l'avant jusqu'au bout qui pend", () => {
        expect(rangs[0].y).toBeLessThan(-0.05);
        for (const [i, point] of rangs.slice(1).entries()) expect(point.distanceTo(rangs[i])).toBeLessThan(0.004);
    });

    it("quitte le velours à son bord arrière et pend droit", () => {
        const [bas, avant] = [rangs[rangs.length - 1], rangs[rangs.length - 10]];
        expect(avant.z - bas.z).toBeCloseTo(0.018, 3);
        expect(Math.hypot(avant.x - bas.x, avant.y - bas.y)).toBeLessThan(0.002);
        expect(bas.y).toBeGreaterThan(0.12);
        expect(new Vector3().setFromMatrixPosition(bout![0]).distanceTo(bas)).toBeLessThan(0.002);
    });
});
