import liveRoom from "./live-cfp";
import { withLiveCfp } from "./cfp-rounds.mjs";
const API_BASE = import.meta.env.DEV
  ? ""
  : (
      import.meta.env.VITE_API_BASE_URL ||
      "https://api.cfpadvantage.com"
    );

export function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export async function api(path, options) {
  const response = await fetch(apiUrl(path), options);

  if (!response.ok) {
    throw new Error(`${path} failed with ${response.status}`);
  }

  return response.json();
}

export async function currentSlate(path) {
  if (liveRoom?.official_tree) return withLiveCfp({matchups:[]},liveRoom);
  return api(path);
}
