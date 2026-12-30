/**
 * @file scripts/presentation/day-view.js
 * @description Renders one calendar day, its Moon phase, and dated event notes.
 *
 * PURPOSE AND RESPONSIBILITIES:
 * - Render the local date label and day-level Moon sample.
 * - List events whose dates fall on this day.
 *
 * EXCLUSIONS:
 * - Does not fetch or calculate ephemeris data and does not render week-level Mercury summaries.
 *
 * ARCHITECTURAL ROLE:
 * - Calendar presentation component, composed by week-view.js.
 */

/**
 * Renders one day card into the given weekly grid.
 *
 * @param {Object} dayItem Calendar date with optional moonPhase and Mercury events.
 * @param {number} index Zero-based day position in the week.
 * @param {HTMLElement} targetContainer Weekly grid.
 */
export function renderDayView(dayItem, index, targetContainer) {
    const card = document.createElement('article');
    card.className = `tkam-day-position tkam-day-${index + 1}${dayItem.isToday ? ' is-today' : ''}`;
    if (dayItem.isToday) {
        card.setAttribute('aria-current', 'date');
    }

    const header = document.createElement('header');
    header.className = 'tkam-day-card-header';
    const weekday = document.createElement('span');
    weekday.className = 'tkam-day-name';
    weekday.textContent = capitalize(new Intl.DateTimeFormat('fi-FI', { weekday: 'long', timeZone: 'UTC' }).format(dayItem.dateObject));
    const date = document.createElement('time');
    date.className = 'tkam-day-date';
    date.dateTime = dayItem.dateString;
    date.textContent = formatDate(dayItem.dateObject);
    header.append(weekday, date);
    card.appendChild(header);

    const content = document.createElement('div');
    content.className = 'tkam-day-content';
    if (dayItem.moonPhase) renderMoonSample(dayItem.moonPhase, content);
    else {
        const empty = document.createElement('span');
        empty.className = 'moon-day-empty';
        empty.textContent = dayItem.isInDataScope === false ? 'Dataikkunan ulkopuolella' : 'Kuun näyte puuttuu';
        content.appendChild(empty);
    }

    for (const event of dayItem.mercuryEvents || []) {
        const eventEl = document.createElement('p');
        eventEl.className = 'tkam-mercury-event';
        eventEl.textContent = event.name;
        if (event.timestamp) eventEl.title = `${event.timestamp} UTC`;
        content.appendChild(eventEl);
    }

    card.appendChild(content);
    targetContainer.appendChild(card);
}

function renderMoonSample(sample, target) {
    const panel = document.createElement('div');
    panel.className = 'moon-day-data';
    panel.setAttribute('aria-label', `Kuu: ${sample.phaseLabel}, valaistu ${(sample.illuminatedFraction * 100).toFixed(1)} prosenttia`);

    const glyph = document.createElement('span');
    glyph.className = 'moon-day-glyph';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = sample.phaseGlyph;

    const label = document.createElement('strong');
    label.className = 'moon-day-label';
    label.textContent = ({ 'New Moon': 'Uusikuu', 'Full Moon': 'Täysikuu', 'First quarter': 'Kasvava puolikuu', 'Last quarter': 'Vähenevä puolikuu', 'Waxing crescent': 'Kasvava sirppi', 'Waxing gibbous': 'Kasvava kuperakuu', 'Waning crescent': 'Vähenevä sirppi', 'Waning gibbous': 'Vähenevä kuperakuu' })[sample.phaseLabel] || sample.phaseLabel;

    const illumination = document.createElement('span');
    illumination.className = 'moon-day-illumination';
    illumination.textContent = `${(sample.illuminatedFraction * 100).toFixed(1)}% valaistu`;

    const sourceTime = document.createElement('span');
    sourceTime.className = 'moon-day-source';
    sourceTime.textContent = `Miriade · ${new Date(sample.timestamp).toISOString().slice(11, 16)} UTC`;

    panel.append(glyph, label, illumination, sourceTime);
    target.appendChild(panel);
}

function formatDate(date) {
    return `${String(date.getUTCDate()).padStart(2, '0')}.${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function capitalize(text) {
    return text ? text.charAt(0).toLocaleUpperCase('fi-FI') + text.slice(1) : '';
}
