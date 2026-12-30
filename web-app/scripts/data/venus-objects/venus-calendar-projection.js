/**
 * @file scripts/data/venus-objects/venus-calendar-projection.js
 * @description TKAM.PROJECTION / Nogah Tzevaot - Venuksen kalenteriprojektio (Data Layer)
 *
 * Venukselle ominaiset piirteet:
 * - Sisäplaneetta: vaihekulma (Phase 0–180°), aurinkoetäisyys (Elong. ≤ ~48°), suuri kirkkaus (VMag).
 */

import { CalendarProjection, FULL_MIRIADE_METRICS } from "../calendar-objects/calendar-projection.js";

export class VenusCalendarProjection extends CalendarProjection {
    constructor() {
        super({
            bodyId: "venus",
            displayNameFi: "Venus",
            hebrewName: "Nogah Tzevaot",
            category: "inner-planet",
            metrics: FULL_MIRIADE_METRICS
        });
    }

    /**
     * Kiinnittää Venuksen viikkonäkymäprojektion sekä päiväkohtaisen keskipäivän näytteen.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} venusRecords
     * @returns {Array<Object>}
     */
    buildCalendarData(weeks, venusRecords) {
        if (!Array.isArray(weeks) || !Array.isArray(venusRecords)) {
            throw new Error("Venus calendar data requires weeks and records arrays.");
        }
        this.attachNearestDailySample(weeks, venusRecords, "venusSample", 12);
        return this.buildWeeklyBodyProjections(weeks, venusRecords);
    }
}

export const venusCalendarProjection = new VenusCalendarProjection();

export function buildVenusCalendarData(weeks, venusRecords) {
    return venusCalendarProjection.buildCalendarData(weeks, venusRecords);
}
