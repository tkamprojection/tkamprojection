/**

- @file dates.js
- @module DateModule
- @description
- Päivämäärien peruskäsittelymoduuli tarjoaa TKAM.PROJECTION-järjestelmälle yhteiset,
- luotettavat ja standardinmukaiset työkalut päivämääräolioiden käsittelyyn, validointiin,
- kloonaukseen sekä merkkijonomuunnoksiin.
- 
- Moduulin keskeiset vastuut:
- - Päivämääräsyötteiden tiukka validointi (varmistus siitä, että syöte on validi Date-olio tai tarkka merkkijono).
- - Date-olioiden turvallinen kloonaus alkuperäisen olion mutatoitumisen (sivuvaikutusten) estämiseksi.
- - ISO 8601 -päivämäärämerkkijonojen ("YYYY-MM-DD") ja Date-olioiden välinen turvallinen muunnos UTC-pohjaisesti.
- 
- Moduulin ulkopuolelle rajatut vastuut:
- - ISO-viikkolaskenta (kuten viikkonumerot, ISO-vuodet tai viikon alku- ja loppupäivät)
- on erillisen iso-week.js-moduulin vastuulla.
- - Monimutkainen kalenterilogiikka tai paikalliset aikavyöhykemuunnokset.
- 
- Arkkitehtoniset oletukset ja rajoitteet:
- - Kaikki sisäiset käsittelyt suoritetaan UTC-aikavyöhykkeellä epäjohdonmukaisuuksien välttämiseksi.
- - Moduuli noudattaa puhtaan funktion periaatetta (ei sivuvaikutuksia, syöteoliot säilyvät muuttumattomina).
- - Vuosirajoitus (1000–9999) koskee parseISODate- ja formatISODate-funktioita; cloneDate hyväksyy minkä tahansa kelvollisen Date-olion ilman erillistä vuosirajoitusta.
    */

// ==========================================
// SISÄISET APUFUNKTIOT JA VALIDOINTI
// ==========================================

/**
 * @function isValidDate
 * @description Tarkistaa, että annettu syöte on kelvollinen Date-olio (ei "Invalid Date").
 * @param {Date} date - Tarkistettava syöte.
 * @returns {boolean} Palauttaa true, jos syöte on validi Date-olio.
 * @throws {TypeError} Jos syöte ei ole tyypiltään Date-olio.
 * @throws {RangeError} Jos Date-olio on virheellinen (Invalid Date).
 */
function isValidDate(date) {
    if (!(date instanceof Date)) {
        throw new TypeError("Syötteen on oltava Date-olio.");
    }

    if (isNaN(date.getTime())) {
        throw new RangeError("Päivämäärä on virheellinen (Invalid Date).");
    }

    return true;
}

/**
 * @function haePaivatKuukaudessa
 * @description Palauttaa annettuna vuotena kuukaudessa olevien päivien lukumäärän gregoriaanisen kalenterin mukaan.
 * Dokumentoi ja toteuttaa karkausvuosisäännön: vuosi on karkausvuosi, jos se on jaollinen neljällä, 
 * paitsi vuosisatavuodet, jotka ovat karkausvuosia vain, jos ne ovat jaollisia 400:lla.
 * Helmikuussa on karkausvuonna 29 päivää ja muina vuosina 28 päivää.
 * @param {number} vuosi - Vuosiluku.
 * @param {number} kuukausi - Kuukauden numero (1–12).
 * @returns {number} Päivien lukumäärä kyseisessä kuukaudessa.
 */
function haePaivatKuukaudessa(vuosi, kuukausi) {
    if (kuukausi === 2) {
        const onKarkausvuosi = (vuosi % 4 === 0) && (vuosi % 100 !== 0 || vuosi % 400 === 0);
        if (onKarkausvuosi) {
            return 29;
        } else {
            return 28;
        }
    } else if (kuukausi === 4 || kuukausi === 6 || kuukausi === 9 || kuukausi === 11) {
        return 30;
    } else {
        return 31;
    }
}


// ==========================================
// JULKISET FUNKTIOT (ES MODULE -VIENNIT)
// ==========================================

/**
 * @function cloneDate
 * @description Luo uuden Date-olion alkuperäisen päivämäärän aikaleiman perusteella.
 * Alkuperäinen Date-olio säilyy täysin muuttumattomana.
 * @param {Date} date - Kloonattava Date-olio.
 * @returns {Date} Uusi Date-olio samalla aikaleimalla.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on virheellinen.
 */
export function cloneDate(date) {
    isValidDate(date);
    return new Date(date.getTime());
}

/**
 * @function parseISODate
 * @description Tarkistaa ja muuntaa täsmällisen ISO 8601 -merkkijonon ("YYYY-MM-DD") UTC-aikaiseksi Date-olioksi.
 * Vaatii täsmällisen "YYYY-MM-DD"-rakenteen, erottaa vuosi-, kuukausi- ja päiväosat eksplisiittisesti 
 * ennen niiden muuntamista numeroiksi, tarkistaa päivämäärän olemassaolon gregoriaanisessa kalenterissa 
 * ilman automaattista ylivuotoa/normalisointia sekä rajoittaa vuodet välille 1000–9999.
 * @param {string} dateString - Päivämäärämerkkijono muodossa "YYYY-MM-DD".
 * @returns {Date} Uusi UTC-keskiyöhön asetettu Date-olio.
 * @throws {TypeError} Jos syöte ei ole merkkijono.
 * @throws {RangeError} Jos merkkijonon rakenne, kalenterioikeellisuus tai vuosalue (1000–9999) ei täyty.
 */
export function parseISODate(dateString) {
    if (typeof dateString !== 'string') {
        throw new TypeError("Syötteen on oltava merkkijono.");
    }

    // 1. Tarkista täsmällinen merkkijonorakenne (YYYY-MM-DD) ja erota osat eksplisiittisesti
    const isoRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!isoRegex.test(dateString)) {
        throw new RangeError("Virheellinen merkkijonorakenne. Vaadittu muoto on YYYY-MM-DD.");
    }

    const parts = dateString.split('-');
    const vuosiOsa = parts[0];
    const kuukausiOsa = parts[1];
    const paivaOsa = parts[2];

    const vuosi = parseInt(vuosiOsa, 10);
    const kuukausi = parseInt(kuukausiOsa, 10);
    const paiva = parseInt(paivaOsa, 10);

    // 2. Tarkista vuosalue (1000–9999)
    if (vuosi < 1000 || vuosi > 9999) {
        throw new RangeError("Vuoden on oltava välillä 1000–9999.");
    }

    // 3. Tarkista kuukauden ja päivän kelvollisuus gregoriaanisessa kalenterissa ilman automaattista normalisointia
    if (kuukausi < 1 || kuukausi > 12) {
        throw new RangeError("Kuukauden on oltava välillä 01–12.");
    }

    const maxPaivat = haePaivatKuukaudessa(vuosi, kuukausi);
    if (paiva < 1 || paiva > maxPaivat) {
        throw new RangeError("Päivä ei ole olemassa kyseisenä kuukautena.");
    }

    // 4. Muodosta palautettava Date-olio UTC-keskiyöhön
    return new Date(Date.UTC(vuosi, kuukausi - 1, paiva));
}

/**
 * @function formatISODate
 * @description Muuntaa annetun Date-olion standardin mukaiseksi ISO 8601 -päivämäärämerkkijonoksi 
 * muodossa "YYYY-MM-DD" käyttäen UTC-metodeja. 
 * Rajoitus: Hyväksytty Date-olion UTC-vuosialue on tiukasti 1000–9999.
 * Alkuperäinen olio säilyy täysin muuttumattomana.
 * @param {Date} date - Muunnettava Date-olio.
 * @returns {string} Päivämäärämerkkijono muodossa "YYYY-MM-DD".
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on virheellinen tai sen UTC-vuosi ei kuulu alueelle 1000–9999.
 */
export function formatISODate(date) {
    isValidDate(date);

    const vuosi = date.getUTCFullYear();
    if (vuosi < 1000 || vuosi > 9999) {
        throw new RangeError("Date-olion UTC-vuoden on oltava välillä 1000–9999.");
    }

    const y = String(vuosi).padStart(4, '0');
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    
    return `${y}-${m}-${d}`;
}