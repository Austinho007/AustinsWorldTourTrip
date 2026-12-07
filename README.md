# AustinsWorldTourTrip

A one-page website for Austin's World Tour, 1 Dec 2026 – 19 Mar 2027.

South Korea → India → Sri Lanka (Rickshaw Run) → Tanzania (Kilimanjaro, Zanzibar, Serengeti) → Egypt → Jordan → USA → Mexico → home to Sydney.

## What is on the page

- **Where is Austin now?** — today's place and plan, worked out from the date (Sydney time).
- **The route** — a map of every stop.
- **The countries** — one card per country.
- **Day by day** — all 109 days, with a filter for each country.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page layout |
| `styles.css` | Look and feel |
| `data.js` | **All trip details. Edit this file to change the plan.** |
| `app.js` | Builds the page from `data.js` |

## How to update the plan

1. Open `data.js`.
2. Find the day in the `DAYS` list. Each line is: `[date, country id, place, notes, tbc]`.
3. Change the text. Remove `, true` at the end of a line when a plan is fixed (this removes the **TBC** tag).
4. Commit and push.

## How to view it

- Open `index.html` in a web browser, or
- Turn on GitHub Pages: **Settings → Pages → Branch: `main` / root → Save**.

This site is for family and friends. It shows places and plans only. Accommodation, transport, booking details and costs are not on the site on purpose. Keep them in the private trip planner sheet.
