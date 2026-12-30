/**
 * @file scripts/data/sun-objects/sun-calendar-projection.js
 * @description TKAM.PROJECTION / Chamah Tzevaot - Auringon kalenteriprojektio (Data Layer)
 *
 * Auringolle ominaiset piirteet:
 * - Miriade ei palauta Phase- eikä Elong.-kenttiä, joten käytetään SOLAR_MIRIADE_METRICS-mittaristoa.
 * - Geosentrinen näennäinen liike on aina etenevä (~0.9856°/vrk).
 */

import { CalendarProjection, SOLAR_MIRIADE_METRICS } from "../calendar-objects/calendar-projection.js";

export class SunCalendarProjection extends CalendarProjection {
    constructor() {
        super({
            bodyId: "sun",
            displayNameFi: "Aurinko",
            hebrewName: "Chamah Tzevaot",
            category: "star",
            metrics: SOLAR_MIRIADE_METRICS
        });
    }

    /**
     * Kiinnittää Auringon viikkonäkymäprojektion sekä päiväkohtaisen keskipäivän näytteen.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} sunRecords
     * @returns {Array<Object>}
     */
    buildCalendarData(weeks, sunRecords) {
        if (!Array.isArray(weeks) || !Array.isArray(sunRecords)) {
            throw new Error("Sun calendar data requires weeks and records arrays.");
        }
        this.attachNearestDailySample(weeks, sunRecords, "sunSample", 12);
        return this.buildWeeklyBodyProjections(weeks, sunRecords, (_week, weekRecords) => ({
            note: weekRecords.length
                ? "Geosentrinen ekliptinen projektio (ei Phase/Elong.-kenttiä)."
                : "Ei Auringon näytteitä tällä viikolla."
        }));
    }
}

export const sunCalendarProjection = new SunCalendarProjection();

export function buildSunCalendarData(weeks, sunRecords) {
    return sunCalendarProjection.buildCalendarData(weeks, sunRecords);
}
