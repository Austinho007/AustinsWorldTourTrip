(function () {
  "use strict";

  const DAY_MS = 24 * 60 * 60 * 1000;
  const legById = Object.fromEntries(LEGS.map((l) => [l.id, l]));

  // Dates are compared in Sydney time, so "today" matches Austin's home calendar.
  function todayIso() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date());
    return parts; // YYYY-MM-DD
  }
  const toDate = (iso) => new Date(iso + "T00:00:00Z");
  const fmt = (iso, opts) =>
    toDate(iso).toLocaleDateString("en-AU", Object.assign({ timeZone: "UTC" }, opts));
  const fmtShort = (iso) => fmt(iso, { day: "numeric", month: "short" });

  const days = DAYS.map(([date, leg, place, notes, tbc]) => ({ date, leg, place, notes, tbc: !!tbc }));
  const today = todayIso();
  const totalDays = Math.round((toDate(TRIP.end) - toDate(TRIP.start)) / DAY_MS) + 1;

  // ---- Stats ----
  const countries = LEGS.filter((l) => l.id !== "home").length;
  const stops = new Set(LEGS.flatMap((l) => l.stops.map((s) => s.name))).size;
  const stats = [
    [totalDays, "days"],
    [countries, "countries"],
    [stops, "stops"],
    [4, "continents"],
  ];
  document.getElementById("stats").innerHTML = stats
    .map(([n, label]) => `<li><strong>${n}</strong><span>${label}</span></li>`)
    .join("");

  // ---- Where is Austin now ----
  const nowCard = document.getElementById("now-card");
  const idx = days.findIndex((d) => d.date === today);
  let progress = 0;
  if (today < TRIP.start) {
    const left = Math.round((toDate(TRIP.start) - toDate(today)) / DAY_MS);
    nowCard.innerHTML = `<p class="now-place">Still in Sydney 🇦🇺</p>
      <p class="now-meta">${left} day${left === 1 ? "" : "s"} until take-off on ${fmt(TRIP.start, { day: "numeric", month: "long", year: "numeric" })}.</p>`;
  } else if (today > TRIP.end) {
    progress = 100;
    nowCard.innerHTML = `<p class="now-place">Home in Sydney 🏁</p>
      <p class="now-meta">The trip finished on ${fmt(TRIP.end, { day: "numeric", month: "long", year: "numeric" })}. ${totalDays} days, ${countries} countries.</p>`;
  } else if (idx >= 0) {
    const d = days[idx];
    const leg = legById[d.leg];
    const next = days.slice(idx + 1).find((x) => x.place !== d.place);
    progress = ((idx + 1) / totalDays) * 100;
    nowCard.style.borderLeftColor = leg.colour;
    nowCard.innerHTML = `<p class="now-place">${leg.flag} ${d.place}${d.tbc ? '<span class="tag tbc">TBC</span>' : ""}</p>
      <p class="now-meta">Day ${idx + 1} of ${totalDays} · ${fmt(d.date, { weekday: "long", day: "numeric", month: "long" })} · ${leg.country}</p>
      <p>${d.notes}</p>
      ${next ? `<p class="now-next">Next: <strong>${next.place}</strong> on ${fmt(next.date, { weekday: "short", day: "numeric", month: "short" })}</p>` : ""}`;
  }
  document.getElementById("progress-bar").style.width = progress.toFixed(1) + "%";
  document.getElementById("progress-label").textContent = `${Math.round(progress)}% of the trip done`;

  // ---- Map ----
  if (window.L) {
    const map = L.map("map", { worldCopyJump: true, scrollWheelZoom: false });
    // Standard OpenStreetMap tiles: no API key needed. The attribution must stay visible.
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // Start in Sydney, then each leg's stops in order, then home.
    const route = [{ name: "Sydney", lat: -33.8688, lng: 151.2093, colour: "#6c757d" }];
    LEGS.forEach((leg) => leg.stops.forEach((s) => route.push(Object.assign({ colour: leg.colour, leg }, s))));

    // Keep longitudes continuous so the LA → Sydney line crosses the Pacific.
    let prevLng = route[0].lng;
    const pts = route.map((s) => {
      let lng = s.lng;
      while (lng - prevLng > 180) lng -= 360;
      while (prevLng - lng > 180) lng += 360;
      prevLng = lng;
      return [s.lat, lng];
    });

    for (let i = 1; i < pts.length; i++) {
      L.polyline([pts[i - 1], pts[i]], { color: route[i].colour, weight: 3, opacity: .8, dashArray: "6 6" }).addTo(map);
    }
    route.forEach((s, i) => {
      const label = i === 0 ? "<br>Start" : i === route.length - 1 ? "<br>🏁 Finish" : `<br>${s.leg.flag} ${s.leg.country}`;
      L.circleMarker(pts[i], { radius: 6, color: "#fff", weight: 2, fillColor: s.colour, fillOpacity: 1 })
        .bindPopup(`<strong>${s.name}</strong>${label}`)
        .addTo(map);
    });
    map.fitBounds(L.latLngBounds(pts), { padding: [20, 20] });
  } else {
    const mapEl = document.getElementById("map");
    mapEl.style.height = "auto";
    mapEl.style.padding = "1rem 1.25rem";
    mapEl.style.background = "#fff";
    mapEl.innerHTML = `<p><strong>The map could not load.</strong> The route:</p><p>Sydney → ${LEGS.flatMap((l) => l.stops.map((s) => s.name)).join(" → ")}</p>`;
  }

  // ---- Countries ----
  const currentLeg = idx >= 0 ? days[idx].leg : null;
  document.getElementById("legs-grid").innerHTML = LEGS.map((leg) => {
    const n = days.filter((d) => d.leg === leg.id).length;
    return `<article class="leg${leg.id === currentLeg ? " current" : ""}" style="--leg:${leg.colour}">
      <h3>${leg.flag} ${leg.country}${leg.id === currentLeg ? '<span class="tag now">NOW</span>' : ""}</h3>
      <p class="dates">${fmtShort(leg.start)} – ${fmtShort(leg.end)} · ${n} day${n === 1 ? "" : "s"}</p>
      <p>${leg.summary}</p>
      <ul>${leg.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
      <p class="stops">${leg.stops.map((s) => s.name).join(" → ")}</p>
      <button type="button" data-leg="${leg.id}">See the days</button>
    </article>`;
  }).join("");

  // ---- Day by day ----
  const filtersEl = document.getElementById("filters");
  const daysEl = document.getElementById("days");
  let active = "all";

  function renderFilters() {
    const btns = [{ id: "all", label: "All" }].concat(LEGS.map((l) => ({ id: l.id, label: `${l.flag} ${l.country}` })));
    filtersEl.innerHTML = btns
      .map((b) => `<button type="button" data-leg="${b.id}" class="${b.id === active ? "active" : ""}">${b.label}</button>`)
      .join("");
  }

  function renderDays() {
    daysEl.innerHTML = days
      .map((d, i) => ({ d, i }))
      .filter(({ d }) => active === "all" || d.leg === active)
      .map(({ d, i }) => {
        const leg = legById[d.leg];
        const cls = d.date === today ? "today" : d.date < today ? "past" : "";
        return `<li class="day ${cls}" style="--leg:${leg.colour}" ${d.date === today ? 'id="today"' : ""}>
          <div class="day-date">${fmt(d.date, { day: "numeric", month: "short" })}<small>${fmt(d.date, { weekday: "short" })} · Day ${i + 1}</small></div>
          <div>
            <p class="day-place">${leg.flag} ${d.place}${d.tbc ? '<span class="tag tbc">TBC</span>' : ""}${d.date === today ? '<span class="tag now">TODAY</span>' : ""}</p>
            <p class="day-notes">${d.notes}</p>
          </div>
        </li>`;
      })
      .join("");
  }

  function setFilter(id, scroll) {
    active = id;
    renderFilters();
    renderDays();
    if (scroll) document.getElementById("itinerary").scrollIntoView();
  }

  filtersEl.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-leg]");
    if (b) setFilter(b.dataset.leg, false);
  });
  document.getElementById("legs-grid").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-leg]");
    if (b) setFilter(b.dataset.leg, true);
  });

  setFilter("all", false);
})();
