/** Render the weekly SIGNAL area, foregrounding Mercury events only when present. */
export function renderSignalContent(signalData, targetContainer) {
    if (!signalData || typeof signalData !== 'object' || !Array.isArray(signalData.records)) throw new Error('SIGNAL requires a records array.');
    if (!targetContainer || !(targetContainer instanceof HTMLElement)) throw new Error('SIGNAL target must be an HTMLElement.');
    const wrapper = document.createElement('div');
    wrapper.className = 'tkam-signal-inner-wrapper';
    const title = document.createElement('h4');
    title.textContent = signalData.hasEvent ? 'Merkurius · viikon tapahtuma' : 'Ei nostettua tapahtumaa';
    wrapper.appendChild(title);
    if (!signalData.hasEvent) {
        const note = document.createElement('p');
        note.className = 'signal-quiet-note';
        note.textContent = 'Tällä viikolla ei ole mallin tunnistamaa Merkuriuksen vaihe- tai station-tapahtumaa.';
        wrapper.appendChild(note);
    } else {
        for (const phase of signalData.mercuryPhases || []) {
            const item = document.createElement('p');
            item.className = 'signal-event-label';
            item.textContent = `${phaseLabel(phase.type)} · ${dateLabel(phase.startTime)}–${dateLabel(phase.endTime)}`;
            wrapper.appendChild(item);
        }
        for (const station of signalData.stationPoints || []) {
            const item = document.createElement('p');
            item.className = 'signal-event-label';
            item.textContent = `${station.type === 'STATION_RETROGRADE' ? 'Station · alkaa perääntyä' : 'Station · alkaa edetä'} · ${dateLabel(station.timestamp)}`;
            wrapper.appendChild(item);
        }
        if (signalData.records.length) {
            const rows = signalData.records;
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 640 180'); svg.setAttribute('role', 'img');
            svg.setAttribute('aria-label', 'Merkuriuksen geosentrinen ekliptinen pituusaste tapahtumaviikolla');
            const unwrapped = [rows[0].longitude];
            for (let i = 1; i < rows.length; i++) {
                let delta = rows[i].longitude - rows[i - 1].longitude;
                if (delta > 180) delta -= 360;
                if (delta < -180) delta += 360;
                unwrapped.push(unwrapped[i - 1] + delta);
            }
            const low = Math.min(...unwrapped), high = Math.max(...unwrapped), span = Math.max(1, high - low);
            const points = unwrapped.map((longitude, i) => `${(rows.length === 1 ? 320 : 24 + i * 592 / (rows.length - 1)).toFixed(2)},${(156 - (longitude - low) / span * 132).toFixed(2)}`).join(' ');
            const grid = document.createElementNS(svg.namespaceURI, 'path');
            grid.setAttribute('d', 'M24 24H616 M24 90H616 M24 156H616'); grid.setAttribute('class', 'signal-chart-grid'); svg.appendChild(grid);
            const line = document.createElementNS(svg.namespaceURI, 'polyline');
            line.setAttribute('points', points); line.setAttribute('class', 'signal-chart-line'); svg.appendChild(line);
            wrapper.appendChild(svg);
            const info = document.createElement('p'); info.className = 'signal-chart-caption';
            info.textContent = `${rows.length} kuuden tunnin näytettä · ${rows[0].timestamp.slice(0, 10)}—${rows[rows.length - 1].timestamp.slice(0, 10)} · ephemeridinäytteet, eivät tapahtumahetken interpolaatio`;
            wrapper.appendChild(info);
        } else {
            const info = document.createElement('p'); info.textContent = 'Tälle viikolle ei ole kuvaajan näytteitä.'; wrapper.appendChild(info);
        }
    }
    targetContainer.replaceChildren(wrapper);
}
function dateLabel(value) { return new Date(value).toLocaleDateString('fi-FI', { timeZone: 'UTC', day: 'numeric', month: 'numeric' }); }
function phaseLabel(type) { return ({ RETROGRADE: 'Perääntyminen', PRE_SHADOW: 'Esi-varjo', POST_SHADOW: 'Jälki-varjo', INCOMPLETE: 'Osittainen vaihe' })[type] || type; }
