import { Box3, MathUtils, Vector3 } from "three";
import type { PieceMontee } from "../assembly/etabli";
import { type Vue, vueDuRuban } from "./vues";

/** Vue qui cadre une pièce de la faluche. */
export function vueDeLaPiece({ cle, groupe, rigides, phi = 0 }: PieceMontee): Vue {
    const ruban = vueDuRuban(cle);
    if (ruban) return ruban;
    if (/^(croix|retraite|bourreau|eveque)/.test(cle)) {
        const a = MathUtils.degToRad(phi + 180);
        return { angle: phi, elevation: 3, distance: 0.42, cible: [0.06 * Math.cos(a), 0.06 * Math.sin(a), -0.03] };
    }
    if (cle === "secu") return { angle: phi - 14, elevation: 5, distance: 0.5, cible: [0, 0.07, -0.07] };
    if (/^(elu|grelot)$/.test(cle)) return { angle: phi, elevation: 8, distance: 0.66, cible: [0, 0.06, -0.05] };

    const milieu = rigides[rigides.length >> 1]?.objet;
    const { x, y, z } = new Box3().setFromObject(milieu ?? groupe).getCenter(new Vector3());
    const surVelours = rigides.length > 0;
    const [elevation, distance] = surVelours ? [38, 0.24] : [7, 0.27];
    return { angle: phi, elevation, distance, cible: [x, -z, y] };
}
