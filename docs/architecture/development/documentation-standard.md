TKAM.PROJECTION — Dokumentointistandardi

1. Tarkoitus

Tämä dokumentti määrittelee TKAM.PROJECTIONin lähdekoodin, tietorakenteiden, algoritmien ja teknisten ratkaisujen dokumentointivaatimukset.

Dokumentoinnin tarkoituksena on tehdä järjestelmän toiminta, rakenne ja suunnitteluperusteet ymmärrettäviksi myös henkilölle tai tekoälyavustajalle, joka ei ole osallistunut alkuperäiseen toteutukseen.

Dokumentointi on osa ohjelmiston toteutusta. Se ei ole jälkikäteen lisättävä selostus eikä valinnainen lisäominaisuus.

Dokumentointia koskeva ensisijainen arkkitehtuuripäätös on DA-002.

2. Yleiset dokumentointiperiaatteet

Dokumentoinnin tulee selittää:

- mitä kyseinen osa järjestelmää tekee;
- miksi se on olemassa;
- mihin kokonaisuuteen se kuuluu;
- miten se liittyy muihin järjestelmän osiin;
- millä periaatteilla se toimii;
- mitä rajoituksia ja oletuksia siihen liittyy;
- mitä se ei tee.

Dokumentoinnin tulee kuvata todellista toteutusta.

Kommentit eivät saa olla ristiriidassa koodin toiminnan kanssa.

Pelkkä muuttujien, funktioiden tai luokkien nimien selittäminen ei riitä dokumentoinniksi.

Kommenttien tulee lisätä sellaista tietoa, jota pelkästä koodista ei voi luotettavasti päätellä.

3. Moduulien dokumentointiblokki

Jokaisen lähdekoodimoduulin alussa on oltava yhtenäinen dokumentointiblokki.

JavaScript-moduuleissa käytetään JSDoc-yhteensopivaa kommentointia.

Dokumentointiblokin tulee sisältää seuraavat tiedot:

1. Moduulin nimi.
2. Moduulin tarkoitus.
3. Moduulin vastuualueet.
4. Moduulin ulkopuolelle rajatut tehtävät.
5. Riippuvuudet muihin moduuleihin.
6. Moduulia käyttävät tai siihen liittyvät moduulit.
7. Moduulin asema järjestelmän arkkitehtuurissa.
8. Keskeiset toimintaperiaatteet.
9. Oletukset ja rajoitukset.
10. Dokumentaation ylläpitoa koskevat huomiot.

Esimerkki:

/**
 * MODULE: iso-week.js
 *
 * PURPOSE:
 * Provides ISO 8601 week calculations.
 *
 * RESPONSIBILITIES:
 * - Calculate ISO week numbers.
 * - Identify ISO week-years.
 * - Determine ISO week boundaries.
 *
 * EXCLUSIONS:
 * - Does not format dates for the user interface.
 * - Does not manage application state.
 * - Does not perform date localization.
 *
 * DEPENDENCIES:
 * - Uses native JavaScript date functionality.
 *
 * ARCHITECTURAL ROLE:
 * Belongs to the core temporal logic layer.
 *
 * CONSTRAINTS:
 * - Follows the ISO 8601 week definition.
 * - Monday is the first day of the week.
 *
 * MAINTENANCE:
 * Update this documentation whenever the module's
 * responsibilities or behavior change.
 */

Esimerkki kuvaa dokumentointiblokin rakennetta. Se ei vielä määrittele kyseisen moduulin toteutusta.

4. Funktioiden dokumentointi

Jokainen julkinen funktio dokumentoidaan.

Myös merkittävät sisäiset funktiot dokumentoidaan, jos niiden toiminta ei ole kokonaisuuden kannalta ilmeinen.

Dokumentoinnissa kuvataan:

- tarkoitus;
- parametrit;
- parametrien tietotyypit;
- palautusarvo;
- palautusarvon tietotyyppi;
- käsittelyn toimintaperiaate;
- mahdolliset sivuvaikutukset;
- virhetilanteet;
- oletukset ja rajoitukset.

JavaScriptissä käytetään JSDoc-merkintöjä.

Esimerkki:

/**
 * Calculates the ISO 8601 week number for a given date.
 *
 * PURPOSE:
 * Determines the ISO week containing the supplied date.
 *
 * @param {Date} date
 * Date whose ISO week is calculated.
 *
 * @returns {number}
 * ISO week number between 1 and 53.
 *
 * PROCESS:
 * Uses the ISO week definition, where Monday is the
 * first day of the week and week 1 contains January 4.
 *
 * CONSTRAINTS:
 * The supplied date must be a valid JavaScript Date.
 *
 * SIDE EFFECTS:
 * Does not modify the supplied Date object.
 */

5. Algoritmien dokumentointi

Kaikki ei-triviaalit algoritmit dokumentoidaan erillisellä selittävällä kommenttiblokilla.

Dokumentoinnin tulee vastata seuraaviin kysymyksiin:

1. Mikä ongelma algoritmilla ratkaistaan?
2. Miksi ongelma edellyttää erillistä käsittelyä?
3. Miksi kyseinen ratkaisutapa on valittu?
4. Miten algoritmi etenee vaiheittain?
5. Mitä erityistapauksia käsittelyssä huomioidaan?
6. Mitä rajoituksia ratkaisulla on?
7. Millä tavoin algoritmin oikeellisuus voidaan tarkistaa?

Erityisesti ajalliseen laskentaan, viikkonumerointiin, tietojen yhdistämiseen ja signaalien seurantaan liittyvät algoritmit dokumentoidaan huolellisesti.

6. Tietorakenteiden dokumentointi

Tietorakenteet dokumentoidaan sekä niiden kokonaisuuden että yksittäisten kenttien tasolla.

Dokumentoinnissa määritellään:

- rakenteen tarkoitus;
- rakenteen suhde muihin tietorakenteisiin;
- kenttien nimet;
- kenttien merkitykset;
- tietotyypit;
- pakollisuus tai valinnaisuus;
- sallitut arvot;
- validointisäännöt;
- mahdolliset riippuvuudet muista kentistä.

Jos tietorakenne sisältää ajallista tietoa, sen ajallinen merkitys ja esitystapa dokumentoidaan DA-001:n mukaisesti.

Tietorakenteen dokumentaatio ei saa jäädä pelkäksi kenttäluetteloksi. Sen tulee selittää myös rakenteen tarkoitus järjestelmässä.

7. Pseudokoodin dokumentointi

Merkittävän toiminnallisuuden pseudokoodi laaditaan ennen varsinaista toteutusta.

Pseudokoodi dokumentoi toimintalogiikan ennen kuin se sidotaan ohjelmointikieleen tai tekniseen toteutusratkaisuun.

Pseudokoodissa kuvataan:

- toiminnon tarkoitus;
- syötteet;
- syötteiden validointi;
- käsittelyn järjestys;
- päätöksentekopisteet;
- tulosteet;
- virhetilanteet;
- riippuvuudet;
- arkkitehtoniset rajaukset.

Pseudokoodin tulee olla riittävän yksityiskohtainen, jotta toteutuksen oikeellisuutta voidaan verrata siihen.

Jos toteutus poikkeaa pseudokoodista, dokumentaatio päivitetään vastaamaan hyväksyttyä ratkaisua.

8. Kommenttien sijoittaminen

Kommentit sijoitetaan mahdollisimman lähelle dokumentoitavaa toimintoa.

Laajat dokumentointiblokit sijoitetaan moduulin tai toiminnon alkuun.

Algoritmien perustelut sijoitetaan niiden toteutuksen yhteyteen.

Yksittäisten rivien kommentointia vältetään, jos kommentti ei lisää olennaista ymmärrystä.

Kommenttien tarkoitus ei ole toistaa koodia vaan selittää sen toimintaa ja suunnitteluratkaisuja.

9. Dokumentaation kieli

Projektin käsitteellinen ja arkkitehtoninen dokumentaatio kirjoitetaan suomeksi.

Lähdekoodin tunnisteet, funktioiden nimet, muuttujat ja tekniset kommentit kirjoitetaan englanniksi.

Koodin dokumentointikieli on englanti, jotta lähdekoodi säilyy teknisesti yhdenmukaisena ja helposti käsiteltävänä eri kehitysympäristöissä.

Projektin omat hyväksytyt käsitteet säilytetään johdonmukaisina.

10. Dokumentaation ylläpito

Dokumentaatio tarkistetaan jokaisen koodimuutoksen yhteydessä.

Muutoksen jälkeen varmistetaan, että:

- moduulin dokumentointiblokki vastaa sen todellisia vastuita;
- funktioiden dokumentaatio vastaa niiden toimintaa;
- algoritmien selitykset vastaavat toteutusta;
- tietorakenteiden kuvaukset ovat ajan tasalla;
- pseudokoodi vastaa hyväksyttyä toimintalogiikkaa;
- vanhentuneet tai ristiriitaiset kommentit on korjattu.

Dokumentaatiota ei saa jättää myöhemmin tehtäväksi erilliseksi työvaiheeksi.

11. Dokumentoinnin hyväksymiskriteeri

Toteutusta ei katsota valmiiksi pelkästään siksi, että ohjelma toimii.

Myös dokumentoinnin tulee täyttää tämän standardin vaatimukset.

Toteutuksen hyväksymistä varten on voitava ymmärtää:

- mitä toteutettiin;
- miksi se toteutettiin;
- miten se toimii;
- mihin se liittyy;
- millaisia rajoituksia sillä on;
- miten sen oikeellisuus voidaan tarkistaa.

Puutteellinen dokumentointi on toteutuksen keskeneräisyyttä.

12. Standardin noudattaminen

Tätä dokumentointistandardia noudatetaan kaikessa TKAM.PROJECTIONin lähdekoodin kehityksessä.

Tekoälyavustaja ei saa omalla päätöksellään keventää, ohittaa tai muuttaa dokumentointivaatimuksia.

Mahdolliset poikkeamat tuodaan käyttäjän hyväksyttäviksi ennen niiden toteuttamista.