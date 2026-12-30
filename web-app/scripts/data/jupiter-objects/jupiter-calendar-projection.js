/**
 * @file scripts/data/jupiter-objects/jupiter-calendar-projection.js
 * @description TKAM.PROJECTION / Tzedek Tzevaot - Jupiterin kalenteriprojektio (Data Layer)
 *
 * Jupiterille ominaiset piirteet:
 * - Ulkoplaneetta: pieni vaihekulma (Phase ≤ ~12°), etäisyys ~4–6.5 AU, hidas ekliptinen liike.
 */

import { CalendarProjection, FULL_MIRIADE_METRICS } from "../calendar-objects/calendar-projection.js";

export class JupiterCalendarProjection extends CalendarProjection {
    constructor() {
        super({
            bodyId: "jupiter",
            displayNameFi: "Jupiter",
            hebrewName: "Tzedek Tzevaot",
            category: "outer-planet",
            metrics: FULL_MIRIADE_METRICS
        });
    }

    /**
     * Kiinnittää Jupiterin viikkonäkymäprojektion sekä päiväkohtaisen keskipäivän näytteen.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} jupiterRecords
     * @returns {Array<Object>}
     */
    buildCalendarData(weeks, jupiterRecords) {
        if (!Array.isArray(weeks) || !Array.isArray(jupiterRecords)) {
            throw new Error("Jupiter calendar data requires weeks and records arrays.");
        }
        this.attachNearestDailySample(weeks, jupiterRecords, "jupiterSample", 12);
        return this.buildWeeklyBodyProjections(weeks, jupiterRecords);
    }
}

export const jupiterCalendarProjection = new JupiterCalendarProjection();

export function buildJupiterCalendarData(weeks, jupiterRecords) {
    return jupiterCalendarProjection.buildCalendarData(weeks, jupiterRecords);
}
