import { generateMultiWeekCalendar } from './data/calendar-period.js';
import { renderCalendarView } from './presentation/calendar-view.js';
import { loadEphemerisData, saveEphemerisJsonToDevice } from './data/mercury-ephemeris.js';
import { buildMercuryCalendarData } from './data/mercury-calendar-projection.js';
import { analyzeMercuryPhases } from './data/mercury-phase-model.js';
import { loadMoonEphemerisData, saveMoonJsonToDevice } from './data/moon-data-test.js';
import { deriveMoonPhaseRecords } from './data/moon-phase-model.js';
import { buildMoonCalendarData } from './data/moon-calendar-projection.js';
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
