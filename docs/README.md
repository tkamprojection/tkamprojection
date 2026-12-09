TKAM.PROJECTION — Dokumentaatio

1. Tarkoitus

Tämä hakemisto sisältää TKAM.PROJECTION-järjestelmän teknisen ja arkkitehtonisen dokumentaation.

Dokumentaation tehtävänä on säilyttää järjestelmän rakenne, toimintaperiaatteet, hyväksytyt tekniset päätökset ja kehitystyön vaatimukset riippumatta yksittäisestä toteutuksesta tai kehitysympäristöstä.

Dokumentaatio toimii sekä ihmisen että ohjelmistokehityksessä käytettävien tekoälyavustajien tietolähteenä.

2. Dokumentaation periaatteet

Dokumentaatiossa erotetaan toisistaan:

- Hyväksytyt päätökset: käyttäjän vahvistamat arkkitehtoniset ja toiminnalliset ratkaisut.
- Ehdotukset: vielä hyväksymättömät suunnitelmat ja vaihtoehdot.
- Toteutuksen nykytila: mitä järjestelmässä on tosiasiallisesti toteutettu.
- Avoimet kysymykset: asiat, joiden ratkaiseminen odottaa suunnittelua tai lisätietoa.

Toteutuksen ei oleteta vastaavan suunnitelmaa ennen kuin se on tarkistettu.

Dokumentaatiota ylläpidetään yhdessä lähdekoodin kanssa. Koodin muuttaminen edellyttää myös siihen liittyvän dokumentaation tarkistamista.

3. Hakemistorakenne

architecture/

Järjestelmän kokonaisarkkitehtuuri ja tekniset päätökset.

- "system-overview.md" — järjestelmän tarkoitus, rakenne ja keskeiset toimintaperiaatteet.
- "module-structure.md" — ohjelmistomoduulien vastuut ja keskinäiset riippuvuudet.
- "technical-decisions.md" — hyväksyttyjen teknisten päätösten arkisto.

data-models/

Järjestelmän tietorakenteiden dokumentaatio.

- "data-model-overview.md" — tietomallin yleiskuvaus ja keskeiset käsitteet.

development/

Kehitystyön ohjeet ja standardit.

- "GEMINI_COORDINATION_PROTOCOL.md" — ChatGPT:n ja Geminin välisen kehitysyhteistyön toimintamalli.
- "coding-standards.md" — lähdekoodin kirjoittamisen ja rakenteen vaatimukset.
- "documentation-standard.md" — koodin ja teknisen dokumentaation dokumentointivaatimukset.
- "codex-shell-environment.md" — Codex-shellin ja VSCodiumin ympäristöhavainnot sekä avoimet kysymykset.

4. Dokumentaation ylläpito

Dokumentaation tulee vastata järjestelmän todellista tilaa.

Uusia arkkitehtonisia ratkaisuja ei saa esittää hyväksyttyinä ilman käyttäjän vahvistusta.

Vanhentuneet ohjeet ja ristiriitaiset kuvaukset korjataan niiden tullessa esiin.

Dokumentaation muutokset kuuluvat versionhallintaan siinä missä lähdekoodinkin muutokset.

5. Dokumentaation ensisijaisuus

Hyväksytyt arkkitehtuuripäätökset muodostavat teknisen kehityksen lähtökohdan.

Yksittäinen toteutustehtävä, kooditiedosto tai tekoälyavustajan ehdotus ei itsessään muuta hyväksyttyä arkkitehtuuria.

Jos toteutuksen aikana havaitaan ristiriita dokumentaation ja teknisen tarpeen välillä, ristiriita tuodaan käsiteltäväksi ennen arkkitehtuurin muuttamista.
