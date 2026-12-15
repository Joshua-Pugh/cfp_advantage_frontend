import { publishedPostseasonForPath } from "./postseason-slate.mjs";
import postseason from "../../public/public-data/postseason-current.json";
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
  const published = publishedPostseasonForPath(path,postseason);
  if (published) return published;
  const response = await fetch(apiUrl(path), options);

  if (!response.ok) {
    throw new Error(`${path} failed with ${response.status}`);
  }

  return response.json();
}

export async function currentSlate(path) {
  if (postseason?.matchups?.length) return postseason;
  if (liveRoom?.official_tree) return withLiveCfp({matchups:[]},liveRoom);
  return api(path);
}
