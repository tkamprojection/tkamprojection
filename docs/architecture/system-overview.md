TKAM.PROJECTION — Järjestelmän yleiskuvaus

1. Järjestelmän tarkoitus

TKAM.PROJECTION on ajalliseen järjestämiseen perustuva tietoympäristö.

Sen tarkoituksena on tarjota ympäristö, jossa ihmisen elämään, ympäristöön, toimintaan ja havaintoihin liittyvää tietoa voidaan järjestää ajallisesti, tarkastella eri näkökulmista sekä yhdistää toisiinsa.

Järjestelmä ei rajoitu kalenteriin eikä kalenterimerkintöjen hallintaan. Kalenteri muodostaa ensimmäisen käyttöliittymällisen lähtökohdan laajemmalle tietorakenteelle.

Ajallinen järjestäminen tarjoaa yhteisen perustan erilaisille tietotyypeille, niiden välisille suhteille ja niiden tarkastelulle.

2. Järjestelmän keskeiset ulottuvuudet

TKAM.PROJECTION rakentuu neljän toisiinsa liittyvän ulottuvuuden ympärille.

2.1 TIME — aika

Aika muodostaa järjestelmän ensisijaisen järjestävän rakenteen.

Sen avulla tieto voidaan sijoittaa ajalliseen yhteyteen, tarkastella tapahtumien järjestystä, seurata jatkuvuutta ja tunnistaa ajallisia suhteita.

Ensimmäisen toteutusvaiheen ajallinen perusta on gregoriaaninen kalenteri ja ISO 8601 -standardin mukainen päivämäärien ja viikkojen käsittely.

2.2 DATA — tieto

DATA käsittää järjestelmään tallennettavan ja järjestettävän tiedon.

Tieto ei ole sidottu yhteen käyttöliittymänäkymään. Sen rakenteen ja merkityksen tulee säilyä riippumatta siitä, tarkastellaanko sitä kalenterissa, luettelona, aikajanalla, tilastona tai muuna esityksenä.

Tietomallin tulee mahdollistaa erilaisten tietotyyppien ja niiden ominaisuuksien käsittely.

2.3 RELATIONS — suhteet

RELATIONS käsittelee tietojen välisiä yhteyksiä.

Tieto ei välttämättä ole merkityksellistä vain itsenäisenä kohteena, vaan myös suhteessa muihin tietoihin, tapahtumiin, havaintoihin ja ympäristöihin.

Suhteiden tulee olla itsenäisesti käsiteltäviä tietorakenteita. Niitä ei määritellä pelkästään käyttöliittymän graafisina yhteyksinä.

2.4 PROJECTIONS — projektiot

PROJECTIONS tarkoittaa järjestelmän tiedon erilaisia tarkastelu- ja esitystapoja.

Sama tieto voi saada erilaisia näkymiä ilman, että sen alkuperäinen rakenne tai merkitys muuttuu.

Esitystapoja voivat olla esimerkiksi kalenterinäkymät, aikajanat, graafiset verkostot, tilastot ja muut tiedon järjestämisen tavat.

Projektio on tiedon tarkastelutapa, ei tiedon omistaja.

3. Kalenteri ensimmäisenä käyttöliittymänä

TKAM.PROJECTIONin ensimmäinen käyttöliittymä perustuu viikkonäkymään.

Viikko toimii ajallisen tarkastelun ensisijaisena yksikkönä. Se sisältää seitsemän kronologisesti järjestettyä päivää sekä erillisen kahdeksannen paikan.

Kahdeksas paikka ei ole viikon kahdeksas päivä. Sen tehtävänä on tuoda esiin järjestelmän signaaliulottuvuus.

Viikkonäkymä muodostaa lähtökohdan, jonka yhteydessä voidaan tarkastella päivittäistä tietoa ja ajallisesti jatkuvia ilmiöitä.

Näkymän tulee mukautua eri näyttökokoihin siten, että viikon kokonaisuus säilyy ymmärrettävänä ja inhimillisesti hahmotettavana.

4. Signaalit

SIGNAL tarkoittaa järjestelmässä havaittua asiaa, ilmiötä tai tietokokonaisuutta, joka on nostettu erityiseen tarkasteluun.

Signaalin käsittelyssä erotetaan kolme toimintaa:

- SIGNAL: havaittu ja tunnistettu asia.
- LOCK: päätös ottaa signaali erityiseen seurantaan.
- TRACKING: signaalin ajallinen seuraaminen.

Lukitus ei tarkoita, että signaali olisi sidottu vain yhteen viikkoon. Seuranta voi jatkua useiden viikkojen ajan.

Viikko, jonka yhteydessä lukitus tapahtuu, säilyttää tiedon lukitustapahtumasta. Myöhemmät viikot voivat esittää saman signaalin jatkuvan seurannan.

Järjestelmän tulee mahdollistaa useiden signaalien samanaikainen seuranta ja niiden keskinäinen priorisointi.

Signaalin tunnistamiseen ja tulkintaan liittyy myös CODE-ulottuvuus. Se viittaa merkitysten tunnistamisessa ja tulkitsemisessa käytettävään merkkien ja konventioiden järjestelmään.

5. Tiedon ja esitystapojen erottaminen

Yksi järjestelmän keskeisistä arkkitehtuuriperiaatteista on tiedon ja sen esittämisen erottaminen.

Tietomalli ei saa riippua yksittäisestä käyttöliittymästä tai visualisointikirjastosta.

Esimerkiksi graafinen verkkonäkymä voi esittää tietojen välisiä suhteita, mutta se ei yksin määrittele näiden suhteiden sisältöä tai semanttista merkitystä.

Sama tietorakenne voidaan esittää eri tavoin ilman, että tietoa tarvitsee tallentaa uudelleen tai muuttaa sen alkuperäistä merkitystä.

6. Kehityksen eteneminen

TKAM.PROJECTION kehitetään vaiheittain.

Ensimmäisen toteutusvaiheen tavoitteena on luoda toimiva selainpohjainen perusta, jonka keskeisiä osia ovat:

- ajallinen käsittely;
- ISO 8601 -viikkorakenne;
- tietomallin ensimmäinen perusta;
- viikkonäkymä;
- signaalien käsittelyn ensimmäinen rakenne;
- tiedon ja esitystapojen erottava arkkitehtuuri.

Järjestelmää ei pyritä toteuttamaan kerralla valmiiksi.

Uusia ominaisuuksia ja tietotyyppejä lisätään vaiheittain, kun niiden käsitteet, rakenteet ja vastuut on määritelty.

7. Arkkitehtuurin jatkuvuus

TKAM.PROJECTIONin arkkitehtuurin tulee mahdollistaa järjestelmän kasvu ilman, että alkuperäisiä tietorakenteita tai niiden merkityksiä joudutaan sitomaan yksittäiseen käyttöliittymäratkaisuun.

Teknisten ratkaisujen tulee tukea tätä tavoitetta.

Hyväksytyt arkkitehtuuripäätökset dokumentoidaan erikseen. Toteutuksen tulee noudattaa niitä, ellei käyttäjä hyväksy muutosta.

Tämä dokumentti kuvaa järjestelmän yleisen käsitteellisen ja arkkitehtonisen lähtökohdan. Se ei yksin määrittele kaikkia tulevia toiminnallisuuksia tai tietomalleja.