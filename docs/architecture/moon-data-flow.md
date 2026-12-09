# Kuun datavirta koodissa

Tämä kaavio kuvaa nykyistä toteutusta. Se näyttää Kuun ephemeridiaineiston haun, validoinnin, valaistun osuuden johtamisen vaihekulmasta ja debug-näkymän esittämisen.

```mermaid
flowchart LR
    A["Sivun käynnistys<br/>web-app/scripts/main.js<br/>DOMContentLoaded → initializeApp()"] --> B["runMoonMiriadeConnectionTest()<br/>näyttää lataustilan"]
    B --> C["loadMoonEphemerisData()<br/>web-app/scripts/data/moon-data-test.js"]
    C --> D["Muodostaa Miriade-kyselyn<br/>p:Moon · geosentri<br/>UTC · 6 h · 1 460 pistettä"]
    D --> E["fetch() IMCCE Miriade<br/>ephemcc.php"]
    E --> F{"HTTP onnistui<br/>ja JSON luettavissa?"}
    F -- "Ei" --> X["Poikkeus latauksessa"]
    F -- "Kyllä" --> G["initializeMoonEphemerisData()"]
    G --> H{"Metatiedot ja<br/>tietueet kelvollisia?"}
    H -- "Ei" --> Y["Poikkeus validoinnissa"]
    H -- "Kyllä" --> I["Normalisointi<br/>DMS → desimaalipituusaste<br/>vaihekulma numeroiksi · UTC-aika"]
    I --> J["Muistivälimuisti<br/>alustetaan validoinnin jälkeen"]
    J --> K["Palautetaan kopiot<br/>metadata + records"]
    K --> L["UI näyttää kattavuuden,<br/>pituusasteet ja vaihekulman"]
    K --> P["deriveMoonPhaseRecords()<br/>vaihekulma → valaistu osuus<br/>suunta näytteiden trendistä"]
    P --> Q["Moon phase debug view<br/>vuosikäyrä + näytevalitsin"]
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
    class A,B,L,M,N,P,Q process;
    class F,H decision;
    class X,Y,Z,W error;
```

## Mitä koodi validoi

`moon-data-test.js` tarkistaa Miriaden vastauksen rakenteen ja kohteen (Moon/satellite), koordinaattien ja viitekehyksen metatiedot, UTC-ajan, tietueiden määrän, kattavuuden, aikajärjestyksen, kuuden tunnin näytevälit, pituusasteiden DMS-muodon ja vaihekulman 0–180 asteen rajat. Vasta onnistuneiden tarkistusten jälkeen aineisto asetetaan moduulin sisäiseen välimuistiin.

`moon-phase-model.js` muuntaa Miriaden vaihekulman valaistuksi osuudeksi kaavalla `(1 + cos(kulma)) / 2`. Kasvava tai vähenevä suunta johdetaan vierekkäisten näytteiden valaistun osuuden trendistä, koska vaihekulma yksin ei erottele kasvavaa ja vähenevää vaihetta. Näkymä näyttää koko kattavuuden valaistuskäyrän ja valitun kuuden tunnin näytteen vaihenimen, UTC-ajan, vaihekulman ja valaistun osuuden.

## Rajaus nykyisessä toteutuksessa

- Kuun ephemeriditieto haetaan ja esitetään tilatietona; sitä ei piirretä kalenterin viikkonäkymään.
- Vaihemerkinnät ovat debug-näkymän luokitteluja; neljän päävaiheen tarkkoja tapahtuma-aikoja ei interpoloida.
- Astrologisia tulkintoja ei lasketa.
- Välimuisti on vain selaimen muistissa. JSON-lataus on erillinen käyttäjän käynnistämä vienti.
- Tietojen saatavuus riippuu verkkoyhteydestä ja selaimen Miriade-pyynnölle sallimasta CORS-yhteydestä.

## Lähdekoodin kohdat

- `web-app/scripts/data/moon-data-test.js` — kysely, validointi, normalisointi, välimuisti ja JSON-vienti.
- `web-app/scripts/data/moon-phase-model.js` — Miriaden vaihekulman muunnos valaistuksi osuudeksi ja vaihemerkinnäksi.
- `web-app/scripts/presentation/moon-phase-view.js` — valaistuskäyrä ja näytteen valitsin.
- `web-app/scripts/main.js` — käynnistys, tilaviestit, virheviesti, latauspainike ja vaihenäkymän orkestrointi.
