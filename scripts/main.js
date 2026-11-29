/**
 * @file scripts/main.js
 * @description TKAM.PROJECTION - Sovelluksen pääsypiste (Entry Point) ja Miriade-yhteyden testaus
 * 
 * ============================================================================
 * DA-002 ARKKITEHTuurinen DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli toimii TKAM.PROJECTION-sovelluksen käynnistyspisteenä (Entry Point).
 * - Sen vastuulla on orkestroida moniviikkokalenterin käynnistys määritellyllä aikavälillä
 *   sekä suorittaa väliaikainen asynkroninen Miriade-ephemerididatan yhteystesti 
 *   hyödyntäen `loadEphemerisData`-funktiota.
 * 
 * 2. Tietoturva ja DOM-manipulaatio
 * - Tilaviestien renderöinnissä vältetään `innerHTML`-ominaisuutta kokonaan.
 * - Kaikki dynaaminen data (kuten ulkoisen palvelun virheviestit) syötetään turvallisesti
 *   `textContent`-ominaisuuden kautta haitallisen koodin tulkinnan estämiseksi.
 * 
 * 3. Virheenkäsittely ja häiriönsieto
 * - Ephemerididatan lataus ja testaus on eristetty omaan prosessiinsa, joka ei estä tai
 *   kaada pääkalenterin renderöintiä (kalenteri näkyy aina riippumatta yhteyden tilasta).
 */

import { generateMultiWeekCalendar } from './data/calendar-period.js';
import { renderCalendarView } from './presentation/calendar-view.js';
import { loadEphemerisData } from './data/mercury-ephemeris.js';

/**
 * Luo tai hakee DOM-elementin Miriade-yhteystestin tilan näyttämistä varten.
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
 * Suorittaa Miriade-yhteyden testauksen ja päivittää käyttöliittymän tilan turvallisesti.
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
    messageSpan.textContent = 'Haetaan Merkuriuksen ephemerididataa…';
    statusContainer.appendChild(messageSpan);

    try {
        // 2. Kutsutaan loadEphemerisData()-funktiota
        const dataset = await loadEphemerisData();

        // 3. Onnistuneen latauksen jälkeen tarkistukset
        if (!dataset || typeof dataset !== 'object' || !dataset.metadata || !Array.isArray(dataset.records)) {
            throw new Error('Palautettu datasetti ei sisällä vaadittuja metadata- ja records-kenttiä tai records ei ole taulukko.');
        }

        const records = dataset.records;
        if (records.length !== 1460) {
            throw new Error(`Virheellinen tietuemäärä: odotettiin 1460, vastaanotettiin ${records.length}.`);
        }

        const firstTimestamp = records[0].timestamp;
        const lastTimestamp = records[records.length - 1].timestamp;

        const expectedStart = "2026-11-29T00:00:00.000";
        const expectedEnd = "2027-11-28T18:00:00.000";

        if (firstTimestamp !== expectedStart || lastTimestamp !== expectedEnd) {
            throw new Error(`Aikaleimojen rajat eivät täsmää: odotettiin ${expectedStart} – ${expectedEnd}, saatiin ${firstTimestamp} – ${lastTimestamp}.`);
        }

        // 4. Tulostetaan selkeä onnistumisilmoitus konsoliin
        console.info('TKAM.PROJECTION: Miriade-yhteys toimii onnistuneesti!');
        console.info(`TKAM.PROJECTION: Tietueiden määrä: ${records.length}`);
        console.info(`TKAM.PROJECTION: Ensimmäinen aikaleima: ${firstTimestamp}`);
        console.info(`TKAM.PROJECTION: Viimeinen aikaleima: ${lastTimestamp}`);

        // 5. Näytetään sovelluksen sivulla onnistumistulos turvallisesti
        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#2e7d32';
        statusContainer.style.backgroundColor = '#edf7ed';
        statusContainer.style.color = '#1e4620';

        const successBold = document.createElement('strong');
        successBold.textContent = 'TKAM.PROJECTION (Miriade Testi): ';
        statusContainer.appendChild(successBold);

        const successText = document.createElement('span');
        successText.textContent = `Miriade-yhteys toimii ja ${records.length} datapistettä vastaanotettiin onnistuneesti (Alku: ${firstTimestamp}, Loppu: ${lastTimestamp}).`;
        statusContainer.appendChild(successText);

    } catch (error) {
        // 5. Näytetään epäonnistumistulos virheilmoituksineen turvallisesti
        console.error('TKAM.PROJECTION: Miriade-yhteystesti epäonnistui:', error);
        
        statusContainer.replaceChildren();
        statusContainer.style.borderColor = '#c62828';
        statusContainer.style.backgroundColor = '#fdecea';
        statusContainer.style.color = '#5f2120';

        const errorBold = document.createElement('strong');
        errorBold.textContent = 'TKAM.PROJECTION (Miriade Testi - Virhe): ';
        statusContainer.appendChild(errorBold);

        const errorText = document.createElement('span');
        errorText.textContent = `Latauksen tai validoinnin virhe: ${error.message}`;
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
    // 5. MIRIADE-YHTEYSTESTIN KÄYNNISTYS (7. Ei estä kalenterin näyttämistä)
    // =========================================================================
    runMiriadeConnectionTest();
}

// Rekisteröidään käynnistyskuuntelija DOM:n latautumiselle
document.addEventListener('DOMContentLoaded', initializeApp);