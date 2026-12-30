/** Render weekly Miriade debug projections for all Chaldean celestial bodies within scope. */
const CHALDEAN_ORDER = ['moon', 'mercury', 'venus', 'sun', 'mars', 'jupiter', 'saturn'];

export function renderProjectionView(projectionData, targetContainer, weekMeta = {}) {
    if (!projectionData || typeof projectionData !== 'object' || Array.isArray(projectionData)) {
        throw new Error('TKAM.PROJECTION: projectionData puuttuu tai ei ole olio.');
    }
    if (!targetContainer || !(targetContainer instanceof HTMLElement)) {
        throw new Error('TKAM.PROJECTION: targetContainer puuttuu tai ei ole kelvollinen HTMLElement.');
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'tkam-projection-inner-wrapper';

    const title = document.createElement('h4');
    title.textContent = 'VIIKON PROJEKTIO · MIRIADE-DEBUG';
    wrapper.appendChild(title);

    if (weekMeta.isInDataScope === false) {
        const outOfScope = document.createElement('p');
        outOfScope.className = 'projection-out-of-scope';
        outOfScope.textContent = 'Viikko on Miriade-dataikkunan ulkopuolella. Rullaa nykyhetkeen nähdäksesi haetut planeetta- ja kuudatat.';
        wrapper.appendChild(outOfScope);
        targetContainer.replaceChildren(wrapper);
        return;
    }

    const data = projectionData.summaryData;
    if (data) {
        const phase = document.createElement('p');
        phase.className = 'weekly-phase';
        phase.textContent =
            'Merkuriuksen vaihe: ' +
            phaseName(data.phase.initialPhase.phaseType) +
            ' → ' +
            phaseName(data.phase.finalPhase.phaseType) +
            (data.phase.hasIncompleteCoverage ? ' · kattavuus osittainen' : '');
        wrapper.appendChild(phase);
    }

    const bodies = projectionData.bodies || {};
    const orderedIds = CHALDEAN_ORDER.filter((id) => bodies[id]);
    for (const id of Object.keys(bodies)) {
        if (!orderedIds.includes(id)) orderedIds.push(id);
    }

    if (!orderedIds.length) {
        const notice = document.createElement('p');
        notice.textContent = 'Miriade-ephemeriditietoja ladataan…';
        wrapper.appendChild(notice);
        targetContainer.replaceChildren(wrapper);
        return;
    }

    const grid = document.createElement('div');
    grid.className = 'projection-bodies-grid';

    for (const bodyId of orderedIds) {
        const body = bodies[bodyId];
        const card = document.createElement('div');
        card.className = `projection-body-card projection-body-${body.bodyId}`;

        const header = document.createElement('div');
        header.className = 'projection-body-header';
        const nameEl = document.createElement('strong');
        nameEl.textContent = body.hebrewName ? `${body.displayNameFi} · ${body.hebrewName}` : body.displayNameFi;
        const motionEl = document.createElement('span');
        motionEl.className = `projection-motion is-${String(body.motion || 'unknown').toLowerCase()}`;
        motionEl.textContent = phaseName(body.motion || 'UNKNOWN');
        header.append(nameEl, motionEl);
        card.appendChild(header);

        const lonMetric = body.metrics?.find((m) => m.key === 'longitude');
        const metaLine = document.createElement('p');
        metaLine.className = 'projection-body-meta';
        if (lonMetric && lonMetric.count > 0) {
            metaLine.textContent = `${body.sampleCount} näytettä · λ ${lonMetric.first.toFixed(2)}° → ${lonMetric.last.toFixed(2)}° (Δ ${signedFmt(lonMetric.change, '°')})`;
        } else {
            metaLine.textContent = `${body.sampleCount} näytettä · ${body.source}`;
        }
        card.appendChild(metaLine);

        if (body.metrics?.length) {
            const details = document.createElement('details');
            const summary = document.createElement('summary');
            summary.textContent = 'Miriade-mittarit';
            details.appendChild(summary);

            const table = document.createElement('table');
            const head = document.createElement('tr');
            for (const label of ['Mittari', 'Alku', 'Loppu', 'Muutos', 'Min', 'Max', 'Keskiarvo']) {
                const th = document.createElement('th');
                th.textContent = label;
                head.appendChild(th);
            }
            table.appendChild(head);

            for (const metric of body.metrics) {
                const tr = document.createElement('tr');
                const cells = [
                    metric.label,
                    fmt(metric.first, metric.unit),
                    fmt(metric.last, metric.unit),
                    fmt(metric.change, metric.unit),
                    fmt(metric.min, metric.unit),
                    fmt(metric.max, metric.unit),
                    fmt(metric.mean, metric.unit)
                ];
                for (const value of cells) {
                    const td = document.createElement('td');
                    td.textContent = value;
                    tr.appendChild(td);
                }
                table.appendChild(tr);
            }
            details.appendChild(table);
            card.appendChild(details);
        }

        grid.appendChild(card);
    }

    wrapper.appendChild(grid);
    targetContainer.replaceChildren(wrapper);
}

function fmt(value, unit) {
    return Number.isFinite(value) ? `${value.toFixed(4)} ${unit}` : '—';
}

function signedFmt(value, unit) {
    if (!Number.isFinite(value)) return '—';
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}${unit}`;
}

function phaseName(value) {
    return (
        {
            DIRECT: 'Etenevä',
            RETROGRADE: 'Perääntyvä',
            STATIONARY: 'Station',
            STATION_DIRECT: 'Station · etenevä',
            STATION_RETROGRADE: 'Station · perääntyvä',
            UNKNOWN: 'Tuntematon'
        }[value] || value
    );
}
