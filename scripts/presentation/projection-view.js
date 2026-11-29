/**
 * @file scripts/presentation/projection-view.js
 * @description TKAM.PROJECTION - WEEKLY PROJECTION -position esityskomponentti (Presentation Layer)
 * 
 * ============================================================================
 * DA-002 ARKKITEHTuurinen DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli kuuluu TKAM.PROJECTION-arkkitehtuurin esityskerrokseen (PRESENTATION).
 * - Sen ainoana tehtävänä on muodostaa kalenteriviikon loppuun erillinen visuaalinen 
 *   alue (WEEKLY PROJECTION), joka toimii kyseisen viikon tietojen yhteenvedon ja laajempien 
 *   projektioiden esityspaikkana.
 * - Moduuli vastaanottaa viikon `weeklyProjection`-objektin sekä DOM-kohde-elementin ja 
 *   renderöi placeholder-rakenteen kyseiseen säiliöön.
 * - Moduuli ei laske yhteenvetoja, ei analysoi tapahtumia, ei käsittele signal/lock/tracking- 
 *   logiikkaa eikä hae ulkoista dataa.
 * 
 * 2. Vastuualueen rajaukset
 * - Moduuli ei etsi globaalia juurielementtiä, vaan toimii täysin eristetysti annetun 
 *   kohdesäiliön (`targetContainer`) sisällä.
 * - Kohdesäiliötä ei tyhjennetä ennen sisällön lisäämistä, sillä `calendar-view.js` luo 
 *   erillisen kohdesäiliön kutakin projektio-osiota varten.
 * - innerHTML-ominaisuutta ei käytetä; kaikki DOM-elementit luodaan ohjelmallisesti 
 *   `document.createElement`-metodilla ja tekstit asetetaan turvallisesti `textContent`-ominaisuudella.
 * 
 * 3. Placeholder-rakenne
 * - Koska nykyinen tietomalli tuottaa tyhjän projektio-objektin (`{}`), moduuli luo 
 *   selkeän ja helposti tunnistettavan varausrakenteen. Se sisältää otsikon ("WEEKLY PROJECTION"), 
 *   kuvauksen alueen tarkoituksesta, ilmoituksen datan puuttumisesta sekä tyhjän sisältöalueen 
 *   tulevia visualisointeja varten.
 */

/**
 * Renderöi viikon WEEKLY PROJECTION -placeholder-rakenteen annettuun kohdesäiliöön.
 * 
 * @param {Object} projectionData - Viikon WEEKLY PROJECTION -objekti (tyypillisesti {})
 * @param {HTMLElement} targetContainer - DOM-elementti, johon projektio-osio piirretään
 * @throws {Error} Jos syötedata tai kohdesäiliö on virheellinen
 */
export function renderProjectionView(projectionData, targetContainer) {
    // =========================================================================
    // 1. SYÖTTEIDEN VALIDOINTI
    // =========================================================================
    if (!projectionData || typeof projectionData !== 'object' || Array.isArray(projectionData)) {
        throw new Error('TKAM.PROJECTION: projectionData puuttuu tai ei ole olio.');
    }

    if (!targetContainer || !(targetContainer instanceof HTMLElement)) {
        throw new Error('TKAM.PROJECTION: targetContainer puuttuu tai ei ole kelvollinen HTMLElement.');
    }

    // =========================================================================
    // 2. DOM-RAKENTEEN MUODOSTAMINEN NATIIVILLA API:LLA
    // =========================================================================
    
    // Luodaan WEEKLY PROJECTION -osion pääkääre
    const projectionWrapper = document.createElement('div');
    projectionWrapper.className = 'tkam-projection-inner-wrapper';

    // Otsikkoalue
    const headerEl = document.createElement('header');
    headerEl.className = 'tkam-projection-header';

    const titleEl = document.createElement('h4');
    titleEl.className = 'tkam-projection-title';
    titleEl.textContent = 'WEEKLY PROJECTION';
    headerEl.appendChild(titleEl);
    projectionWrapper.appendChild(headerEl);

    // Ilmoitus puuttuvasta datasta
    const noticeEl = document.createElement('div');
    noticeEl.className = 'tkam-projection-notice';
    noticeEl.textContent = 'Viikon projektiodataa ei ole vielä kytketty';
    projectionWrapper.appendChild(noticeEl);

    // Kuvaus alueen tarkoituksesta
    const descriptionEl = document.createElement('p');
    descriptionEl.className = 'tkam-projection-description';
    descriptionEl.textContent = 'Alue on varattu viikon tietojen yhteenvedolle ja laajemmille projektioille.';
    projectionWrapper.appendChild(descriptionEl);

    // Tyhjä sisältöalue tulevia visualisointeja varten
    const visualAreaEl = document.createElement('div');
    visualAreaEl.className = 'tkam-projection-visual-area';
    projectionWrapper.appendChild(visualAreaEl);

    // =========================================================================
    // 3. KIINNITYS KOHDESÄILIÖÖN
    // =========================================================================
    // Liitetään sisältökääre suoraan annettuun kohdesäiliöön ilman tyhjennystä
    targetContainer.appendChild(projectionWrapper);
}