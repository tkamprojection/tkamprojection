# TKAM.PROJECTION

**Time · Data · Relations · Projections**

TKAM.PROJECTION is an evolving browser based personal information system. Its first interface is a multi week calendar, intended as a starting point for organizing information in time and viewing it in different ways.

## Current prototype

The round seal opens two equal visual readings: the coastal Cthulhu day world and the Necronomicon night atlas. The day world is the first-visit default; visitors can switch the site palette and artwork in the seal sheet. Therapy and Crafts remain available there in either mode, while the calendar remains the home page.

The app currently:

- builds a calendar for a fixed date range using Gregorian dates and ISO 8601 weeks;
- opens on the calendar; a round seal opens the separate Therapy and Crafts Portfolio drafts, with return links and browser history navigation;
- renders each week, its days, a SIGNAL area, and a weekly projection area;
- fetches six hourly Mercury and Moon ephemeris data from the IMCCE Miriade service;
- maps a representative Moon sample to each calendar date (the sample nearest 12:00 UTC) and keeps the interactive annual Moon phase chart in a collapsed diagnostics panel;
- preserves complete Mercury response metadata and every raw row, with normalized longitude, latitude, distance, magnitude, phase angle, elongation, angular motion, and radial velocity fields;
- derives Mercury phase and station events from the ephemeris; only weeks with a modeled event foreground the longitude graph in SIGNAL, while weekly metrics remain in the projection;
- keeps Miriade status and source details inside the calendar's collapsed debug panel.

Therapy and Portfolio are functional visual drafts: the fictional service descriptions open inline, and the portfolio filters its original CSS artwork by material. Neither draft accepts bookings, payments, or submissions.

The calendar range is currently set in `web-app/scripts/main.js`. The ephemeris fetches run when the page starts and report their status in the UI. They require a network connection and may depend on the browser allowing requests to the Miriade service. The Mercury and Moon data modules expose JSON download functions for fetched data.

## Applications

The repository contains two sibling applications:

- [`web-app/`](web-app/) — the static browser application.
- [`local-semantic-search/`](local-semantic-search/) — the standalone Python learning project, starting with DistilBERT classification and continuing with semantic search over project documents.

## Code layout

- `web-app/scripts/core/` — date parsing and ISO week calculations.
- `web-app/scripts/data/` — calendar generation, Mercury and Moon ephemeris loaders/models, plus daily Moon and weekly Mercury calendar projections.
- `web-app/scripts/signals/` — reserved for signal modeling, locking, and tracking; these modules are currently empty.
- `web-app/scripts/presentation/` — DOM rendering for calendar, day, week, signal, and projection views.
- `web-app/styles/` — the calendar-first shell, seal portal, auxiliary pages, illustrations, and responsive presentation.
- `web-app/scripts/presentation/moon-phase-view.js` and `web-app/styles/moon-phase.css` — interactive Moon phase debug view and its styling.
- `docs/` — architecture, data model, and development documentation.

## Project status

This is a prototype under active development. Moon phase labels and illumination are derived from six-hour samples and attached to dates; they are representative daily readings, not exact phase-event times. Mercury event windows come from the current phase model and are not an astrological interpretation. The broader architecture described in `docs/` is a direction for development, not a guarantee that every described capability exists in the code.

The app is a static browser project using HTML, CSS, and JavaScript modules. No build step or package manifest is currently present.
