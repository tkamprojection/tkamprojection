/**
 * @file scripts/main.js
 * @description TKAM.PROJECTION - Sovelluksen pääsypiste (Entry Point) ja Miriade-yhteyden sekä vaihemallin testaus (Merkurius + Levanah Tzevaot / Kuu)
 * 
 * ============================================================================
 * DA-002 ARKKITEHTUURINEN DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli toimii TKAM.PROJECTION-sovelluksen käynnistyspisteenä (Entry Point).
 * - Sen vastuulla on orkestroida moniviikkokalenterin käynnistys määritellyllä aikavälillä
 *   sekä suorittaa väliaikaiset asynkroniset Miriade-ephemerididatan yhteystestit 
 *   Merkuriuksen vaiheanalyysille ja Levanah Tzevaotin Kuun testidatalle.
 * 
 * 2. Tietoturva ja DOM-manipulaatio
 * - Tilaviestien renderöinnissä vältetään `innerHTML`-ominaisuutta kokonaan.
 * - Kaikki dynaaminen data syötetään turvallisesti `textContent`-ominaisuuden kautta.
 * 
 * 3. Virheenkäsittely ja häiriönsieto
 * - Ephemerididatan lataus ja testaus on eristetty omiin prosesseihinsa, jotka eivät estä tai
 *   kaada pääkalenterin renderöintiä.
 */

import { generateMultiWeekCalendar } from './data/calendar-period.js';
import { renderCalendarView } from './presentation/calendar-view.js';
import { loadEphemerisData, saveEphemerisJsonToDevice } from './data/mercury-ephemeris.js';
import { buildMercuryCalendarData } from './data/mercury-calendar-projection.js';
import { analyzeMercuryPhases } from './data/mercury-phase-model.js';
import { loadMoonEphemerisData, saveMoonJsonToDevice } from './data/moon-data-test.js';
import { deriveMoonPhaseRecords } from './data/moon-phase-model.js';
import { renderMoonPhaseView } from './presentation/moon-phase-view.js';

/**
 * Luo tai hakee DOM-elementin Miriade-testin ja vaiheanalyysin tilan näyttämistä varten (Merkurius).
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
        
        document.body.insertBefore(container, document.body.firstChild);
    }
    return container;
}

/**
 * Luo tai hakee DOM-elementin Levanah Tzevaot -testin tilan näyttämistä varten (Kuu).
 * Taustaväri on hopeisen harmaa.
 * 
 * @returns {HTMLElement} Kuun testin tilaelementti
 */
function getOrCreateMoonTestStatusContainer() {
    let container = document.getElementById('miriade-moon-test-status');
    if (!container) {
        container = document.createElement('div');
        container.id = 'miriade-moon-test-status';
        container.style.padding = '12px 16px';
        container.style.margin = '16px';
        container.style.fontFamily = 'sans-serif';
        container.style.fontSize = '14px';
        container.style.borderRadius = '4px';
        container.style.border = '1px solid #ced4da';
        container.style.backgroundColor = '#f0f2f5'; // Hopeisen harmaa tausta
        container.style.color = '#333333';
        
        const mercuryContainer = document.getElementById('miriade-test-status');
        if (mercuryContainer && mercuryContainer.nextSibling) {
            document.body.insertBefore(container, mercuryContainer.nextSibling);
        } else {
            document.body.insertBefore(container, document.body.firstChild);
        }
    }
    return container;
}

/**
 * Suorittaa Miriade-yhteyden testauksen, vaiheanalyysin ja päivittää käyttöliittymän tilan turvallisesti (Merkurius).
 */
async function runMiriadeConnectionTest() {
    const statusContainer = getOrCreateTestStatusContainer();
    
    statusContainer.replaceChildren();
    statusContainer.style.borderColor = '#fa0';
    statusContainer.style.backgroundColor = '#fffdf0';
    statusContainer.style.color = '#333';

    const boldTitle = document.createElement('strong');
    boldTitle.textContent = 'TKAM.PROJECTION: ';
    statusContainer.appendChild(boldTitle);

    const messageSpan = document.createElement('span');
    messageSpan.textContent = 'Haetaan Merkuriuksen ephemerididataa ja suoritetaan vaiheanalyysi…';
    statusContainer.appendChild(messageSpan);

    try {
        const dataset = await loadEphemerisData();

        if (!dataset || !dataset.records || dataset.records.length !== 1460) {
            throw new Error('Virheellinen Merkuriuksen datasetti tai tietuemäärä.');
        }

        const records = dataset.records;
        const phaseData = analyzeMercuryPhases(records);
        const calendarWeeks = generateMultiWeekCalendar('2026-11-29', '2027-03-23', []);
        buildMercuryCalendarData(calendarWeeks, phaseData, records);
        renderCalendarView(calendarWeeks, records);

        console.info('TKAM.PROJECTION: Miriade-yhteys ja vaiheanalyysi toimivat onnistuneesti!');

        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#2e7d32';
        statusContainer.style.backgroundColor = '#edf7ed';
        statusContainer.style.color = '#1e4620';

        const successBold = document.createElement('strong');
        successBold.textContent = 'TKAM.PROJECTION (Merkurius Miriade & Vaiheanalyysi Testi): ';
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
        addDetailLi(`Station-pisteitä yhteensä: ${phaseData.stationPoints.length}`);
        addDetailLi(`Vaiheita yhteensä: ${phaseData.phases.length}`);

        addDetailLi('All returned Miriade fields are retained and used in weekly summaries.');
        statusContainer.appendChild(detailsUl);
        const downloadButton = document.createElement('button');
        downloadButton.textContent = 'Download complete Mercury JSON';
        downloadButton.style.padding = '6px 12px';
        downloadButton.addEventListener('click', () => saveEphemerisJsonToDevice());
        statusContainer.appendChild(downloadButton);

    } catch (error) {
        console.error('TKAM.PROJECTION: Miriade-yhteystesti tai vaiheanalyysi epäonnistui:', error);
        
        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#c62828';
        statusContainer.style.backgroundColor = '#fdecea';
        statusContainer.style.color = '#5f2120';

        const errorBold = document.createElement('strong');
        errorBold.textContent = 'TKAM.PROJECTION (Merkurius Testi - Virhe): ';
        statusContainer.appendChild(errorBold);

        const errorText = document.createElement('span');
        errorText.textContent = `Latauksen, validoinnin tai analyysin virhe: ${error.message}`;
        statusContainer.appendChild(errorText);
    }
}

/**
 * Suorittaa Levanah Tzevaot -yhteyden testauksen ja päivittää käyttöliittymän tilan (Kuu).
 */
async function runMoonMiriadeConnectionTest() {
    const statusContainer = getOrCreateMoonTestStatusContainer();
    
    statusContainer.replaceChildren();
    statusContainer.style.borderColor = '#adb5bd';
    statusContainer.style.backgroundColor = '#f0f2f5';
    statusContainer.style.color = '#333333';

    const boldTitle = document.createElement('strong');
    boldTitle.textContent = 'LEVANNAH TZEVAOT: ';
    statusContainer.appendChild(boldTitle);

    const messageSpan = document.createElement('span');
    messageSpan.textContent = 'Haetaan Kuun ephemerididataa IMCCE Miriade -rajapinnasta…';
    statusContainer.appendChild(messageSpan);

    try {
        const dataset = await loadMoonEphemerisData();

        if (!dataset || !dataset.records || dataset.records.length !== 1460) {
            throw new Error('Virheellinen Kuun datasetti tai tietuemäärä.');
        }

        const records = dataset.records;

        console.info('LEVANAHTZEVAOT: Kuun Miriade-yhteys ja datan haku toimivat onnistuneesti!');

        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#adb5bd';
        statusContainer.style.backgroundColor = '#f0f2f5';
        statusContainer.style.color = '#333333';

        const successBold = document.createElement('strong');
        successBold.textContent = 'LEVANAHTZEVAOT (Kuun Miriade Data Testi): ';
        statusContainer.appendChild(successBold);

        const summaryDiv = document.createElement('div');
        summaryDiv.style.marginTop = '6px';
        summaryDiv.textContent = `Kuun Miriade-lataus (${records.length} datapistettä) validoitu ja haettu onnistuneesti.`;
        statusContainer.appendChild(summaryDiv);

        const detailsUl = document.createElement('ul');
        detailsUl.style.margin = '8px 0 8px 20px';
        detailsUl.style.padding = '0';

        const addDetailLi = (text) => {
            const li = document.createElement('li');
            li.textContent = text;
            detailsUl.appendChild(li);
        };

        addDetailLi(`Kattavuus: ${records[0].timestamp} – ${records[records.length - 1].timestamp}`);
        addDetailLi(`Ensimmäinen pituusaste: ${records[0].longitude.toFixed(4)}°`);
        addDetailLi(`Viimeinen pituusaste: ${records[records.length - 1].longitude.toFixed(4)}°`);
        addDetailLi(`Ensimmäinen Miriade-vaihekulma: ${records[0].phaseAngleDegrees.toFixed(2)}°`);

        statusContainer.appendChild(detailsUl);

        // Lisätään painike JSON-tiedoston lataamiseksi laitteelle
        const buttonContainer = document.createElement('div');
        buttonContainer.style.marginTop = '12px';

        const downloadButton = document.createElement('button');
        downloadButton.textContent = '📥 Tallenna Kuun JSON-data laitteelle';
        downloadButton.style.padding = '6px 12px';
        downloadButton.style.fontSize = '13px';
        downloadButton.style.cursor = 'pointer';
        downloadButton.style.backgroundColor = '#495057';
        downloadButton.style.color = '#ffffff';
        downloadButton.style.border = 'none';
        downloadButton.style.borderRadius = '4px';

        downloadButton.addEventListener('click', () => {
            try {
                saveMoonJsonToDevice('levanah-tzevaot-moon-ephemeris.json');
            } catch (err) {
                alert('Tiedoston tallennus epäonnistui: ' + err.message);
            }
        });

        buttonContainer.appendChild(downloadButton);
        statusContainer.appendChild(buttonContainer);

        const phaseViewContainer = document.createElement('div');
        phaseViewContainer.id = 'moon-phase-debug-view';
        statusContainer.appendChild(phaseViewContainer);
        renderMoonPhaseView(phaseViewContainer, deriveMoonPhaseRecords(records));

    } catch (error) {
        console.error('LEVANAHTZEVAOT: Kuun Miriade-yhteystesti epäonnistui:', error);
        
        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#c62828';
        statusContainer.style.backgroundColor = '#fdecea';
        statusContainer.style.color = '#5f2120';

        const errorBold = document.createElement('strong');
        errorBold.textContent = 'LEVANAHTZEVAOT (Kuun Testi - Virhe): ';
        statusContainer.appendChild(errorBold);

        const errorText = document.createElement('span');
        errorText.textContent = `Kuun datan lataus- tai validointivirhe: ${error.message}`;
        statusContainer.appendChild(errorText);
    }
}

/**
 * Alustaa sovelluksen ja käynnistymisen orkestroinnin moniviikkokalenterille.
 */
function initializeApp() {
    try {
        const startDateStr = '2026-11-29';
        const endDateStr = '2027-03-23';

        const calendarWeeks = generateMultiWeekCalendar(startDateStr, endDateStr, []);

        if (!Array.isArray(calendarWeeks) || calendarWeeks.length === 0) {
            throw new Error('TKAM.PROJECTION: calendar-period.js palautti virheellisen tai tyhjän kalenterirakenteen.');
        }

        renderCalendarView(calendarWeeks);

    } catch (error) {
        console.error('TKAM.PROJECTION: Virhe moniviikkokalenterin alustuksessa:', error);
    }

    // Käynnistetään rinnakkain testit
    runMiriadeConnectionTest();
    runMoonMiriadeConnectionTest();
}

document.addEventListener('DOMContentLoaded', initializeApp);
