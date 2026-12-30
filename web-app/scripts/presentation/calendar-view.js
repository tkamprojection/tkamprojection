/**
 * @file scripts/presentation/calendar-view.js
 * @description TKAM.PROJECTION - Rullaavan moniviikkokalenterin esityskerroksen orkestrointi (Presentation Layer)
 */

import { renderWeekView } from './week-view.js';
import { renderSignalContent } from './signal-view.js';
import { renderProjectionView } from './projection-view.js';

/**
 * Luo ja hallinnoi rullaavaa viikkokalenteria sekä sen vieritys-UX:ää
 * (työkalupalkki, aktiivisen viikon seuranta, ylä-/ala-sentinelit ja pehmeä kohdistus).
 */
export class RollingCalendarView {
    /**
     * @param {Object} options
     * @param {HTMLElement} [options.container]
     * @param {Object|null} [options.dataScope]
     * @param {Function} [options.onRequestPrepend]
     * @param {Function} [options.onRequestAppend]
     */
    constructor({ container = null, dataScope = null, onRequestPrepend = null, onRequestAppend = null } = {}) {
        this.container = container || document.getElementById('week-view-container') || document.querySelector('.tkam-projection-root');
        if (!this.container) {
            this.container = document.createElement('section');
            this.container.id = 'week-view-container';
            this.container.className = 'tkam-projection-root';
            document.body.appendChild(this.container);
        }

        this.dataScope = dataScope;
        this.onRequestPrepend = onRequestPrepend;
        this.onRequestAppend = onRequestAppend;

        this.toolbarEl = null;
        this.activeWeekEl = null;
        this.scopeBadgeEl = null;
        this.listEl = null;
        this.topSentinel = null;
        this.bottomSentinel = null;
        this.sentinelObserver = null;
        this.weekVisibilityObserver = null;
        this.hasUserScrolled = false;
        this.isUpdating = false;
        this.programmaticScrollTimer = null;
        this.isProgrammaticScroll = false;
        this.weekElements = new Map();
    }

    /**
     * Alustaa rullaavan kalenterinäkymän alkuperäisillä viikoilla.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} [mercuryRecords=[]]
     */
    mount(weeks, mercuryRecords = []) {
        if (!Array.isArray(weeks) || weeks.length === 0) {
            throw new Error('TKAM.PROJECTION: calendarWeeks-taulukko on tyhjä.');
        }

        this.#destroyObservers();
        this.weekElements.clear();

        const rootFragment = document.createDocumentFragment();
        this.toolbarEl = this.#buildToolbar();
        rootFragment.appendChild(this.toolbarEl);

        this.topSentinel = document.createElement('div');
        this.topSentinel.className = 'tkam-scroll-sentinel tkam-scroll-sentinel-top';
        this.topSentinel.setAttribute('aria-hidden', 'true');
        rootFragment.appendChild(this.topSentinel);

        this.listEl = document.createElement('div');
        this.listEl.className = 'tkam-multi-week-calendar';
        for (const weekEntity of weeks) {
            const section = buildWeekSection(weekEntity, mercuryRecords);
            this.weekElements.set(weekEntity.meta.weekId, section);
            this.listEl.appendChild(section);
        }
        rootFragment.appendChild(this.listEl);

        this.bottomSentinel = document.createElement('div');
        this.bottomSentinel.className = 'tkam-scroll-sentinel tkam-scroll-sentinel-bottom';
        this.bottomSentinel.setAttribute('aria-hidden', 'true');
        rootFragment.appendChild(this.bottomSentinel);

        this.container.replaceChildren(rootFragment);
        this.updateScopeBadge(this.dataScope);

        const initialActive = weeks.find((w) => w.meta.isCurrentWeek) || weeks[0];
        this.#setActiveWeekIndicator(initialActive.meta);
        this.#setupObservers();
    }

    /**
     * Lisää aiempia viikkoja näkymän alkuun.
     * @param {Array<Object>} newWeeks
     * @param {Array<Object>} [mercuryRecords=[]]
     * @param {{focusNewWeeks?: boolean}} [options]
     */
    prependWeeks(newWeeks, mercuryRecords = [], { focusNewWeeks = false } = {}) {
        if (!this.listEl || !Array.isArray(newWeeks) || newWeeks.length === 0) return;

        const anchorEl = this.listEl.querySelector('.tkam-calendar-week-section');
        const prevTop = anchorEl ? anchorEl.getBoundingClientRect().top : 0;

        const insertedSections = [];
        const fragment = document.createDocumentFragment();
        for (const weekEntity of newWeeks) {
            if (this.weekElements.has(weekEntity.meta.weekId)) continue;
            const section = buildWeekSection(weekEntity, mercuryRecords);
            this.weekElements.set(weekEntity.meta.weekId, section);
            this.weekVisibilityObserver?.observe(section);
            insertedSections.push(section);
            fragment.appendChild(section);
        }

        if (insertedSections.length === 0) return;
        this.listEl.prepend(fragment);

        if (anchorEl) {
            const nextTop = anchorEl.getBoundingClientRect().top;
            const delta = nextTop - prevTop;
            if (delta !== 0) {
                window.scrollBy(0, delta);
            }
        }

        if (focusNewWeeks) {
            this.#scrollElementIntoFocus(insertedSections[0]);
        }
    }

    /**
     * Lisää tulevia viikkoja näkymän loppuun.
     * @param {Array<Object>} newWeeks
     * @param {Array<Object>} [mercuryRecords=[]]
     * @param {{focusNewWeeks?: boolean}} [options]
     */
    appendWeeks(newWeeks, mercuryRecords = [], { focusNewWeeks = false } = {}) {
        if (!this.listEl || !Array.isArray(newWeeks) || newWeeks.length === 0) return;

        const insertedSections = [];
        const fragment = document.createDocumentFragment();
        for (const weekEntity of newWeeks) {
            if (this.weekElements.has(weekEntity.meta.weekId)) continue;
            const section = buildWeekSection(weekEntity, mercuryRecords);
            this.weekElements.set(weekEntity.meta.weekId, section);
            this.weekVisibilityObserver?.observe(section);
            insertedSections.push(section);
            fragment.appendChild(section);
        }

        if (insertedSections.length === 0) return;
        this.listEl.appendChild(fragment);

        if (focusNewWeeks) {
            this.#scrollElementIntoFocus(insertedSections[0]);
        }
    }

    /**
     * Päivittää jo renderöityjen viikkojen datan (esim. kun Miriade-vastaus saapuu)
     * säilyttäen DOM-rakenteen ja vierityskohdan.
     * @param {Array<Object>} weeks
     * @param {Array<Object>} [mercuryRecords=[]]
     */
    refreshWeeks(weeks, mercuryRecords = []) {
        if (!this.listEl || !Array.isArray(weeks)) return;

        for (const weekEntity of weeks) {
            const existing = this.weekElements.get(weekEntity.meta.weekId);
            if (!existing) continue;
            this.weekVisibilityObserver?.unobserve(existing);
            const updated = buildWeekSection(weekEntity, mercuryRecords);
            existing.replaceWith(updated);
            this.weekElements.set(weekEntity.meta.weekId, updated);
            this.weekVisibilityObserver?.observe(updated);
        }
    }

    /**
     * Vierittää näkymän nykyiseen viikkoon.
     */
    scrollToCurrentWeek() {
        const currentEl = this.listEl?.querySelector('[data-current-week="true"]');
        if (currentEl) {
            this.#scrollElementIntoFocus(currentEl);
        }
    }

    /**
     * Päivittää dataikkunan tietomerkin työkalupalkissa.
     * @param {Object|null} scope
     */
    updateScopeBadge(scope) {
        this.dataScope = scope;
        if (!this.scopeBadgeEl) return;
        if (!scope) {
            this.scopeBadgeEl.textContent = 'Miriade-dataikkuna: ei määritelty';
            return;
        }
        this.scopeBadgeEl.textContent = `Dataikkuna: ${formatFiDate(scope.startDate)}–${formatFiDate(scope.endDate)} (${scope.totalWeeks} vko · 7 kohdetta)`;
    }

    #scrollElementIntoFocus(element) {
        if (!element) return;
        this.isProgrammaticScroll = true;
        clearTimeout(this.programmaticScrollTimer);
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        this.programmaticScrollTimer = setTimeout(() => {
            this.isProgrammaticScroll = false;
        }, 700);
    }

    #setActiveWeekIndicator(meta) {
        if (!this.activeWeekEl || !meta) return;
        const rangeText = meta.startDate && meta.endDate
            ? ` · ${formatShortFiDate(meta.startDate)}–${formatShortFiDate(meta.endDate)}`
            : '';
        const scopeTag = meta.isInDataScope === false ? ' · dataikkunan ulkopuolella' : '';
        this.activeWeekEl.textContent = `Näkymässä: Vko ${meta.week} (${meta.weekId})${rangeText}${scopeTag}`;
    }

    #buildToolbar() {
        const toolbar = document.createElement('nav');
        toolbar.className = 'tkam-rolling-toolbar';
        toolbar.setAttribute('aria-label', 'Rullaavan kalenterin ohjaimet');

        const controls = document.createElement('div');
        controls.className = 'tkam-rolling-controls';

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'tkam-roll-button';
        prevBtn.textContent = '← Edelliset 4 vko';
        prevBtn.addEventListener('click', () => this.onRequestPrepend?.(4, { focusNewWeeks: true }));

        const todayBtn = document.createElement('button');
        todayBtn.type = 'button';
        todayBtn.className = 'tkam-roll-button is-primary';
        todayBtn.textContent = 'Tämä viikko';
        todayBtn.addEventListener('click', () => this.scrollToCurrentWeek());

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'tkam-roll-button';
        nextBtn.textContent = 'Seuraavat 4 vko →';
        nextBtn.addEventListener('click', () => this.onRequestAppend?.(4, { focusNewWeeks: true }));

        controls.append(prevBtn, todayBtn, nextBtn);

        const statusGroup = document.createElement('div');
        statusGroup.className = 'tkam-toolbar-status';

        this.activeWeekEl = document.createElement('span');
        this.activeWeekEl.className = 'tkam-active-week-badge';

        this.scopeBadgeEl = document.createElement('span');
        this.scopeBadgeEl.className = 'tkam-scope-badge';

        statusGroup.append(this.activeWeekEl, this.scopeBadgeEl);
        toolbar.append(controls, statusGroup);
        return toolbar;
    }

    #handleScroll = () => {
        if (window.scrollY > 0) {
            this.hasUserScrolled = true;
        }
    };

    #setupObservers() {
        window.addEventListener('scroll', this.#handleScroll, { passive: true });
        if (typeof IntersectionObserver !== 'function') return;

        this.sentinelObserver = new IntersectionObserver(
            (entries) => {
                if (this.isUpdating || this.isProgrammaticScroll) return;
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    if (entry.target === this.bottomSentinel) {
                        this.isUpdating = true;
                        this.onRequestAppend?.(4, { focusNewWeeks: false });
                        requestAnimationFrame(() => {
                            this.isUpdating = false;
                        });
                    } else if (entry.target === this.topSentinel && this.hasUserScrolled) {
                        this.isUpdating = true;
                        this.onRequestPrepend?.(4, { focusNewWeeks: false });
                        requestAnimationFrame(() => {
                            this.isUpdating = false;
                        });
                    }
                }
            },
            { rootMargin: '220px 0px', threshold: 0 }
        );

        if (this.topSentinel) this.sentinelObserver.observe(this.topSentinel);
        if (this.bottomSentinel) this.sentinelObserver.observe(this.bottomSentinel);

        this.weekVisibilityObserver = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
                if (!visible) return;
                const el = visible.target;
                this.#setActiveWeekIndicator({
                    week: Number(el.dataset.weekNumber),
                    weekId: el.dataset.weekId,
                    startDate: el.dataset.weekStart,
                    endDate: el.dataset.weekEnd,
                    isInDataScope: el.dataset.inScope !== 'false'
                });
            },
            { rootMargin: '-15% 0px -65% 0px', threshold: [0, 0.25, 0.5] }
        );

        for (const section of this.weekElements.values()) {
            this.weekVisibilityObserver.observe(section);
        }
    }

    #destroyObservers() {
        window.removeEventListener('scroll', this.#handleScroll);
        clearTimeout(this.programmaticScrollTimer);
        if (this.sentinelObserver) {
            this.sentinelObserver.disconnect();
            this.sentinelObserver = null;
        }
        if (this.weekVisibilityObserver) {
            this.weekVisibilityObserver.disconnect();
            this.weekVisibilityObserver = null;
        }
    }
}

/**
 * Rakentaa yksittäisen viikkosektion DOM-elementin (viikkonäkymä + SIGNAL + viikkoprojektio).
 * @param {Object} weekEntity
 * @param {Array<Object>} [mercuryRecords=[]]
 * @returns {HTMLElement}
 */
export function buildWeekSection(weekEntity, mercuryRecords = []) {
    validateWeekEntity(weekEntity);

    const weekSection = document.createElement('article');
    weekSection.className = 'tkam-calendar-week-section';
    if (weekEntity.meta.isCurrentWeek) {
        weekSection.classList.add('is-current-week');
        weekSection.setAttribute('data-current-week', 'true');
    }
    if (weekEntity.meta.isInDataScope === false) {
        weekSection.classList.add('is-out-of-scope');
    }
    weekSection.setAttribute('data-week-id', weekEntity.meta.weekId);
    weekSection.setAttribute('data-week-number', String(weekEntity.meta.week));
    weekSection.setAttribute('data-week-start', weekEntity.meta.startDate ?? weekEntity.days[0].dateString);
    weekSection.setAttribute('data-week-end', weekEntity.meta.endDate ?? weekEntity.days[weekEntity.days.length - 1].dateString);
    weekSection.setAttribute('data-in-scope', String(weekEntity.meta.isInDataScope !== false));

    const daysWithScope = weekEntity.days.map((day) => ({
        ...day,
        isInDataScope: weekEntity.meta.isInDataScope
    }));

    renderWeekView(
        {
            days: daysWithScope,
            signal: weekEntity.signal,
            meta: weekEntity.meta
        },
        weekSection
    );

    const signalContentEl = weekSection.querySelector('.tkam-signal-content');
    if (!signalContentEl) {
        throw new Error(`TKAM.PROJECTION: renderWeekView ei tuottanut .tkam-signal-content -elementtiä viikolle ${weekEntity.meta.weekId}.`);
    }

    const firstDay = weekEntity.days[0].dateString + 'T00:00:00.000Z';
    const lastDayExclusive = new Date(weekEntity.days[weekEntity.days.length - 1].dateString + 'T00:00:00.000Z');
    lastDayExclusive.setUTCDate(lastDayExclusive.getUTCDate() + 1);
    const weekRecords = mercuryRecords.filter((row) => row.timestamp >= firstDay && row.timestamp < lastDayExclusive.toISOString());
    renderSignalContent({ ...weekEntity.signal, records: weekRecords }, signalContentEl);

    const projectionSection = document.createElement('section');
    projectionSection.className = 'tkam-weekly-projection-section';
    renderProjectionView(weekEntity.weeklyProjection, projectionSection, weekEntity.meta);
    weekSection.appendChild(projectionSection);

    return weekSection;
}

/**
 * Renderöi koko moniviikkokalenterin DOM-rakenteeseen yhtenäisenä näkymänä (taaksepäin yhteensopiva).
 *
 * @param {Array<Object>} calendarWeeks - Kalenteriviikkoentiteettien taulukko
 * @param {Array<Object>} mercuryRecords - Valinnaiset normalisoidut Merkuriusnäytteet
 */
export function renderCalendarView(calendarWeeks, mercuryRecords = []) {
    if (!Array.isArray(calendarWeeks)) {
        throw new Error('TKAM.PROJECTION: calendarWeeks ei ole taulukko.');
    }
    if (calendarWeeks.length === 0) {
        throw new Error('TKAM.PROJECTION: calendarWeeks-taulukko on tyhjä. Kalenteria ei voida muodostaa.');
    }

    const seenWeekIds = new Set();
    for (const weekEntity of calendarWeeks) {
        validateWeekEntity(weekEntity);
        const wId = weekEntity.meta.weekId;
        if (seenWeekIds.has(wId)) {
            throw new Error(`TKAM.PROJECTION: Päällekkäinen weekId havaittu: ${wId}`);
        }
        seenWeekIds.add(wId);
    }

    let container = document.getElementById('week-view-container') || document.querySelector('.tkam-projection-root');
    let isNewContainer = false;

    if (!container) {
        container = document.createElement('section');
        container.id = 'week-view-container';
        container.className = 'tkam-projection-root';
        isNewContainer = true;
    }

    const calendarWrapper = document.createElement('div');
    calendarWrapper.className = 'tkam-multi-week-calendar';

    for (const weekEntity of calendarWeeks) {
        calendarWrapper.appendChild(buildWeekSection(weekEntity, mercuryRecords));
    }

    if (!isNewContainer) {
        container.replaceChildren(calendarWrapper);
    } else {
        container.appendChild(calendarWrapper);
        document.body.appendChild(container);
    }
}

function formatFiDate(isoDate) {
    if (!isoDate || typeof isoDate !== 'string') return '';
    const [y, m, d] = isoDate.split('-');
    return `${d}.${m}.${y}`;
}

function formatShortFiDate(isoDate) {
    if (!isoDate || typeof isoDate !== 'string') return '';
    const [, m, d] = isoDate.split('-');
    return `${d}.${m}.`;
}

function validateWeekEntity(weekEntity) {
    if (!weekEntity || typeof weekEntity !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikkoentiteetti puuttuu tai ei ole olio.');
    }
    if (!weekEntity.meta || typeof weekEntity.meta !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikon meta-tiedot puuttuvat.');
    }
    if (typeof weekEntity.meta.weekId !== 'string' || weekEntity.meta.weekId.trim() === '') {
        throw new Error('TKAM.PROJECTION: Viikon meta.weekId puuttuu tai on virheellinen.');
    }
    if (!Array.isArray(weekEntity.days) || weekEntity.days.length === 0) {
        throw new Error('TKAM.PROJECTION: Viikolla täytyy olla vähintään yksi päivä.');
    }
    if (!weekEntity.signal || typeof weekEntity.signal !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikon signal-rakenne puuttuu.');
    }
    if (!weekEntity.weeklyProjection || typeof weekEntity.weeklyProjection !== 'object') {
        throw new Error('TKAM.PROJECTION: Viikon weeklyProjection-rakenne puuttuu.');
    }
}
