TKAM.PROJECTION — Teknisten päätösten arkisto

1. Tarkoitus

Tämä dokumentti sisältää TKAM.PROJECTIONin hyväksytyt arkkitehtuuriset ja tekniset päätökset.

Päätösten tarkoituksena on säilyttää järjestelmän kehityksen jatkuvuus ja varmistaa, että myöhemmät toteutusratkaisut noudattavat yhdessä sovittuja periaatteita.

Jokainen päätös yksilöidään tunnuksella DA (Design Archive).

Päätöksen tilat:

- EHDOTUS: päätöstä ei ole vielä hyväksytty.
- HYVÄKSYTTY: päätös on vahvistettu ja ohjaa kehitystä.
- KORVATTU: päätös on korvattu myöhemmällä hyväksytyllä päätöksellä.

---

DA-001 — ISO 8601 ajallisen tiedon standardina

Luokka: Arkkitehtuuriperiaate
Tila: HYVÄKSYTTY
Päätöksen kohde: Ajallisen tiedon esittäminen, tallentaminen ja käsittely
Soveltamisala: Koko TKAM.PROJECTION-järjestelmä

1. Päätös

TKAM.PROJECTION käyttää ISO 8601 -standardia ajallisen tiedon käsittelyn perustana.

Ajallisen tiedon sisäinen esitystapa ja käsittely pidetään erillään käyttöliittymän kielestä, paikallisesta esitysmuodosta ja muista visualisointiratkaisuista.

2. Päivämäärät

Päivämäärät tallennetaan ja käsitellään muodossa:

"YYYY-MM-DD"

Sisäisen päivämäärätiedon tulee olla yksiselitteistä ja riippumatonta käyttöliittymän paikallisesta päivämäärämuotoilusta.

3. Viikkonumerointi

Viikkonumerointi noudattaa ISO 8601 -standardia.

- Viikko alkaa maanantaina.
- Viikon viimeinen päivä on sunnuntai.
- Viikko 1 on viikko, johon sisältyy uuden vuoden ensimmäinen torstai eli vähintään neljä päivää uudesta vuodesta.
- Viikkovuosi voi poiketa kalenterivuodesta.

Viikkovuosi ja kalenterivuosi käsitellään erillisinä käsitteinä.

4. Kellonajat ja aikaleimat

Kellonaikojen ja aikaleimojen käsittelyssä käytetään ISO 8601 -yhteensopivia esitystapoja.

Aikaleimojen yhteydessä aikavyöhykkeen tai UTC-offsetin tulee olla yksiselitteisesti määriteltävissä.

IANA Time Zone Database -tunnisteita, kuten "Europe/Helsinki", käytetään täydentämään aikavyöhykkeiden käsittelyä.

5. Ensimmäisen toteutusvaiheen rajaus

Ensimmäisessä toteutusvaiheessa käytetään:

- gregoriaanista kalenteria;
- ISO 8601 -päivämääriä;
- ISO 8601 -viikkonumerointia;
- maanantaista sunnuntaihin ulottuvaa viikkorakennetta;
- suomenkielistä oletuskäyttöliittymää;
- aikavyöhykettä "Europe/Helsinki".

Arkkitehtuurin tulee kuitenkin mahdollistaa muiden kalenterijärjestelmien tarkastelu myöhemmissä kehitysvaiheissa ilman, että ISO 8601:n nykyinen asema ajallisen tiedon sisäisenä standardina hämärtyy.

6. Perustelu

Yhtenäinen ajallinen standardi mahdollistaa tietojen luotettavan järjestämisen, vertailun ja käsittelyn eri näkymissä ja teknisissä ympäristöissä.

Ajallisen tiedon identiteetti ei saa muuttua sen mukaan, missä muodossa tai millä kielellä se esitetään.

---

DA-002 — Itseään dokumentoiva lähdekoodi

Luokka: Tekninen arkkitehtuuriperiaate
Tila: HYVÄKSYTTY
Päätöksen kohde: Lähdekoodin rakenne, dokumentointi ja kehityskäytännöt
Soveltamisala: Koko TKAM.PROJECTION-järjestelmän lähdekoodi ja tekninen dokumentaatio

1. Päätös

TKAM.PROJECTIONin lähdekoodi suunnitellaan ja kirjoitetaan itseään dokumentoivaksi.

Pelkkä selkeä nimeäminen tai lyhyet toimintaa kuvaavat kommentit eivät riitä.

Koodin tulee sisältää rakenteellisesti kattava dokumentaatio, joka selittää toimintojen tarkoituksen, vastuut, riippuvuudet, toimintaperiaatteet, rajoitukset ja keskeiset suunnitteluperustelut.

Dokumentoinnin tulee mahdollistaa koodin ymmärtäminen ilman, että sen alkuperäinen kirjoittaja on jatkuvasti käytettävissä.

2. Moduulien dokumentointi

Jokaisen lähdekoodimoduulin alussa on oltava dokumentointiblokki, joka kuvaa:

- moduulin nimen ja tarkoituksen;
- moduulin vastuualueet;
- moduulin ulkopuolelle rajatut tehtävät;
- riippuvuudet muista moduuleista;
- moduulin käyttäjät ja siihen liittyvät moduulit;
- arkkitehtoniset säännöt;
- oletukset ja rajoitukset.

3. Funktioiden ja rakenteiden dokumentointi

Jokainen julkinen funktio, luokka ja merkittävä sisäinen toiminto dokumentoidaan.

Dokumentoinnissa kuvataan:

- toiminnon tarkoitus;
- parametrit ja niiden tyypit;
- palautusarvo ja sen tyyppi;
- käsittelyn vaiheet ja toimintalogiikka;
- sivuvaikutukset;
- mahdolliset virhetilanteet;
- toiminnan oletukset ja rajoitukset.

JavaScriptissä käytetään yhdenmukaisia JSDoc-käytäntöjä.

4. Algoritmien dokumentointi

Ei-triviaalit algoritmit dokumentoidaan erillisillä selittävillä kommenttiblokeilla.

Dokumentoinnin tulee selittää:

- miksi algoritmia tarvitaan;
- miksi kyseinen lähestymistapa on valittu;
- miten algoritmi toimii;
- mitä erityistapauksia käsittelyssä on huomioitava;
- mitä rajoituksia toteutuksella on.

Kommenttien tulee selittää ratkaisun perusteluja, ei vain toistaa koodin toimintaa.

5. Tietorakenteiden dokumentointi

Tietorakenteet ja JSON-skeemat dokumentoidaan kenttäkohtaisesti.

Dokumentoinnissa kuvataan:

- kentän nimi ja merkitys;
- tietotyyppi;
- kentän tarkoitus;
- sallitut arvot ja rajoitukset;
- kentän pakollisuus tai valinnaisuus;
- suhteet muihin tietorakenteisiin.

6. Pseudokoodi ennen toteutusta

Ennen merkittävän toiminnallisuuden ohjelmointia laaditaan dokumentoitu pseudokoodi.

Pseudokoodissa määritellään:

- toiminnon tarkoitus;
- syötteet;
- tulosteet;
- käsittelyn vaiheet;
- riippuvuudet;
- poikkeukset ja virhetilanteet;
- arkkitehtoniset rajoitukset.

Jos toteutus edellyttää muutoksia suunniteltuun toimintalogiikkaan, pseudokoodi päivitetään vastaamaan toteutusta.

7. Dokumentaation ylläpito

Dokumentaatio on osa lähdekoodin laatua.

Jokaisen koodimuutoksen yhteydessä tarkistetaan, että siihen liittyvä dokumentaatio on edelleen oikea.

Vanhentuneet kommentit korjataan tai poistetaan.

Dokumentaation tulee kuvata todellista toimintaa, ei aikaisempaa tai suunniteltua toimintaa, joka ei enää vastaa toteutusta.

8. Erillinen docs-hakemisto

Projektissa ylläpidetään erillistä "docs/"-hakemistoa.

Sen tehtävänä on säilyttää järjestelmän arkkitehtuuri, moduulirakenne, tietomallit, tekniset päätökset ja kehityskäytännöt.

Lähdekoodin sisäiset kommentit kuvaavat paikallista toimintaa. "docs/"-hakemisto kuvaa järjestelmän laajempaa rakennetta ja kehityksen periaatteita.

9. Perustelu

TKAM.PROJECTIONin kehityksessä käytetään tekoälyavusteista ohjelmointia ja useita erillisiä kehitysympäristöjä.

Dokumentoinnin tulee siksi säilyttää tekninen ymmärrys riippumatta siitä, kuka tai mikä järjestelmä kulloinkin käsittelee lähdekoodia.

Koodin toimivuus ei yksin riitä hyväksymisperusteeksi. Myös sen ymmärrettävyys, perusteltavuus ja dokumentoinnin ajantasaisuus ovat osa valmista toteutusta.