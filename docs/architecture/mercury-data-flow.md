# Mercury data flow

## Source and retention

The browser requests the six-hour Mercury ephemeris from IMCCE Miriade. web-app/scripts/data/mercury-ephemeris.js validates response identity, coverage, timestamps, cadence, and row fields. Each normalized record keeps legacy timestamp and longitude fields used by phase analysis, adds decimal latitude and numeric distance, apparent magnitude, phase angle, solar elongation, longitude and latitude motion, and radial velocity, and retains the original row in sourceRecord. The metadata object carries the Miriade sso, coosys, ephemeris, datacol, and unit objects plus a deep copy of other top-level response metadata.

The loader's getters return deep copies. saveEphemerisJsonToDevice() exports metadata and the complete normalized records, including original rows.

## Derived data

mercury-phase-model.js uses the longitude series to find stations and construct continuous direct, shadow, retrograde, and incomplete intervals. mercury-calendar-projection.js converts phase boundaries and stations into calendar-day events and calculates per-week sample count and first, last, change, minimum, maximum, and mean for each numeric metric.

## Presentation

calendar-view.js supplies each week its own samples. signal-view.js renders the weekly longitude chart. week-view.js places derived Mercury events on their dates. projection-view.js displays the weekly phase summary and an expandable table of all metric summaries. The initial calendar appears while the network request is pending and is replaced with the data-backed rendering after Mercury loads.

All DOM content is created with DOM APIs and text values; raw Miriade text is not inserted as HTML.
