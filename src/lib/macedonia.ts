export const NORTH_MACEDONIA_CITIES = [
  "Shkup",
  "Tetovë",
  "Gostivar",
  "Kumanovë",
  "Strugë",
  "Ohër",
  "Kërçovë",
  "Manastir",
  "Prilep",
  "Veles",
  "Shtip",
  "Koçan",
  "Strumicë",
  "Kavadar",
  "Gjevgjeli",
  "Dibër",
  "Kriva Pallankë",
  "Sveti Nikollë",
];

// Approx coordinates (lat, lng) for nearest-city geolocation
export const MK_CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  "Shkup": { lat: 41.9981, lng: 21.4254 },
  "Tetovë": { lat: 42.0106, lng: 20.9714 },
  "Gostivar": { lat: 41.7972, lng: 20.9081 },
  "Kumanovë": { lat: 42.1322, lng: 21.7144 },
  "Strugë": { lat: 41.1775, lng: 20.6781 },
  "Ohër": { lat: 41.1172, lng: 20.8019 },
  "Kërçovë": { lat: 41.5147, lng: 20.9697 },
  "Manastir": { lat: 41.0314, lng: 21.3347 },
  "Prilep": { lat: 41.3464, lng: 21.5544 },
  "Veles": { lat: 41.7150, lng: 21.7753 },
  "Shtip": { lat: 41.7464, lng: 22.1958 },
  "Koçan": { lat: 41.9172, lng: 22.4128 },
  "Strumicë": { lat: 41.4378, lng: 22.6433 },
  "Kavadar": { lat: 41.4331, lng: 22.0119 },
  "Gjevgjeli": { lat: 41.1408, lng: 22.5028 },
  "Dibër": { lat: 41.5267, lng: 20.5239 },
  "Kriva Pallankë": { lat: 42.2036, lng: 22.3325 },
  "Sveti Nikollë": { lat: 41.8642, lng: 21.9472 },
};

export function nearestMkCity(lat: number, lng: number): string {
  let best = DEFAULT_MK_CITY;
  let bestDist = Infinity;
  for (const [city, c] of Object.entries(MK_CITY_COORDS)) {
    const dx = (c.lat - lat);
    const dy = (c.lng - lng);
    const d = dx * dx + dy * dy;
    if (d < bestDist) { bestDist = d; best = city; }
  }
  return best;
}

export const DEFAULT_MK_CITY = NORTH_MACEDONIA_CITIES[0];

export function normalizeMkCity(city?: string | null) {
  if (!city) return DEFAULT_MK_CITY;
  const normalized = city.trim().toLowerCase();
  return (
    NORTH_MACEDONIA_CITIES.find((item) => item.toLowerCase() === normalized) ??
    DEFAULT_MK_CITY
  );
}