(() => {
  // Display location, coordinates, visits, and original region for regional totals.
  const history = [
    ["Beijing, China", 39.9, 116.41, 42],
    ["Shanghai, China", 31.23, 121.47, 37],
    ["Hangzhou, China", 30.27, 120.16, 37],
    ["Shenzhen, China", 22.54, 114.06, 42],
    ["Guangzhou, China", 23.13, 113.26, 24],
    ["Seoul, South Korea", 37.57, 126.98, 6],
    ["Tokyo, Japan", 35.68, 139.69, 3],
    ["Hong Kong, China", 22.32, 114.17, 20],
    ["Singapore, Singapore", 1.35, 103.82, 27],
    ["Melbourne, Australia", -37.81, 144.96, 54],
    ["Boston, United States", 42.36, -71.06, 24],
    ["San Francisco, United States", 37.77, -122.42, 42],
    ["Chicago, United States", 41.88, -87.63, 15],
    ["Sydney, Australia", -33.87, 151.21, 40],
    ["Canberra, Australia", -35.28, 149.13, 8],
    ["Auckland, New Zealand", -36.85, 174.76, 10, "New Zealand"],
    ["Seattle, United States", 47.61, -122.33, 14],
    ["Washington, D.C., United States", 38.91, -77.04, 8],
    ["Chongqing, China", 29.56, 106.55, 10],
    ["Chengdu, China", 30.57, 104.07, 4, "Sichuan"],
    ["Lanzhou, China", 36.06, 103.83, 10, "Gansu"],
    ["Nanjing, China", 32.06, 118.8, 5],
    ["London, United Kingdom", 51.51, -0.13, 8, "United Kingdom"],
    ["Zurich, Switzerland", 47.38, 8.54, 6, "Switzerland"],
    ["Berlin, Germany", 52.52, 13.405, 2, "Germany"],
  ];

  const figure = document.querySelector(".visitors");
  const caption = document.getElementById("visit-count");
  const live = new Map();
  let totalLabel = "";
  let selectedPlace;

  function displayLocation(rawPlace, [lat, lon]) {
    const parts = rawPlace.split(",").map(part => part.trim());
    const city = parts[0].replace(/ d\.?c\.?$/i, "");
    const country = parts.at(-1);
    const known = history.find(([label, y, x, , region]) => {
      if (rawPlace === label || (region && (region === rawPlace || (city === region && label.endsWith(", " + country))))) return true;
      return label.split(",")[0].toLowerCase() === city.toLowerCase()
        && Math.abs(lat - y) < 1 && Math.abs(lon - x) < 1;
    });
    if (known) return known;

    if (city === country) {
      const representative = visitorCountryCities.get(country);
      if (representative) {
        const [name, y, x] = representative;
        return [name + ", " + country, y, x];
      }
    }
    return [parts.length > 1 ? city + ", " + country : rawPlace, lat, lon];
  }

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
      if (/\b(?:unknown?|unkown)\b/i.test(match[2])) {
        map.removeMarkers([id]);
        if (live.delete(id)) changed = true;
        continue;
      }
      const [name, lat, lon] = displayLocation(match[2].trim(), config.latLng);
      live.set(id, { name, lat, lon, visits: Number(match[1].replaceAll(",", "")), sourceLabel: config.name });
      changed = true;
    }
    if (!changed) return;

    const places = new Map(history.map(([name, lat, lon, visits]) => [name, { name, lat, lon, visits }]));
    for (const point of live.values()) {
      const existing = places.get(point.name);
      if (existing) existing.visits += point.visits;
      else places.set(point.name, { ...point });
    }

    // Draw large points first so nearby smaller points remain reachable.
    const sorted = [...places.values()].sort((a, b) => b.visits - a.visits);
    const maxVisits = sorted[0].visits;
    const markers = {};
    let total = 0;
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
