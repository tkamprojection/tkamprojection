# TKAM.PROJECTION — sivuston dokumentaatio

**Ensimmäinen luonnos**
**Tila:** nykytilan kuvaus ja tulevien toteutusten ehdotuksia. Tämän luvun ehdotukset eivät ole hyväksyttyjä arkkitehtuuripäätöksiä.

## 1. Tarkoitus ja rajaus

TKAM.PROJECTION on selainpohjainen prototyyppi, jonka käyttöliittymän lähtökohtana on usean viikon kalenteri. Koodin perusteella järjestelmässä kokeillaan ajallisen kalenterin rinnalla ulkoista planeetta- ja kuudataa. Laajempi tavoite on käsitellä tietoa ajassa ja esittää sitä eri projektioina.

Tämä dokumentti kuvaa ensin tämänhetkistä toteutusta. Sen jälkeen se esittää mahdollisia jatkototeutuksia. Dokumentissa erotetaan havaittu koodi tulevaisuuden suunnitelmista: arkkitehtuuridokumenteissa kuvattu tavoite ei yksin tarkoita, että ominaisuus olisi jo toteutettu.

## 2. Nykyinen toteutus koodin perusteella

### 2.1 Käynnistys ja sivun rakenne

`web-app/index.html` määrittelee suomenkielisen HTML-sivun, sovelluksen otsakkeen ja kalenterin juurisäiliön. Se lataa CSS-tyylit `web-app/styles/`-kansiosta ja käynnistää JavaScript-moduulin `web-app/scripts/main.js`.

`main.js` muodostaa ensin kalenterin, minkä jälkeen Merkuriuksen ja Kuun haut etenevät toisistaan riippumatta. Kummankin valmistuminen piirtää kalenterin uudelleen yhteisestä tilasta, joten toisen haun tulokset säilyvät.

### 2.2 Aika ja kalenteridata

`core/dates.js` käsittelee ISO-muotoisia päivämääriä ja niiden muunnoksia. `core/iso-week.js` laskee ISO 8601 -viikkotiedot, kuten viikkovuoden, viikkonumeron ja viikon alku- ja loppupäivän.

`data/calendar-period.js` muodostaa annetusta päivärajauksesta viikkoentiteetit. Se validoi päivärajat ja tapahtumat, kokoaa kuhunkin viikkoon kuuluvat päivät ja tarkistaa, ettei päivä jää välistä tai tule mukaan kahdesti. Osittaiset alku- ja loppuviikot säilyttävät saman viikkorakenteen kuin täydet viikot.

Nykyinen käynnistys käyttää ajanjaksoa 29.11.2026–23.3.2027. Merkuriuksen station- ja vaiheiden alku-/loppumerkinnät johdetaan ladatusta ephemeridistä erillisessä projektiomoduulissa; kalenterin muodostaja huolehtii edelleen päivien ja viikkojen rakenteesta.

### 2.3 Esityskerros

`presentation/calendar-view.js` kokoaa viikot kalenteriksi. `week-view.js` kokoaa viikkoruudukon ja `day-view.js` piirtää päiväsolun. `signal-view.js` nostaa Merkuriuksen vaihe- tai station-tapahtuman esiin vain sen sisältävällä viikolla; `projection-view.js` näyttää viikkokoosteen.

Esityskerros tarkistaa syötteiden rakenteita ennen renderöintiä. Kalenteri rakennetaan ensin väliaikaiseen DOM-kääreeseen ja liitetään näkyvään säiliöön vasta, kun kaikkien viikkojen renderöinti onnistuu. Dynaamisen tekstin asettamiseen käytetään tekstisolmuja ja `textContent`-ominaisuutta.

SIGNAL näyttää tapahtumaviikoilla pituusastenäytteet SVG-kaaviona ja muilla viikoilla rauhallisen ilmoituksen. WEEKLY PROJECTION näyttää vaiheen ja avattavan yhteenvedon Miriade-mittareista. Päiväkorteissa näytetään Kuun edustava näyte sekä päiväkohtaiset Merkurius-tapahtumat.

### 2.4 Merkuriuksen ephemerididata ja vaiheanalyysi

`data/mercury-ephemeris.js` muodostaa selaimesta IMCCE Miriade -rajapintakyselyn. Moduuli pyytää kuuden tunnin välein näytteistetyn 1 460 tietueen aineiston ajalta 29.11.2026–28.11.2027. Se tarkistaa vastauksen metatietoja, tietueiden määrää ja järjestystä, aikaleimoja sekä koordinaattien muotoa. Pituus- ja leveysasteet muunnetaan DMS-esityksestä desimaaliluvuiksi; pituusaste normalisoidaan välille 0–360 astetta. Etäisyys, magnitudi, vaihekulma, elongaatio, molemmat kulmanopeudet ja radiaalinopeus normalisoidaan numeroiksi. Jokainen alkuperäinen Miriade-rivi ja vastausmetatiedot säilytetään JSON-vientiä varten. Aikaleimat normalisoidaan UTC-muotoon. Välimuisti alustetaan validoinnin jälkeen, ja getterit palauttavat syväkopiot.

`data/mercury-phase-model.js` ottaa vastaan validoidut Merkuriuksen pituusastetietueet. Se muodostaa kulmanopeuksien aikasarjan, tunnistaa ja interpoloi station-pisteitä sekä rakentaa jatkuvan vaiheaikajanan, johon kuuluvat muun muassa retrogradiset ja varjojaksoihin liittyvät vaiheet. Malli ei tee verkkopyyntöjä; se käsittelee sille annetun aineiston.

main.js suorittaa latauksen ja analyysin käynnistyksen yhteydessä, näyttää tietuemäärän ja analyysin tilan sekä tarjoaa koko normalisoidun datasetin JSON-latauksen. Viikkoprojektio laskee mittareista ensimmäisen, viimeisen, muutoksen, minimin, maksimin ja keskiarvon. Virheistä kirjoitetaan myös selaimen konsoliin.

### 2.5 Kuun ephemerididata

`data/moon-data-test.js` hakee Miriadesta Kuun kuuden tunnin välein näytteistetyn 1 460 tietueen aineiston samalle 29.11.2026–28.11.2027 kattavuudelle. Moduuli validoi metatiedot, tietuemäärän, aikaleimat, pituusasteet ja Miriaden 0–180 asteen vaihekulman. Pituusaste ja vaihekulma normalisoidaan numeroiksi, ja alkuperäiset rivit säilytetään JSON-vientiä varten.

`data/moon-phase-model.js` muuntaa Miriaden vaihekulman valaistuksi osuudeksi ja päättelee kasvavan/vähenevän suunnan viereisistä näytteistä. `data/moon-calendar-projection.js` valitsee päivälle lähimmän näytteen kello 12.00 UTC. `presentation/day-view.js` näyttää näytteen päiväsolussa. `presentation/moon-phase-view.js` näyttää koko datasetin käyrän ja valitsimen kalenterin suljetussa debug-paneelissa. Tarkkoja päävaiheiden tapahtuma-aikoja ei interpoloida.

Kalenteri on oletusnäkymä. Yksi pyöreä sinetti avaa dialogin, josta siirrytään fiktiiviseen terapiapalveluluonnokseen tai käsityöportfolioon; molemmilta sivuilta palataan kalenteriin ja selaimen historia toimii. Debug-tiedot sijaitsevat kalenterin alapuolella suljetussa `<details>`-paneelissa.

### 2.6 Rajat ja keskeneräiset osat

- Miriade-kyselyt tehdään suoraan selaimesta. Toiminta riippuu verkkoyhteydestä ja palvelimen selaimelle sallimasta CORS-yhteydestä.
- Ephemerididatan välimuistit ovat vain muistissa; pysyvää tallennusta ei ole.
- `core/state.js`, `data/schema.js` ja kolme `signals/`-moduulia ovat tyhjiä.
- Kalenterin aikarajat eivät tule käyttäjän asetuksista tai tietovarastosta.
- Projektionäkymä näyttää tässä vaiheessa koosteita; raakadataa voi tarkastella JSON-viennissä.
- Yleiskuvaus ja moduulirakenne dokumentoivat tavoiteltua arkkitehtuuria; niitä tulee lukea yhdessä lähdekoodin kanssa, sillä kaikki kuvatut vastuut eivät ole vielä toteutettuja.

## 3. Arkkitehtuurinen tulkinta

Koodissa näkyy kolme käytännössä toteutettua vastuualuetta:

1. **Ajallinen peruslogiikka:** päivämäärät ja ISO-viikot `web-app/scripts/core/`-kansiossa.
2. **Data ja analyysi:** kalenterirakenne, ulkoisen ephemerididatan haku, Merkuriuksen vaiheiden laskenta ja Miriaden Kuun vaihekulmasta johdettu valaistusosuus `web-app/scripts/data/`-kansiossa.
3. **Esitys ja käynnistys:** DOM-näkymät `web-app/scripts/presentation/`-kansiossa ja niiden orkestrointi `web-app/scripts/main.js`-tiedostossa.

Tavoitedokumentaatio lisää näiden rinnalle CORE-, DATA-, SIGNALS- ja PRESENTATION-jaon sekä yleisen tietomallin. Signaalien malli, tila ja lukitus/seuranta eivät kuitenkaan vielä toteudu koodissa. Nykyiset Merkurius- ja Kuumoduulit ovat ephemerididatan kokeiluja, eivät vielä yleinen astronomisten tai astrologisten tietojen järjestelmä.

## 4. Tulevat toteutukset — ehdotuksia

Tämän luvun ideat ovat suunnitteluehdotuksia. Ne eivät muuta hyväksyttyjä arkkitehtuuripäätöksiä tai nykyisen koodin kuvausta.

### 4.1 Tähtitieteellisen perustan ja tulkinnan erottaminen

Mahdollisessa jatkokehityksessä kannattaa erottaa toisistaan:

- **havaittu tai laskettu taivastieto**, kuten ephemeridit, koordinaatit ja ajankohdat;
- **tulkintajärjestelmä**, kuten astrologinen koulukunta tai tarot-perinne;
- **tulkinta ja käyttäjän muistiinpano**, joka syntyy, kun käyttäjä tarkastelee tietoa valitun järjestelmän kautta.

Näin mitattu tai laskettu sijainti ei sekoitu symboliseen merkitykseen. Jokaisella tulkintanäkymällä voisi olla nimetty perinne, lähdeviite, käytetty sääntöversio ja mahdolliset laskennan oletukset. Käyttäjä voisi nähdä, onko näkymässä laskettu astronominen arvo, perinteeseen perustuva vastaavuus vai käyttäjän oma tulkinta.

### 4.2 Astrologisten perinteiden ajallinen kartta: kaldealaisesta järjestyksestä moderniin tarotiin

Tuleva sisältö voisi esitellä astrologisia ja symbolisia järjestelmiä historiallisina kerrostumina, joita voidaan tarkastella ajallisesti. “Kaldealainen järjestys” viittaa seitsemän klassisen taivaankappaleen järjestykseen hitaimmasta nopeimpaan: Saturnus, Jupiter, Mars, Aurinko, Venus, Merkurius ja Kuu. Järjestyksen historiallinen nimitys ja sen tarkka alkuperä vaativat lähdekriittistä käsittelyä; nimitys ei yksin todista yksinkertaista, katkeamatonta alkuperäketjua muinaisesta Babyloniasta myöhempiin järjestelmiin.

Yhtenä rajattuna ensimmäisenä aiheena voisi tutkia planeettapäivien ja planeettatuntien sääntöjä. Tällainen toteutus tarvitsisi täsmällisesti dokumentoidut laskentasäännöt sekä päivän ja yön tuntien laskemiseen tarvittavat päivämäärä-, sijainti- ja aikavyöhyketiedot. Lähdeperinne ja paikalliset laskentakonventiot olisi tallennettava tuloksen yhteyteen.

Astrologian jatkopolku voisi käsitellä myöhempiä perinteitä erillisinä malleina: esimerkiksi hellenistisiä, keskiaikaisia ja varhaismodernin ajan astrologisia tekstejä. Mahdollisia toimintoja voisivat olla käyttäjän valitsemien sääntöjen mukaiset planeetta- ja tapahtumanäkymät sekä niiden suhteiden tarkastelu kalenterissa. Tällaisia tulkintoja ei pidä esittää nykyisen ephemeridikoodin tuottamina tosiasioina.

Tarot voidaan tuoda mukaan omana kortti- ja tulkintaperinteenään. Historiallisen varovaisuuden vuoksi käyttöliittymän olisi hyvä kertoa, että tarot tunnetaan ensin 1400-luvun Italian pelikorttiperinteestä; ennustamiseen ja okkulttiseen tulkintaan liittyvät käyttötavat vahvistuivat myöhemmin, erityisesti 1700- ja 1800-luvuilla. Myöhemmissä esoteerisissa järjestelmissä tarot-kortteihin liitettiin astrologisia ja muita vastaavuuksia. Siksi “kaldealaisesta järjestyksestä moderniin tarotiin” sopii vertailun tai vaikutushistorian teemaksi, mutta sitä ei tule kuvata yhtenä muuttumattomana järjestelmänä tai varmana suorana historiallisena jatkumona.

Mahdollinen tarot-projektio voisi sallia valitun pakan tai tulkintajärjestelmän, korttien ja symbolisten vastaavuuksien selaamisen ajallisen kalenterin rinnalla. Korttinosto tai käyttäjän tulkinta tallennettaisiin käyttäjän omana tapahtumana tai muistiinpanona, ei astronomisena havaintona. Eri tarot-pakat ja astrologiset vastaavuusjärjestelmät tulisi pitää tunnistettavina vaihtoehtoina eikä yhdistää niitä oletusarvoisesti yhdeksi yleispäteväksi merkitysjärjestelmäksi.

### 4.3 Ehdotettu etenemisjärjestys

1. Määrittele ephemeridiaineiston yleinen skeema ja lähde-/kyselymetatiedot.
2. Laajenna Kuun debug-mallia tarvittaessa tarkkojen päävaiheiden ajankohtien määritykseen ja dokumentoi interpolointimenetelmä.
4. Määrittele vasta sen jälkeen valittujen astrologisten perinteiden säännöt, aikavyöhykkeet, lähdeviitteet ja versiointi.
5. Lisää tarot-kortit ja niiden vastaavuudet erillisenä sisältö- ja tulkintamallina.
6. Säilytä aina ero laskettujen taivastietojen, perinteisten sääntöjen ja käyttäjän oman tulkinnan välillä.

## 5. Lähteitä tulevan sisältöluvun taustaksi

- [The Planets in Ancient Egypt — Oxford Research Encyclopedia of Egyptology](https://academic.oup.com/edited-volume/62111/chapter/549100951): planeettojen järjestys ja kaldealaisen järjestyksen historiallinen nimitys; lähde huomauttaa alkuperän epävarmuudesta.
- [Before Fortune-Telling: The History and Structure of Tarot Cards — The Metropolitan Museum of Art](https://www.metmuseum.org/perspectives/tarot-2): tarot-korttien varhainen pelikorttihistoria ja myöhempi okkulttinen/ennustuksellinen käyttö.
- [A history of tarot cards — Victoria and Albert Museum](https://www.vam.ac.uk/articles/tarot-cards): tarot'n eurooppalainen historia ja myöhempi esoteerinen käyttö.

## 6. Dokumentaation ylläpito

Tämä on ensimmäinen luonnos. Kun koodia muutetaan, tämän tekstin nykytilakuvaus tarkistetaan vastaamaan toteutusta. Kun tulevaisuuden ehdotus hyväksytään ja toteutetaan, se siirretään ehdotusasemasta hyväksyttyyn päätökseen vasta käyttäjän vahvistuksen ja asiaan liittyvän arkkitehtuuridokumentoinnin jälkeen.
