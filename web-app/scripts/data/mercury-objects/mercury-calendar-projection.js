/**
 * @file scripts/data/mercury-objects/mercury-calendar-projection.js
 * @description TKAM.PROJECTION / Kokhav Tzevaot - Merkuriuksen kalenteriprojektio (Data Layer)
 */

import { CalendarProjection, FULL_MIRIADE_METRICS } from "../calendar-objects/calendar-projection.js";
import { getMercuryWeekSummary } from "./mercury-phase-model.js";

export class MercuryCalendarProjection extends CalendarProjection {
    constructor() {
        super({
            bodyId: "mercury",
            displayNameFi: "Merkurius",
            hebrewName: "Kokhav Tzevaot",
            category: "inner-planet",
            metrics: FULL_MIRIADE_METRICS
        });
    }
    buildEvents(phaseData) {
        const events = [];
        for (const point of phaseData.stationPoints) {
            events.push({
                date: point.timestamp.slice(0, 10),
                name: `Mercury ${point.type.replaceAll("_", " ").toLowerCase()}`,
                type: point.type,
                timestamp: point.timestamp
            });
        }
        for (const phase of phaseData.phases) {
            if (phase.type === "RETROGRADE" || phase.type === "PRE_SHADOW" || phase.type === "POST_SHADOW") {
                events.push({
                    date: phase.startTime.slice(0, 10),
                    name: `Mercury ${phase.type.replaceAll("_", " ").toLowerCase()} begins`,
                    type: phase.type,
                    timestamp: phase.startTime
                });
                if (phase.endTime !== phase.startTime) {
                    events.push({
                        date: phase.endTime.slice(0, 10),
                        name: `Mercury ${phase.type.replaceAll("_", " ").toLowerCase()} ends`,
                        type: `${phase.type}_END`,
                        timestamp: phase.endTime
                    });
                }
            }
        }
        return events;
    }

    buildCalendarData(weeks, phaseData, records) {
        const events = this.buildEvents(phaseData);

        for (const week of weeks) {
            const { start, end, startMs, endMs } = this.getWeekTimeRange(week);
            const summary = getMercuryWeekSummary(phaseData, start, end);
            const weekRecords = this.filterRecordsInRange(records, startMs, endMs);

            const eventPhases = phaseData.phases.filter(
                (phase) =>
                    ["RETROGRADE", "PRE_SHADOW", "POST_SHADOW", "INCOMPLETE"].includes(phase.type) &&
                    Date.parse(phase.startTime) < endMs &&
                    Date.parse(phase.endTime) >= startMs
            );
            const stationPoints = phaseData.stationPoints.filter(
                (point) => Date.parse(point.timestamp) >= startMs && Date.parse(point.timestamp) < endMs
            );

            week.signal.mercuryPhases = eventPhases;
            week.signal.stationPoints = stationPoints;
            week.signal.hasEvent = eventPhases.length > 0 || stationPoints.length > 0;
            week.signal.eventRecords = weekRecords;
            const metrics = this.summarizeMetrics(weekRecords, FULL_MIRIADE_METRICS);
            week.weeklyProjection.summaryData = {
                source: "IMCCE Miriade",
                phase: summary,
                metrics,
                sampleCount: weekRecords.length
            };
            if (!week.weeklyProjection.bodies) {
                week.weeklyProjection.bodies = {};
            }
            week.weeklyProjection.bodies.mercury = {
                bodyId: this.bodyId,
                displayNameFi: this.displayNameFi,
                hebrewName: this.hebrewName,
                category: this.category,
                source: "IMCCE Miriade",
                sampleCount: weekRecords.length,
                motion: summary.finalPhase?.phaseType ?? this.summarizeMotionDirection(weekRecords),
                phaseSummary: summary,
                metrics
            };

            for (const day of week.days) {
                day.mercuryEvents = events.filter((event) => event.date === day.dateString);
            }
        }

        return events;
    }
}

export const mercuryCalendarProjection = new MercuryCalendarProjection();

export function buildMercuryCalendarData(weeks, phaseData, records) {
    return mercuryCalendarProjection.buildCalendarData(weeks, phaseData, records);
}
