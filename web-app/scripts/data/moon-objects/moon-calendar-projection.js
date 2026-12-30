/**
 * @file scripts/data/moon-objects/moon-calendar-projection.js
 * @description TKAM.PROJECTION / Levanah Tzevaot - Kuun kalenteriprojektio (Data Layer)
 */

import { CalendarProjection, FULL_MIRIADE_METRICS } from "../calendar-objects/calendar-projection.js";

export class MoonCalendarProjection extends CalendarProjection {
    constructor() {
        super({
            bodyId: "moon",
            displayNameFi: "Kuu",
            hebrewName: "Levanah Tzevaot",
            category: "satellite",
            metrics: FULL_MIRIADE_METRICS
        });
    }

    /**
     * Kiinnittää kullekin kalenteripäivälle lähimmän Kuun näytteen (klo 12:00 UTC)
     * sekä viikkokohtaisen Kuun projektion.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} moonRecords
     * @returns {Array<Object>}
     */
    buildCalendarData(weeks, moonRecords) {
        if (!Array.isArray(weeks) || !Array.isArray(moonRecords)) {
            throw new Error("Moon calendar data requires weeks and records arrays.");
        }
        this.attachNearestDailySample(weeks, moonRecords, "moonPhase", 12);
        return this.buildWeeklyBodyProjections(weeks, moonRecords);
    }
}

export const moonCalendarProjection = new MoonCalendarProjection();

export function buildMoonCalendarData(weeks, moonRecords) {
    return moonCalendarProjection.buildCalendarData(weeks, moonRecords);
}
