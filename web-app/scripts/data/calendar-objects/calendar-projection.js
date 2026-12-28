/**
 * @file scripts/data/calendar-objects/calendar-projection.js
 * @description TKAM.PROJECTION - Yhteinen oliopohjainen kalenteriprojektion perusluokka (Data Layer)
 *
 * Poistaa toiston kalenteriviikkojen ja päiväsolujen yhdistämisessä taivaankappaleiden
 * ephemeridiaineistoihin (kuten Kuu ja Merkurius).
 */

export class CalendarProjection {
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
