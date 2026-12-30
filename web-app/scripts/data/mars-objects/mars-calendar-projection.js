/**
 * @file scripts/data/mars-objects/mars-calendar-projection.js
 * @description TKAM.PROJECTION / Ma'adim Tzevaot - Marsin kalenteriprojektio (Data Layer)
 *
 * Marsille ominaiset piirteet:
 * - Ulkoplaneetta: vaihekulma (Phase ≤ ~48°), täysi aurinkoetäisyys (Elong. 0–180°),
 *   selvä etäisyys- ja kirkkausvaihtelu.
 */

import { CalendarProjection, FULL_MIRIADE_METRICS } from "../calendar-objects/calendar-projection.js";

export class MarsCalendarProjection extends CalendarProjection {
    constructor() {
        super({
            bodyId: "mars",
            displayNameFi: "Mars",
            hebrewName: "Ma'adim Tzevaot",
            category: "outer-planet",
            metrics: FULL_MIRIADE_METRICS
        });
    }

    /**
     * Kiinnittää Marsin viikkonäkymäprojektion sekä päiväkohtaisen keskipäivän näytteen.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} marsRecords
     * @returns {Array<Object>}
     */
    buildCalendarData(weeks, marsRecords) {
        if (!Array.isArray(weeks) || !Array.isArray(marsRecords)) {
            throw new Error("Mars calendar data requires weeks and records arrays.");
        }
        this.attachNearestDailySample(weeks, marsRecords, "marsSample", 12);
        return this.buildWeeklyBodyProjections(weeks, marsRecords);
    }
}

export const marsCalendarProjection = new MarsCalendarProjection();

export function buildMarsCalendarData(weeks, marsRecords) {
    return marsCalendarProjection.buildCalendarData(weeks, marsRecords);
}
