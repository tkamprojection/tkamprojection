/** Build calendar events and weekly metric summaries from Mercury ephemeris data. */
import { getMercuryWeekSummary } from './mercury-phase-model.js';

const METRICS = [
    ['longitude', 'Longitude', '°'], ['latitude', 'Latitude', '°'], ['distanceAu', 'Distance', 'AU'],
    ['apparentMagnitude', 'Apparent magnitude', 'mag'], ['phaseAngleDegrees', 'Phase angle', '°'],
    ['solarElongationDegrees', 'Solar elongation', '°'],
    ['longitudeMotionArcsecPerMinute', 'Longitude motion', 'arcsec/min'],
    ['latitudeMotionArcsecPerMinute', 'Latitude motion', 'arcsec/min'],
    ['radialVelocityKmPerSecond', 'Radial velocity', 'km/s']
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
