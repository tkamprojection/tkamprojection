/**
 * @file scripts/data/calendar-objects/calendar-projection.js
 * @description TKAM.PROJECTION - Yhteinen oliopohjainen kalenteriprojektion perusluokka (Data Layer)
 *
 * Poistaa toiston kalenteriviikkojen ja päiväsolujen yhdistämisessä taivaankappaleiden
 * ephemeridiaineistoihin (kuten Kuu ja Merkurius).
 */

export const FULL_MIRIADE_METRICS = Object.freeze([
    ["longitude", "Pituusaste", "°"],
    ["latitude", "Leveysaste", "°"],
    ["distanceAu", "Etäisyys", "AU"],
    ["apparentMagnitude", "Näennäinen kirkkaus", "mag"],
    ["phaseAngleDegrees", "Vaihekulma", "°"],
    ["solarElongationDegrees", "Aurinkoetäisyys", "°"],
    ["longitudeMotionArcsecPerMinute", "Pituusastenopeus", "arcsec/min"],
    ["latitudeMotionArcsecPerMinute", "Leveysastenopeus", "arcsec/min"],
    ["radialVelocityKmPerSecond", "Säteisnopeus", "km/s"]
]);

export const SOLAR_MIRIADE_METRICS = Object.freeze([
    ["longitude", "Pituusaste", "°"],
    ["latitude", "Leveysaste", "°"],
    ["distanceAu", "Etäisyys", "AU"],
    ["apparentMagnitude", "Näennäinen kirkkaus", "mag"],
    ["longitudeMotionArcsecPerMinute", "Pituusastenopeus", "arcsec/min"],
    ["latitudeMotionArcsecPerMinute", "Leveysastenopeus", "arcsec/min"],
    ["radialVelocityKmPerSecond", "Säteisnopeus", "km/s"]
]);

export class CalendarProjection {
    /**
     * @param {Object} [config]
     * @param {string} [config.bodyId]
     * @param {string} [config.displayNameFi]
     * @param {string} [config.hebrewName]
     * @param {string} [config.category]
     * @param {Array<[string, string, string]>} [config.metrics]
     */
    constructor(config = {}) {
        this.bodyId = config.bodyId ?? "body";
        this.displayNameFi = config.displayNameFi ?? "Kohde";
        this.hebrewName = config.hebrewName ?? "";
        this.category = config.category ?? "planet";
        this.metrics = config.metrics ?? FULL_MIRIADE_METRICS;
    }

    /**
     * Valitsee kullekin päivälle lähimmän havainnon halutulta UTC-tunnilta (oletus 12:00 UTC)
     * ja kiinnittää sen päiväoliolle määriteltyyn kenttään.
     *
     * @param {Array<Object>} weeks Kalenteriviikot
     * @param {Array<Object>} records Aikajärjestyksessä olevat tai järjestettävät näytteet
     * @param {string} targetProperty Päiväoliolle asetettavan kentän nimi (esim. 'moonPhase')
     * @param {number} [referenceHourUtc=12]
     * @returns {Array<Object>}
     */
    attachNearestDailySample(weeks, records, targetProperty, referenceHourUtc = 12) {
        if (!Array.isArray(weeks) || !Array.isArray(records)) {
            throw new TypeError("TKAM.PROJECTION: Kalenteriprojektio vaatii weeks- ja records-taulukot.");
        }

        const samples = [...records]
            .map((sample) => ({ sample, timeMs: Date.parse(sample.timestamp) }))
            .sort((a, b) => a.timeMs - b.timeMs);

        const hourStr = String(referenceHourUtc).padStart(2, "0");

        for (const week of weeks) {
            for (const day of week.days) {
                const targetMs = Date.parse(`${day.dateString}T${hourStr}:00:00.000Z`);
                let nearest = null;
                let bestDistance = Infinity;

                for (const entry of samples) {
                    const delta = Math.abs(entry.timeMs - targetMs);
                    if (delta < bestDistance) {
                        nearest = entry.sample;
                        bestDistance = delta;
                    }
                    if (entry.timeMs > targetMs && delta > bestDistance) {
                        break;
                    }
                }

                day[targetProperty] = nearest;
            }
        }

        return weeks;
    }

    /**
     * Laskee puoliksi avoimen viikon aikavälin [start, end) ISO-merkkijonoina ja millisekunteina.
     * @param {Object} week
     * @returns {{start: string, end: string, startMs: number, endMs: number}}
     */
    getWeekTimeRange(week) {
        const start = `${week.days[0].dateString}T00:00:00.000Z`;
        const endDate = new Date(`${week.days[week.days.length - 1].dateString}T00:00:00.000Z`);
        endDate.setUTCDate(endDate.getUTCDate() + 1);
        const end = endDate.toISOString();
        return {
            start,
            end,
            startMs: Date.parse(start),
            endMs: Date.parse(end)
        };
    }

    /**
     * Suodattaa tietueet puoliksi avoimelle aikavälille [startMs, endMs).
     * @param {Array<Object>} records
     * @param {number} startMs
     * @param {number} endMs
     * @returns {Array<Object>}
     */
    filterRecordsInRange(records, startMs, endMs) {
        return records.filter((row) => {
            const t = Date.parse(row.timestamp);
            return t >= startMs && t < endMs;
        });
    }

    /**
     * Arvioi viikon liikesuunnan pituusastenopeuden (tai pituusasteen muutoksen) perusteella.
     * @param {Array<Object>} weekRecords
     * @returns {"DIRECT"|"RETROGRADE"|"STATIONARY"|"UNKNOWN"}
     */
    summarizeMotionDirection(weekRecords) {
        if (!weekRecords.length) return "UNKNOWN";
        const motionValues = weekRecords
            .map((row) => row.longitudeMotionArcsecPerMinute)
            .filter(Number.isFinite);

        if (motionValues.length) {
            const hasPositive = motionValues.some((v) => v > 0.001);
            const hasNegative = motionValues.some((v) => v < -0.001);
            if (hasPositive && hasNegative) return "STATIONARY";
            if (hasNegative) return "RETROGRADE";
            if (hasPositive) return "DIRECT";
            return "STATIONARY";
        }

        if (weekRecords.length >= 2) {
            const delta = wrappedDelta(weekRecords[0].longitude, weekRecords[weekRecords.length - 1].longitude);
            if (delta > 0.001) return "DIRECT";
            if (delta < -0.001) return "RETROGRADE";
            return "STATIONARY";
        }
        return "UNKNOWN";
    }

    /**
     * Rakentaa yhtenäisen viikkoprojektion yhdelle taivaankappaleelle ja liittää sen
     * `week.weeklyProjection.bodies[this.bodyId]`-kenttään.
     *
     * @param {Array<Object>} weeks
     * @param {Array<Object>} records
     * @param {Object} [extraFieldsFn] Valinnainen funktio (week, weekRecords) => Object
     * @returns {Array<Object>}
     */
    buildWeeklyBodyProjections(weeks, records, extraFieldsFn = null) {
        if (!Array.isArray(weeks) || !Array.isArray(records)) {
            throw new TypeError("TKAM.PROJECTION: Viikkoprojektio vaatii weeks- ja records-taulukot.");
        }

        for (const week of weeks) {
            const { startMs, endMs } = this.getWeekTimeRange(week);
            const weekRecords = this.filterRecordsInRange(records, startMs, endMs);

            if (!week.weeklyProjection.bodies) {
                week.weeklyProjection.bodies = {};
            }

            const motion = this.summarizeMotionDirection(weekRecords);
            const metrics = this.summarizeMetrics(weekRecords, this.metrics);
            const extra = typeof extraFieldsFn === "function" ? extraFieldsFn(week, weekRecords) : {};

            week.weeklyProjection.bodies[this.bodyId] = {
                bodyId: this.bodyId,
                displayNameFi: this.displayNameFi,
                hebrewName: this.hebrewName,
                category: this.category,
                source: "IMCCE Miriade",
                sampleCount: weekRecords.length,
                motion,
                metrics,
                ...extra
            };
        }

        return weeks;
    }

    /**
     * Laskee viikkokohtaiset tilastot määritellyille mittareille.
     * @param {Array<Object>} weekRecords
     * @param {Array<[string, string, string]>} metrics
     * @returns {Array<Object>}
     */
    summarizeMetrics(weekRecords, metrics) {
        return metrics.map(([key, label, unit]) => {
            const values = weekRecords.map((row) => row[key]).filter(Number.isFinite);
            if (!values.length) {
                return { key, label, unit, count: 0 };
            }
            const first = values[0];
            const last = values[values.length - 1];
            const change = key === "longitude" ? wrappedDelta(first, last) : last - first;
            return {
                key,
                label,
                unit,
                count: values.length,
                first,
                last,
                change,
                min: Math.min(...values),
                max: Math.max(...values),
                mean: values.reduce((a, b) => a + b, 0) / values.length
            };
        });
    }
}

export function wrappedDelta(first, last) {
    let delta = last - first;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    return delta;
}
