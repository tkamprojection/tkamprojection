TKAM.PROJECTION — Moduulirakenne

1. Tarkoitus

Tämä dokumentti määrittelee TKAM.PROJECTIONin alustavan ohjelmistomoduulien rakenteen ja niiden väliset vastuurajat.

Moduulirakenne perustuu ajatukseen, että järjestelmän ajallinen logiikka, tietomallit, toiminnallinen käsittely ja tiedon esittäminen ovat toisistaan erotettavia kokonaisuuksia.

Tavoitteena on mahdollistaa järjestelmän kehittäminen vaiheittain ilman, että yksittäinen moduuli muodostuu riippuvaiseksi koko sovelluksen toteutustavasta.

Tämä dokumentti kuvaa tavoiteltua rakennetta. Se ei ole luettelo jo toteutetuista ominaisuuksista.

2. Arkkitehtuurin pääperiaate

Järjestelmä jaetaan neljään päävastuualueeseen:

1. CORE — järjestelmän perustava logiikka.
2. DATA — tiedon rakenteet ja esimerkkiaineisto.
3. SIGNALS — signaalien tunnistaminen, lukitseminen ja seuranta.
4. PRESENTATION — tiedon esittäminen eri näkymissä.

Näiden lisäksi käyttöliittymän visuaalinen toteutus sijaitsee styles-kansiossa.

Pääperiaate on, että tiedon merkitys ja käsittely eivät määräydy sen perusteella, missä näkymässä tieto esitetään.

Esimerkiksi sama ajallinen tieto voi esiintyä viikkonäkymässä, päiväkohtaisessa näkymässä, graafisessa esityksessä tai myöhemmin rakennettavassa tilastollisessa näkymässä.

3. Hakemistorakenne

Selainkäyttöliittymän moduulirakenne (`web-app/`):

web-app/scripts/
│
├── main.js
│
├── core/
│   ├── dates.js
│   ├── iso-week.js
│   └── state.js
│
├── data/
│   ├── calendar-period.js
│   ├── mercury-ephemeris.js
│   ├── mercury-phase-model.js
│   ├── mercury-calendar-projection.js
│   ├── moon-data-test.js
│   └── moon-phase-model.js
│
├── signals/
│   ├── signal-model.js
│   ├── signal-lock.js
│   └── signal-tracking.js
│
└── presentation/
    ├── week-view.js
    ├── day-view.js
    ├── signal-view.js
    ├── projection-view.js
    └── moon-phase-view.js

4. Moduulien vastuut

4.1 main.js

Tarkoitus:
Sovelluksen käynnistys ja päämoduulien yhdistäminen.

Vastuut:

- sovelluksen alustaminen;
- tarvittavien moduulien käyttöönotto;
- sovelluksen käynnistysjärjestyksen hallinta;
- alustavan sovellustilan muodostaminen;
- esityskerrokseen siirtymisen koordinointi.

Rajaukset:

- ei sisällä varsinaista päivämäärälaskentaa;
- ei määrittele tietomalleja;
- ei sisällä näkymien yksityiskohtaista toteutusta.

4.2 core/

Tarkoitus:
Sisältää järjestelmän perustavan toiminnallisen logiikan.

dates.js

Vastuut:

- päivämäärien käsittely;
- päivämäärien validointi;
- ISO 8601 -yhteensopivien päivämääräarvojen käsittely;
- ajallisten arvojen muuntaminen tarvittavien sisäisten toimintojen välillä.

iso-week.js

Vastuut:

- ISO-viikkonumeron laskenta;
- ISO-viikkovuoden määrittäminen;
- viikon alku- ja loppupäivän määrittäminen;
- viikkojen välisen ajallisen jatkuvuuden käsittely.

ISO-viikkologiikan tulee noudattaa päätöstä DA-001.

state.js

Vastuut:

- sovelluksen tilan hallinnan perusrakenne;
- tilan lukemisen ja päivittämisen toimintaperiaatteet;
- sovelluksen eri osien yhteisen tilan koordinointi.

Rajaukset:

- ei omista tietomallien määritelmiä;
- ei sisällä näkymien esityskoodia;
- ei korvaa myöhemmin mahdollisesti tarvittavaa pysyvää tallennusratkaisua.

4.3 data/

Tarkoitus:
Määrittelee järjestelmässä käsiteltävän tiedon rakenteet ja kehitysvaiheen testiaineiston.

schema.js

Vastuut:

- tietorakenteiden määrittely;
- kenttien merkitysten ja tietotyyppien kuvaaminen;
- tietorakenteiden validointiperiaatteiden määrittely;
- eri tietokokonaisuuksien välisten suhteiden kuvaaminen.

Tietomallien tulee olla riippumattomia yksittäisistä käyttöliittymänäkymistä.

sample-data.js

Vastuut:

- kehityksessä käytettävän esimerkkiaineiston tarjoaminen;
- näkymien ja toiminnallisuuksien testaamiseen tarvittavan aineiston muodostaminen.

Rajaukset:

- esimerkkiaineisto ei ole järjestelmän pysyvä tietovarasto;
- testiaineisto ei saa määrittää tietomallien rakennetta yksinään.

4.4 signals/

Tarkoitus:
Sisältää signaalien tunnistamiseen, lukitsemiseen ja ajalliseen seurantaan liittyvän toiminnallisen logiikan.

Signaali on järjestelmässä tunnistettu huomion kohde. Sen lukitseminen tarkoittaa päätöstä seurata ja priorisoida sitä. Seuranta tarkoittaa tämän päätöksen jatkuvaa ajallista suhdetta.

Nämä ovat kolme erotettavaa asiaa.

signal-model.js

Vastuut:

- signaalin käsitteellisen tietomallin määrittely;
- signaalin tunnistamiseen liittyvien tietojen käsittely;
- signaalin ominaisuuksien ja suhteiden määrittely.

signal-lock.js

Vastuut:

- signaalin lukitsemistapahtuman käsittely;
- lukitsemisen ajankohdan tallentamiseen tarvittava logiikka;
- lukitsemiseen liittyvien tilojen ja ehtojen hallinta.

signal-tracking.js

Vastuut:

- lukittujen signaalien ajallisen jatkuvuuden käsittely;
- signaalin seurannan tilan määrittely;
- eri viikkojen välisten seurantatietojen yhdistäminen.

Rajaus:
Signaalien toiminnallinen logiikka ei kuulu viikkonäkymän toteutukseen. Näkymä esittää signaalien tietoja, mutta ei määrittele niiden merkitystä.

4.5 presentation/

Tarkoitus:
Sisältää järjestelmän tietojen esittämisen eri näkymissä.

Esityskerros käyttää järjestelmän tietomalleja ja toiminnallisia moduuleja. Se ei omista niiden määrittelyä.

week-view.js

Vastuut:

- seitsemän päivän viikkonäkymän esittäminen;
- viikon kahdeksannen, signaaleille varatun esityspaikan käsittely;
- viikon ajallisen kokonaisuuden muodostaminen käyttöliittymään.

day-view.js

Vastuut:

- yksittäisen päivän tietojen esittäminen;
- päivän tietojen ryhmittely;
- päiväkohtaisen esitysrakenteen muodostaminen.

signal-view.js

Vastuut:

- signaalien esittäminen;
- signaalien lukitustilan ja seurannan tilan esittäminen;
- käyttäjän signaaleihin liittyvien toimintojen välittäminen varsinaiselle toiminnalliselle logiikalle.

projection-view.js

Vastuut:

- laajempien tietokokonaisuuksien esittäminen;
- ajallisten suhteiden ja tietoverkkojen visualisointi;
- vaihtoehtoisten esitystapojen mahdollistaminen.

moon-phase-view.js

Vastuut:

- Miriade-aineistosta johdetun Kuun valaistuskäyrän esittäminen;
- yksittäisen kuuden tunnin näytteen vaihenimen, valaistun osuuden ja vaihekulman näyttäminen;
- käyttäjän valitseman näytteen esittäminen debug-näkymässä.

Arkkitehtuurirajoitus:
Graafinen tai muu visualisointikirjasto ei saa määrittää järjestelmän tietomallia. Visualisointi on yksi tapa tarkastella tietoa, ei tiedon alkuperäinen rakenne.

5. Styles-kansion vastuu

Styles-kansio sisältää käyttöliittymän visuaaliseen esitykseen liittyvät tyylit.

web-app/styles/
├── reset.css
├── variables.css
├── layout.css
├── calendar.css
├── signal.css
├── moon-phase.css
└── responsive.css

Vastuut:

- reset.css: selaimen oletustyylien yhdenmukaistaminen;
- variables.css: yhteiset visuaaliset muuttujat;
- layout.css: sovelluksen yleinen asettelu;
- calendar.css: kalenteriin ja ajallisiin näkymiin liittyvät tyylit;
- signal.css: signaalien visuaalinen esittäminen;
- moon-phase.css: Kuun Miriade-vaiheen debug-näkymän esittäminen;
- responsive.css: eri näyttökokojen mukautukset.

CSS ei sisällä sovelluksen toiminnallista logiikkaa eikä määrittele tietomalleja.

6. Moduulien väliset riippuvuudet

Moduulien riippuvuuksien tulee muodostua hallitusti.

Keskeiset periaatteet:

1. Esityskerros voi käyttää core-, data- ja signals-moduuleja.
2. Signaalien toiminnallinen logiikka voi käyttää core- ja data-moduuleja.
3. Tietomallien määrittely ei saa riippua esityskerrosmoduuleista.
4. Ajallisen peruslogiikan tulee olla käytettävissä ilman käyttöliittymää.
5. Visualisointikirjastot eivät saa muodostua tietomallien edellytyksiksi.
6. main.js koordinoi kokonaisuutta, mutta ei kerää muiden moduulien vastuita itseensä.

Riippuvuuksia ei saa lisätä vain toteutuksen hetkellisen helppouden vuoksi.

7. Moduulien kehittäminen

Uutta moduulia suunniteltaessa määritellään ennen toteutusta:

- moduulin tarkoitus;
- vastuualue;
- ulkopuolelle rajatut tehtävät;
- riippuvuudet;
- syötteet ja tulosteet;
- suhde olemassa oleviin tietomalleihin;
- suhde muihin moduuleihin.

Uutta moduulia ei lisätä vain siksi, että tiedostorakenteessa on sille ennakoitu paikka.

Vastaavasti olemassa olevan moduulin vastuuta ei saa laajentaa huomaamatta.

Merkittävät vastuunmuutokset dokumentoidaan ja arvioidaan arkkitehtuurin näkökulmasta.

8. Toteutustilan erottaminen suunnitellusta rakenteesta

Tässä dokumentissa kuvattu rakenne on arkkitehtoninen lähtökohta.

Tiedoston olemassaolo ei tarkoita, että sen sisältämä toiminnallisuus olisi toteutettu.

Toteutuksen tilaa seurataan erikseen:

- SUUNNITELTU — moduulin tarkoitus ja vastuu on määritelty.
- TOTEUTUKSESSA — moduulin toiminnallisuutta rakennetaan.
- TOTEUTETTU — sovittu toiminnallisuus on toteutettu.
- TESTATTU — sovitut testit on suoritettu hyväksytysti.

Toteutustilaa ei saa päätellä pelkästä tiedoston olemassaolosta.

9. Ylläpito

Tätä dokumenttia päivitetään aina, kun moduulien vastuut, riippuvuudet tai arkkitehtoniset rajat muuttuvat.

Dokumentin tulee vastata hyväksyttyä arkkitehtuuria ja todellista toteutustilannetta.

Mahdolliset rakenteelliset muutokset hyväksytetään käyttäjällä ennen toteutusta.

## Mercury data path (implemented)

mercury-ephemeris.js fetches and validates the Miriade response. It retains response metadata and the untouched source row on each sample, alongside normalized numeric fields. mercury-phase-model.js derives phase intervals and stations from longitude. mercury-calendar-projection.js maps those events to calendar dates and computes weekly summaries for every numeric Miriade field. The presentation modules render per-week longitude samples, phase state, events, and the metric summary table. Mercury JSON export includes metadata, normalized fields, and original source rows.

## Moon data path (implemented)

moon-data-test.js fetches and validates the Moon Miriade response. It retains each source row and normalizes longitude and the returned phase angle. moon-phase-model.js derives illuminated fraction from the phase angle and infers waxing or waning from adjacent samples. moon-calendar-projection.js selects the source record nearest 12:00 UTC for each calendar date; day-view.js renders its derived phase and illumination in that date cell. moon-phase-view.js plots the six-hour samples inside the collapsed calendar diagnostics. Neither view interpolates exact phase event times.

## Calendar shell and secondary pages (implemented)

The calendar is the default route. A single seal button opens a native dialog linking to the Therapy and Crafts Portfolio drafts; hash routes, return links, and browser history provide movement in both directions. Miriade status and Moon debug content remain in a collapsed diagnostics section below the calendar. Therapy service descriptions use native disclosure panels; the portfolio filters its CSS-crafted gallery by material. Original SVG illustrations live under `web-app/assets/`.

Mercury weekly projection data remains available for each week. SIGNAL foregrounds a longitude chart only when the derived phase model finds an overlapping retrograde/shadow interval or station point; ordinary weeks show a quiet placeholder.
