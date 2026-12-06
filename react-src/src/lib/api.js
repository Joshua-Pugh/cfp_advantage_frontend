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
  const [weekly,live]=await Promise.allSettled([api(path),fetch("/public-data/live-cfp-2026-current.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("No live playoff snapshot");return r.json()})]);
  if(weekly.status!=="fulfilled"&&live.status!=="fulfilled")throw weekly.reason;
  return withLiveCfp(weekly.status==="fulfilled"?weekly.value:{matchups:[],status:{season:2026}},live.status==="fulfilled"?live.value:null);
}
