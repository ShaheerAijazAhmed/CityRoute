/**
 * Step 1 of the data pipeline: download raw OpenStreetMap data for a city
 * from the Overpass API (free, no key) into scripts/osm/raw/.
 *
 *   node scripts/osm/fetch-osm.mjs karachi
 *
 * Then run build-graph.mjs to turn it into the app's road graph.
 * Data © OpenStreetMap contributors, ODbL.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { CITY_BOUNDS } from "./cities.mjs";

const city = process.argv[2] ?? "karachi";
const b = CITY_BOUNDS[city];
if (!b) throw new Error(`Unknown city "${city}". Known: ${Object.keys(CITY_BOUNDS).join(", ")}`);
const bbox = `${b.south},${b.west},${b.north},${b.east}`;

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

const ROADS = `[out:json][timeout:240];
way["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"](${bbox});
out body geom;`;

const PLACES = `[out:json][timeout:180];
(
  nwr["amenity"~"^(university|college|hospital|bus_station|ferry_terminal)$"]["name"](${bbox});
  nwr["shop"="mall"]["name"](${bbox});
  nwr["tourism"~"^(attraction|museum|zoo|theme_park|hotel)$"]["name"](${bbox});
  nwr["leisure"~"^(park|stadium|marina)$"]["name"](${bbox});
  nwr["aeroway"="aerodrome"]["name"](${bbox});
  nwr["railway"="station"]["name"](${bbox});
  nwr["historic"]["name"](${bbox});
  node["place"~"^(suburb|neighbourhood|quarter|town)$"]["name"](${bbox});
  nwr["amenity"="place_of_worship"]["name"]["wikidata"](${bbox});
  nwr["office"="government"]["name"]["wikidata"](${bbox});
);
out center tags;`;

async function overpass(query, label) {
  for (const url of ENDPOINTS) {
    try {
      process.stdout.write(`${label}: ${new URL(url).host} ... `);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "CityRoute-DSA-student-project/1.0" },
        body: "data=" + encodeURIComponent(query),
        signal: AbortSignal.timeout(300_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      console.log(`${json.elements.length} elements`);
      return json;
    } catch (err) {
      console.log(`failed (${err.message})`);
    }
  }
  throw new Error(`All Overpass servers failed for ${label}`);
}

mkdirSync("scripts/osm/raw", { recursive: true });
const roads = await overpass(ROADS, "roads");
writeFileSync(`scripts/osm/raw/${city}-roads.json`, JSON.stringify(roads));
const places = await overpass(PLACES, "places");
writeFileSync(`scripts/osm/raw/${city}-places.json`, JSON.stringify(places));
console.log("saved raw data to scripts/osm/raw/");
