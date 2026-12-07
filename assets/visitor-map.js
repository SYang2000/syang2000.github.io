(() => {
  // Historical visits. Province- and country-level entries use representative coordinates.
  const history = [
    ["Beijing", 39.90, 116.41, 52],
    ["Shanghai", 31.23, 121.47, 47],
    ["Hangzhou", 30.27, 120.16, 37],
    ["Shenzhen", 22.54, 114.06, 34],
    ["Hong Kong", 22.32, 114.17, 20],
    ["Singapore", 1.35, 103.82, 27],
    ["Melbourne", -37.81, 144.96, 64],
    ["Boston", 42.36, -71.06, 24],
    ["San Francisco", 37.77, -122.42, 42],
    ["Chicago", 41.88, -87.63, 15],
    ["Canberra", -35.28, 149.13, 8],
    ["New Zealand", -41.5, 172.8, 10],
    ["Seattle", 47.61, -122.33, 14],
    ["Washington, D.C.", 38.91, -77.04, 8],
    ["Chongqing", 29.56, 106.55, 10],
    ["Sichuan", 30.62, 102.71, 4],
    ["Gansu", 36.06, 103.83, 10],
    ["Nanjing", 32.06, 118.80, 5],
    ["United Kingdom", 54.3, -2.5, 8],
    ["Switzerland", 46.82, 8.23, 6],
    ["Germany", 51.17, 10.45, 2],
  ];

  const figure = document.querySelector(".visitors");
  const caption = document.getElementById("visit-count");
  const live = new Map();
  let totalLabel = "";
  let selectedPlace;

  function refresh() {
    const map = window.vmap_jq?.(figure.querySelector(".jvectormap-container")).data("mapObject");
    if (!map) return;

    let changed = !figure.classList.contains("unified");
    for (const [id, { config }] of Object.entries(map.markers)) {
      if (id.startsWith("place-")) continue;
      // The widget repeatedly recreates the same recent marker during its blink animation.
      if (live.get(id)?.sourceLabel === config.name) continue;
      const match = /^([\d,]+) (?:recent )?visits? from (.+)$/i.exec(config.name);
      if (!match) continue;
      const [lat, lon] = config.latLng;
      const place = match[2];
      const city = place.split(",")[0].trim().toLowerCase();
      const known = history.find(([name, y, x]) =>
        (name.split(",")[0].toLowerCase() === city || (name === "Washington, D.C." && /^washington d\.?c\.?$/i.test(city)))
        && Math.abs(lat - y) < 1 && Math.abs(lon - x) < 1);
      live.set(id, { name: known?.[0] ?? place, lat, lon, visits: Number(match[1].replaceAll(",", "")), sourceLabel: config.name });
      changed = true;
    }
    if (!changed) return;

    const places = new Map(history.map(([name, lat, lon, visits]) => [name, { name, lat, lon, visits }]));
    let unlocatedVisits = 0;
    for (const point of live.values()) {
      if (/^unknown(?: location)?$/i.test(point.name.trim())) {
        unlocatedVisits += point.visits;
        continue;
      }
      const existing = places.get(point.name);
      if (existing) existing.visits += point.visits;
      else places.set(point.name, { ...point });
    }

    // Draw large points first so nearby smaller points remain reachable.
    const sorted = [...places.values()].sort((a, b) => b.visits - a.visits);
    const maxVisits = sorted[0].visits;
    const markers = {};
    let total = unlocatedVisits;
    for (const { name, lat, lon, visits } of sorted) {
      const label = name + " · " + visits.toLocaleString("en") + (visits === 1 ? " visit" : " visits");
      markers["place-" + name] = {
        latLng: [lat, lon],
        name: label,
        style: { r: 1.8 + 5.4 * Math.sqrt(visits / maxVisits) },
      };
      total += visits;
    }
    map.removeMarkers(Object.keys(map.markers).filter(id => id.startsWith("place-")));
    map.addMarkers(markers);
    figure.classList.add("unified");
    totalLabel = total.toLocaleString("en") + " visits";
    caption.textContent = selectedPlace && markers[selectedPlace]
      ? markers[selectedPlace].name + " · " + totalLabel : totalLabel;
  }

  // Watch for the initial map and the widget's subsequent recent-visit batch.
  new MutationObserver(refresh).observe(figure, { childList: true, subtree: true });
  refresh();

  figure.addEventListener("click", event => {
    const dot = event.target.closest(".jvectormap-marker");
    if (!dot || !matchMedia("(hover: none)").matches) return;
    event.preventDefault();
    selectedPlace = dot.getAttribute("data-index");
    const map = window.vmap_jq(figure.querySelector(".jvectormap-container")).data("mapObject");
    caption.textContent = map.markers[selectedPlace].config.name + " · " + totalLabel;
  });
})();
