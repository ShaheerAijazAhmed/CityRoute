import { Utensils, Building, Bus, Church, GraduationCap, Hotel, Landmark, MapPin, ShoppingBag, Stethoscope, Trees, type LucideIcon } from "lucide-react";
import type { PlaceCategory } from "../types/location.ts";

export interface CategoryMeta {
  label: string;
  color: string;
  icon: LucideIcon;
}

export const CATEGORY_META: Record<PlaceCategory, CategoryMeta> = {
  landmark: { label: "Landmark", color: "#e37400", icon: Landmark },
  area: { label: "Area", color: "#5f6368", icon: MapPin },
  education: { label: "Education", color: "#7b1fa2", icon: GraduationCap },
  health: { label: "Hospital", color: "#d93025", icon: Stethoscope },
  shopping: { label: "Shopping", color: "#c2185b", icon: ShoppingBag },
  transport: { label: "Transport", color: "#1a73e8", icon: Bus },
  park: { label: "Park & beach", color: "#188038", icon: Trees },
  hotel: { label: "Hotel", color: "#e8710a", icon: Hotel },
  worship: { label: "Place of worship", color: "#00897b", icon: Church },
};

export const FALLBACK_CATEGORY: CategoryMeta = { label: "Place", color: "#5f6368", icon: Building };

/** Quick "search nearby" chips on top of the map. Restaurants come from Nominatim; the rest from the city data. */
export const CHIPS: { id: string; label: string; icon: LucideIcon; category?: PlaceCategory; query?: string }[] = [
  { id: "restaurant", label: "Restaurants", icon: Utensils, query: "restaurant" },
  { id: "education", label: "Universities", icon: GraduationCap, category: "education" },
  { id: "health", label: "Hospitals", icon: Stethoscope, category: "health" },
  { id: "shopping", label: "Shopping", icon: ShoppingBag, category: "shopping" },
  { id: "park", label: "Parks", icon: Trees, category: "park" },
  { id: "hotel", label: "Hotels", icon: Hotel, category: "hotel" },
  { id: "transport", label: "Transport", icon: Bus, category: "transport" },
  { id: "landmark", label: "Landmarks", icon: Landmark, category: "landmark" },
];
