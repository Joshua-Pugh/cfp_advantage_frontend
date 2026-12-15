import { cfpRoundLabel } from "./cfp-rounds.mjs";

export function postseasonSlate(payload, publication) {
  if(publication.publication_status!=="final-public" || !publication.receipt_sha256) throw Error("Postseason receipt is not designated final-public");
  const byId=new Map((payload.matchups||[]).map(g=>[String(g.game_id),g]));
  const games=publication.games.map(f=>{
    const game=byId.get(String(f.game_id));
    if(!game || game.home_team!==f.home_team || game.away_team!==f.away_team) throw Error(`Postseason fixture mismatch: ${f.game_id}`);
    if(game.projected_winner!==f.model_lean || Math.abs(Number(game.projected_margin_abs)-Math.abs(Number(f.published_margin_home)))>.011) throw Error(`Receipt forecast mismatch: ${f.game_id}`);
    if(!(new Date(publication.published_at_utc)<new Date(f.kickoff_at))) throw Error(`Post-kickoff receipt: ${f.game_id}`);
    const round=cfpRoundLabel(f);
    return {...game,raw_week:f.raw_week,kickoff_at:f.kickoff_at,kickoff_time_tbd:false,
      is_neutral:f.is_neutral,game_phase:f.game_phase,cfp_round:round?f.game_phase:undefined,
      round_label:round,game_name:f.game_name,game_type:round||f.game_name,
      context_label:round||f.game_name,receipt_status:"final-public",cfp_live:false};
  }).sort((a,b)=>new Date(a.kickoff_at)-new Date(b.kickoff_at));
  if(!games.length)throw Error("Empty postseason receipt");
  return {...payload,season:publication.season,week:publication.week,display_scope:"postseason",
    generated_at:publication.generated_at_utc,publication:{published_at_utc:publication.published_at_utc,receipt_sha256:publication.receipt_sha256,receipt_url:publication.receipt_url},
    weekly_snapshot_available:true,status:{...payload.status,season:publication.season,selected_week:publication.week,label:"Bowl Season & CFP",phase:"published_fixture"},matchups:games};
}

export function publishedPostseasonForPath(path,snapshot) {
  if(!snapshot?.matchups?.length)return null;
  const url=new URL(path,"https://cfpadvantage.com");
  if(url.pathname!=="/api/product-a/current-week")return null;
  if(url.searchParams.has("season") && Number(url.searchParams.get("season"))!==snapshot.season)return null;
  if(url.searchParams.has("week") && Number(url.searchParams.get("week"))!==snapshot.week)return null;
  return snapshot;
}
