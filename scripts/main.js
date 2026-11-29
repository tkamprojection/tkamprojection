/**
 * @file scripts/main.js
 * @description TKAM.PROJECTION - Sovelluksen pääsypiste (Entry Point) ja Miriade-yhteyden sekä vaihemallin testaus
 * 
 * ============================================================================
 * DA-002 ARKKITEHTUURINEN DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli toimii TKAM.PROJECTION-sovelluksen käynnistyspisteenä (Entry Point).
 * - Sen vastuulla er onkestroida moniviikkokalenterin käynnistys määritellyllä aikavälillä
 *   sekä suorittaa väliaikainen asynkroninen Miriade-ephemerididatan yhteystesti 
 *   ja Merkuriuksen vaiheanalyysi hyödyntäen `loadEphemerisData`- ja `analyzeMercuryPhases`-funktioita.
 * 
 * 2. Tietoturva ja DOM-manipulaatio
 * - Tilaviestien renderöinnissä vältetään `innerHTML`-ominaisuutta kokonaan.
 * - Kaikki dynaaminen data (kuten ulkoisen palvelun virheviestit ja analyysitulokset) syötetään turvallisesti
 *   `textContent`-ominaisuuden kautta haitallisen koodin tulkinnan estämiseksi.
 * 
 * 3. Virheenkäsittely ja häiriönsieto
 * - Ephemerididatan lataus, testaus ja analyysi on eristetty omaan prosessiinsa, joka ei estä tai
 *   kaada pääkalenterin renderöintiä (kalenteri näkyy aina riippumatta yhteyden tai analyysin tilasta).
 */

import { generateMultiWeekCalendar } from './data/calendar-period.js';
import { renderCalendarView } from './presentation/calendar-view.js';
import { loadEphemerisData } from './data/mercury-ephemeris.js';
import { analyzeMercuryPhases } from './data/mercury-phase-model.js';

/**
 * Luo tai hakee DOM-elementin Miriade-testin ja vaiheanalyysin tilan näyttämistä varten.
 * Lisää elementin dynaamisesti sivun alkuun tai olemassa olevaan säiliöön.
 * 
 * @returns {HTMLElement} Testin tilaelementti
 */
function getOrCreateTestStatusContainer() {
    let container = document.getElementById('miriade-test-status');
    if (!container) {
        container = document.createElement('div');
        container.id = 'miriade-test-status';
        container.style.padding = '12px 16px';
        container.style.margin = '16px';
        container.style.fontFamily = 'sans-serif';
        container.style.fontSize = '14px';
        container.style.borderRadius = '4px';
        container.style.border = '1px solid #ccc';
        container.style.backgroundColor = '#f9f9f9';
        
        // Lisätään DOM-puun alkuun (ennen kalenteria)
        document.body.insertBefore(container, document.body.firstChild);
    }
    return container;
}

/**
 * Suorittaa Miriade-yhteyden testauksen, vaiheanalyysin ja päivittää käyttöliittymän tilan turvallisesti.
 */
async function runMiriadeConnectionTest() {
    const statusContainer = getOrCreateTestStatusContainer();
    
    // Tyhjennetään säiliö turvallisesti
    statusContainer.replaceChildren();
    statusContainer.style.borderColor = '#fa0';
    statusContainer.style.backgroundColor = '#fffdf0';
    statusContainer.style.color = '#333';

    // Luodaan otsikko elementtinä
    const boldTitle = document.createElement('strong');
    boldTitle.textContent = 'TKAM.PROJECTION: ';
    statusContainer.appendChild(boldTitle);

    const messageSpan = document.createElement('span');
    messageSpan.textContent = 'Haetaan Merkuriuksen ephemerididataa ja suoritetaan vaiheanalyysi…';
    statusContainer.appendChild(messageSpan);

    try {
        // 1. Kutsutaan loadEphemerisData()-funktiota
        const dataset = await loadEphemerisData();

        // 2. Onnistuneen latauksen jälkeen tarkistukset
        if (!dataset || typeof dataset !== 'object' || !dataset.metadata || !Array.isArray(dataset.records)) {
            throw new Error('Palautettu datasetti ei sisällä vaadittuja metadata- ja records-kenttiä tai records ei ole taulukko.');
        }

        const records = dataset.records;
        if (records.length !== 1460) {
            throw new Error(`Virheellinen tietuemäärä: odotettiin 1460, vastaanotettiin ${records.length}.`);
        }

        const firstTimestamp = records[0].timestamp;
        const lastTimestamp = records[records.length - 1].timestamp;

        const expectedStart = "2026-11-29T00:00:00.000Z";
        const expectedEnd = "2027-11-28T18:00:00.000Z";

        if (firstTimestamp !== expectedStart || lastTimestamp !== expectedEnd) {
            throw new Error(`Aikaleimojen rajat eivät täsmää: odotettiin ${expectedStart} – ${expectedEnd}, saatiin ${firstTimestamp} – ${lastTimestamp}.`);
        }

        // 3. Suoritetaan vaiheanalyysi ladatulle aineistolle
        const phaseData = analyzeMercuryPhases(records);

        // 4. Tarkistetaan analyysin tulosrakenne
        if (!phaseData || typeof phaseData !== 'object' || !phaseData.metadata || !Array.isArray(phaseData.stationPoints) || !Array.isArray(phaseData.phases)) {
            throw new Error('Vaiheanalyysin tulosrakenne on puutteellinen tai virheellinen.');
        }

        if (!phaseData.metadata.coverageStart || !phaseData.metadata.coverageEnd) {
            throw new Error('Vaiheanalyysin metatiedoista puuttuu coverageStart tai coverageEnd.');
        }

        // Lasketaan tilastot station-pisteistä ja vaiheista
        const stationPoints = phaseData.stationPoints;
        const phases = phaseData.phases;

        let stationRetrogradeCount = 0;
        let stationDirectCount = 0;
        for (const sp of stationPoints) {
            if (sp.type === 'STATION_RETROGRADE') {
                stationRetrogradeCount++;
            } else if (sp.type === 'STATION_DIRECT') {
                stationDirectCount++;
            }
        }

        let directCount = 0;
        let preShadowCount = 0;
        let retrogradeCount = 0;
        let postShadowCount = 0;
        let incompleteCount = 0;

        for (const ph of phases) {
            if (ph.type === 'DIRECT') directCount++;
            else if (ph.type === 'PRE_SHADOW') preShadowCount++;
            else if (ph.type === 'RETROGRADE') retrogradeCount++;
            else if (ph.type === 'POST_SHADOW') postShadowCount++;
            else if (ph.type === 'INCOMPLETE') incompleteCount++;
        }

        const hasIncompletePhases = phaseData.metadata.hasIncompletePhases;

        // 5. Tulostetaan selkeät tiedot konsoliin
        console.info('TKAM.PROJECTION: Miriade-yhteys ja vaiheanalyysi toimivat onnistuneesti!');
        console.info(`TKAM.PROJECTION: Tietueiden määrä: ${records.length}`);
        console.info(`TKAM.PROJECTION: Station-pisteitä: ${stationPoints.length} (Retrograde: ${stationRetrogradeCount}, Direct: ${stationDirectCount})`);
        console.info(`TKAM.PROJECTION: Vaiheita yhteensä: ${phases.length}`);

        // 6. Näytetään onnistumistulos sivulla turvallisesti
        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#2e7d32';
        statusContainer.style.backgroundColor = '#edf7ed';
        statusContainer.style.color = '#1e4620';

        const successBold = document.createElement('strong');
        successBold.textContent = 'TKAM.PROJECTION (Miriade & Vaiheanalyysi Testi): ';
        statusContainer.appendChild(successBold);

        const summaryDiv = document.createElement('div');
        summaryDiv.style.marginTop = '6px';
        summaryDiv.textContent = `Miriade-lataus (${records.length} datapistettä) ja vaiheanalyysi suoritettu onnistuneesti.`;
        statusContainer.appendChild(summaryDiv);

        const detailsUl = document.createElement('ul');
        detailsUl.style.margin = '8px 0 8px 20px';
        detailsUl.style.padding = '0';

        const addDetailLi = (text) => {
            const li = document.createElement('li');
            li.textContent = text;
            detailsUl.appendChild(li);
        };

        addDetailLi(`Analyysin aikaväli: ${phaseData.metadata.coverageStart} – ${phaseData.metadata.coverageEnd}`);
        addDetailLi(`Station-pisteitä yhteensä: ${stationPoints.length} (STATION_RETROGRADE: ${stationRetrogradeCount}, STATION_DIRECT: ${stationDirectCount})`);
        addDetailLi(`Vaiheita yhteensä: ${phases.length}`);
        addDetailLi(`Vaihetyypit: DIRECT: ${directCount}, PRE_SHADOW: ${preShadowCount}, RETROGRADE: ${retrogradeCount}, POST_SHADOW: ${postShadowCount}, INCOMPLETE: ${incompleteCount}`);
        addDetailLi(`Has Incomplete Phases: ${hasIncompletePhases}`);

        statusContainer.appendChild(detailsUl);

        // Luodaan kronologinen luettelo vaiheista (aikajana)
        const timelineTitle = document.createElement('div');
        timelineTitle.style.fontWeight = 'bold';
        timelineTitle.style.marginTop = '10px';
        timelineTitle.style.marginBottom = '4px';
        timelineTitle.textContent = 'Muodostettu aikajana (vaiheet):';
        statusContainer.appendChild(timelineTitle);

        const timelineUl = document.createElement('ul');
        timelineUl.style.maxHeight = '220px';
        timelineUl.style.overflowY = 'auto';
        timelineUl.style.margin = '0 0 0 20px';
        timelineUl.style.padding = '0';
        timelineUl.style.fontSize = '13px';

        for (const ph of phases) {
            const phaseLi = document.createElement('li');
            phaseLi.textContent = `[${ph.type}] ${ph.startTime} → ${ph.endTime} (ID: ${ph.id})`;
            timelineUl.appendChild(phaseLi);
        }

        statusContainer.appendChild(timelineUl);

    } catch (error) {
        // 7. Näytetään epäonnistumistulos virheilmoituksineen turvallisesti
        console.error('TKAM.PROJECTION: Miriade-yhteystesti tai vaiheanalyysi epäonnistui:', error);
        
        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#c62828';
        statusContainer.style.backgroundColor = '#fdecea';
        statusContainer.style.color = '#5f2120';

        const errorBold = document.createElement('strong');
        errorBold.textContent = 'TKAM.PROJECTION (Testi - Virhe): ';
        statusContainer.appendChild(errorBold);

        const errorText = document.createElement('span');
        errorText.textContent = `Latauksen, validoinnin tai analyysin virhe: ${error.message}`;
        statusContainer.appendChild(errorText);
    }
}

/**
 * Alustaa sovelluksen ja käynnistymisen orkestroinnin moniviikkokalenterille.
 * Suoritetaan DOMContentLoaded-tapahtuman yhteydessä.
 */
function initializeApp() {
    try {
        // =====================================================================
        // 1. KALENTERIJAKSON JA TAPAHTUMIEN MÄÄRITTELY
        // =====================================================================
        const startDateStr = '2026-11-29';
        const endDateStr = '2027-03-23';

        const mercuryEvents = [
            { date: '2027-01-25', name: 'Pre-shadow alkaa' },
            { date: '2027-02-09', name: 'Näennäinen retrogradinen liike alkaa' },
            { date: '2027-03-03', name: 'Station direct' },
            { date: '2027-03-23', name: 'Post-shadow päättyy' }
        ];

        // =====================================================================
        // 2. MONIVIIKKOKALENTERIN TIETORAKENTEEN GENEROINTI (DATA LAYER)
        // =====================================================================
        const calendarWeeks = generateMultiWeekCalendar(startDateStr, endDateStr, mercuryEvents);

        // =====================================================================
        // 3. TULOKSEN ESITARKISTUS ENNEN RENDERÖINTIÄ
        // =====================================================================
        if (!Array.isArray(calendarWeeks) || calendarWeeks.length === 0) {
            throw new Error('TKAM.PROJECTION: calendar-period.js palautti virheellisen tai tyhjän kalenterirakenteen.');
        }

        // =====================================================================
        // 4. KALENTERIN RENDERÖINNIN ORKESTROINTI (PRESENTATION LAYER)
        // =====================================================================
        renderCalendarView(calendarWeeks);

    } catch (error) {
        console.error('TKAM.PROJECTION: Virhe moniviikkokalenterin alustuksessa:', error);
    }

    // =========================================================================
    // 5. MIRIADE-YHTEYSTESTIN JA VAIHEANALYYSIN KÄYNNISTYS (Ei estä kalenteria)
    // =========================================================================
    runMiriadeConnectionTest();
}

// Rekisteröidään käynnistyskuuntelija DOM:n latautumiselle
document.addEventListener('DOMContentLoaded', initializeApp);