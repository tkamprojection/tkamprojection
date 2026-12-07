/**
 * @file scripts/presentation/week-view.js
 * @description TKAM.PROJECTION - Viikkonäkymän esityskomponentti (Presentation Layer)
 * 
 * ============================================================================
 * DA-002 DOKUMENTOINTI
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus
 * Tämä moduuli kuuluu TKAM.PROJECTION-arkkitehtuurin esityskerrokseen (PROJECTIONS).
 * Sen tehtävänä on ottaa vastaan validoitu viikkodata ja renderöidä sen
 * pohjalta viikkonäkymän DOM-rakenne annettuun kohdesäiliöön.
 * 
 * 2. Vastuualueet
 * - Viikkodatan tarkka ja kattava validointi (päivämäärien keskinäinen eheys, kronologinen
 *   rakenne, UTC-keskiyö, metatiedot ja signaalin rakenne) ennen DOM-manipulaatiota.
 * - Semanttisten HTML-elementtien luominen natiivilla DOM API:lla (document.createElement).
 * - Päivämäärien muotoilu paikalliseen suomalaiseen esitystapaan (päivän nimi UTC-pohjaisesti,
 *   päivämäärä muodossa DD.MM.YYYY).
 * - Viikkonäkymän (7 päivää + 1 SIGNAL-positio) jäsentäminen responsiiviseen 
 *   rakenteeseen selkeillä CSS-luokilla.
 * 
 * 3. Vastuiden ulkopuolelle rajatut asiat
 * - Ei sisällä ISO-viikkolaskentaa tai päivämäärävälien muodostamista (vastuu: TIME / core).
 * - Ei korjaa tai normalisoi virheellistä ajallista dataa presentation-kerroksessa.
 * - Ei etsi globaalia juurielementtiä eikä tyhjennä säiliöitä oman kohdesäiliönsä ulkopuolelta.
 * - Ei sisällä liiketoimintalogiikkaa, tapahtumia, muokkausta tai tallennusta.
 * - Ei sisällä CSS-tyylien määrittelyä (tyylit toteutetaan erillisissä CSS-tiedostoissa).
 * 
 * 4. Riippuvuudet
 * - Moduuli on itsenäinen esityskomponentti eikä tuo mukanaan ulkoisia kirjastoja.
 * - Luottaa puhtaasti standardoituun ES Module -rajapintaan ja DOM API:iin.
 * 
 * 5. DOM-rakenteen muodostamisen periaatteet
 * - Turvallisuus: innerHTML-rakentamista ei käytetä lainkaan. Kaikki elementit luodaan
 *   ohjelmallisesti document.createElement()-metodilla ja tekstit asetetaan turvallisesti
 *   textContent-ominaisuudella.
 * - Semantiikka: Käytetään tarkoituksenmukaisia HTML5-elementtejä (section, header, article, div).
 * 
 * 6. Responsiivisen rakenteen lähtökohdat
 * - Rakenteessa hyödynnetään natiivia CSS-ruudukkoa (CSS Grid) tai vastaavaa joustavaa
 *   sommittelua luokkien kautta, mahdollistaen mukautumisen eri näyttöleveyksiin
 *   ilman kiinteitä pikselimittoja tai erillisiä mobiili-/työpöytänäkymiä.
 * 
 * 7. Tietojen validointi
 * - Ennen renderöintiä tarkistetaan tiukasti, että viewData on olemassa, days on 
 *   taulukko (osittaisilla viikoilla voi olla 1–7 päivää), päivät ovat kronologisesti UTC-keskiyöllä,
 *   dateString vastaa täsmälleen Date-olion UTC-komponentteja, ja metatiedot/signal ovat kunnossa.
 * 
 * 8. Yhteys moniviikkokalenteriin / main.js-moduuliin
 * - renderWeekView(viewData, targetContainer) ottaa vastaan renderöitävän viikkodatan sekä
 *   kohdesäiliön, jonka sisälle viikkonäkymä rakennetaan.
 */

/**
 * Renderöi yksittäisen viikon näkymän ja SIGNAL-position annettuun kohdesäiliöön.
 * 
 * @param {Object} viewData - Renderöintiin tarvittava data-olio
 * @param {Array<Object>} viewData.days - Taulukko päiväolioista (dateString, dateObject)
 * @param {Object} viewData.signal - SIGNAL-position tiedot (type, identifier, label)
 * @param {Object} viewData.meta - Metatiedot (year, week, weekId)
 * @param {HTMLElement} targetContainer - DOM-elementti, jonka sisälle viikko renderöidään
 * @throws {Error} Jos viewData tai targetContainer on virheellinen
 */
export function renderWeekView(viewData, targetContainer) {
    // Tarkistetaan data ja kohdesäiliö tiukasti ennen renderöintiä
    validateViewData(viewData);

    if (!targetContainer || !(targetContainer instanceof HTMLElement)) {
        throw new Error('TKAM.PROJECTION: targetContainer puuttuu tai ei ole kelvollinen HTMLElement.');
    }

    // Luodaan pääkomponentin wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'tkam-week-view';

    // Lisätään viikkoa koskeva metatieto / otsikkoalue
    const headerEl = document.createElement('header');
    headerEl.className = 'tkam-week-header';
    
    const titleEl = document.createElement('h2');
    titleEl.className = 'tkam-week-title';
    titleEl.textContent = `Viikko ${viewData.meta.week} (${viewData.meta.year}) [${viewData.meta.weekId}]`;
    headerEl.appendChild(titleEl);
    wrapper.appendChild(headerEl);

    // Luodaan ruudukko 2x4 sijoittelua varten (päivät + 1 SIGNAL)
    const gridEl = document.createElement('div');
    gridEl.className = 'tkam-week-grid';

    // Alustetaan viikonpäivien muotoilija (UTC-pohjainen suomenkielinen viikonpäivä)
    const weekdayFormatter = new Intl.DateTimeFormat('fi-FI', {
        weekday: 'long',
        timeZone: 'UTC'
    });

    // Renderöidään päiväpositiot kronologisessa järjestyksessä
    viewData.days.forEach((dayItem, index) => {
        const dayCard = document.createElement('article');
        dayCard.className = `tkam-day-position tkam-day-${index + 1}`;

        const dayHeader = document.createElement('header');
        dayHeader.className = 'tkam-day-card-header';

        // Viikonpäivän nimi suomeksi (UTC)
        const nameEl = document.createElement('span');
        nameEl.className = 'tkam-day-name';
        nameEl.textContent = capitalizeFirstLetter(weekdayFormatter.format(dayItem.dateObject));
        dayHeader.appendChild(nameEl);

        // Päivämäärä muodossa DD.MM.YYYY UTC-komponenteista
        const dateEl = document.createElement('span');
        dateEl.className = 'tkam-day-date';
        dateEl.textContent = formatLocalDate(dayItem.dateObject);
        dayHeader.appendChild(dateEl);

        dayCard.appendChild(dayHeader);

        const contentArea = document.createElement('div');
        contentArea.className = 'tkam-day-content';
        for (const event of dayItem.mercuryEvents || []) {
            const eventEl = document.createElement('p');
            eventEl.className = 'tkam-mercury-event';
            eventEl.textContent = event.name;
            if (event.timestamp) eventEl.title = event.timestamp;
            contentArea.appendChild(eventEl);
        }
        dayCard.appendChild(contentArea);

        gridEl.appendChild(dayCard);
    });

    // Renderöidään SIGNAL-positio
    const signalCard = document.createElement('article');
    signalCard.className = 'tkam-signal-position';

    const signalHeader = document.createElement('header');
    signalHeader.className = 'tkam-signal-card-header';

    const signalLabelEl = document.createElement('span');
    signalLabelEl.className = 'tkam-signal-label';
    signalLabelEl.textContent = viewData.signal.label;
    signalHeader.appendChild(signalLabelEl);

    signalCard.appendChild(signalHeader);

    // Tyhjä sisältöalue SIGNAL-positiolle (.tkam-signal-content)
    const signalContentArea = document.createElement('div');
    signalContentArea.className = 'tkam-signal-content';
    signalCard.appendChild(signalContentArea);

    gridEl.appendChild(signalCard);

    wrapper.appendChild(gridEl);
    targetContainer.appendChild(wrapper);
}

/**
 * Apufunktio, joka muodostaa ISO-päivämäärämerkkijonon UTC-Date-olion komponenteista
 * noudattaen hyväksyttyjä muotoja (YYYY, +YYYYYY, -YYYYYY).
 * 
 * @param {Date} dateObj 
 * @returns {string}
 */
function formatISODateFromUTC(dateObj) {
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');

    if (year >= 0 && year <= 9999) {
        const paddedYear = String(year).padStart(4, '0');
        return `${paddedYear}-${month}-${day}`;
    } else if (year > 9999) {
        const paddedYear = String(year).padStart(6, '0');
        return `+${paddedYear}-${month}-${day}`;
    } else {
        const absYear = Math.abs(year);
        const paddedYear = String(absYear).padStart(6, '0');
        return `-${paddedYear}-${month}-${day}`;
    }
}

/**
 * Tarkistaa viewData-olion rakenteen, päivämäärien eheyden ja kronologian tarkasti.
 * Heittää poikkeuksen, jos jokin vaatimus ei täyty.
 * 
 * @param {Object} viewData 
 * @throws {Error}
 */
function validateViewData(viewData) {
    if (!viewData || typeof viewData !== 'object') {
        throw new Error('TKAM.PROJECTION: viewData puuttuu tai ei ole olio.');
    }

    if (!Array.isArray(viewData.days)) {
        throw new Error('TKAM.PROJECTION: viewData.days ei ole taulukko.');
    }

    if (viewData.days.length === 0 || viewData.days.length > 7) {
        throw new Error(`TKAM.PROJECTION: viewData.days täytyy sisältää 1–7 päivää (sisältää: ${viewData.days.length}).`);
    }

    // Hyväksytyt ISO-päivämäärän muodot tarkistukseen:
    // 1. Nelinumeroinen: YYYY-MM-DD
    // 2. Kuusinumeroinen plusmerkillinen: +YYYYYY-MM-DD
    // 3. Kuusinumeroinen miinusmerkillinen: -YYYYYY-MM-DD
    const isoDateRegex = /^(?:(\d{4})|([+-]\d{6}))-(\d{2})-(\d{2})$/;

    viewData.days.forEach((day, index) => {
        if (!day || typeof day !== 'object') {
            throw new Error(`TKAM.PROJECTION: Päiväelementti indeksissä ${index} on virheellinen.`);
        }
        if (!(day.dateObject instanceof Date) || isNaN(day.dateObject.getTime())) {
            throw new Error(`TKAM.PROJECTION: Päiväelementillä indeksissä ${index} ei ole kelvollista dateObject-oliota.`);
        }
        if (typeof day.dateString !== 'string' || !isoDateRegex.test(day.dateString)) {
            throw new Error(`TKAM.PROJECTION: Päiväelementillä indeksissä ${index} on virheellinen tai hyväksymätön dateString.`);
        }

        // Tarkistetaan, että dateString vastaa täsmälleen dateObject-olion UTC-arvoja
        const expectedDateString = formatISODateFromUTC(day.dateObject);
        if (day.dateString !== expectedDateString) {
            throw new Error(`TKAM.PROJECTION: dateString (${day.dateString}) ei vastaa dateObject-olion UTC-komponentteja (${expectedDateString}).`);
        }

        // Tarkistetaan, että päivä on UTC-vuorokauden alussa (00:00:00.000)
        if (
            day.dateObject.getUTCHours() !== 0 ||
            day.dateObject.getUTCMinutes() !== 0 ||
            day.dateObject.getUTCSeconds() !== 0 ||
            day.dateObject.getUTCMilliseconds() !== 0
        ) {
            throw new Error(`TKAM.PROJECTION: Päiväelementti indeksissä ${index} ei ole UTC-vuorokauden alussa.`);
        }
    });

    // Kronologian tarkistus peräkkäisille päiville
    for (let i = 1; i < viewData.days.length; i++) {
        const prevDay = viewData.days[i - 1];
        const currentDay = viewData.days[i];

        // Seuraavan päivän UTC-ajan tulee olla täsmälleen edellinen + 24 tuntia (seuraava UTC-kalenteripäivä)
        const expectedTime = prevDay.dateObject.getTime() + 24 * 60 * 60 * 1000;
        if (currentDay.dateObject.getTime() !== expectedTime) {
            throw new Error(`TKAM.PROJECTION: Päivä indeksissä ${i} ei ole täsmälleen seuraava UTC-kalenteripäivä.`);
        }
    }

    // Metatietojen validointi
    if (!viewData.meta || typeof viewData.meta !== 'object') {
        throw new Error('TKAM.PROJECTION: viewData.meta puuttuu tai ei ole olio.');
    }
    if (typeof viewData.meta.year !== 'number') {
        throw new Error('TKAM.PROJECTION: viewData.meta.year täytyy olla numero.');
    }
    if (typeof viewData.meta.week !== 'number') {
        throw new Error('TKAM.PROJECTION: viewData.meta.week täytyy olla numero.');
    }
    if (typeof viewData.meta.weekId !== 'string' || viewData.meta.weekId.trim() === '') {
        throw new Error('TKAM.PROJECTION: viewData.meta.weekId täytyy olla epätyhjä merkkijono.');
    }

    // SIGNAL-olion validointi
    if (!viewData.signal || typeof viewData.signal !== 'object') {
        throw new Error('TKAM.PROJECTION: viewData.signal puuttuu tai ei ole olio.');
    }
    if (typeof viewData.signal.type !== 'string' || viewData.signal.type.trim() === '') {
        throw new Error('TKAM.PROJECTION: viewData.signal.type täytyy olla merkkijono.');
    }
    if (typeof viewData.signal.identifier !== 'string' || viewData.signal.identifier.trim() === '') {
        throw new Error('TKAM.PROJECTION: viewData.signal.identifier täytyy olla merkkijono.');
    }
    if (typeof viewData.signal.label !== 'string') {
        throw new Error('TKAM.PROJECTION: viewData.signal.label täytyy olla merkkijono.');
    }
}

/**
 * Muotoilee UTC-Date-olion paikalliseen esitystapaan DD.MM.YYYY.
 * 
 * @param {Date} dateObj 
 * @returns {string}
 */
function formatLocalDate(dateObj) {
    const day = String(dateObj.getUTCDate()).padStart(2, '0');
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const year = dateObj.getUTCFullYear();
    return `${day}.${month}.${year}`;
}

/**
 * Apufunktio merkkijonon ensimmäisen kirjaimen isoiksi kirjaimiksi muuttamiseen (suomi).
 * 
 * @param {string} str 
 * @returns {string}
 */
function capitalizeFirstLetter(str) {
    if (!str) return '';
    return str.charAt(0).toLocaleUpperCase('fi-FI') + str.slice(1);
}