/**
 * @file scripts/data/calendar-objects/calendar-period.js
 * @description TKAM.PROJECTION - Moniviikkokalenterin tietorakenteen muodostaja (Data Layer)
 * 
 * ============================================================================
 * DA-002 ARKKITEHTuurinen DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli kuuluu TKAM.PROJECTION-arkkitehtuurin datakerrokseen (DATA).
 * - Sen tehtävänä on muodostaa annetusta aloitus- ja päättymispäivämäärävälistä sekä
 *   mahdollisista ulkoisista tapahtumista ISO 8601 -viikkoihin perustuva moniviikkokalenterin
 *   tietorakenne.
 * - Moduuli ei sisällä DOM-manipulaatiota, renderöintilogiikkaa, CSS-määrittelyjä eikä 
 *   astronomista laskentaa.
 * 
 * 2. Miksi osittaiset viikot käsitellään samalla viikkoentiteetin rakenteella?
 * - Johdonmukaisuus: Vaikka ensimmäinen tai viimeinen viikko saattaa olla vajaa (sisältäen
 *   vain osan viikon päivistä), sen looginen entiteetti (`CalendarWeek`) pitää sisällään
 *   samat metatiedot, päivät, SIGNAL-position ja WEEKLY PROJECTION -koosteen. Tämä estää
 *   esityskerroksen (presentation) tarpeettoman monimutkaistumisen.
 * 
 * 3. Miksi SIGNAL ja WEEKLY PROJECTION ovat erillisiä tietorakenteita?
 * - Käsitteellinen eriyttäminen: SIGNAL on tarkoitettu viikon aikana tapahtuvalle
 *   havaintojen, tilojen ja seurannan (LOCK/TRACKING) paikalle. WEEKLY PROJECTION
 *   puolestaan on erillinen viikon tietojen yhteenveto- ja tarkasteluprojektio. Vaikka
 *   molemmat sijaitsevat viikon yhteydessä, niiden tarkoitus, data ja elinkaari ovat
 *   täysin erilaiset. Niiden yhdistäminen rikkoisi arkkitehtuurin puhtautta.
 * 
 * 4. Miksi astronomiset tapahtumat ovat kalenterissa ajallisia tietoja eivätkä kalenterimoduulin laskentalogiikkaa?
 * - Vastuunjako (Core vs. Data): Kalenterimoduulin (`core`) tehtävä on hoitaa puhtaasti
 *   ajallinen rakenne ja ISO 8601 -viikkolaskenta. Merkuriuksen vaiheet ja vastaavat 
 *   tapahtumat ovat ulkoista domaintietoa (`data`), jotka sidotaan kalenteriin puhtaina 
 *   päivämääräpohjaisina metatietoina. Näin kalenterilaskenta säilyy riippumattomana
 *   astronomisesta laskennasta.
 */

import { parseISODate, formatISODate } from '../../core/dates.js';
import { getISOWeekInfo } from '../../core/iso-week.js';

/**
 * Generoi moniviikkokalenterin annetun aloitus- ja päättymispäivän välille.
 * 
 * @param {string} startDateStr - Kalenterin aloituspäivä ISO-muodossa (YYYY-MM-DD)
 * @param {string} endDateStr - Kalenterin päättymispäivä ISO-muodossa (YYYY-MM-DD)
 * @param {Array<Object>} mercuryEvents - Lista Merkuriuksen tapahtumista [{ date: "YYYY-MM-DD", name: "..." }]
 * @returns {Array<Object>} Lista kalenteriviikkoentiteettejä
 * @throws {Error} Jos syötteet ovat virheellisiä tai aikaväli on kelvoton
 */
export function generateMultiWeekCalendar(startDateStr, endDateStr, mercuryEvents) {
    // =========================================================================
    // 1. SYÖTTEIDEN VALIDOINTI
    // =========================================================================
    
    if (!isValidISODateString(startDateStr)) {
        throw new Error('TKAM.PROJECTION: Virheellinen tai kelvoton aloituspäivämäärä.');
    }
    if (!isValidISODateString(endDateStr)) {
        throw new Error('TKAM.PROJECTION: Virheellinen tai kelvoton päättymispäivämäärä.');
    }

    const startTime = parseISODate(startDateStr).getTime();
    const endTime = parseISODate(endDateStr).getTime();

    if (startTime > endTime) {
        throw new Error('TKAM.PROJECTION: Aloituspäivä ei voi olla päättymispäivän jälkeen.');
    }

    if (!Array.isArray(mercuryEvents)) {
        throw new Error('TKAM.PROJECTION: Tapahtumaluettelon on oltava taulukko.');
    }
    for (const event of mercuryEvents) {
        if (!event || typeof event.date !== 'string' || !isValidISODateString(event.date)) {
            throw new Error('TKAM.PROJECTION: Virheellinen tapahtumatieto tai kelvoton päivämäärä tapahtumalla.');
        }
    }

    // =========================================================================
    // 2. KALENTERIJAKSON MUODOSTAMINEN
    // =========================================================================
    
    const calendarWeeks = [];
    const currentDate = new Date(startTime);
    const allGeneratedDaysTracker = new Set(); // Varmistaa, ettei tule puuttuvia tai päällekkäisiä päiviä

    while (currentDate.getTime() <= endTime) {
        // Haetaan ISO-viikon tiedot core/iso-week.js -moduulilta
        const weekInfo = getISOWeekInfo(currentDate);
        
        const weekDays = [];
        const weekStart = parseISODate(weekInfo.startDate);
        const weekEnd = parseISODate(weekInfo.endDate);
        
        const dayCursor = new Date(weekStart.getTime());
        
        // Käydään läpi ISO-viikon kaikki päivät (maanantai -> sunnuntai)
        while (dayCursor.getTime() <= weekEnd.getTime()) {
            const currentDayTime = dayCursor.getTime();
            
            // Otetaan mukaan vain ne päivät, jotka osuvat määritellyn kalenterijakson sisään
            if (currentDayTime >= startTime && currentDayTime <= endTime) {
                const dateStr = formatISODate(dayCursor);
                
                if (allGeneratedDaysTracker.has(dateStr)) {
                    throw new Error(`TKAM.PROJECTION: Virhe: Päivä ${dateStr} on generoitu kahdesti (päällekkäisyys).`);
                }
                allGeneratedDaysTracker.add(dateStr);
                
                weekDays.push({
                    dateString: dateStr,
                    dateObject: new Date(dayCursor.getTime()),
                    isWithinRange: true,
                    mercuryEvents: findAllMercuryEventsForDate(dateStr, mercuryEvents)
                });
            }
            
            // Siirrytään seuraavaan UTC-vuorokausiin
            dayCursor.setUTCDate(dayCursor.getUTCDate() + 1);
        }
        
        // Jos viikolla on päiviä kalenterijakson sisällä, muodostetaan viikkoentiteetti
        if (weekDays.length > 0) {
            // Osittaisen viikon tunnistus:
            // Viikko on osittainen, jos sen ensimmäinen päivä ei ole ISO-viikon maanantai
            // TAI viimeinen päivä ei ole ISO-viikon sunnuntai.
            const isPartialFirst = weekDays[0].dateString !== weekInfo.startDate;
            const isPartialLast = weekDays[weekDays.length - 1].dateString !== weekInfo.endDate;

            const weekEntity = {
                meta: {
                    year: weekInfo.year,
                    week: weekInfo.week,
                    weekId: weekInfo.weekId,
                    isPartialFirst: isPartialFirst,
                    isPartialLast: isPartialLast
                },
                days: weekDays,
                signal: {
                    type: 'SIGNAL',
                    identifier: `signal-${weekInfo.weekId}`,
                    label: 'SIGNAL',
                    observations: []
                },
                weeklyProjection: {
                    type: 'WEEKLY_PROJECTION',
                    identifier: `projection-${weekInfo.weekId}`,
                    label: 'WEEKLY PROJECTION',
                    summaryData: null
                }
            };
            
            calendarWeeks.push(weekEntity);
        }
        
        // Siirrytään seuraavan ISO-viikon alkuun (maanantai)
        const nextWeekStartDate = parseISODate(weekInfo.startDate);
        currentDate.setTime(nextWeekStartDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    }

    // =========================================================================
    // 3. JÄLKITARKISTUS (Puuttuvien päivien validointi)
    // =========================================================================
    const expectedTotalDays = Math.round((endTime - startTime) / (24 * 60 * 60 * 1000)) + 1;
    if (allGeneratedDaysTracker.size !== expectedTotalDays) {
        throw new Error('TKAM.PROJECTION: Virhe: Generoitujen päivien määrä ei vastaa kalenterijakson pituutta (puuttuvia päiviä).');
    }

    return calendarWeeks;
}

/**
 * Palauttaa kaikki tietylle päivämäärälle kuuluvat Merkuriuksen tapahtumat taulukkona.
 * Jos tapahtumia ei ole, palauttaa tyhjän taulukon.
 * 
 * @param {string} dateString - Päivämäärämerkkijono (YYYY-MM-DD)
 * @param {Array<Object>} events - Tapahtumaluettelo
 * @returns {Array<Object>} Lista tapahtumista
 */
function findAllMercuryEventsForDate(dateString, events) {
    const matchedEvents = [];
    for (const event of events) {
        if (event.date === dateString) {
            matchedEvents.push(event);
        }
    }
    return matchedEvents;
}

/**
 * Tarkistaa ISO-päivämäärämerkkijonon rakenteen regexillä sekä 
 * testaa sen todellisen kalenterikelpoisuuden parseISODate-funktiolla.
 * Hylkää virheelliset kalenteripäivät (esim. 2027-02-31, 2027-13-01).
 * 
 * @param {string} dateString - Tarkistettava merkkijono
 * @returns {boolean} True jos päivämäärä on validi, muuten false
 */
function isValidISODateString(dateString) {
    if (typeof dateString !== 'string') {
        return false;
    }
    
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateString)) {
        return false;
    }

    try {
        parseISODate(dateString);
        return true;
    } catch (error) {
        return false;
    }
}