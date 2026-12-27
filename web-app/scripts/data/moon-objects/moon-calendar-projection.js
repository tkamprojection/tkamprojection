/** Attach one representative Moon sample to each calendar date. */
export function buildMoonCalendarData(weeks, moonRecords) {
    if (!Array.isArray(weeks) || !Array.isArray(moonRecords)) throw new Error('Moon calendar data requires weeks and records arrays.');
    const samples = [...moonRecords].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
    for (const week of weeks) for (const day of week.days) {
        const noon = Date.parse(`${day.dateString}T12:00:00.000Z`);
        let nearest = null, distance = Infinity;
        for (const sample of samples) {
            const delta = Math.abs(Date.parse(sample.timestamp) - noon);
            if (delta < distance) { nearest = sample; distance = delta; }
            if (Date.parse(sample.timestamp) > noon && delta > distance) break;
        }
        day.moonPhase = nearest;
    }
    return weeks;
}
