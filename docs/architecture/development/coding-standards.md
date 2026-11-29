TKAM.PROJECTION — Koodausstandardit

1. Tarkoitus

Tämä dokumentti määrittelee TKAM.PROJECTIONin lähdekoodin kirjoittamista, rakennetta ja ylläpitoa koskevat tekniset standardit.

Standardien tarkoituksena on varmistaa, että lähdekoodi on:

- rakenteellisesti selkeää;
- johdonmukaisesti nimettyä;
- helposti luettavaa ja ymmärrettävää;
- kattavasti dokumentoitua;
- laajennettavissa ilman tarpeettomia riippuvuuksia;
- ylläpidettävissä myös alkuperäisen toteuttajan vaihtumisen jälkeen.

Standardit koskevat kaikkea projektin lähdekoodia ja sen kehittämiseen osallistuvia toteuttajia.

2. Tekninen perusta

TKAM.PROJECTIONin ensimmäisen toteutusvaiheen tekninen perusta on:

- HTML5
- CSS3
- JavaScript ES Modules
- JSON
- ISO 8601
- Git ja GitHub
- GitHub Actions
- GitHub Pages

Ensimmäisessä toteutusvaiheessa suositaan selaimen natiiveja ominaisuuksia.

Erillistä käyttöliittymäkehystä, pakollista build-järjestelmää tai palvelinpuolen sovellusta ei oteta käyttöön ilman erillistä hyväksyttyä päätöstä.

3. Yleiset koodausperiaatteet

3.1 Luettavuus

Koodin ensisijainen tavoite on ymmärrettävyys, ei mahdollisimman lyhyt toteutus.

Selkeää rakennetta suositaan tiiviiden mutta vaikeasti tulkittavien ratkaisujen sijaan.

Monimutkaisia yhden rivin ilmaisuja vältetään, jos niiden jakaminen nimettyihin välivaiheisiin parantaa ymmärrettävyyttä.

3.2 Vastuiden erottaminen

Jokaisella moduulilla, funktiolla ja luokalla tulee olla selkeästi määritelty vastuu.

Eri vastuualueisiin kuuluvia toimintoja ei yhdistetä samaan moduuliin vain toteutuksen lyhentämiseksi.

Tietomallin, ajallisen logiikan ja käyttöliittymän vastuut pidetään erillään.

3.3 Riippuvuuksien hallinta

Moduulien väliset riippuvuudet pidetään mahdollisimman vähäisinä ja yksiselitteisinä.

Alemmat arkkitehtuurikerrokset eivät saa riippua niitä käyttävistä esityskerroksista.

Visualisointikirjastot eivät saa määritellä järjestelmän tietomallia.

Uusia ulkoisia riippuvuuksia ei lisätä ilman perustelua ja käyttäjän hyväksyntää.

4. Nimeämiskäytännöt

Koodissa käytetään englanninkielisiä nimiä.

Nimien tulee ilmaista niiden tarkoittama asia täsmällisesti.

Suosittavat nimeämiskäytännöt:

Kohde| Käytäntö| Esimerkki
Muuttujat| camelCase| "weekNumber"
Funktiot| camelCase| "calculateIsoWeek"
Luokat| PascalCase| "SignalTracker"
Vakiot| UPPER_SNAKE_CASE| "DEFAULT_TIME_ZONE"
Tiedostot| kebab-case| "iso-week.js"
CSS-luokat| kebab-case| "week-container"

Lyhenteitä vältetään, elleivät ne ole vakiintuneita teknisiä tai projektin hyväksyttyjä käsitteitä.

Samoja käsitteitä tarkoittavien nimien tulee pysyä yhdenmukaisina koko järjestelmässä.

5. JavaScript-standardit

5.1 Moduulirakenne

JavaScript kirjoitetaan ES Module -muodossa.

Moduulien väliset riippuvuudet ilmaistaan eksplisiittisillä "import"- ja "export"-määrityksillä.

Globaalin nimiavaruuden tarpeetonta käyttöä vältetään.

5.2 Funktiot

Funktioiden tulee suorittaa rajattu ja ymmärrettävä tehtävä.

Funktioiden syötteet, tulosteet ja mahdolliset sivuvaikutukset dokumentoidaan.

Piilotettuja riippuvuuksia ja tarpeettomia sivuvaikutuksia vältetään.

5.3 Virheenkäsittely

Virhetilanteet käsitellään tarkoituksenmukaisesti.

Virheitä ei saa hiljaisesti ohittaa, jos niiden ohittaminen voi johtaa virheelliseen tietoon tai järjestelmän epäjohdonmukaiseen tilaan.

Virhetilanteiden tulee olla riittävän selkeästi tunnistettavissa ja jäljitettävissä.

5.4 Datan käsittely

Tietojen validointi tehdään tarkoituksenmukaisessa käsittelyvaiheessa.

Ajallista tietoa käsitellään DA-001-päätöksen mukaisesti.

Tietorakenteita ei muuteta huomaamatta käyttöliittymän tarpeisiin.

6. HTML-standardit

HTML5-rakennetta käytetään semanttisesti oikein.

Elementtien tarkoituksen tulee vastata niiden käyttöä.

Sisältö, rakenne ja ulkoasu pidetään erillään.

HTML-dokumenttien tulee sisältää asianmukaiset dokumenttimääritykset, metatiedot ja kielimääritys.

7. CSS-standardit

CSS-tiedostot jaetaan vastuualueiden mukaisesti.

Yhteiset muuttujat määritellään keskitetysti.

Samoja tyylisääntöjä ei kopioida tarpeettomasti useisiin tiedostoihin.

Responsiivisuus toteutetaan ensisijaisesti joustavilla rakenteilla, jotka mukautuvat käytettävissä olevaan tilaan.

Ulkoasun tulee tukea sisällön ymmärrettävyyttä eri näyttökoissa.

8. Pseudokoodi ennen toteutusta

Merkittävää toiminnallisuutta ei toteuteta suoraan ilman dokumentoitua pseudokoodia.

Pseudokoodi laaditaan ennen varsinaista ohjelmointia.

Se sisältää vähintään:

- toiminnon tarkoituksen;
- syötteet ja niiden vaatimukset;
- tulosteet;
- käsittelyn vaiheet;
- riippuvuudet;
- poikkeus- ja virhetilanteet;
- arkkitehtuuriset rajaukset.

Pseudokoodi toimii toteutuksen suunnitelmana ja tarkistuspohjana.

9. Testattavuus

Toiminnot suunnitellaan siten, että niiden oikeellisuus voidaan tarkistaa erillään käyttöliittymästä.

Ajalliset laskennat, tietojen käsittely ja muut järjestelmän perustavanlaatuiset toiminnot tulee voida testata itsenäisesti.

Testien tulee kattaa myös keskeiset rajatapaukset.

Testauksen puuttumista ei saa peittää ilmoittamalla toteutusta valmiiksi ilman perusteltua tarkistusta.

10. Koodimuutosten hallinta

Koodimuutosten tulee olla rajattuja ja niiden tarkoituksen selkeästi määritelty.

Yhden tehtävän yhteydessä ei tehdä tarpeettomia muutoksia muihin moduuleihin.

Olemassa olevia toimintoja ei poisteta tai muuteta ilman tehtävän edellyttämää syytä.

Jokaisen muutoksen jälkeen tarkistetaan:

- koodin toimivuus;
- dokumentaation ajantasaisuus;
- moduulien väliset riippuvuudet;
- mahdolliset vaikutukset muihin toimintoihin.

11. Standardien noudattaminen

Näitä standardeja noudatetaan kaikessa TKAM.PROJECTIONin ohjelmointityössä.

Jos jokin vaatimus osoittautuu teknisesti mahdottomaksi tai tarkoituksenmukaisuudeltaan kyseenalaiseksi, asia tuodaan käsiteltäväksi ennen standardista poikkeamista.

Tekoälyavustaja ei saa itsenäisesti muuttaa näitä standardeja tai tulkita niiden poikkeuksia hyväksytyiksi arkkitehtuurimuutoksiksi.