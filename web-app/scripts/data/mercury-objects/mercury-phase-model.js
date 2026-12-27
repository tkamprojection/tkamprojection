/**
 * @file scripts/data/mercury-objects/mercury-phase-model.js
 * @description TKAM.PROJECTION - Merkuriuksen liikevaiheiden, varjojaksojen ja yhtenäisen aikajanan mallinnus (Data/Logic Layer)
 * 
 * ============================================================================
 * DA-001 & DA-002 ARKKITEHTUURINEN DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli kuuluu TKAM.PROJECTION-arkkitehtuurin laskenta- ja logiikkakerrokseen.
 * - Sen tehtävänä on analysoida valmiita Merkuriuksen ephemeriditietueita 
 *   (scripts/data/mercury-objects/mercury-ephemeris.js) ja tuottaa niistä aukoton, katkeamaton aikajana 
 *   sekä liikevaiheet: DIRECT, PRE_SHADOW, RETROGRADE, POST_SHADOW ja INCOMPLETE.
 * - Moduuli toteuttaa tarkan station-pisteiden interpoloinnin ohittamalla neutraalit nopeudet 
 *   ja etsimällä ei-neutraalien nopeuksien keskipisteiden välisen nollakohdan.
 * - Varjorajat muodostetaan kronologisesti rajatuilla aikaväleillä (huomioiden edelliset ja seuraavat 
 *   ankkuripisteet), jotta vältetään väärien risteysten valitseminen silloin kun sama pituusaste ylitetään 
 *   useammin kuin kerran aineistossa.
 * - PRE_SHADOW alkaa, kun Merkurius ylittää sen pituusasteen, jossa se pysähtyy retrogradisen jakson lopussa 
 *   (STATION_DIRECT-pisteen pituusaste).
 * - POST_SHADOW päättyy, kun Merkurius ylittää sen pituusasteen, jossa retrogradinen jakso alkoi 
 *   (STATION_RETROGRADE-pisteen pituusaste).
 * - **Nopeusvälien kattavuuden tarkistus:** Aukkojen ja aineiston loppuosan luokittelussa käytetään 
 *   tiukkaa tarkistusfunktiota, joka varmistaa, että kaikki leikkaavat nopeusvälit kattavat aukon 
 *   alusta loppuun ilman puuttuvia osia ja että jokainen leikkaava väli on puhtaasti POSITIVE.
 * - **Terminaalisen havainnon turvallisuus:** getMercuryPhaseAt() tarkistaa, että phaseData.phases 
 *   on taulukko, että viimeinen vaihe päättyy täsmälleen metadata.coverageEnd-aikaan ja että terminalSample 
 *   vastaa kattavuuden loppua ennen terminaalisen arvion palauttamista.
 * - **Puoliksi avoimet aikavälit [alku, loppu):** Viikkokoosteen resolvePhaseEndingAt() palauttaa sen vaiheen, 
 *   joka kattaa viikon viimeisen hetken ennen eksklusiivista loppurajaa.
 * - **Viikkokoosteen kattavuus:** getMercuryWeekSummary() tarkistaa, että pyydetyn viikon rajat eivät ylitä tai alita 
 *   analysoidun aineiston kattavuutta, palauttaen tarvittaessa OUT_OF_COVERAGE / UNKNOWN. `hasIncompleteCoverage` 
 *   asetetaan myös todeksi, jos viikon rajat ylittävät analysoidun aineiston kattavuuden.
 * - **Tiukka UTC ISO 8601 -validointi:** Aikaleimojen käsittelyssä käytetään tarkkaa regex- ja round-trip-tarkistusta, 
 *   joka hyväksyy vain muodot "YYYY-MM-DDTHH:mm:ssZ" ja "YYYY-MM-DDTHH:mm:ss.sssZ" (pakollisella Z-päätteellä ja täsmälleen kolmella desimaalilla, jos millisekunnit ovat mukana).
 * 
 * 2. Vastuiden ulkopuolelle jäävät asiat
 * - Moduuli ei käsittele DOM-elementtejä, SVG-grafiikkaa, CSS-tyylejä eikä käyttöliittymälogiikkaa.
 * - Moduuli ei suorita verkkopyyntöjä eikä hae ephemerididataa verkosta. Viikkokoostetta käyttää mercury-calendar-projection.js.
 * 
 * 3. Riippuvuudet
 * - Moduuli on riippuvainen valmiiksi validoiduista ephemeriditietueista (scripts/data/mercury-objects/mercury-ephemeris.js).
 * 
 * 4. Keskeiset algoritmiset oletukset ja rajoitukset
 * - Kolmiportainen nopeuksien luokitus (POSITIVE, NEGATIVE, NEUTRAL) perustuu parametriin 
 *   EPSILON_VELOCITY_DEG_PER_DAY = 0.001 °/day. Tämä on laskennallinen suodatusparametri numerisen kohinan poistamiseksi, 
 *   ei fysikaalinen vakio.
 * - Ephemeridinäytteiden 6 tunnin näytteenottoväli asettaa rajoitteen station-pisteiden ja rajanylitysten 
 *   ajoitukselle; tulokset ovat arvioita interpoloinnin kautta, eivät tarkkoja astronomisia havaintohetkiä.
 */

const EPSILON_VELOCITY_DEG_PER_DAY = 0.001;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EPSILON_VELOCITY_DEG_PER_MS = EPSILON_VELOCITY_DEG_PER_DAY / MS_PER_DAY;

/**
 * Analysoi ephemeriditietueet, suorittaa tarkan station-interpoloinnin neutraalit ohittaen, 
 * tunnistaa varjorajat ja muodostaa koko aineiston kattavan yhtenäisen vaiheaikajanan.
 * 
 * @param {Array<Object>} records - Validoidut tietueet [{ timestamp, longitude }]
 * @returns {Object} Analyysin tulosrakenne
 * @throws {Error} Jos syöteaineisto on virheellinen tai aikajanalla on ratkaisemattomia ristiriitoja
 */
export function analyzeMercuryPhases(records) {
    validateEphemerisRecords(records);

    const coverageStart = records[0].timestamp;
    const lastSampleTime = records[records.length - 1].timestamp;
    const terminalSample = records[records.length - 1];

    const unwrappedRecords = createUnwrappedSeries(records);
    const velocities = calculateAngularVelocities(unwrappedRecords);
    const stationPoints = detectAndInterpolateStations(unwrappedRecords, velocities);
    const retrogradePhasesData = buildRetrogradeAndShadowPhases(unwrappedRecords, stationPoints, coverageStart, lastSampleTime);
    const timelinePhases = buildContinuousTimeline(coverageStart, lastSampleTime, stationPoints, retrogradePhasesData, unwrappedRecords, velocities);

    validateTimelineIntegrity(timelinePhases, coverageStart, lastSampleTime);

    let hasIncomplete = false;
    for (const phase of timelinePhases) {
        if (phase.type === "INCOMPLETE") {
            hasIncomplete = true;
            break;
        }
    }

    return {
        metadata: {
            analyzedAt: getCurrentTimestampISO(),
            coverageStart: coverageStart,
            coverageEnd: lastSampleTime,
            terminalSample: terminalSample,
            recordCount: records.length,
            hasIncompletePhases: hasIncomplete
        },
        stationPoints: stationPoints,
        phases: timelinePhases
    };
}

/**
 * Palauttaa Merkuriuksen vaiheen tietyllä ajanhetkellä yhtenäiseltä aikajanalta tai terminaalisesta havainnosta.
 * 
 * @param {Object} phaseData - analyzeMercuryPhases -funktion tulosrakenne
 * @param {string} timestampStr - UTC-aikaleima ISO 8601 -muodossa
 * @returns {Object} Vaihetiedot kyseisellä hetkellä
 */
export function getMercuryPhaseAt(phaseData, timestampStr) {
    validateTimestampString(timestampStr);
    const targetTimeMs = parseISOToTimestamp(timestampStr);

    if (!phaseData || !phaseData.phases || !Array.isArray(phaseData.phases) || phaseData.phases.length === 0 || !phaseData.metadata) {
        return {
            phaseId: "UNKNOWN",
            phaseType: "UNKNOWN",
            status: "Ei voimassa olevia vaihetietoja."
        };
    }

    const coverageStartMs = parseISOToTimestamp(phaseData.metadata.coverageStart);
    const coverageEndMs = parseISOToTimestamp(phaseData.metadata.coverageEnd);
    const terminalTimestamp = phaseData.metadata.terminalSample ? phaseData.metadata.terminalSample.timestamp : null;
    const terminalTimeMs = terminalTimestamp ? parseISOToTimestamp(terminalTimestamp) : null;

    if (terminalTimestamp && targetTimeMs === terminalTimeMs) {
        const terminalEndMs = parseISOToTimestamp(terminalTimestamp);
        const lastPhase = phaseData.phases[phaseData.phases.length - 1];
        const lastPhaseEndMs = parseISOToTimestamp(lastPhase.endTime);

        if (terminalEndMs !== coverageEndMs || lastPhaseEndMs !== coverageEndMs) {
            return {
                phaseId: "UNKNOWN",
                phaseType: "UNKNOWN",
                status: "Terminaalisen havainnon tai viimeisen vaiheen aikaraja ei vastaa kattavuuden loppua."
            };
        }

        return {
            phaseId: lastPhase.id + "_TERMINAL",
            phaseType: lastPhase.type,
            startTime: terminalTimestamp,
            endTime: terminalTimestamp,
            progressFraction: 1.0,
            status: "TERMINAL_SAMPLE_ESTIMATE",
            basedOnPhaseId: lastPhase.id,
            basedOnPhaseType: lastPhase.type,
            note: "Terminaalinen arvio perustuu viimeisen aikajanan vaiheen tilaan viimeisellä havaintohetkellä."
        };
    }

    if (targetTimeMs < coverageStartMs || targetTimeMs > coverageEndMs) {
        return {
            phaseId: "OUT_OF_COVERAGE",
            phaseType: "UNKNOWN",
            status: "Pyydetty hetki ei kuulu analysoituun kattavuuteen."
        };
    }

    for (const phase of phaseData.phases) {
        const startMs = parseISOToTimestamp(phase.startTime);
        const endMs = parseISOToTimestamp(phase.endTime);

        if (targetTimeMs >= startMs && targetTimeMs < endMs) {
            return {
                phaseId: phase.id,
                phaseType: phase.type,
                startTime: phase.startTime,
                endTime: phase.endTime,
                progressFraction: (endMs > startMs) ? (targetTimeMs - startMs) / (endMs - startMs) : 0,
                status: phase.status || "NORMAL"
            };
        }
    }

    return {
        phaseId: "UNKNOWN",
        phaseType: "UNKNOWN",
        status: "Vaihetta ei voitu määrittää."
    };
}

/**
 * Muodostaa yhden kalenteriviikon vaihekoosteen (WEEKLY PROJECTION).
 * Aikaväli on muodossa [weekStart, weekEnd).
 * 
 * @param {Object} phaseData - analyzeMercuryPhases -funktion tulosrakenne
 * @param {string} weekStartStr - Viikon alkuaika
 * @param {string} weekEndStr - Viikon loppuaika (eksklusiivinen)
 * @returns {Object} Viikkokoosteen tietorakenne
 */
export function getMercuryWeekSummary(phaseData, weekStartStr, weekEndStr) {
    validateTimestampString(weekStartStr);
    validateTimestampString(weekEndStr);

    const weekStartMs = parseISOToTimestamp(weekStartStr);
    const weekEndMs = parseISOToTimestamp(weekEndStr);

    if (weekStartMs >= weekEndMs) {
        throw new Error("TKAM.PROJECTION: Viikon alkuaika on oltava ennen loppuaikaa.");
    }

    const coverageStartMs = phaseData && phaseData.metadata ? parseISOToTimestamp(phaseData.metadata.coverageStart) : 0;
    const coverageEndMs = phaseData && phaseData.metadata ? parseISOToTimestamp(phaseData.metadata.coverageEnd) : 0;

    let initialPhase;
    if (weekStartMs < coverageStartMs || weekStartMs >= coverageEndMs) {
        initialPhase = {
            phaseId: "OUT_OF_COVERAGE",
            phaseType: "UNKNOWN",
            status: "Viikon alkuraja on analysoidun aineiston ulkopuolella."
        };
    } else {
        initialPhase = getMercuryPhaseAt(phaseData, weekStartStr);
    }

    let finalPhase;
    if (weekEndMs < coverageStartMs || weekEndMs > coverageEndMs) {
        finalPhase = {
            phaseId: "OUT_OF_COVERAGE",
            phaseType: "UNKNOWN",
            status: "Viikon loppuraja on analysoidun aineiston ulkopuolella."
        };
    } else {
        finalPhase = resolvePhaseEndingAt(phaseData, weekStartMs, weekEndMs);
    }

    const transitionEvents = [];
    const weekStationPoints = [];
    let hasIncompleteCoverage = (weekStartMs < coverageStartMs || weekEndMs > coverageEndMs);

    if (phaseData && phaseData.phases) {
        for (const phase of phaseData.phases) {
            const phaseStartMs = parseISOToTimestamp(phase.startTime);
            
            if (phaseStartMs > weekStartMs && phaseStartMs < weekEndMs) {
                transitionEvents.push({
                    timestamp: phase.startTime,
                    type: "PHASE_TRANSITION",
                    phaseType: phase.type,
                    phaseId: phase.id
                });
            }

            if (!hasIncompleteCoverage && phase.type === "INCOMPLETE" && phaseStartMs < weekEndMs && parseISOToTimestamp(phase.endTime) > weekStartMs) {
                hasIncompleteCoverage = true;
            }
        }
    }

    if (phaseData && phaseData.stationPoints) {
        for (const sp of phaseData.stationPoints) {
            const spMs = parseISOToTimestamp(sp.timestamp);
            if (spMs >= weekStartMs && spMs < weekEndMs) {
                weekStationPoints.push(sp);
            }
        }
    }

    const spansAcrossWeek = (initialPhase.phaseId === finalPhase.phaseId && transitionEvents.length === 0);

    return {
        weekStart: weekStartStr,
        weekEnd: weekEndStr,
        initialPhase: initialPhase,
        finalPhase: finalPhase,
        spansAcrossWeek: spansAcrossWeek,
        transitions: transitionEvents,
        stationPoints: weekStationPoints,
        hasIncompleteCoverage: hasIncompleteCoverage
    };
}

function createUnwrappedSeries(records) {
    const unwrapped = [];
    let cumulativeOffset = 0;
    let prevRawLon = null;

    for (const rec of records) {
        const rawLon = rec.longitude;
        let currentUnwrapped = rawLon;

        if (prevRawLon !== null) {
            const diff = rawLon - prevRawLon;
            if (diff > 180) {
                cumulativeOffset -= 360;
            } else if (diff < -180) {
                cumulativeOffset += 360;
            }
        }

        currentUnwrapped = rawLon + cumulativeOffset;
        prevRawLon = rawLon;

        unwrapped.push({
            timestamp: rec.timestamp,
            longitude: rawLon,
            unwrappedLongitude: currentUnwrapped
        });
    }

    return unwrapped;
}

function calculateAngularVelocities(unwrappedRecords) {
    const velocities = [];

    for (let i = 0; i < unwrappedRecords.length - 1; i++) {
        const curr = unwrappedRecords[i];
        const next = unwrappedRecords[i + 1];

        const t1 = parseISOToTimestamp(curr.timestamp);
        const t2 = parseISOToTimestamp(next.timestamp);
        const dt = t2 - t1;

        const dLon = next.unwrappedLongitude - curr.unwrappedLongitude;
        const velocity = dt > 0 ? (dLon / dt) : 0;
        const midpointMs = t1 + dt / 2;

        let group = "NEUTRAL";
        if (velocity > EPSILON_VELOCITY_DEG_PER_MS) {
            group = "POSITIVE";
        } else if (velocity < -EPSILON_VELOCITY_DEG_PER_MS) {
            group = "NEGATIVE";
        }

        velocities.push({
            intervalIndex: i,
            startTime: curr.timestamp,
            endTime: next.timestamp,
            startTimeMs: t1,
            endTimeMs: t2,
            midpointMs: midpointMs,
            velocity: velocity,
            group: group
        });
    }

    return velocities;
}

function detectAndInterpolateStations(unwrappedRecords, velocities) {
    const stationPoints = [];

    const nonNeutral = [];
    for (const v of velocities) {
        if (v.group !== "NEUTRAL") {
            nonNeutral.push(v);
        }
    }

    for (let i = 0; i < nonNeutral.length - 1; i++) {
        const v1 = nonNeutral[i];
        const v2 = nonNeutral[i + 1];

        if (v1.group !== v2.group) {
            const mid1 = v1.midpointMs;
            const mid2 = v2.midpointMs;
            const absV1 = Math.abs(v1.velocity);
            const absV2 = Math.abs(v2.velocity);
            const fraction = absV1 / (absV1 + absV2);
            const interpolatedTimeMs = mid1 + fraction * (mid2 - mid1);

            let targetIntervalIndex = 0;
            for (let j = 0; j < unwrappedRecords.length - 1; j++) {
                const t0 = parseISOToTimestamp(unwrappedRecords[j].timestamp);
                const t1 = parseISOToTimestamp(unwrappedRecords[j+1].timestamp);
                if (interpolatedTimeMs >= t0 && interpolatedTimeMs <= t1) {
                    targetIntervalIndex = j;
                    break;
                }
            }
            if (targetIntervalIndex < 0) targetIntervalIndex = 0;
            if (targetIntervalIndex >= unwrappedRecords.length - 1) targetIntervalIndex = unwrappedRecords.length - 2;

            const rec0 = unwrappedRecords[targetIntervalIndex];
            const rec1 = unwrappedRecords[targetIntervalIndex + 1];
            const t0 = parseISOToTimestamp(rec0.timestamp);
            const t1 = parseISOToTimestamp(rec1.timestamp);
            const timeFraction = (t1 > t0) ? (interpolatedTimeMs - t0) / (t1 - t0) : 0;

            const interpolatedUnwrappedLon = rec0.unwrappedLongitude + timeFraction * (rec1.unwrappedLongitude - rec0.unwrappedLongitude);
            const normalizedLon = ((interpolatedUnwrappedLon % 360) + 360) % 360;

            const stationType = (v1.group === "POSITIVE" && v2.group === "NEGATIVE") 
                ? "STATION_RETROGRADE" 
                : "STATION_DIRECT";

            let isDuplicate = false;
            for (const sp of stationPoints) {
                if (Math.abs(parseISOToTimestamp(sp.timestamp) - interpolatedTimeMs) < 6 * 3600 * 1000) {
                    isDuplicate = true;
                    break;
                }
            }

            if (!isDuplicate) {
                stationPoints.push({
                    type: stationType,
                    timestamp: new Date(interpolatedTimeMs).toISOString(),
                    longitude: normalizedLon,
                    unwrappedLongitude: interpolatedUnwrappedLon,
                    accuracyNote: "Station-aika arvioidaan vastakkaissuuntaisten kulmanopeuksien keskipisteiden väliltä 6 tunnin ephemeridinäytteiden perusteella. Neutraalien välien ohittaminen voi kasvattaa interpolointiin käytettyä aikaväliä. Kyseessä on arvio, ei tarkka astronominen station-aika."
                });
            }
        }
    }

    return stationPoints;
}

/**
 * Etsii pituusasteen ylityksen annetulla aikavälillä.
 * Tarkastelee näytevälin ja aikarajauksen [afterTimestampMs, maxTimestampMs] leikkausta,
 * jotta myös station direct -pisteen sisältävä osittainen näyteväli otetaan huomioon.
 */
function findCrossingTime(unwrappedRecords, targetUnwrappedLon, afterTimestampMs, maxTimestampMs = Infinity) {
    for (let i = 0; i < unwrappedRecords.length - 1; i++) {
        const curr = unwrappedRecords[i];
        const next = unwrappedRecords[i + 1];

        const tCurr = parseISOToTimestamp(curr.timestamp);
        const tNext = parseISOToTimestamp(next.timestamp);

        if (tNext >= afterTimestampMs && tCurr <= maxTimestampMs) {
            const l1 = curr.unwrappedLongitude;
            const l2 = next.unwrappedLongitude;

            if ((l1 <= targetUnwrappedLon && l2 >= targetUnwrappedLon) || 
                (l1 >= targetUnwrappedLon && l2 <= targetUnwrappedLon)) {
                
                const span = l2 - l1;
                if (Math.abs(span) > 0.000001) {
                    const fraction = (targetUnwrappedLon - l1) / span;
                    const crossingTimeMs = tCurr + fraction * (tNext - tCurr);
                    const interpolatedUnwrappedLon = l1 + fraction * span;
                    const normalizedLon = ((interpolatedUnwrappedLon % 360) + 360) % 360;
                    
                    if (span > 0 && crossingTimeMs >= afterTimestampMs && crossingTimeMs <= maxTimestampMs) {
                        return {
                            timestamp: new Date(crossingTimeMs).toISOString(),
                            unwrappedLongitude: interpolatedUnwrappedLon,
                            longitude: normalizedLon
                        };
                    }
                }
            }
        }
    }
    return null;
}

function findPreShadowStartCrossing(unwrappedRecords, targetUnwrappedLon, beforeTimestampMs, minTimestampMs = 0) {
    let bestCrossing = null;

    for (let i = unwrappedRecords.length - 1; i >= 1; i--) {
        const curr = unwrappedRecords[i];
        const prev = unwrappedRecords[i - 1];

        const tCurr = parseISOToTimestamp(curr.timestamp);
        const tPrev = parseISOToTimestamp(prev.timestamp);

        if (tPrev <= beforeTimestampMs && tCurr >= minTimestampMs) {
            const l1 = prev.unwrappedLongitude;
            const l2 = curr.unwrappedLongitude;

            if ((l1 <= targetUnwrappedLon && l2 >= targetUnwrappedLon) || 
                (l1 >= targetUnwrappedLon && l2 <= targetUnwrappedLon)) {
                
                const span = l2 - l1;
                if (Math.abs(span) > 0.000001) {
                    const fraction = (targetUnwrappedLon - l1) / span;
                    const crossingTimeMs = tPrev + fraction * (tCurr - tPrev);
                    const interpolatedUnwrappedLon = l1 + fraction * span;
                    const normalizedLon = ((interpolatedUnwrappedLon % 360) + 360) % 360;
                    
                    if (span > 0 && crossingTimeMs <= beforeTimestampMs && crossingTimeMs >= minTimestampMs) {
                        bestCrossing = {
                            timestamp: new Date(crossingTimeMs).toISOString(),
                            unwrappedLongitude: interpolatedUnwrappedLon,
                            longitude: normalizedLon
                        };
                        break;
                    }
                }
            }
        }
    }
    return bestCrossing;
}

function buildRetrogradeAndShadowPhases(unwrappedRecords, stationPoints, coverageStart, coverageEnd) {
    const sortedStations = sortStationPointsByTime(stationPoints);
    const phases = [];

    if (sortedStations.length === 0) {
        return { phases: [] };
    }

    let i = 0;
    let lastHandledTimeMs = parseISOToTimestamp(coverageStart);
    const coverageEndMs = parseISOToTimestamp(coverageEnd);

    while (i < sortedStations.length) {
        const stat = sortedStations[i];
        const statTimeMs = parseISOToTimestamp(stat.timestamp);

        if (stat.type === "STATION_RETROGRADE") {
            if (i + 1 < sortedStations.length && sortedStations[i+1].type === "STATION_DIRECT") {
                const statDirect = sortedStations[i+1];
                const statDirectTimeMs = parseISOToTimestamp(statDirect.timestamp);

                const preShadowCrossing = findPreShadowStartCrossing(unwrappedRecords, statDirect.unwrappedLongitude, statTimeMs, lastHandledTimeMs);
                
                if (preShadowCrossing !== null) {
                    const crossMs = parseISOToTimestamp(preShadowCrossing.timestamp);
                    if (crossMs >= lastHandledTimeMs) {
                        phases.push({
                            id: "PRE_SHADOW_" + i,
                            type: "PRE_SHADOW",
                            startTime: preShadowCrossing.timestamp,
                            endTime: stat.timestamp
                        });
                        lastHandledTimeMs = statTimeMs;
                    }
                } else {
                    if (statTimeMs > lastHandledTimeMs) {
                        phases.push({
                            id: "PRE_SHADOW_INCOMPLETE_" + i,
                            type: "INCOMPLETE",
                            startTime: new Date(lastHandledTimeMs).toISOString(),
                            endTime: stat.timestamp,
                            status: "Pre-shadow alku puuttuu aineiston rajauksen vuoksi."
                        });
                        lastHandledTimeMs = statTimeMs;
                    }
                }

                phases.push({
                    id: "RETROGRADE_" + i,
                    type: "RETROGRADE",
                    startTime: stat.timestamp,
                    endTime: statDirect.timestamp
                });
                lastHandledTimeMs = statDirectTimeMs;

                let nextKnownLimitMs = coverageEndMs;
                if (i + 3 < sortedStations.length && sortedStations[i+3].type === "STATION_DIRECT") {
                    const nextStatTimeMs = parseISOToTimestamp(sortedStations[i+2].timestamp);
                    const nextPreCrossing = findPreShadowStartCrossing(unwrappedRecords, sortedStations[i+3].unwrappedLongitude, nextStatTimeMs, statDirectTimeMs);
                    if (nextPreCrossing !== null) {
                        nextKnownLimitMs = Math.min(nextKnownLimitMs, parseISOToTimestamp(nextPreCrossing.timestamp));
                    } else {
                        nextKnownLimitMs = Math.min(nextKnownLimitMs, nextStatTimeMs);
                    }
                } else if (i + 2 < sortedStations.length) {
                    const nextStatTimeMs = parseISOToTimestamp(sortedStations[i+2].timestamp);
                    nextKnownLimitMs = Math.min(nextKnownLimitMs, nextStatTimeMs);
                }

                const postShadowCrossing = findCrossingTime(unwrappedRecords, stat.unwrappedLongitude, statDirectTimeMs, nextKnownLimitMs);

                if (postShadowCrossing !== null) {
                    const postMs = parseISOToTimestamp(postShadowCrossing.timestamp);
                    phases.push({
                        id: "POST_SHADOW_" + i,
                        type: "POST_SHADOW",
                        startTime: statDirect.timestamp,
                        endTime: postShadowCrossing.timestamp
                    });
                    lastHandledTimeMs = postMs;
                } else {
                    if (nextKnownLimitMs > statDirectTimeMs) {
                        phases.push({
                            id: "POST_SHADOW_INCOMPLETE_" + i,
                            type: "INCOMPLETE",
                            startTime: statDirect.timestamp,
                            endTime: new Date(nextKnownLimitMs).toISOString(),
                            status: "Post-shadow loppu puuttuu aineiston rajauksen vuoksi."
                        });
                        lastHandledTimeMs = nextKnownLimitMs;
                    }
                }

                i += 2;
            } else {
                let nextLimitMs = (i + 1 < sortedStations.length) 
                    ? parseISOToTimestamp(sortedStations[i+1].timestamp) 
                    : coverageEndMs;

                if (statTimeMs > lastHandledTimeMs) {
                    phases.push({
                        id: "INCOMPLETE_PARTIAL_RETRO_" + i,
                        type: "INCOMPLETE",
                        startTime: new Date(lastHandledTimeMs).toISOString(),
                        endTime: stat.timestamp,
                        status: "Retrogradinen jakso on keskeneräinen."
                    });
                }
                phases.push({
                    id: "INCOMPLETE_RETROGRADE_SINGLE_" + i,
                    type: "INCOMPLETE",
                    startTime: stat.timestamp,
                    endTime: new Date(nextLimitMs).toISOString(),
                    status: "Puuttuu Station Direct."
                });
                lastHandledTimeMs = nextLimitMs;
                i += 1;
            }
        } else {
            let nextLimitMs = (i + 1 < sortedStations.length) 
                ? parseISOToTimestamp(sortedStations[i+1].timestamp) 
                : coverageEndMs;

            if (statTimeMs > lastHandledTimeMs) {
                phases.push({
                    id: "INCOMPLETE_DIRECT_SINGLE_" + i,
                    type: "INCOMPLETE",
                    startTime: new Date(lastHandledTimeMs).toISOString(),
                    endTime: stat.timestamp,
                    status: "Havaitseva jakso alkaa kesken suoran liikkeen ilman varmaa pre-shadow-historiaa."
                });
            }

            if (nextLimitMs > statTimeMs) {
                phases.push({
                    id: "INCOMPLETE_DIRECT_AFTER_" + i,
                    type: "INCOMPLETE",
                    startTime: stat.timestamp,
                    endTime: new Date(nextLimitMs).toISOString(),
                    status: "Yksittäistä station direct -pistettä seuraava jakso on epävarma."
                });
            }
            lastHandledTimeMs = nextLimitMs;
            i += 1;
        }
    }

    return { phases: phases };
}

/**
 * Tarkistaa yksityisenä apufunktiona, että annetun aikavälin [startMs, endMs] 
 * leikkaavat nopeusvälit kattavat sen alusta loppuun ilman puuttuvia osia 
 * ja että jokainen leikkaava nopeusväli on puhtaasti POSITIVE.
 */
function checkVelocityCoverage(startMs, endMs, velocities) {
    if (startMs >= endMs) return "DIRECT";

    const intersecting = [];
    for (const v of velocities) {
        if (v.endTimeMs > startMs && v.startTimeMs < endMs) {
            intersecting.push(v);
        }
    }

    if (intersecting.length === 0) {
        return "INCOMPLETE";
    }

    intersecting.sort((a, b) => a.startTimeMs - b.startTimeMs);

    let currentCoverageMs = startMs;
    for (const v of intersecting) {
        if (v.startTimeMs > currentCoverageMs) {
            return "INCOMPLETE";
        }
        if (v.group !== "POSITIVE") {
            return "INCOMPLETE";
        }
        currentCoverageMs = Math.max(currentCoverageMs, v.endTimeMs);
    }

    if (currentCoverageMs < endMs) {
        return "INCOMPLETE";
    }

    return "DIRECT";
}

function buildContinuousTimeline(coverageStart, coverageEnd, stationPoints, retrogradePhasesData, unwrappedRecords, velocities) {
    const rawPhases = retrogradePhasesData.phases;
    const sortedPhases = rawPhases.sort((a, b) => parseISOToTimestamp(a.startTime) - parseISOToTimestamp(b.startTime));

    const continuousTimeline = [];
    let currentTimeMs = parseISOToTimestamp(coverageStart);
    const endTimeMs = parseISOToTimestamp(coverageEnd);

    for (const phase of sortedPhases) {
        const pStartMs = parseISOToTimestamp(phase.startTime);
        const pEndMs = parseISOToTimestamp(phase.endTime);

        if (pStartMs < currentTimeMs) {
            throw new Error("TKAM.PROJECTION: Havaitaan vaiheiden päällekkäisyys: vaiheen alku (" + phase.startTime + ") on aiemmin kuin nykyinen käsittelyaika.");
        }

        if (pStartMs > currentTimeMs) {
            const gapType = checkVelocityCoverage(currentTimeMs, pStartMs, velocities);
            const gapStatus = (gapType === "DIRECT") ? "NORMAL" : "Aikavälin leikkaavat nopeudet eivät tukea varmaa suoraa liiketilaa tai kattavuus on puutteellinen.";

            continuousTimeline.push({
                id: gapType.toLowerCase() + "_" + currentTimeMs,
                type: gapType,
                startTime: new Date(currentTimeMs).toISOString(),
                endTime: phase.startTime,
                status: gapStatus
            });
        }

        continuousTimeline.push(phase);
        currentTimeMs = pEndMs;
    }

    if (currentTimeMs < endTimeMs) {
        const tailType = checkVelocityCoverage(currentTimeMs, endTimeMs, velocities);
        const tailStatus = (tailType === "DIRECT") ? "NORMAL" : "Aineiston loppuosan leikkaavat nopeudet eivät tukea varmaa suoraa liiketilaa tai kattavuus on puutteellinen.";

        continuousTimeline.push({
            id: tailType.toLowerCase() + "_" + currentTimeMs,
            type: tailType,
            startTime: new Date(currentTimeMs).toISOString(),
            endTime: coverageEnd,
            status: tailStatus
        });
    }

    return continuousTimeline;
}

function validateTimelineIntegrity(timelinePhases, coverageStart, coverageEnd) {
    if (!Array.isArray(timelinePhases) || timelinePhases.length === 0) {
        throw new Error("TKAM.PROJECTION: Aikajana on tyhjä.");
    }

    const startLimitMs = parseISOToTimestamp(coverageStart);
    const endLimitMs = parseISOToTimestamp(coverageEnd);

    const firstStartMs = parseISOToTimestamp(timelinePhases[0].startTime);
    if (firstStartMs !== startLimitMs) {
        throw new Error("TKAM.PROJECTION: Aikajanan alku ei vastaa tarkasti kattavuuden alkua.");
    }

    const lastEndMs = parseISOToTimestamp(timelinePhases[timelinePhases.length - 1].endTime);
    if (lastEndMs !== endLimitMs) {
        throw new Error("TKAM.PROJECTION: Aikajanan loppu ei vastaa tarkasti kattavuuden loppua.");
    }

    let prevEndMs = startLimitMs;
    for (const phase of timelinePhases) {
        const sMs = parseISOToTimestamp(phase.startTime);
        const eMs = parseISOToTimestamp(phase.endTime);

        if (sMs >= eMs) {
            throw new Error("TKAM.PROJECTION: Vaiheen alku on oltava ennen sen loppua: " + phase.id);
        }
        if (sMs !== prevEndMs) {
            if (sMs < prevEndMs) {
                throw new Error("TKAM.PROJECTION: Aikajanalla havaitaan päällekkäisyys vaiheiden välillä kohdassa: " + phase.startTime);
            } else {
                throw new Error("TKAM.PROJECTION: Aikajanalla on aukko vaiheiden välillä kohdassa: " + phase.startTime);
            }
        }
        prevEndMs = eMs;
    }
}

function resolvePhaseEndingAt(phaseData, weekStartMs, weekEndMs) {
    if (!phaseData || !phaseData.phases || !Array.isArray(phaseData.phases)) {
        return {
            phaseId: "OUT_OF_COVERAGE",
            phaseType: "UNKNOWN",
            status: "Ei vaihetietoja viikkokoosteelle."
        };
    }

    for (const phase of phaseData.phases) {
        const startMs = parseISOToTimestamp(phase.startTime);
        const endMs = parseISOToTimestamp(phase.endTime);

        if (startMs < weekEndMs && endMs >= weekEndMs) {
            return {
                phaseId: phase.id,
                phaseType: phase.type,
                startTime: phase.startTime,
                endTime: phase.endTime,
                status: phase.status || "NORMAL"
            };
        }
    }

    return {
        phaseId: "OUT_OF_COVERAGE",
        phaseType: "UNKNOWN",
        status: "Viikon loppuraja ylittää analysoidun aineiston kattavuuden."
    };
}

function validateEphemerisRecords(records) {
    if (!Array.isArray(records) || records.length < 2) {
        throw new Error("TKAM.PROJECTION: Ephemeriditietueet puuttuvat tai niitä on liian vähän analyysiin.");
    }

    let prevTimeMs = -1;
    for (const rec of records) {
        if (!rec.timestamp || typeof rec.longitude !== 'number') {
            throw new Error("TKAM.PROJECTION: Virheellinen tietuerakenne vaihemallissa.");
        }
        const currTimeMs = parseISOToTimestamp(rec.timestamp);
        if (currTimeMs <= prevTimeMs) {
            throw new Error("TKAM.PROJECTION: Tietueet eivät ole aikajärjestyksessä tai sisältävät duplikaatteja.");
        }
        if (!Number.isFinite(rec.longitude) || rec.longitude < 0 || rec.longitude >= 360) {
            throw new Error("TKAM.PROJECTION: Pituusaste ei ole äärellinen numero välillä [0, 360).");
        }
        prevTimeMs = currTimeMs;
    }
}

function validateTimestampString(timestampStr) {
    if (typeof timestampStr !== 'string' || timestampStr.trim() === '') {
        throw new Error("TKAM.PROJECTION: Virheellinen tai tyhjä aikaleimamerkkijono.");
    }
    parseISOToTimestamp(timestampStr);
}

function parseISOToTimestamp(isoStr) {
    if (typeof isoStr !== 'string') {
        throw new Error("TKAM.PROJECTION: Aikaleiman on oltava merkkijono.");
    }

    const regex = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?Z$/;
    const match = isoStr.match(regex);
    if (!match) {
        throw new Error("TKAM.PROJECTION: Virheellinen ISO 8601 UTC -aikaleimamuoto: " + isoStr);
    }

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const day = parseInt(match[3], 10);
    const hour = parseInt(match[4], 10);
    const minute = parseInt(match[5], 10);
    const second = parseInt(match[6], 10);
    const ms = match[7] ? parseInt(match[7], 10) : 0;

    const dateObj = new Date(0);
    dateObj.setUTCFullYear(year, month - 1, day);
    dateObj.setUTCHours(hour, minute, second, ms);

    if (
        dateObj.getUTCFullYear() !== year ||
        dateObj.getUTCMonth() + 1 !== month ||
        dateObj.getUTCDate() !== day ||
        dateObj.getUTCHours() !== hour ||
        dateObj.getUTCMinutes() !== minute ||
        dateObj.getUTCSeconds() !== second ||
        dateObj.getUTCMilliseconds() !== ms
    ) {
        throw new Error("TKAM.PROJECTION: Mahdoton kalenteriaika: " + isoStr);
    }

    return dateObj.getTime();
}

function sortStationPointsByTime(stationPoints) {
    return stationPoints.sort((a, b) => parseISOToTimestamp(a.timestamp) - parseISOToTimestamp(b.timestamp));
}

function getCurrentTimestampISO() {
    return new Date().toISOString();
}