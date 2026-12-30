/**
 * @file scripts/data/saturn-objects/saturn-calendar-projection.js
 * @description TKAM.PROJECTION / Shabtai Tzevaot - Saturnuksen kalenteriprojektio (Data Layer)
 *
 * Saturnukselle ominaiset piirteet:
 * - Ulkoplaneetta: erittäin pieni vaihekulma (Phase ≤ ~7°), etäisyys ~8–11 AU,
 *   kaldealaisten planeettojen hitain ekliptinen liike.
 */

import { CalendarProjection, FULL_MIRIADE_METRICS } from "../calendar-objects/calendar-projection.js";

export class SaturnCalendarProjection extends CalendarProjection {
    constructor() {
        super({
            bodyId: "saturn",
            displayNameFi: "Saturnus",
            hebrewName: "Shabtai Tzevaot",
            category: "outer-planet",
            metrics: FULL_MIRIADE_METRICS
        });
    }

    /**
     * Kiinnittää Saturnuksen viikkonäkymäprojektion sekä päiväkohtaisen keskipäivän näytteen.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} saturnRecords
     * @returns {Array<Object>}
     */
    buildCalendarData(weeks, saturnRecords) {
        if (!Array.isArray(weeks) || !Array.isArray(saturnRecords)) {
            throw new Error("Saturn calendar data requires weeks and records arrays.");
        }
        this.attachNearestDailySample(weeks, saturnRecords, "saturnSample", 12);
        return this.buildWeeklyBodyProjections(weeks, saturnRecords);
    }
}

export const saturnCalendarProjection = new SaturnCalendarProjection();

export function buildSaturnCalendarData(weeks, saturnRecords) {
    return saturnCalendarProjection.buildCalendarData(weeks, saturnRecords);
}
