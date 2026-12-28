import type { CityLocation } from "./smallGraph.ts";

/**
 * Karachi locations. Coordinates are approximate centres of each area or landmark.
 * Each one becomes a vertex in the city graph (see cityGraph.ts).
 */
export const KARACHI_LOCATIONS: CityLocation[] = [
  // Old city & downtown
  { id: "saddar", name: "Saddar", lat: 24.856, lng: 67.024, category: "commercial", description: "Historic downtown shopping district." },
  { id: "empress-market", name: "Empress Market", lat: 24.8607, lng: 67.0302, category: "landmark", description: "Victorian-era market hall built in 1889." },
  { id: "burns-road", name: "Burns Road", lat: 24.8579, lng: 67.0152, category: "commercial", description: "Karachi's famous food street." },
  { id: "ii-chundrigar", name: "I.I. Chundrigar Road", lat: 24.8497, lng: 67.008, category: "commercial", description: "The city's financial district and stock exchange." },
  { id: "frere-hall", name: "Frere Hall", lat: 24.8473, lng: 67.0333, category: "landmark", description: "Colonial-era hall and gardens on Fatima Jinnah Road." },
  { id: "cantt-station", name: "Karachi Cantt Station", lat: 24.8462, lng: 67.0418, category: "transport", description: "Main intercity railway station." },
  { id: "mazar-e-quaid", name: "Mazar-e-Quaid", lat: 24.8753, lng: 67.0401, category: "landmark", description: "Mausoleum of Muhammad Ali Jinnah." },
  { id: "lyari", name: "Lyari", lat: 24.8638, lng: 66.9975, category: "neighborhood", description: "One of the oldest neighbourhoods in the city." },
  { id: "port-grand", name: "Port Grand", lat: 24.845, lng: 66.991, category: "coastal", description: "Food and leisure strip on the old Native Jetty Bridge." },
  { id: "manora", name: "Manora Island", lat: 24.7985, lng: 66.9737, category: "coastal", description: "Reached by ferry only - it has no road link in this graph." },

  // Clifton & DHA
  { id: "teen-talwar", name: "Teen Talwar", lat: 24.834, lng: 67.0335, category: "landmark", description: "Three Swords monument roundabout in Clifton." },
  { id: "clifton", name: "Clifton", lat: 24.8177, lng: 67.0272, category: "neighborhood", description: "Seaside residential and commercial area." },
  { id: "dolmen-clifton", name: "Dolmen Mall Clifton", lat: 24.8022, lng: 67.0306, category: "commercial", description: "Large mall facing the sea." },
  { id: "sea-view", name: "Sea View", lat: 24.7935, lng: 67.05, category: "coastal", description: "Clifton Beach promenade." },
  { id: "dha", name: "DHA", lat: 24.805, lng: 67.067, category: "neighborhood", description: "Defence Housing Authority residential area." },

  // Central / PECHS / Shahrah-e-Faisal corridor
  { id: "shahrah-e-faisal", name: "Shahrah-e-Faisal (Nursery)", lat: 24.8634, lng: 67.0727, category: "transport", description: "The city's main artery, here at Nursery." },
  { id: "tariq-road", name: "Tariq Road", lat: 24.8723, lng: 67.061, category: "commercial", description: "Busy shopping street in PECHS." },
  { id: "bahadurabad", name: "Bahadurabad", lat: 24.8826, lng: 67.069, category: "neighborhood", description: "Residential area known for its chowrangi and food spots." },
  { id: "karsaz", name: "Karsaz", lat: 24.8783, lng: 67.0925, category: "transport", description: "Junction of Shahrah-e-Faisal and Shaheed-e-Millat Road." },
  { id: "drigh-road", name: "Drigh Road", lat: 24.8867, lng: 67.1235, category: "transport", description: "Railway station and Shahrah-e-Faisal junction." },
  { id: "shah-faisal", name: "Shah Faisal Colony", lat: 24.879, lng: 67.155, category: "neighborhood", description: "Residential area next to the airport." },
  { id: "airport", name: "Jinnah International Airport", lat: 24.9065, lng: 67.1608, category: "transport", description: "Karachi's main international airport." },
  { id: "model-colony", name: "Model Colony", lat: 24.889, lng: 67.183, category: "neighborhood", description: "Residential area beside Malir Halt." },
  { id: "malir", name: "Malir", lat: 24.8935, lng: 67.205, category: "neighborhood", description: "Large district in the east of the city." },
  { id: "landhi", name: "Landhi", lat: 24.851, lng: 67.21, category: "industrial", description: "Industrial and residential area on the National Highway." },
  { id: "korangi", name: "Korangi", lat: 24.835, lng: 67.12, category: "industrial", description: "Major industrial area." },

  // University Road & east
  { id: "hassan-square", name: "Hassan Square", lat: 24.9043, lng: 67.0885, category: "transport", description: "Interchange on University Road." },
  { id: "expo-centre", name: "Expo Centre Karachi", lat: 24.9028, lng: 67.0775, category: "landmark", description: "Exhibition and convention centre." },
  { id: "gulshan", name: "Gulshan-e-Iqbal", lat: 24.9177, lng: 67.0973, category: "neighborhood", description: "Large residential area around NIPA Chowrangi." },
  { id: "ned-university", name: "NED University", lat: 24.9333, lng: 67.111, category: "education", description: "NED University of Engineering & Technology." },
  { id: "karachi-university", name: "Karachi University", lat: 24.9418, lng: 67.1203, category: "education", description: "University of Karachi main campus." },
  { id: "johar", name: "Gulistan-e-Johar", lat: 24.9139, lng: 67.1294, category: "neighborhood", description: "Residential area east of Gulshan." },
  { id: "safoora", name: "Safoora Chowrangi", lat: 24.9434, lng: 67.1522, category: "transport", description: "Roundabout at the end of University Road." },

  // North & west
  { id: "luckyone", name: "LuckyOne Mall", lat: 24.9327, lng: 67.087, category: "commercial", description: "One of the largest malls in the country." },
  { id: "water-pump", name: "Water Pump", lat: 24.922, lng: 67.065, category: "transport", description: "Chowrangi on Shahrah-e-Pakistan in F.B. Area." },
  { id: "liaquatabad", name: "Liaquatabad", lat: 24.905, lng: 67.045, category: "neighborhood", description: "Dense residential and market area." },
  { id: "nazimabad", name: "Nazimabad", lat: 24.91, lng: 67.031, category: "neighborhood", description: "Planned residential area from the 1950s." },
  { id: "north-nazimabad", name: "North Nazimabad", lat: 24.942, lng: 67.043, category: "neighborhood", description: "Residential area along Shahrah-e-Sher Shah Suri." },
  { id: "site", name: "SITE Area", lat: 24.896, lng: 67.003, category: "industrial", description: "Sindh Industrial Trading Estate." },
];
