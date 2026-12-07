# Kuun datavirta koodissa

Tämä kaavio kuvaa nykyistä toteutusta. Se näyttää Kuun ephemeridiaineiston haun, validoinnin, käsittelyn ja käyttöliittymään raportoinnin. Se ei kuvaa vielä Kuun vaiheiden laskentaa, koska sellaista ei ole koodissa.

```mermaid
flowchart LR
    A["Sivun käynnistys<br/>scripts/main.js<br/>DOMContentLoaded → initializeApp()"] --> B["runMoonMiriadeConnectionTest()<br/>näyttää lataustilan"]
    B --> C["loadMoonEphemerisData()<br/>scripts/data/moon-data-test.js"]
    C --> D["Muodostaa Miriade-kyselyn<br/>p:Moon · geosentri<br/>UTC · 6 h · 1 460 pistettä"]
    D --> E["fetch() IMCCE Miriade<br/>ephemcc.php"]
    E --> F{"HTTP onnistui<br/>ja JSON luettavissa?"}
    F -- "Ei" --> X["Poikkeus latauksessa"]
    F -- "Kyllä" --> G["initializeMoonEphemerisData()"]
    G --> H{"Metatiedot ja<br/>tietueet kelvollisia?"}
    H -- "Ei" --> Y["Poikkeus validoinnissa"]
    H -- "Kyllä" --> I["Normalisointi<br/>DMS → desimaalipituusaste<br/>UTC-aikaleimat"]
    I --> J["Muistivälimuisti<br/>alustetaan validoinnin jälkeen"]
    J --> K["Palautetaan kopiot<br/>metadata + records"]
    K --> L["UI näyttää kattavuuden,<br/>ensimmäisen ja viimeisen pituusasteen"]
    K --> M["JSON-latauspainike<br/>saveMoonJsonToDevice()"]
    M --> N["JSON muodostetaan Blob-olioksi<br/>ja tarjotaan ladattavaksi"]
    X --> Z["main.js: console.error<br/>ja virheviesti sivulle"]
    Y --> Z
    M -- "Tallennusvirhe" --> W["Näytetään alert-virheilmoitus"]

    classDef source fill:#142c3d,color:#f4f7fb,stroke:#4db3c7,stroke-width:2px;
    classDef process fill:#1b3444,color:#f4f7fb,stroke:#527b91;
    classDef decision fill:#3a2f1e,color:#fff3d4,stroke:#d9a441;
    classDef output fill:#17382f,color:#effff7,stroke:#54b889;
    classDef error fill:#472628,color:#fff1f1,stroke:#e07a7a;
    class C,D,E,G,I,J,K source;
    class A,B,L,M,N process;
    class F,H decision;
    class X,Y,Z,W error;
```

## Mitä koodi validoi

`moon-data-test.js` tarkistaa Miriaden vastauksen rakenteen ja kohteen (Moon/satellite), koordinaattien ja viitekehyksen metatiedot, UTC-ajan, tietueiden määrän, kattavuuden, aikajärjestyksen, kuuden tunnin näytevälit sekä pituusasteiden DMS-muodon ja rajat. Vasta onnistuneiden tarkistusten jälkeen aineisto asetetaan moduulin sisäiseen välimuistiin.

## Rajaus nykyisessä toteutuksessa

- Kuun ephemeriditieto haetaan ja esitetään tilatietona; sitä ei piirretä kalenterin viikkonäkymään.
- Kuun vaiheita tai astrologisia tulkintoja ei lasketa.
- Välimuisti on vain selaimen muistissa. JSON-lataus on erillinen käyttäjän käynnistämä vienti.
- Tietojen saatavuus riippuu verkkoyhteydestä ja selaimen Miriade-pyynnölle sallimasta CORS-yhteydestä.

## Lähdekoodin kohdat

- `scripts/data/moon-data-test.js` — kysely, validointi, normalisointi, välimuisti ja JSON-vienti.
- `scripts/main.js` — käynnistys, tilaviestit, virheviesti ja latauspainike.
