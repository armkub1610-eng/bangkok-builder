import { services as b } from "../config/balance";
import type { Tool } from "../sim/city";

// Build menu: every tool the player can build, in Thai categories. A tool is locked only by the
// city level (balance services.locks), never by complaints.
export type Category = { id: string; tools: Tool[] };
export const categories: Category[] = [
  { id: "roads", tools: ["soi", "road", "avenue", "boulevard", "expressway", "walk", "lamp", "signal"] },
  { id: "utilities", tools: ["water", "plant", "solar", "gas", "buried", "sewage", "pipe", "pump", "pond", "levee", "tunnel"] },
  { id: "waste", tools: ["bin", "truck", "transfer", "recycle", "burn", "dump"] },
  { id: "services", tools: ["police", "station", "fire", "brigade", "clinic", "hospital", "school", "secondary", "university", "park", "tree", "cctv"] },
  { id: "transit", tools: ["win", "busstop", "depot", "pier", "track", "skystation", "monorail", "subway"] },
  { id: "industry", tools: ["farm", "orchid", "shrimp", "mill", "workshop", "factory", "textile", "carplant", "techoffice", "warehouse", "riverport", "railyard", "deepport", "cargo"] },
  { id: "justice", tools: ["justicehub", "youth", "court", "crimecourt", "probation", "prison", "jobcenter"] },
  { id: "tourism", tools: ["temple", "floating", "tower", "marina", "streetfood", "weekend", "backpack", "boxing", "themepark", "conference", "busstation", "mangrove", "seawall", "beach", "beachshop", "ferry", "bridge", "hostel", "hotel", "luxury", "bungalow", "resort", "poolvilla", "airport"] },
  { id: "retail", tools: ["minimart", "mallsmall", "mallmid"] },
  { id: "estate", tools: ["flat", "market", "rowhouse", "socialflat", "parking"] },
];
export const levelOf = (k: Tool) => b.locks[k as keyof typeof b.locks] || 1;
export const locked = (k: Tool, level: number) => levelOf(k) > level;
export const all = categories.flatMap((c) => c.tools);
