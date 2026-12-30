const API_URL = new URLSearchParams(location.search).get("api");
const SERBIA_CENTER = [44.0165, 21.0059];

const status = document.querySelector("#status");
const townInput = document.querySelector("#town");
const verifiedInput = document.querySelector("#verified");
const minPointsInput = document.querySelector("#minPoints");

const map = L.map("map").setView(SERBIA_CENTER, 7);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

const markers = L.markerClusterGroup({
  showCoverageOnHover: false,
  spiderfyOnMaxZoom: true,
  maxClusterRadius: 80
}).addTo(map);

let allChargers = [];

const orNA = (value) =>
  value === undefined || value === null || value === ""
    ? "N/A"
    : value;

const popupFor = (charger) => {
  const popup = document.createElement("div");

  const rows = [
    ["Naziv", orNA(charger.title)],
    ["Adresa", orNA(charger.addressLine1)],
    [
      "Grad",
      `${orNA(charger.townRaw ?? charger.town)}, ${orNA(charger.postcode)}`,
    ],
    [
      "Verifikovan",
      charger.isRecentlyVerified === undefined
        ? "N/A"
        : charger.isRecentlyVerified
          ? "Da"
          : "Ne",
    ],
    ["Broj priključaka", orNA(charger.numberOfPoints)],
    ["ID", orNA(charger.chargerId)],
  ];

  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.textContent = `${label}: ${value}`;
    popup.append(row);
  }

  return popup;
};

const filterChargers = () => {
  const onlyVerified = verifiedInput.checked;
  const minPoints = Number(minPointsInput.value);

  return allChargers.filter((charger) => {
    const verified =
      !onlyVerified || charger.isRecentlyVerified === true;

    const enoughPoints =
      Number(charger.numberOfPoints || 0) >= minPoints;

    return verified && enoughPoints;
  });
};

const showChargers = (chargers) => {
  markers.clearLayers();

  for (const charger of chargers) {
    L.marker([charger.latitude, charger.longitude])
      .bindPopup(popupFor(charger))
      .addTo(markers);
  }

  if (chargers.length > 0) {
    map.fitBounds(
      chargers.map((charger) => [
        charger.latitude,
        charger.longitude,
      ]),
      { padding: [40, 40] }
    );
  } else {
    map.setView(SERBIA_CENTER, 7);
  }

  status.textContent = `Prikazano ${chargers.length} od ${allChargers.length} punjača`;
};

const applyFilters = () => {
  const filteredChargers = filterChargers();
  showChargers(filteredChargers);
};

const loadChargers = async (town) => {
  const params = new URLSearchParams();

  if (town.trim()) {
    params.set("town", town.trim());
  }

  const url = `${API_URL}/chargers${params.toString() ? `?${params}` : ""}`;

  status.textContent = "Učitavanje punjača...";

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Greška prilikom učitavanja punjača.");
  }

  allChargers = data.chargers;
  applyFilters();
};

document.querySelector("#search").addEventListener("submit", (event) => {
  event.preventDefault();

  loadChargers(townInput.value).catch((error) => {
    status.textContent = `Greška: ${error.message}`;
    console.error(error);
  });
});

verifiedInput.addEventListener("change", applyFilters);
minPointsInput.addEventListener("change", applyFilters);

if (!API_URL) {
  status.textContent =
    "Dodaj ?api=<URL iz npm run url> na kraj adrese stranice.";
} else {
  loadChargers("").catch((error) => {
    status.textContent = `Greška: ${error.message}`;
    console.error(error);
  });
}