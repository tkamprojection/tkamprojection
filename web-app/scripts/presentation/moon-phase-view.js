/**
 * @file scripts/presentation/moon-phase-view.js
 * @description Renders an interactive debug view of Miriade-derived Moon phases.
 *
 * PURPOSE AND RESPONSIBILITIES:
 * - Show a six-hour Moon sample with phase glyph, label, angle, and illumination.
 * - Plot the full dataset's illuminated fraction and let the user inspect samples with a slider.
 *
 * EXCLUSIONS:
 * - Does not calculate phase values or fetch data.
 *
 * DEPENDENCIES AND ARCHITECTURAL ROLE:
 * - Receives normalized and modeled data from the data layer; belongs to presentation.
 *
 * CONSTRAINTS:
 * - All dynamic text is inserted with textContent.
 * - The range control selects an existing sample; the view does not interpolate between samples.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Renders the Moon phase debug view into the supplied parent.
 *
 * @param {HTMLElement} parent Container that receives the view.
 * @param {Array<Object>} phaseRecords Ordered, phase-modeled Miriade samples.
 * @throws {TypeError} If the container or sample array is invalid.
 * @sideeffects Replaces the parent's children with the rendered view.
 */
export function renderMoonPhaseView(parent, phaseRecords) {
    if (!(parent instanceof HTMLElement) || !Array.isArray(phaseRecords) || phaseRecords.length === 0) {
        throw new TypeError('Moon phase view requires a container and non-empty phase records.');
    }

    const section = document.createElement('section');
    section.className = 'moon-phase-debug';
    section.setAttribute('aria-labelledby', 'moon-phase-title');

    const heading = document.createElement('h3');
    heading.id = 'moon-phase-title';
    heading.textContent = 'Moon phase · Miriade debug';
    section.appendChild(heading);

    const chart = buildIlluminationChart(phaseRecords);
    section.appendChild(chart.svg);

    const details = document.createElement('div');
    details.className = 'moon-phase-details';
    details.setAttribute('aria-live', 'polite');

    const glyph = document.createElement('div');
    glyph.className = 'moon-phase-glyph';
    glyph.setAttribute('aria-hidden', 'true');
    details.appendChild(glyph);

    const summary = document.createElement('div');
    summary.className = 'moon-phase-summary';
    const phaseName = document.createElement('strong');
    phaseName.className = 'moon-phase-name';
    summary.appendChild(phaseName);
    const timestamp = document.createElement('time');
    timestamp.className = 'moon-phase-time';
    summary.appendChild(timestamp);
    details.appendChild(summary);

    const metrics = document.createElement('dl');
    metrics.className = 'moon-phase-metrics';
    const illuminationValue = appendMetric(metrics, 'Illuminated');
    const angleValue = appendMetric(metrics, 'Miriade phase angle');
    const directionValue = appendMetric(metrics, 'Cycle direction');
    const mansionValue = appendMetric(metrics, 'Arabic mansion (Picatrix)');
    details.appendChild(metrics);
    section.appendChild(details);

    const sliderLabel = document.createElement('label');
    sliderLabel.className = 'moon-phase-slider-label';
    sliderLabel.htmlFor = 'moon-phase-sample';
    sliderLabel.textContent = 'Sample';
    const slider = document.createElement('input');
    slider.id = 'moon-phase-sample';
    slider.type = 'range';
    slider.min = '0';
    slider.max = String(phaseRecords.length - 1);
    slider.step = '1';
    slider.setAttribute('aria-label', 'Select a six-hour Moon phase sample');
    const samplePosition = document.createElement('p');
    samplePosition.className = 'moon-phase-sample-position';
    section.append(sliderLabel, slider, samplePosition);

    const initialIndex = nearestSampleIndex(phaseRecords, Date.now());

    function updateSample() {
        const index = Number(slider.value);
        const record = phaseRecords[index];
        const date = new Date(record.timestamp);
        glyph.textContent = record.phaseGlyph;
        phaseName.textContent = record.phaseLabel;
        timestamp.dateTime = record.timestamp;
        timestamp.textContent = formatTimestamp(date);
        illuminationValue.textContent = `${(record.illuminatedFraction * 100).toFixed(1)}%`;
        angleValue.textContent = `${record.phaseAngleDegrees.toFixed(2)}°`;
        directionValue.textContent = record.phaseLabel === 'New Moon' || record.phaseLabel === 'Full Moon'
            ? 'Turning point'
            : record.waxing ? 'Waxing' : 'Waning';
        mansionValue.textContent = record.mansion
            ? `${record.mansion.number}. ${record.mansion.name} (${record.mansion.startDegree.toFixed(2)}°–${record.mansion.endDegree.toFixed(2)}°)`
            : '—';
        samplePosition.textContent = `Sample ${index + 1} of ${phaseRecords.length}`;
        chart.marker.setAttribute('cx', chart.xFor(index));
        chart.marker.setAttribute('cy', chart.yFor(record.illuminatedFraction));
    }

    slider.value = String(initialIndex);
    slider.addEventListener('input', updateSample);
    updateSample();
    parent.replaceChildren(section);
}

function appendMetric(list, labelText) {
    const wrapper = document.createElement('div');
    const label = document.createElement('dt');
    label.textContent = labelText;
    const value = document.createElement('dd');
    wrapper.append(label, value);
    list.appendChild(wrapper);
    return value;
}

function buildIlluminationChart(records) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 720 140');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Moon illuminated fraction across the Miriade dataset');
    svg.classList.add('moon-phase-chart');

    const xFor = (index) => 16 + (index / Math.max(1, records.length - 1)) * 688;
    const yFor = (fraction) => 112 - fraction * 84;
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', 'moon-phase-chart-line');
    path.setAttribute('d', records.map((record, index) => `${index === 0 ? 'M' : 'L'} ${xFor(index).toFixed(2)} ${yFor(record.illuminatedFraction).toFixed(2)}`).join(' '));
    svg.appendChild(path);

    const marker = document.createElementNS(SVG_NS, 'circle');
    marker.setAttribute('class', 'moon-phase-chart-marker');
    marker.setAttribute('r', '5');
    svg.appendChild(marker);
    return { svg, marker, xFor, yFor };
}

function nearestSampleIndex(records, targetTime) {
    let nearestIndex = 0;
    let shortestDistance = Infinity;
    for (let index = 0; index < records.length; index += 1) {
        const distance = Math.abs(Date.parse(records[index].timestamp) - targetTime);
        if (distance < shortestDistance) {
            nearestIndex = index;
            shortestDistance = distance;
        }
    }
    return nearestIndex;
}

function formatTimestamp(date) {
    return new Intl.DateTimeFormat('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'UTC',
        hourCycle: 'h23'
    }).format(date) + ' UTC';
}
