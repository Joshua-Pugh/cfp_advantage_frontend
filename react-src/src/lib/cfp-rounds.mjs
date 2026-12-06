export function cfpRoundLabel(game) {
  const round=game?.cfp_round || game?.round_name || game?.game_phase;
  return {cfp_first_round:"CFP First Round",cfp_quarterfinal:"CFP Quarterfinal",cfp_semifinal:"CFP Semifinal",national_championship:"CFP National Championship"}[round] || "";
}

export function withLiveCfp(weekly,room) {
  if(!room?.official_tree)return weekly;
  const playoff=room.official_tree.filter(g=>g.round_name==="cfp_first_round"&&g.probability).map(g=>({
    season:room.season,week:null,game_id:`cfp26-${g.game_key}`,date:null,date_range:room.first_round_dates,
    kickoff_time_tbd:true,cfp_round:g.round_name,round_label:cfpRoundLabel(g),game_type:cfpRoundLabel(g),context_label:cfpRoundLabel(g),
    home_team:g.team_a.team,away_team:g.team_b.team,home_full_name:g.team_a.team,away_full_name:g.team_b.team,
    home_seed:g.team_a.seed,away_seed:g.team_b.seed,is_neutral:false,
    projected_winner:g.probability.favorite,projected_winner_full_name:g.probability.favorite,
    projected_margin_abs:Math.abs(g.probability.projected_margin_team_a),projected_margin_home:g.probability.projected_margin_team_a,
    favorite_win_probability:g.probability.favorite_win_probability,projection_unavailable:false,
    cfp_live:true,cfp_game:g,home_context:{pregame_adv_rating:g.diagnostic?.team_a?.adv_srs},
    away_context:{pregame_adv_rating:g.diagnostic?.team_b?.adv_srs},
  }));
  const ids=new Set(playoff.map(g=>g.game_id));
  return {...weekly,weekly_snapshot_available:true,status:{...weekly?.status,label:"CFP First Round & Upcoming Games"},
    matchups:[...playoff,...(weekly?.matchups||[]).filter(g=>!ids.has(g.game_id))]};
}
