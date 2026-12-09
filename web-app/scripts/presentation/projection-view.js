/** Render Mercury phase coverage and weekly summaries of every supplied Miriade metric. */
export function renderProjectionView(projectionData, targetContainer) {
    if (!projectionData || typeof projectionData !== 'object' || Array.isArray(projectionData)) throw new Error('TKAM.PROJECTION: projectionData puuttuu tai ei ole olio.');
    if (!targetContainer || !(targetContainer instanceof HTMLElement)) throw new Error('TKAM.PROJECTION: targetContainer puuttuu tai ei ole kelvollinen HTMLElement.');
    const wrapper = document.createElement('div');
    wrapper.className = 'tkam-projection-inner-wrapper';
    const title = document.createElement('h4');
    title.textContent = 'WEEKLY PROJECTION';
    wrapper.appendChild(title);
    const data = projectionData.summaryData;
    if (!data) {
        const notice = document.createElement('p');
        notice.textContent = 'Mercury ephemeris data is loading.';
        wrapper.appendChild(notice);
    } else {
        const phase = document.createElement('p');
        phase.textContent = 'Phase: ' + data.phase.initialPhase.phaseType + ' → ' + data.phase.finalPhase.phaseType + (data.phase.hasIncompleteCoverage ? ' · incomplete coverage' : '');
        wrapper.appendChild(phase);
        const count = document.createElement('p');
        count.textContent = data.sampleCount + ' samples · ' + data.source;
        wrapper.appendChild(count);
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'All weekly Miriade metrics';
        details.appendChild(summary);
        const table = document.createElement('table');
        const head = document.createElement('tr');
        for (const label of ['Metric', 'First', 'Last', 'Change', 'Min', 'Max', 'Mean']) {
            const th = document.createElement('th'); th.textContent = label; head.appendChild(th);
        }
        table.appendChild(head);
        for (const metric of data.metrics) {
            const tr = document.createElement('tr');
            const cells = [metric.label, fmt(metric.first, metric.unit), fmt(metric.last, metric.unit), fmt(metric.change, metric.unit), fmt(metric.min, metric.unit), fmt(metric.max, metric.unit), fmt(metric.mean, metric.unit)];
            for (const value of cells) { const td = document.createElement('td'); td.textContent = value; tr.appendChild(td); }
            table.appendChild(tr);
        }
        details.appendChild(table);
        wrapper.appendChild(details);
    }
    targetContainer.replaceChildren(wrapper);
}
function fmt(value, unit) { return Number.isFinite(value) ? value.toFixed(4) + ' ' + unit : '—'; }
