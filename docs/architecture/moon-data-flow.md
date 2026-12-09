# Moon data flow

Moon ephemeris data serves two views: a representative sample in each calendar day and a detailed inspection chart inside the collapsed calendar diagnostics panel.

```mermaid
flowchart LR
    A[App startup] --> B[loadMoonEphemerisData]
    B --> C[IMCCE Miriade · six-hour UTC samples]
    C --> D[Validate and normalize records]
    D --> E[deriveMoonPhaseRecords]
    E --> F[Illumination and waxing/waning labels]
    F --> G[Daily calendar projection]
    G --> H[Nearest sample to 12:00 UTC for each date]
    H --> I[Calendar day cells]
    F --> J[Annual debug chart and sample picker]
    J --> K[Collapsed calendar diagnostics]
```

## Calendar convention

`moon-calendar-projection.js` attaches the nearest available sample to 12:00 UTC for each date. The source currently samples every six hours, so the selected record is at most three hours from noon while coverage is continuous. The day cell shows the derived phase label, illuminated fraction, and selected sample time. It does not claim an exact astronomical phase-event time.

## Derived values and source limits

`moon-phase-model.js` converts phase angle to illuminated fraction with `(1 + cos(angle)) / 2`; waxing or waning is inferred from neighboring sample illumination. The labels are classifications of sampled data, not interpolated new/full/quarter event times. Diagnostics retain source coverage and JSON export controls.

## Source modules

- `web-app/scripts/data/moon-data-test.js` — query, validation, normalization, cache, and JSON export.
- `web-app/scripts/data/moon-phase-model.js` — illumination and sampled phase labels.
- `web-app/scripts/data/moon-calendar-projection.js` — attach one noon-nearest sample to each calendar date.
- `web-app/scripts/presentation/day-view.js` — daily Moon presentation.
- `web-app/scripts/presentation/moon-phase-view.js` — annual debug chart and sample picker.
- `web-app/scripts/main.js` — fetch orchestration and diagnostics state.
