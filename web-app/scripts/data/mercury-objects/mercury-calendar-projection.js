/** Build calendar events and weekly metric summaries from Mercury ephemeris data. */
import { getMercuryWeekSummary } from './mercury-phase-model.js';

const METRICS = [
    ['longitude', 'Pituusaste', '°'], ['latitude', 'Leveysaste', '°'], ['distanceAu', 'Etäisyys', 'AU'],
    ['apparentMagnitude', 'Näennäinen kirkkaus', 'mag'], ['phaseAngleDegrees', 'Vaihekulma', '°'],
    ['solarElongationDegrees', 'Aurinkoetäisyys', '°'],
    ['longitudeMotionArcsecPerMinute', 'Pituusastenopeus', 'arcsec/min'],
    ['latitudeMotionArcsecPerMinute', 'Leveysastenopeus', 'arcsec/min'],
    ['radialVelocityKmPerSecond', 'Säteisnopeus', 'km/s']
];

export function buildMercuryCalendarData(weeks, phaseData, records) {
    const events = [];
    for (const point of phaseData.stationPoints) events.push({ date: point.timestamp.slice(0, 10), name: "Mercury " + point.type.replaceAll('_', ' ').toLowerCase(), type: point.type, timestamp: point.timestamp });
    for (const phase of phaseData.phases) {
        if (phase.type === 'RETROGRADE' || phase.type === 'PRE_SHADOW' || phase.type === 'POST_SHADOW') {
            events.push({ date: phase.startTime.slice(0, 10), name: "Mercury " + phase.type.replaceAll('_', ' ').toLowerCase() + ' begins', type: phase.type, timestamp: phase.startTime });
            if (phase.endTime !== phase.startTime) events.push({ date: phase.endTime.slice(0, 10), name: "Mercury " + phase.type.replaceAll('_', ' ').toLowerCase() + ' ends', type: phase.type + '_END', timestamp: phase.endTime });
        }
    }
    for (const week of weeks) {
        const start = week.days[0].dateString + 'T00:00:00.000Z';
        const endDate = new Date(week.days[week.days.length - 1].dateString + 'T00:00:00.000Z');
        endDate.setUTCDate(endDate.getUTCDate() + 1);
        const end = endDate.toISOString();
        const summary = getMercuryWeekSummary(phaseData, start, end);
        const startMs = Date.parse(start), endMs = Date.parse(end);
        const weekRecords = records.filter((row) => Date.parse(row.timestamp) >= startMs && Date.parse(row.timestamp) < endMs);
        const eventPhases = phaseData.phases.filter((phase) => ['RETROGRADE', 'PRE_SHADOW', 'POST_SHADOW', 'INCOMPLETE'].includes(phase.type) && Date.parse(phase.startTime) < endMs && Date.parse(phase.endTime) >= startMs);
        const stationPoints = phaseData.stationPoints.filter((point) => Date.parse(point.timestamp) >= startMs && Date.parse(point.timestamp) < endMs);
        week.signal.mercuryPhases = eventPhases;
        week.signal.stationPoints = stationPoints;
        week.signal.hasEvent = eventPhases.length > 0 || stationPoints.length > 0;
        week.signal.eventRecords = weekRecords;
        week.weeklyProjection.summaryData = {
            source: 'IMCCE Miriade', phase: summary,
            metrics: METRICS.map(([key, label, unit]) => {
                const values = weekRecords.map((row) => row[key]).filter(Number.isFinite);
                return values.length ? { key, label, unit, first: values[0], last: values[values.length - 1], change: key === 'longitude' ? wrappedDelta(values[0], values[values.length - 1]) : values[values.length - 1] - values[0], min: Math.min(...values), max: Math.max(...values), mean: values.reduce((a, b) => a + b, 0) / values.length } : { key, label, unit, count: 0 };
            }), sampleCount: weekRecords.length
        };
        for (const day of week.days) day.mercuryEvents = events.filter((event) => event.date === day.dateString);
    }
    return events;
}
function wrappedDelta(first, last) { let delta = last - first; if (delta > 180) delta -= 360; if (delta < -180) delta += 360; return delta; }
