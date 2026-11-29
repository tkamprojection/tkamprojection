/**
 * @file scripts/presentation/signal-view.js
 * @description TKAM.PROJECTION - SIGNAL-position esityskomponentti (Presentation Layer)
 * 
 * ============================================================================
 * DA-002 ARKKITEHTuurinen DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli kuuluu TKAM.PROJECTION-arkkitehtuurin esityskerrokseen (PRESENTATION).
 * - Sen ainoana tehtävänä on renderöidä viikon SIGNAL-tieto ja sen sisällä oleva 
 *   Merkuriuksen ekliptisen pituuden kuvaajan placeholder-rakenne sille annettuun 
 *   kohde-elementtiin (`targetContainer`, joka vastaa `week-view.js`-moduulin luomaa 
 *   `.tkam-signal-content`-elementtiä).
 * - Moduuli ei laske astronomista dataa, ei käsittele päiviä, ei sisällä kalenterilaskentaa 
 *   eikä muuta tietomallia.
 * 
 * 2. Vastuualueen rajaukset
 * - Moduuli ei etsi globaalia juurielementtiä, vaan toimii täysin eristetysti annetun 
 *   kohdesäiliön sisällä ilman sen ennenaikaista tyhjentämistä.
 * - innerHTML-ominaisuutta ei käytetä; kaikki DOM-elementit luodaan ohjelmallisesti 
 *   `document.createElement`-metodilla ja tekstit asetetaan turvallisesti `textContent`-ominaisuudella.
 * 
 * 3. Merkuriuksen kuvaajan placeholder
 * - Koska todellista ephemerididataa ei ole vielä kytketty, moduuli luo visuaalisesti ja 
 *   semanttisesti tunnistettavan varausrakenteen (placeholder), joka sisältää otsikon, 
 *   X- ja Y-akselien määritteet (Y-akselina "Geosentrinen ekliptinen pituus (°)"), tyhjän 
 *   kuvaaja-alueen sekä selkeän ilmoituksen datan puuttumisesta. Rakenne on suunniteltu niin, 
 *   että todellinen kuvaajamoottori tai data voidaan myöhemmin kytkeä ilman komponentin 
 *   arkkitehtuurin uudelleensuunnittelua.
 */

/**
 * Renderöi viikon SIGNAL-sisällön ja Merkuriuksen kuvaajan placeholder-rakenteen
 * annettuun kohdesäiliöön (.tkam-signal-content).
 * 
 * @param {Object} signalData - Viikon SIGNAL-objekti ({ type, identifier, label })
 * @param {HTMLElement} targetContainer - DOM-elementti, johon sisältö piirretään
 * @throws {Error} Jos syötedata tai kohdesäiliö on virheellinen
 */
export function renderSignalContent(signalData, targetContainer) {
    // =========================================================================
    // 1. SYÖTTEIDEN VALIDOINTI
    // =========================================================================
    if (!signalData || typeof signalData !== 'object') {
        throw new Error('TKAM.PROJECTION: signalData puuttuu tai ei ole olio.');
    }
    if (typeof signalData.type !== 'string' || signalData.type.trim() === '') {
        throw new Error('TKAM.PROJECTION: signalData.type puuttuu tai on virheellinen.');
    }
    if (typeof signalData.identifier !== 'string' || signalData.identifier.trim() === '') {
        throw new Error('TKAM.PROJECTION: signalData.identifier puuttuu tai on virheellinen.');
    }
    if (typeof signalData.label !== 'string') {
        throw new Error('TKAM.PROJECTION: signalData.label ei ole merkkijono.');
    }

    if (!targetContainer || !(targetContainer instanceof HTMLElement)) {
        throw new Error('TKAM.PROJECTION: targetContainer puuttuu tai ei ole kelvollinen HTMLElement.');
    }

    // =========================================================================
    // 2. DOM-RAKENTEEN MUODOSTAMINEN NATIIVILLA API:LLA
    // =========================================================================
    
    // Luodaan SIGNAL-sisällön pääkääre
    const signalWrapper = document.createElement('div');
    signalWrapper.className = 'tkam-signal-inner-wrapper';
    signalWrapper.setAttribute('data-signal-id', signalData.identifier);

    // A. Neutraali SIGNAL-havaintopisteen alue (signalInfoArea)
    const signalInfoArea = document.createElement('div');
    signalInfoArea.className = 'tkam-signal-info-area';
    
    const placeholderLabel = document.createElement('span');
    placeholderLabel.className = 'tkam-signal-status-label';
    placeholderLabel.textContent = `SIGNAL: [Havaintopiste / ${signalData.type}]`;
    signalInfoArea.appendChild(placeholderLabel);
    
    signalWrapper.appendChild(signalInfoArea);

    // B. Merkuriuksen ekliptisen pituuden kuvaajan placeholder-rakenne
    const chartContainer = document.createElement('div');
    chartContainer.className = 'tkam-mercury-chart-placeholder';

    // Kuvaajan otsikko
    const chartTitle = document.createElement('h4');
    chartTitle.className = 'tkam-chart-title';
    chartTitle.textContent = 'Merkuriuksen geosentrinen ekliptinen pituus';
    chartContainer.appendChild(chartTitle);

    // Datan tila / varoitusviesti (Ephemeris data missing)
    const dataNotice = document.createElement('div');
    dataNotice.className = 'tkam-chart-notice';
    dataNotice.textContent = 'Ephemerididataa ei ole vielä kytketty';
    chartContainer.appendChild(dataNotice);

    // Visuaalinen kuvaaja-alue akseleineen (Placeholder)
    const chartArea = document.createElement('div');
    chartArea.className = 'tkam-chart-visual-area';

    // Y-akselin kuvaus (Geosentrinen ekliptinen pituus ilman astrologisia merkkejä)
    const yAxisLabel = document.createElement('span');
    yAxisLabel.className = 'tkam-axis-label tkam-axis-y';
    yAxisLabel.textContent = 'Geosentrinen ekliptinen pituus (°)';
    chartArea.appendChild(yAxisLabel);

    // Tyhjä piirtoalue käyrää varten
    const plotCanvasPlaceholder = document.createElement('div');
    plotCanvasPlaceholder.className = 'tkam-plot-canvas-placeholder';
    chartArea.appendChild(plotCanvasPlaceholder);

    // X-akselin kuvaus (Päivämäärä / Aika)
    const xAxisLabel = document.createElement('span');
    xAxisLabel.className = 'tkam-axis-label tkam-axis-x';
    xAxisLabel.textContent = 'Aika (Päivämäärä)';
    chartArea.appendChild(xAxisLabel);

    chartContainer.appendChild(chartArea);
    signalWrapper.appendChild(chartContainer);

    // =========================================================================
    // 3. KIINNITYS KOHDESÄILIÖÖN
    // =========================================================================
    // Liitetään sisältökääre suoraan annettuun kohdesäiliöön ilman tyhjennystä
    targetContainer.appendChild(signalWrapper);
}