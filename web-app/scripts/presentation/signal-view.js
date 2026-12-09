/** Render Mercury's weekly longitude samples as an accessible inline SVG chart. */
export function renderSignalContent(signalData, targetContainer) {
    if (!signalData || typeof signalData !== 'object' || !Array.isArray(signalData.records)) throw new Error('TKAM.PROJECTION: SIGNAL vaatii Mercury ephemeris records -taulukon.');
    if (!targetContainer || !(targetContainer instanceof HTMLElement)) throw new Error('TKAM.PROJECTION: targetContainer puuttuu tai ei ole kelvollinen HTMLElement.');
    const wrapper = document.createElement('div');
    wrapper.className = 'tkam-signal-inner-wrapper';
    const title = document.createElement('h4');
    title.textContent = 'Mercury geocentric ecliptic longitude';
    wrapper.appendChild(title);
    const rows = signalData.records;
    if (!rows.length) {
        const notice = document.createElement('p');
        notice.textContent = 'Ephemeris data is loading.';
        wrapper.appendChild(notice);
    } else {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 640 180');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Mercury longitude over time in degrees');
        const points = rows.map((row, i) => {
            const x = rows.length === 1 ? 0 : i * 640 / (rows.length - 1);
            return x.toFixed(2) + ',' + (165 - row.longitude / 360 * 150).toFixed(2);
        });
        const line = document.createElementNS(svg.namespaceURI, 'polyline');
        line.setAttribute('points', points.join(' '));
        line.setAttribute('fill', 'none');
        line.setAttribute('stroke', '#5b4b8a');
        line.setAttribute('stroke-width', '2');
        svg.appendChild(line);
        wrapper.appendChild(svg);
        const info = document.createElement('p');
        info.textContent = rows.length + ' six-hour samples · ' + rows[0].timestamp.slice(0, 10) + ' to ' + rows[rows.length - 1].timestamp.slice(0, 10);
        wrapper.appendChild(info);
    }
    targetContainer.replaceChildren(wrapper);
}
