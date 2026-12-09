/**
 * @file scripts/presentation/calendar-view.js
 * @description TKAM.PROJECTION - Moniviikkokalenterin esityskerroksen orkestrointi (Presentation Layer)
 * 
 * ============================================================================
 * DA-002 ARKKITEHTuurinen DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli vastaa koko moniviikkokalenterin (esim. 17 ISO-viikkoa) renderöinnistä
 *   yhtenäiseksi, pystysuunnassa vieritettäväksi dokumenttinäkymäksi.
 * - Se toimii esityskerroksen orkestroijana, joka kokoaa olemassa olevat viikko-, signaali-
 *   ja projektio-komponentit yhteen.
 * - Moduuli ei suorita päivämäärä-, viikko- tai astronomista laskentaa eikä muuta tietomallia.
 * 
 * 2. Juurisäiliön hallinta ja ennakkotarkistukset
 * - Juurisäiliö selvitetään (`week-view-container` ensisijaisesti, `.tkam-projection-root` 
 *   toissijaisesti) ennen viikkojen renderöinnin aloittamista. Jos sitä ei löydy, luodaan
 *   uusi säiliö muistiin, mutta sitä ei vielä liitetä dokumenttiin eikä olemassa olevaa
 *   säiliötä tyhjennetä ennenaikaisesti.
 * 
 * 3. Viikkojen yksilöllisyys ja rakenteellinen validointi
 * - Ennen minkäänlaisia DOM-muutoksia varmistetaan, että jokaisella viikolla on kelvollinen
 *   `meta.weekId` ja että sama tunniste ei esiinny kahdesti. Mahdolliset virheet tai
 *   päällekkäisyydet hylätään heti poikkeuksella ennen piirtoprosessia.
 * 
 * 4. Komponenttirajapinnat ja eristys (SIGNAL ja Weekly Projection)
 * - `renderWeekView(viewData, targetContainer)` renderöi viikon rungon (otsake, päivät,
 *   signal-pohja) sille annettuun kohdesäiliöön. Sen jälkeen tarkistetaan pakollisena,
 *   että `.tkam-signal-content`-elementti löytyy.
 * - `renderSignalContent(signalData, targetContainer)` ja `renderProjectionView(projectionData, 
 *   targetContainer)` rajoittuvat täysin omiin kohdesäiliöihinsä eivätkä koske globaaliin 
 *   juureen tai ympäröivään rakenteeseen.
 * 
 * 5. Turvallinen in-memory wrapper ja lopullinen atominen kiinnitys
 * - Kaikki viikot renderöidään ensin väliaikaiseen wrapper-elementtiin (muistiin). Jos jokin
 *   vaihe epäonnistuu, olemassa oleva näkyvä kalenteri säilyy täysin koskemattomana. Vasta
 *   kun kaikkien viikkojen renderöinti on todettu onnistuneeksi, suoritetaan lopullinen
 *   kiinnitys: olemassa olevalle säiliölle käytetään `replaceChildren`-metodia yhden atomisen
 *   DOM-operaation takaamiseksi, ja uudelle säiliölle wrapper liitetään ensin sisälle ja sen
 *   jälkeen juurisäiliö liitetään vasta dokumentin bodyyn.
 */

import { renderWeekView } from './week-view.js';
import { renderSignalContent } from './signal-view.js';
import { renderProjectionView } from './projection-view.js';

/**
 * Renderöi koko moniviikkokalenterin DOM-rakenteeseen yhtenäisenä,
 * pystysuunnassa vieritettävänä näkymänä turvallisesti väliaikaisen wrapperin kautta.
 * 
 * @param {Array<Object>} calendarWeeks - Kalenteriviikkoentiteettien taulukko
 * @param {Array<Object>} mercuryRecords - Valinnaiset normalisoidut Merkuriusnäytteet, viikkokohtaisesti rajattavaksi
 * @throws {Error} Jos syötedata on virheellinen, tyhjä tai sisältää päällekkäisiä tunnisteita
 */
export function renderCalendarView(calendarWeeks, mercuryRecords = []) {
    // =========================================================================
    // 1. PERUSVALIDOINTI JA RAKENTEEN TARKISTUS
    // =========================================================================
    if (!Array.isArray(calendarWeeks)) {
        throw new Error('TKAM.PROJECTION: calendarWeeks ei ole taulukko.');
    }
    if (calendarWeeks.length === 0) {
        throw new Error('TKAM.PROJECTION: calendarWeeks-taulukko on tyhjä. Kalenteria ei voida muodostaa.');
    }

    // Tarkistetaan viikkojen yksilöllisyys (weekId-päällekkäisyydet) ennen DOM-muutoksia
    const seenWeekIds = new Set();
    for (const weekEntity of calendarWeeks) {
        validateWeekEntity(weekEntity);
        const wId = weekEntity.meta.weekId;
        if (seenWeekIds.has(wId)) {
            throw new Error(`TKAM.PROJECTION: Päällekkäinen weekId havaittu: ${wId}`);
        }
        seenWeekIds.add(wId);
    }

    // =========================================================================
    // 2. JUURISÄILIÖN SELVITYS TAI LUONTI (Ilman olemassa olevan tyhjennystä)
    // =========================================================================
    let container = document.getElementById('week-view-container') || document.querySelector('.tkam-projection-root');
    let isNewContainer = false;
    
    if (!container) {
        container = document.createElement('section');
        container.id = 'week-view-container';
        container.className = 'tkam-projection-root';
        isNewContainer = true;
    }

    // =========================================================================
    // 3. VÄLIAIKAINEN WRAPPER JA VIIKKOJEN RENDERÖINTI MUISTISSA
    // =========================================================================
    const calendarWrapper = document.createElement('div');
    calendarWrapper.className = 'tkam-multi-week-calendar';

    for (const weekEntity of calendarWeeks) {
        // Luodaan yksittäiselle viikolle oma erillinen visuaalinen säiliö
        const weekSection = document.createElement('article');
        weekSection.className = 'tkam-calendar-week-section';
        weekSection.setAttribute('data-week-id', weekEntity.meta.weekId);

        // A. Renderöidään viikon runko (otsake, päivät, SIGNAL-pohja) kohdesäiliöön
        renderWeekView({
            days: weekEntity.days,
            signal: weekEntity.signal,
            meta: weekEntity.meta
        }, weekSection);

        // B. Pakollinen SIGNAL-sisällön tarkistus ja renderöinti
        const signalContentEl = weekSection.querySelector('.tkam-signal-content');
        if (!signalContentEl) {
            throw new Error(`TKAM.PROJECTION: renderWeekView ei tuottanut .tkam-signal-content -elementtiä viikolle ${weekEntity.meta.weekId}.`);
        }
        const firstDay = weekEntity.days[0].dateString + 'T00:00:00.000Z';
        const lastDayExclusive = new Date(weekEntity.days[weekEntity.days.length - 1].dateString + 'T00:00:00.000Z');
        lastDayExclusive.setUTCDate(lastDayExclusive.getUTCDate() + 1);
        const weekRecords = mercuryRecords.filter((row) => row.timestamp >= firstDay && row.timestamp < lastDayExclusive.toISOString());
        renderSignalContent({ ...weekEntity.signal, records: weekRecords }, signalContentEl);

        // C. WEEKLY PROJECTION -OSIO
        const projectionSection = document.createElement('section');
        projectionSection.className = 'tkam-weekly-projection-section';
        
        renderProjectionView(weekEntity.weeklyProjection, projectionSection);
        weekSection.appendChild(projectionSection);

        // Lisätään valmis viikko osaksi väliaikaista käärettä
        calendarWrapper.appendChild(weekSection);
    }

    // =========================================================================
    // 4. TURVALLINEN LOPULLINEN KIINNITYS
    // =========================================================================
    // Vasta kun kaikki viikot on renderöity onnistuneesti, suoritetaan kiinnitys.
    if (isNewContainer === false) {
        // Jos juurisäiliö oli olemassa, korvataan sen vanha sisältö atomisesti yhdellä operaatiolla
        container.replaceChildren(calendarWrapper);
    } else {
        // Jos juurisäiliö oli uusi, liitetään ensin wrapper säiliön sisään ja vasta sitten säiliö dokumenttiin
        container.appendChild(calendarWrapper);
        document.body.appendChild(container);
    }
}

/**
 * Validoi yksittäisen viikkoentiteetin rakenteen ja tunnisteen ennen renderöintiä.
 * 
 * @param {Object} weekEntity - Tarkistettava viikkoentiteetti
 * @throws {Error} Jos viikkorakenne tai weekId on virheellinen
 */
function validateWeekEntity(weekEntity) {
    if (!weekEntity || typeof weekEntity !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikkoentiteetti puuttuu tai ei ole olio.');
    }
    if (!weekEntity.meta || typeof weekEntity.meta !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikon meta-tiedot puuttuvat.');
    }
    if (typeof weekEntity.meta.weekId !== 'string' || weekEntity.meta.weekId.trim() === '') {
        throw new Error('TKAM.PROJECTION: Viikon meta.weekId puuttuu tai on virheellinen.');
    }
    if (!Array.isArray(weekEntity.days) || weekEntity.days.length === 0) {
        throw new Error('TKAM.PROJECTION: Viikolla täytyy olla vähintään yksi päivä.');
    }
    if (!weekEntity.signal || typeof weekEntity.signal !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikon signal-rakenne puuttuu.');
    }
    if (!weekEntity.weeklyProjection || typeof weekEntity.weeklyProjection !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikon weeklyProjection-rakenne puuttuu.');
    }
}