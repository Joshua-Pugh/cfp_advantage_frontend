import { cfpRoundLabel } from "./cfp-rounds.mjs";

export function postseasonSlate(payload, publication) {
  if(publication.publication_status!=="final-public" || !publication.receipt_sha256) throw Error("Postseason receipt is not designated final-public");
  const byId=new Map((payload.matchups||[]).map(g=>[String(g.game_id),g]));
  const games=publication.games.map(f=>{
    const game=byId.get(String(f.game_id));
    if(!game || game.home_team!==f.home_team || game.away_team!==f.away_team) throw Error(`Postseason fixture mismatch: ${f.game_id}`);
    if(game.projected_winner!==f.model_lean || Math.abs(Number(game.projected_margin_abs)-Math.abs(Number(f.published_margin_home)))>.011) throw Error(`Receipt forecast mismatch: ${f.game_id}`);
    if(!(new Date(publication.published_at_utc)<new Date(f.kickoff_at))) throw Error(`Post-kickoff receipt: ${f.game_id}`);
    if(f.grade_status==="graded" && (!f.final_score || Number(f.final_score.home)-Number(f.final_score.away)!==Number(f.actual_margin_home))) throw Error(`Final does not reconcile: ${f.game_id}`);
    const round=cfpRoundLabel(f);
    return {...game,raw_week:f.raw_week,kickoff_at:f.kickoff_at,kickoff_time_tbd:false,
      is_neutral:f.is_neutral,game_phase:f.game_phase,cfp_round:round?f.game_phase:undefined,
      round_label:round,game_name:f.game_name,game_type:round||f.game_name,
      context_label:round||f.game_name,receipt_status:"final-public",cfp_live:false,
      receipt_published_at:publication.published_at_utc,receipt_sha256:publication.receipt_sha256,
      receipt_version:publication.receipt_version||1,receipt_correction_reason:publication.correction_reason||null,grade_status:f.grade_status||"pending",
      winner_correct:f.winner_correct,actual_winner:f.actual_winner||null,final_score:f.final_score||null};
  }).sort((a,b)=>new Date(a.kickoff_at)-new Date(b.kickoff_at));
  if(!games.length)throw Error("Empty postseason receipt");
  return {...payload,season:publication.season,week:publication.week,display_scope:"postseason",
    generated_at:publication.generated_at_utc,publication:{published_at_utc:publication.published_at_utc,receipt_sha256:publication.receipt_sha256,receipt_url:publication.receipt_url,receipt_version:publication.receipt_version||1,supersedes_receipt_sha256:publication.supersedes_receipt_sha256||null,correction_reason:publication.correction_reason||null},
    weekly_snapshot_available:true,status:{...payload.status,season:publication.season,selected_week:publication.week,label:"Bowl Season & CFP",phase:"published_fixture"},matchups:games};
}

export function publishedPostseasonForPath(path,snapshot) {
  if(!snapshot?.matchups?.length)return null;
  const url=new URL(path,"https://cfpadvantage.com");
  if(url.pathname!=="/api/product-a/current-week")return null;
  if(url.searchParams.has("season") && Number(url.searchParams.get("season"))!==snapshot.season)return null;
  if(url.searchParams.has("week")) {
    const week=Number(url.searchParams.get("week"));
    if(week===snapshot.week && snapshot.matchups.every(g=>Number(g.week||snapshot.week)===week))return snapshot;
    const matchups=snapshot.matchups.filter(g=>Number(g.week||snapshot.week)===week);
    return matchups.length ? {...snapshot,week,status:{...snapshot.status,selected_week:week},matchups} : null;
  }
  return snapshot;
}

export function mergePostseasonSlates(previous,next) {
  if(!previous?.matchups?.length)return next;
  const games=new Map(previous.matchups.map(g=>[String(g.game_id),g]));
  for(const game of next.matchups) {
    const prior=games.get(String(game.game_id));
    const changed=prior && (prior.projected_winner!==game.projected_winner || prior.projected_margin_abs!==game.projected_margin_abs);
    if(changed) {
      const correction=next.publication;
      const originalHash=prior.receipt_sha256 || previous.publication?.receipt_sha256;
      const valid=correction?.correction_reason && correction.receipt_version>(prior.receipt_version||1)
        && correction.supersedes_receipt_sha256===originalHash
        && prior.grade_status!=="graded" && game.grade_status!=="graded"
        && new Date(correction.published_at_utc)<new Date(game.kickoff_at)
        && prior.home_team===game.home_team && prior.away_team===game.away_team;
      if(!valid)throw Error(`Frozen pick changed during merge: ${game.game_id}`);
      game.superseded_forecasts=[...(prior.superseded_forecasts||[]),{projected_winner:prior.projected_winner,
        projected_margin_abs:prior.projected_margin_abs,receipt_sha256:originalHash,receipt_published_at:prior.receipt_published_at}];
    }
    games.set(String(game.game_id),game);
  }
  return {...next,matchups:[...games.values()].sort((a,b)=>new Date(a.kickoff_at)-new Date(b.kickoff_at)),
    publications:[...(previous.publications||[previous.publication]),next.publication].filter((p,i,rows)=>p && rows.findIndex(x=>x?.receipt_sha256===p.receipt_sha256)===i),
    status:{...next.status,label:"CFP Quarterfinals & Bowl Season"}};
}

export function frozenFinalScore(game) {
  if(game.grade_status!=="graded" || !game.final_score)return null;
  return {game_id:String(game.game_id),status:"completed",home_team:{name:game.home_full_name||game.home_team,points:Number(game.final_score.home)},away_team:{name:game.away_full_name||game.away_team,points:Number(game.final_score.away)}};
}

export function featuredPostseasonMatchups(games,limit=8) {
  const pending=games.filter(g=>g.grade_status!=="graded");
  const quarters=pending.filter(g=>g.cfp_round==="cfp_quarterfinal");
  return [...quarters,...pending.filter(g=>!quarters.includes(g))].slice(0,limit);
}
