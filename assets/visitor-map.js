(() => {
  // City, latitude, longitude, and visits recorded before the current tracker.
  const history = [
    ["Beijing", 39.90, 116.41, 52],
    ["Shanghai", 31.23, 121.47, 47],
    ["Hangzhou", 30.27, 120.16, 37],
    ["Shenzhen", 22.54, 114.06, 22],
    ["Hong Kong", 22.32, 114.17, 20],
    ["Singapore", 1.35, 103.82, 27],
    ["Melbourne", -37.81, 144.96, 64],
    ["Boston", 42.36, -71.06, 24],
    ["San Francisco", 37.77, -122.42, 42],
    ["Chicago", 41.88, -87.63, 15],
    ["Canberra", -35.28, 149.13, 8],
    ["Seattle", 47.61, -122.33, 14],
  ];

  const figure = document.querySelector(".visitors");
  const caption = document.getElementById("visit-count");

  function mergeVisits() {
    const map = window.vmap_jq?.(figure.querySelector(".jvectormap-container")).data("mapObject");
    if (!map) return;
    observer.disconnect();

    const series = map.series.markers[0];
    const counts = { ...series.values };
    const additions = {};
    for (const [city, lat, lon, visits] of history) {
      const existing = Object.entries(map.markers).find(([, { config }]) => {
        const place = config.name.replace(/^[\d,]+ visits? from /i, "").split(",")[0];
        return place.toLowerCase() === city.toLowerCase()
          && Math.abs(config.latLng[0] - lat) < 1 && Math.abs(config.latLng[1] - lon) < 1;
      });
      if (existing) {
        const [id, { config }] = existing;
        counts[id] = Number(counts[id]) + visits;
        config.name = config.name.replace(/^[\d,]+ visits?/, counts[id] + " visits");
      } else {
        const id = "history-" + city.toLowerCase().replaceAll(" ", "-");
        counts[id] = visits;
        additions[id] = { latLng: [lat, lon], name: visits + " visits from " + city };
      }
    }

    // Let the widget scale all points together using its native marker sizes.
    const values = Object.values(counts).map(Number);
    series.params.min = Math.min(...values);
    series.params.max = Math.max(...values);
    map.addMarkers(additions, [counts]);
    const total = values.reduce((sum, n) => sum + n, 0).toLocaleString("en") + " visits";
    caption.textContent = total;

    // On touchscreens a tap selects a point inside the widget's profile link.
    figure.addEventListener("click", event => {
      const dot = event.target.closest(".jvectormap-marker");
      if (!dot || !matchMedia("(hover: none)").matches) return;
      event.preventDefault();
      caption.textContent = map.markers[dot.getAttribute("data-index")].config.name + " · " + total;
    });
  }

  // The tracker loads jQuery and creates its vector map asynchronously.
  const observer = new MutationObserver(mergeVisits);
  observer.observe(figure, { childList: true, subtree: true });
  mergeVisits();
})();
