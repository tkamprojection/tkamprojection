import { generateMultiWeekCalendar } from './data/calendar-objects/calendar-period.js';
import { renderCalendarView } from './presentation/calendar-view.js';
import { loadEphemerisData, saveEphemerisJsonToDevice } from './data/mercury-objects/mercury-ephemeris.js';
import { buildMercuryCalendarData } from './data/mercury-objects/mercury-calendar-projection.js';
import { analyzeMercuryPhases } from './data/mercury-objects/mercury-phase-model.js';
import { loadMoonEphemerisData, saveMoonJsonToDevice } from './data/moon-objects/moon-data-test.js';
import { deriveMoonPhaseRecords } from './data/moon-objects/moon-phase-model.js';
import { buildMoonCalendarData } from './data/moon-objects/moon-calendar-projection.js';
import { renderMoonPhaseView } from './presentation/moon-phase-view.js';

const START = '2026-11-29';
const END = '2027-03-23';
const state = { weeks: [], mercuryRecords: [], phaseData: null, moonRecords: [], moonPhaseRecords: [] };

function renderCalendar() {
    const weeks = generateMultiWeekCalendar(START, END, []);
    if (state.moonPhaseRecords.length) buildMoonCalendarData(weeks, state.moonPhaseRecords);
    if (state.phaseData) buildMercuryCalendarData(weeks, state.phaseData, state.mercuryRecords);
    state.weeks = weeks;
    renderCalendarView(weeks, state.mercuryRecords);
}

function updateStatus(id, title, message, tone = 'loading', details = []) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = `debug-status debug-${id.includes('moon') ? 'moon' : 'mercury'} is-${tone}`;
    el.replaceChildren();
    const heading = document.createElement('strong'); heading.textContent = `${title} `; el.appendChild(heading);
    const text = document.createElement('span'); text.textContent = message; el.appendChild(text);
    if (details.length) {
        const list = document.createElement('ul');
        for (const detail of details) { const item = document.createElement('li'); item.textContent = detail; list.appendChild(item); }
        el.appendChild(list);
    }
    return el;
}

async function loadMercury() {
    updateStatus('miriade-test-status', 'MERKURIUS', 'Haetaan Miriade-ephemeridiä ja tunnistetaan vaiheita…');
    try {
        const dataset = await loadEphemerisData();
        if (!dataset?.records?.length) throw new Error('Merkuriuksen näytteitä ei saatu.');
        state.mercuryRecords = dataset.records;
        state.phaseData = analyzeMercuryPhases(dataset.records);
        renderCalendar();
        const status = updateStatus('miriade-test-status', 'MERKURIUS · Miriade', `${dataset.records.length} näytettä ladattu.`, 'success', [
            `Kattavuus: ${state.phaseData.metadata.coverageStart} – ${state.phaseData.metadata.coverageEnd}`,
            `Station-pisteitä: ${state.phaseData.stationPoints.length}; vaiheita: ${state.phaseData.phases.length}`,
            'SIGNAL nostaa vaihe- ja station-viikot; tavallisen viikon pituusaste ei vie kalenteritilaa.'
        ]);
        const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Tallenna Merkuriuksen JSON';
        button.addEventListener('click', () => saveEphemerisJsonToDevice()); status?.appendChild(button);
    } catch (error) {
        console.error('Mercury ephemeris failed:', error);
        updateStatus('miriade-test-status', 'MERKURIUS · virhe', error.message, 'error');
    }
}

async function loadMoon() {
    updateStatus('miriade-moon-test-status', 'KUU', 'Haetaan Miriade-ephemeridiä…');
    try {
        const dataset = await loadMoonEphemerisData();
        if (!dataset?.records?.length) throw new Error('Kuun näytteitä ei saatu.');
        state.moonRecords = dataset.records;
        state.moonPhaseRecords = deriveMoonPhaseRecords(dataset.records);
        buildMoonCalendarData(state.weeks, state.moonPhaseRecords);
        renderCalendar();
        const records = dataset.records;
        const status = updateStatus('miriade-moon-test-status', 'KUU · Miriade', `${records.length} näytettä ladattu ja johdettu päiväsoluihin.`, 'success', [
            `Kattavuus: ${records[0].timestamp} – ${records.at(-1).timestamp}`,
            'Päiväsolun edustava näyte on lähin havainto kello 12.00 UTC; valaistus ja kasvava/vähenevä luokitus ovat johdettuja.'
        ]);
        const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Tallenna Kuun JSON';
        button.addEventListener('click', () => saveMoonJsonToDevice('levanah-tzevaot-moon-ephemeris.json')); status?.appendChild(button);
        const debugTarget = document.getElementById('moon-phase-debug-view');
        if (debugTarget) renderMoonPhaseView(debugTarget, state.moonPhaseRecords);
    } catch (error) {
        console.error('Moon ephemeris failed:', error);
        updateStatus('miriade-moon-test-status', 'KUU · virhe', error.message, 'error');
    }
}

function initNavigation() {
    const dialog = document.getElementById('site-portal');
    const toggle = document.getElementById('site-seal-toggle');
    const worldToggle = document.getElementById('world-mode-toggle');
    const worldContent = {
        day: {
            kicker: 'CTHULHU · VALOISA MAAILMA', title: 'Rannikko kuuntelee.',
            intro: 'Näyte, muutto ja horisonttiin kertynyt paine. Päivän lukutavassa tavalliset havainnot alkavat vastata tulevaan alkujumaluuden saapumiseen.',
            image: 'assets/day-world.svg', alt: 'Kenttätutkija seisoo rannalla näytepullojen ja hitaasti kohoavan, valoa taittavan vuoroveden äärellä.',
            caption: 'Kenttäkirja · rannikko ennen nousuvettä', next: 'Avaa Necronomiconin yömaailma'
        },
        night: {
            kicker: 'NECRONOMICON · SYNKKÄ MAAILMA', title: 'Kirja tuntee reitin.',
            intro: 'Matkakirja, grimoire ja vaarallinen esine ovat saman myytin eri kerrostumia. Alhazredin reitti kulkee katkelmien, rituaalin ja meren alle piirretyn kosmologian läpi.',
            image: 'assets/necronomicon-atlas.svg', alt: 'Avoin musta grimoire lepää syvän veden kartalla; sivuilla on omaperäisiä geometrisia merkkejä ja punainen vuorovesiviiva.',
            caption: 'Yöatlas · katkelma reitistä, jota ei voi sulkea', next: 'Palaa Cthulhun valoisaan maailmaan'
        }
    };
    const pageCopy = {
        day: {
            therapy: {
                kicker: 'CTHULHU TERAPIA · VASTAANOTTO 01', lead: 'Kun meri vastaa,', emphasis: 'kuuntele ensin.',
                lede: 'Kuvitteellinen vastaanotto ihmisille, jotka ovat muuttaneet työn perässä, keränneet näytteitä ja huomanneet arjen alkavan näyttää vieraalta.',
                cta: 'Tutustu istuntoihin', fiction: 'Fiktiivinen ja humoristinen palveluluonnos. Ei oikea terapia- tai terveyspalvelu.',
                image: 'assets/therapy-shore.svg', alt: 'Vanha kenttätutkija seisoo näytepulloineen rannalla; kaukana vedenpinnan yllä kohoaa vieras, musteinen siluetti.',
                caption: 'Rannikon kenttämuistiinpano · havainto 01', sectionKicker: 'VASTAANOTON MENU',
                sectionTitle: 'Istunnot epävarmoille ajoille', sectionIntro: 'Valitse kuvitteellinen istunto ja avaa sen kuvaus. Ei ajanvarausta, maksuja tai oikeita terveysväitteitä.',
                services: [
                    ['Uusi työ, vanha rannikko', 'Ensimmäinen keskustelu · 45 min', 'Muutto on tehty, näytteet on merkitty ja majatalon huoneessa on hiljaista. Istunnossa käydään läpi, mikä kuuluu uuteen arkeen ja mikä tuntuu tulleen mereltä mukaan.'],
                    ['Kaupan ja kaatopaikan väli', 'Arjen maadoitus · 30 min', 'Havaintolomake tavallisille asioille: ostoslista, näytepullo, kellonaika ja se, mitä ei vielä tarvitse selittää. Sopii tarinan henkilölle ennen kuin selitys löytyy.'],
                    ['Kun horisontti muuttuu', 'Unien ja havaintojen arkisto · 60 min', 'Unet, merenpinta ja kenttämuistiinpanot asetetaan aikajanalle. Näkymä ei ratkaise, mikä kokemus oli totta; se auttaa näkemään, mitä tapahtui ja missä järjestyksessä.']
                ], footerTitle: 'CTHULHU TERAPIA', footerCopy: 'Arkinen havainto on myös havainto.'
            },
            portfolio: {
                kicker: 'KÄSITYÖPORTFOLIO · TYÖHUONE', lead: 'Pieniä esineitä', emphasis: 'suuren meren reunalta.',
                lede: 'Tekstiiliä, savea ja paperia. Jokainen työ on käsin tehty, hieman suolainen ja tarpeeksi omituinen omaksi itsekseen.',
                cta: 'Selaa töitä', image: 'assets/craft-worktable.svg',
                alt: 'Käsityöpöytä, jossa on merensininen tilkkutyö, savikuppi, kirjailtu kangasmerkki ja käsin painettu kortti.',
                caption: 'Työpöytä · valikoima 01—04', galleryKicker: 'KOKOELMA · 04 TYÖTÄ',
                galleryTitle: 'Työpöydältä', galleryIntro: 'Valitse materiaali rajataksesi näkymää.',
                items: [
                    ['TEKSTIILI · 01', 'Vuorovesipeitto', 'Puuvillatilkuista koottu yötaivaan ja rannan kartta.'],
                    ['SAVI · 02', 'Rantakuppi', 'Lasitettu kivitavaramuki, jonka pinta vaihtaa sävyä valossa.'],
                    ['KIRJONTA · 03', 'Näyte 7B', 'Kirjailtu kangasmerkki kenttätakin sisäpuolelle.'],
                    ['PAINANTA · 04', 'Horisontti, kahdesti', 'Kaksivärinen käsin painettu kortti, pieni erä.']
                ], footerTitle: 'KÄSITYÖPORTFOLIO', footerCopy: 'Kaikki pinnat ovat käsin tehtyjä.'
            }
        },
        night: {
            therapy: {
                kicker: 'NECRONOMICON TERAPIA · LUKUSALI 02', lead: 'Kun kirja vastaa,', emphasis: 'älä lue yksin.',
                lede: 'Kuvitteellinen lukusali niille, jotka ovat löytäneet nimensä marginaalista. Alhazredin matkakirja, Raimin elävä kirja ja Simonin moderni okkulttinen synteesi ovat tämän maailman eri kerrostumia.',
                cta: 'Avaa istunnot', fiction: 'Fiktiivinen ja humoristinen palveluluonnos. Ei oikea terapia- tai terveyspalvelu.',
                image: 'assets/therapy-necronomicon.svg', alt: 'Yöatlas ja avoin käsikirjoitus; lukija tutkii sivun reunaan ilmestynyttä punaista vuorovesimerkkiä.',
                caption: 'Lukusali · folio IX / marginaalimerkintä', sectionKicker: 'LUKUSALIN ISTUNNOT',
                sectionTitle: 'Seuraa katkelmaa varoen', sectionIntro: 'Avaa kuvitteellinen istunto. Ei ajanvarausta, maksuja tai oikeita terveysväitteitä.',
                services: [
                    ['Alhazredin reittikirja', 'Matkan ja muistin kartoitus · 45 min', 'Aseta matkan paikat ja muistiin jääneet nimet samalle kartalle. Reitti voi olla kertomus, eikä kertomusta tarvitse todistaa yhdellä lähteellä.'],
                    ['Marginaali lukee takaisin', 'Katkelmien järjestäminen · 30 min', 'Kirjoita ylös, mitä sivulla todella lukee, mitä muistat lukeneesi ja mikä ilmestyi vasta myöhemmin. Jätä tyhjälle kohdalle tilaa.'],
                    ['Kirja suljetaan aamunkoitteessa', 'Lukemisen jälkikaiku · 60 min', 'Unet, rituaalikohtaukset ja arjen tapahtumat saavat omat aikajanansa. Elävä kirja kuuluu tarinaan; lukijan ei tarvitse jäädä sen sisään.']
                ], footerTitle: 'NECRONOMICON TERAPIA', footerCopy: 'Jokainen katkelma on myös reunus.'
            },
            portfolio: {
                kicker: 'NECRONOMICONIN TYÖHUONE · ESINEKOKOELMA', lead: 'Sivujen väliin', emphasis: 'jääneitä esineitä.',
                lede: 'Käsin ommeltuja kansia, uunissa syntyneitä astioita ja karttoja, jotka eivät lupaa samaa reittiä kahdesti. Jokainen työ on uusi tulkinta, ei muinaisesineen jäljennös.',
                cta: 'Avaa esinekokoelma', image: 'assets/craft-necronomicon.svg',
                alt: 'Käsintehtyjä Necronomiconin maailman esineitä: kangassidonnainen folio, tumma saviastia, kirjottu merkki ja mahdottoman rannikon karttavedos.',
                caption: 'Esinekokoelma · neljä uutta tulkintaa', galleryKicker: 'KOKOELMA · 04 KATKELMAA',
                galleryTitle: 'Pöydälle jääneet', galleryIntro: 'Rajaa kokoelmaa materiaalin mukaan; kukin esine kuuluu samaan yöatlakseen.',
                items: [
                    ['TEKSTIILI · FOLIO I', 'Yön kansi', 'Tilkuista ommeltu kartta pitää reitin koossa, vaikka rannikko vaihtuu.'],
                    ['SAVI · ASTIA II', 'Mustan vuoroveden astia', 'Käsin lasitettu savi, jonka pinnan rengas palaa aina alkukohtaansa.'],
                    ['KIRJONTA · MERKKI III', 'Marginaalin sinetti', 'Kangaskanteen ommeltu merkki suojaa tyhjää kohtaa.'],
                    ['PAINANTA · KARTTA IV', 'Kaupunki laskuvedessä', 'Kaksivärinen vedos paikasta, joka näkyy vain kartan taitteessa.']
                ], footerTitle: 'NECRONOMICONIN TYÖHUONE', footerCopy: 'Kaikki esineet ovat uusia tulkintoja.'
            }
        }
    };
    const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = value; };
    const applyPageCopy = (mode) => {
        const therapy = pageCopy[mode].therapy;
        setText('therapy-kicker', therapy.kicker); setText('therapy-heading-lead', therapy.lead); setText('therapy-heading-em', therapy.emphasis);
        setText('therapy-lede', therapy.lede); setText('therapy-cta', therapy.cta); setText('therapy-fiction-note', therapy.fiction);
        const therapyImage = document.getElementById('therapy-art-image');
        therapyImage.src = therapy.image; therapyImage.alt = therapy.alt; setText('therapy-art-caption', therapy.caption);
        setText('therapy-services-kicker', therapy.sectionKicker); setText('services-heading', therapy.sectionTitle); setText('therapy-services-intro', therapy.sectionIntro);
        therapy.services.forEach(([title, meta, body], index) => {
            document.querySelector(`[data-therapy-service-title="${index}"]`).textContent = title;
            document.querySelector(`[data-therapy-service-meta="${index}"]`).textContent = meta;
            document.querySelector(`[data-therapy-service-body="${index}"]`).textContent = body;
        });
        setText('therapy-colophon-title', therapy.footerTitle); setText('therapy-colophon-copy', therapy.footerCopy);

        const portfolio = pageCopy[mode].portfolio;
        setText('portfolio-kicker', portfolio.kicker); setText('portfolio-heading-lead', portfolio.lead); setText('portfolio-heading-em', portfolio.emphasis);
        setText('portfolio-lede', portfolio.lede); setText('portfolio-cta', portfolio.cta);
        const portfolioImage = document.getElementById('portfolio-art-image');
        portfolioImage.src = portfolio.image; portfolioImage.alt = portfolio.alt; setText('portfolio-art-caption', portfolio.caption);
        setText('portfolio-gallery-kicker', portfolio.galleryKicker); setText('gallery-heading', portfolio.galleryTitle); setText('portfolio-gallery-intro', portfolio.galleryIntro);
        portfolio.items.forEach(([meta, title, description], index) => {
            document.querySelector(`[data-portfolio-meta="${index}"]`).textContent = meta;
            document.querySelector(`[data-portfolio-title="${index}"]`).textContent = title;
            document.querySelector(`[data-portfolio-description="${index}"]`).textContent = description;
        });
        setText('portfolio-colophon-title', portfolio.footerTitle); setText('portfolio-colophon-copy', portfolio.footerCopy);
    };
    const setWorld = (mode) => {
        const night = mode === 'night';
        document.documentElement.dataset.worldMode = mode;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#351E28' : '#f4f1de');
        const copy = worldContent[mode];
        document.getElementById('portal-kicker').textContent = copy.kicker;
        document.getElementById('portal-title').textContent = copy.title;
        document.getElementById('world-intro').textContent = copy.intro;
        const image = document.getElementById('world-art-image');
        image.src = copy.image; image.alt = copy.alt;
        document.getElementById('world-art-caption').textContent = copy.caption;
        document.getElementById('world-toggle-copy').textContent = copy.next;
        worldToggle?.setAttribute('aria-pressed', String(night));
        applyPageCopy(mode);
        try { localStorage.setItem('tkam-world-mode', mode); } catch { /* Private browsing may disable storage. */ }
    };
    let initialMode = 'day';
    try { initialMode = localStorage.getItem('tkam-world-mode') === 'night' ? 'night' : 'day'; } catch { /* Keep the day world as the first-visit default. */ }
    setWorld(initialMode);
    toggle?.addEventListener('click', () => dialog?.showModal());
    worldToggle?.addEventListener('click', () => setWorld(document.documentElement.dataset.worldMode === 'night' ? 'day' : 'night'));
    dialog?.querySelector('.portal-close')?.addEventListener('click', () => dialog.close());
    dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => dialog.close()));
    const showRoute = () => {
        const route = location.hash.slice(1) || 'calendar';
        const page = route === 'therapy-services' ? 'therapy' : route === 'craft-gallery' ? 'portfolio' : ['calendar', 'therapy', 'portfolio'].includes(route) ? route : 'calendar';
        document.querySelectorAll('[data-app-page]').forEach((element) => { element.hidden = element.dataset.appPage !== page; });
        const diagnostics = document.getElementById('calendar-debug');
        if (diagnostics && ['debug', 'calendar-debug'].includes(route)) diagnostics.open = true;
        document.title = `TKAM.PROJECTION — ${{ calendar: 'Kalenteri', therapy: 'Cthulhu-terapia', portfolio: 'Käsityöportfolio' }[page]}`;
        if (dialog?.open) dialog.close();
    };
    window.addEventListener('hashchange', showRoute);
    showRoute();
}

function initPortfolioFilters() {
    const buttons = [...document.querySelectorAll('[data-craft-filter]')];
    const cards = [...document.querySelectorAll('[data-craft-category]')];
    const empty = document.querySelector('.gallery-empty');
    buttons.forEach((button) => button.addEventListener('click', () => {
        const filter = button.dataset.craftFilter;
        button.setAttribute('aria-pressed', 'true'); button.classList.add('is-active');
        buttons.filter((other) => other !== button).forEach((other) => { other.setAttribute('aria-pressed', 'false'); other.classList.remove('is-active'); });
        let visible = 0;
        cards.forEach((card) => { const show = filter === 'all' || card.dataset.craftCategory === filter; card.hidden = !show; if (show) visible++; });
        if (empty) empty.hidden = visible !== 0;
    }));
}

function initializeApp() {
    initNavigation(); initPortfolioFilters();
    try { renderCalendar(); }
    catch (error) { console.error('Calendar initialization failed:', error); updateStatus('miriade-test-status', 'KALENTERI · virhe', error.message, 'error'); }
    void loadMercury(); void loadMoon();
}

document.addEventListener('DOMContentLoaded', initializeApp);
