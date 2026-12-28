import type { RoadDefinition } from "./smallGraph.ts";

/**
 * Karachi road links between the locations. Every entry is a two-way road.
 * Lengths and times are estimated from coordinates - this is a simplified,
 * simulated road network, not real street geometry.
 */
export const KARACHI_ROADS: RoadDefinition[] = [
  // Downtown
  { from: "saddar", to: "empress-market", road: "Preedy Street", roadClass: "local" },
  { from: "saddar", to: "burns-road", road: "Shahrah-e-Liaquat", roadClass: "local" },
  { from: "saddar", to: "frere-hall", road: "Abdullah Haroon Road", roadClass: "local" },
  { from: "burns-road", to: "ii-chundrigar", road: "Shahrah-e-Liaquat", roadClass: "local" },
  { from: "burns-road", to: "lyari", road: "M.A. Jinnah Road", roadClass: "arterial" },
  { from: "ii-chundrigar", to: "frere-hall", road: "Dr. Ziauddin Ahmed Road", roadClass: "local" },
  { from: "ii-chundrigar", to: "port-grand", road: "Native Jetty Bridge Road", roadClass: "arterial" },
  { from: "ii-chundrigar", to: "lyari", road: "Mirza Adam Khan Road", roadClass: "local" },
  { from: "frere-hall", to: "cantt-station", road: "Club Road", roadClass: "local" },
  { from: "empress-market", to: "mazar-e-quaid", road: "M.A. Jinnah Road", roadClass: "arterial" },
  { from: "empress-market", to: "cantt-station", road: "Sarwar Shaheed Road", roadClass: "local" },
  { from: "lyari", to: "port-grand", road: "Mauripur Road", roadClass: "arterial" },
  { from: "lyari", to: "site", road: "Lyari Expressway", roadClass: "highway", curvature: 1.2 },

  // Clifton & DHA
  { from: "cantt-station", to: "teen-talwar", road: "Clifton Bridge", roadClass: "arterial" },
  { from: "frere-hall", to: "teen-talwar", road: "Abdullah Shah Ghazi Road", roadClass: "arterial" },
  { from: "port-grand", to: "clifton", road: "Mai Kolachi Bypass", roadClass: "highway", curvature: 1.25 },
  { from: "teen-talwar", to: "clifton", road: "Khayaban-e-Saadi", roadClass: "local" },
  { from: "teen-talwar", to: "dha", road: "Khayaban-e-Ittehad", roadClass: "arterial" },
  { from: "clifton", to: "dolmen-clifton", road: "Khayaban-e-Shamsheer", roadClass: "local" },
  { from: "dolmen-clifton", to: "sea-view", road: "Beach Avenue", roadClass: "local" },
  { from: "sea-view", to: "dha", road: "Khayaban-e-Jami", roadClass: "local" },
  { from: "dha", to: "korangi", road: "Korangi Road", roadClass: "arterial" },

  // Shahrah-e-Faisal corridor
  { from: "cantt-station", to: "shahrah-e-faisal", road: "Shahrah-e-Faisal", roadClass: "highway", curvature: 1.2 },
  { from: "shahrah-e-faisal", to: "tariq-road", road: "Allama Iqbal Road", roadClass: "local" },
  { from: "shahrah-e-faisal", to: "karsaz", road: "Shahrah-e-Faisal", roadClass: "highway", curvature: 1.15 },
  { from: "shahrah-e-faisal", to: "dha", road: "Korangi Road Link", roadClass: "arterial", curvature: 1.4 },
  { from: "karsaz", to: "drigh-road", road: "Shahrah-e-Faisal", roadClass: "highway", curvature: 1.15 },
  { from: "drigh-road", to: "shah-faisal", road: "Shahrah-e-Faisal", roadClass: "highway", curvature: 1.15 },
  { from: "shah-faisal", to: "airport", road: "Shahrah-e-Faisal", roadClass: "highway", curvature: 1.2 },
  { from: "airport", to: "model-colony", road: "Malir Halt Road", roadClass: "arterial" },
  { from: "model-colony", to: "malir", road: "National Highway (N-5)", roadClass: "highway" },
  { from: "malir", to: "landhi", road: "National Highway (N-5)", roadClass: "highway" },
  { from: "landhi", to: "korangi", road: "Korangi Industrial Road", roadClass: "arterial" },
  { from: "korangi", to: "shah-faisal", road: "Korangi Crossing Road", roadClass: "arterial" },

  // PECHS & central
  { from: "mazar-e-quaid", to: "tariq-road", road: "Shahrah-e-Quaideen", roadClass: "arterial" },
  { from: "tariq-road", to: "bahadurabad", road: "Shaheed-e-Millat Road", roadClass: "local" },
  { from: "bahadurabad", to: "karsaz", road: "Shaheed-e-Millat Road", roadClass: "arterial" },
  { from: "bahadurabad", to: "hassan-square", road: "Sir Shah Suleman Road", roadClass: "arterial" },
  { from: "mazar-e-quaid", to: "liaquatabad", road: "Shahrah-e-Pakistan", roadClass: "arterial" },

  // University Road & east
  { from: "hassan-square", to: "expo-centre", road: "University Road", roadClass: "arterial" },
  { from: "hassan-square", to: "gulshan", road: "University Road", roadClass: "arterial" },
  { from: "gulshan", to: "ned-university", road: "University Road", roadClass: "arterial" },
  { from: "ned-university", to: "karachi-university", road: "University Road", roadClass: "arterial" },
  { from: "karachi-university", to: "safoora", road: "University Road", roadClass: "arterial" },
  { from: "gulshan", to: "johar", road: "Rashid Minhas Road", roadClass: "arterial" },
  { from: "johar", to: "drigh-road", road: "Rashid Minhas Road", roadClass: "arterial" },
  { from: "johar", to: "safoora", road: "Johar Main Road", roadClass: "local" },
  { from: "safoora", to: "malir", road: "Malir Cantt Road", roadClass: "arterial", curvature: 1.35 },
  { from: "johar", to: "airport", road: "Jinnah Avenue", roadClass: "arterial", curvature: 1.4 },

  // North & west
  { from: "gulshan", to: "luckyone", road: "Rashid Minhas Road", roadClass: "arterial" },
  { from: "luckyone", to: "water-pump", road: "Aisha Manzil Road", roadClass: "local" },
  { from: "water-pump", to: "liaquatabad", road: "Shahrah-e-Pakistan", roadClass: "arterial" },
  { from: "water-pump", to: "north-nazimabad", road: "Sakhi Hassan Road", roadClass: "local" },
  { from: "liaquatabad", to: "nazimabad", road: "Nazimabad Road", roadClass: "local" },
  { from: "liaquatabad", to: "expo-centre", road: "Sir Shah Suleman Road", roadClass: "arterial" },
  { from: "nazimabad", to: "mazar-e-quaid", road: "Garden Road", roadClass: "local" },
  { from: "nazimabad", to: "site", road: "Manghopir Road", roadClass: "local" },
  { from: "site", to: "north-nazimabad", road: "Manghopir Road", roadClass: "local" },
];
