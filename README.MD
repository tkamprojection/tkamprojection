# TKAM.PROJECTION

**Time · Data · Relations · Projections**

TKAM.PROJECTION is an evolving browser based personal information system. Its first interface is a multi week calendar, intended as a starting point for organizing information in time and viewing it in different ways.

## Current prototype

The app currently:

- builds a calendar for a fixed date range using Gregorian dates and ISO 8601 weeks;
- renders each week, its days, a SIGNAL area, and a weekly projection area;
- attaches sample Mercury event labels to calendar days;
- fetches six hourly Mercury and Moon ephemeris data from the IMCCE Miriade service;
- validates and normalizes the returned data in memory, and analyzes Mercury motion phases.

The calendar range and sample events are currently set in `scripts/main.js`. The ephemeris fetches run when the page starts and report their status in the UI. They require a network connection and may depend on the browser allowing requests to the Miriade service. The Moon data module also contains a function for downloading the fetched data as JSON.

## Code layout

- `scripts/core/` — date parsing and ISO week calculations.
- `scripts/data/` — calendar data generation, ephemeris loading and analysis, and related data helpers.
- `scripts/signals/` — reserved for signal modeling, locking, and tracking; these modules are currently empty.
- `scripts/presentation/` — DOM rendering for calendar, week, signal, and projection views.
- `styles/` — application layout, calendar styling, and responsive presentation.
- `docs/` — architecture, data model, and development documentation.

## Project status

This is a prototype under active development. The calendar and date handling are implemented, alongside separate Mercury and Moon data experiments. The general data schema, shared application state, signal behavior, and persistent storage are not implemented yet. The broader architecture described in `docs/` is a direction for development, not a guarantee that every described capability exists in the code.

The app is a static browser project using HTML, CSS, and JavaScript modules. No build step or package manifest is currently present.
