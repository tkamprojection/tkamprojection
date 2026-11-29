TKAM.PROJECTION — Tietomallien yleiskuvaus

1. Tarkoitus

Tämä dokumentti määrittelee TKAM.PROJECTIONin tietomallien käsitteellisen perustan.

Tietomallien tehtävänä on kuvata, millaisia tietokokonaisuuksia järjestelmässä käsitellään, mitä ne tarkoittavat ja miten ne liittyvät toisiinsa.

Tietomalli ei ole käyttöliittymän rakenne eikä yksittäisen näkymän tietovarasto.

Järjestelmän tietojen tulee säilyttää merkityksensä riippumatta siitä, tarkastellaanko niitä kalenterin, aikajanan, verkoston, graafin, tilaston tai muun projektion kautta.

Tämä dokumentti kuvaa käsitteellistä rakennetta. Se ei vielä määrittele kaikkia teknisiä kenttiä, tietotyyppejä tai tallennusratkaisuja.

2. Tietomallin perusperiaate

TKAM.PROJECTIONin tietorakenne perustuu neljään toisiinsa liittyvään ulottuvuuteen:

- TIME — ajallinen identiteetti ja sijoittuminen.
- DATA — järjestelmässä käsiteltävä tieto.
- RELATIONS — tietojen väliset suhteet.
- PROJECTIONS — tietojen tarkastelutavat ja esitysmuodot.

Näitä ei käsitellä toisistaan irrallisina tietovarastoina.

TIME tarjoaa tiedolle ajallisen kontekstin silloin, kun tieto liittyy aikaan.

DATA sisältää varsinaisen käsiteltävän sisällön.

RELATIONS kuvaa tietokokonaisuuksien välisiä yhteyksiä.

PROJECTIONS muodostaa tietojen perusteella erilaisia näkymiä ja tulkittavia kokonaisuuksia.

3. Ajallinen tieto — TIME

Aika on järjestelmän ensisijainen järjestävä ulottuvuus.

Ajallisen tiedon käsittelyssä noudatetaan hyväksyttyä päätöstä DA-001.

Ajallisen tiedon tulee olla erotettavissa sen esitystavasta.

Järjestelmän tulee pystyä käsittelemään vähintään seuraavia ajallisia käsitteitä:

3.1 Date

Kalenteripäivä.

Esitetään sisäisesti ISO 8601 -muodossa YYYY-MM-DD.

3.2 Time

Vuorokaudenaika.

Ajankohdan tulkinnassa huomioidaan tarvittaessa aikavyöhyke ja UTC-poikkeama.

3.3 DateTime

Yksiselitteinen päivämäärän ja kellonajan yhdistelmä.

Ajallisen merkityksen säilyttäminen edellyttää aikavyöhykkeen tai UTC-poikkeaman asianmukaista käsittelyä.

3.4 TimeZone

Ajalliseen tulkintaan liittyvä aikavyöhyke.

Järjestelmä käyttää IANA-aikavyöhyketunnisteita, esimerkiksi Europe/Helsinki.

3.5 ISO Week

ISO 8601 -standardin mukainen viikko.

Viikolla on oma viikkovuotensa ja viikkonumeronsa. Viikkovuosi ei välttämättä vastaa kalenterivuotta.

3.6 Temporal Interval

Ajallinen väli.

Kuvaa kahden ajallisen rajan välistä kokonaisuutta.

Ajallinen väli voi olla esimerkiksi tapahtuman kesto, seurannan ajanjakso tai muu aikaan sidottu kokonaisuus.

4. Tietokokonaisuudet — DATA

Järjestelmässä käsiteltävät tiedot jaetaan käsitteellisiin kokonaisuuksiin.

4.1 Item

Yleinen tietokohde.

Item on järjestelmän yleinen käsite tiedolle, joka voidaan yksilöidä ja johon voidaan liittää ominaisuuksia tai suhteita.

Kaiken tiedon ei tarvitse olla samaa tyyppiä, mutta tietokohteiden tulee olla käsiteltävissä yhdenmukaisin perusperiaattein silloin, kun se on tarkoituksenmukaista.

4.2 Event

Ajallisesti sijoittuva tapahtuma.

Tapahtumalla on vähintään ajallinen merkitys ja tunnistettava sisältö.

Tapahtuma voi olla hetkellinen tai kestoltaan rajattu.

4.3 Signal

Huomion kohteeksi tunnistettu ilmiö, asia, tapahtuma tai muu tietokokonaisuus.

Signaali ei ole sama asia kuin tapahtuma. Se voi liittyä tapahtumaan, mutta se voi myös olla laajempi, jatkuva tai käsitteellinen ilmiö.

Signaalin tunnistaminen ei vielä tarkoita sen lukitsemista.

4.4 Lock

Tapahtuma, jossa käyttäjä päättää ottaa signaalin aktiivisen seurannan ja priorisoinnin kohteeksi.

Lukitus on ajallisesti yksilöitävä päätös.

Lukitus ei muuta signaalin alkuperäistä identiteettiä.

4.5 Tracking

Lukitsemisen jälkeen muodostuva ajallinen seurantakokonaisuus.

Tracking kuvaa signaalin jatkuvaa suhdetta aikaan ja järjestelmän eri tarkastelujaksoihin.

Seuranta voi jatkua useiden viikkojen ajan.

4.6 Source

Tiedon alkuperää kuvaava kokonaisuus.

Source voi viitata esimerkiksi käyttäjän syöttämään tietoon, ulkoiseen lähteeseen tai järjestelmän tuottamaan tietoon.

Tiedon alkuperä tulee voida erottaa tiedon sisällöstä.

4.7 Resource

Resurssi kuvaa käytettävissä olevaa tai rajoitettua mahdollisuutta, kapasiteettia tai toimintaympäristön osaa.

Resurssi voi liittyä aikaan, paikkaan, tapahtumaan tai muuhun tietokohteeseen.

Resurssien tarkempi käsitteistö ja tietomallit määritellään myöhemmässä kehitysvaiheessa.

5. Suhteet — RELATIONS

Tietokohteiden väliset suhteet ovat itsenäinen osa järjestelmän tietorakennetta.

Suhdetta ei pidä käsitellä pelkkänä käyttöliittymän visuaalisena viivana.

Suhteella tulee olla tunnistettava merkitys.

Suhteet voivat kuvata esimerkiksi:

- ajallista yhteyttä;
- syy- tai seuraussuhdetta;
- kuulumista kokonaisuuteen;
- lähde- tai alkuperäsuhdetta;
- käsitteellistä yhteyttä;
- seurantaan liittyvää yhteyttä;
- resurssin ja toiminnan välistä suhdetta.

Suhteen tarkka tyyppi, suunta ja mahdolliset ominaisuudet määritellään myöhemmässä tietomallisuunnittelussa.

Graafinen esitystapa ei itsessään määrittele suhteen semantiikkaa.

6. Projektiot — PROJECTIONS

Projektio on tietojen esitystapa tai tarkastelukulma.

Sama tietokokonaisuus voi osallistua useaan projektioon.

Esimerkkejä:

- viikkonäkymä;
- päiväkohtainen näkymä;
- signaalinäkymä;
- aikajana;
- graafinen verkosto;
- tilastollinen näkymä;
- resurssinäkymä.

Projektio ei omista esittämänsä tiedon alkuperäistä rakennetta.

Projektio saa muodostaa esitystä varten johdettuja tietoja, mutta johdetut tiedot eivät saa huomaamatta korvata alkuperäistä tietoa.

Tämä erottelu mahdollistaa uusien näkymien rakentamisen muuttamatta olemassa olevien tietokohteiden merkitystä.

7. Identiteetti ja jatkuvuus

Järjestelmässä tietokohteen identiteetti tulee erottaa sen ominaisuuksista, tilasta ja esitystavasta.

Tietokohteen muuttuminen ei lähtökohtaisesti tarkoita uuden tietokohteen syntymistä.

Esimerkiksi:

- signaalin seurannan tila voi muuttua;
- signaali voi näkyä useissa viikkonäkymissä;
- tietokohteen esitystapa voi vaihtua;
- tietokohteeseen voi liittyä uusia suhteita.

Näiden muutosten ei tule automaattisesti hävittää tietokohteen alkuperäistä identiteettiä.

Pysyvät tunnisteet ja tietojen elinkaaren tarkemmat säännöt määritellään teknisessä tietomallissa.

8. Ajallisen tapahtuman ja tilan erottaminen

Järjestelmän tulee erottaa toisistaan tapahtuma ja tila.

Tapahtuma kuvaa jotakin tapahtunutta tai tiettynä ajankohtana tapahtuvaa.

Tila kuvaa tietokohteen ominaisuutta tai tilannetta tietyllä hetkellä tai ajanjaksolla.

Esimerkiksi signaalin lukitseminen on tapahtuma. Lukitun signaalin aktiivinen seuranta on tila tai ajallisesti jatkuva prosessi.

Tämä erottelu on tärkeä, jotta järjestelmä voi myöhemmin rekonstruoida tietokohteen kehitystä ja säilyttää päätösten historian.

9. Tietomallien ja teknisen toteutuksen suhde

Käsitteellistä tietomallia ei saa sitoa ennenaikaisesti yksittäiseen ohjelmointikirjastoon, visualisointitekniikkaan tai tallennusjärjestelmään.

Ensimmäisessä kehitysvaiheessa tietorakenteet voidaan toteuttaa JavaScript-objekteina.

Myöhemmässä kehityksessä niitä voidaan siirtää esimerkiksi JSON-pohjaiseen tiedostotallennukseen tai tietokantaan ilman, että käsitteellinen merkitys muuttuu.

Teknisen toteutuksen tulee seurata hyväksyttyä tietomallia, ei määritellä sitä sattumanvaraisesti.

10. Avoimet tietomallikysymykset

Seuraavat asiat jätetään tässä vaiheessa avoimiksi:

- tietokohteiden tarkat tunnistejärjestelmät;
- kaikkien tietotyyppien yksityiskohtaiset kentät;
- suhdeluokittelun täydellinen rakenne;
- signaalien semanttisen koodin tarkempi malli;
- resurssien yksityiskohtaiset luokat;
- ulkoisten tietolähteiden integrointi;
- pysyvän tallennuksen tekninen ratkaisu;
- tietojen versiointi ja historiatietojen säilytys.

Näitä ei ratkaista ilman erillistä suunnittelua ja hyväksyntää.

11. Ylläpito ja hyväksyntä

Tämä dokumentti toimii tietomallien käsitteellisenä lähtökohtana.

Tarkemmat tekniset tietorakenteet dokumentoidaan erikseen ja niiden tulee olla yhdenmukaisia tämän dokumentin kanssa.

Käsitteellisiä muutoksia ei tehdä huomaamatta teknisen toteutuksen yhteydessä.

Merkittävät muutokset tuodaan käyttäjän hyväksyttäviksi ennen niiden toteuttamista.