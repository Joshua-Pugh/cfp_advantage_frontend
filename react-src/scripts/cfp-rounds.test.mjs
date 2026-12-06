import test from "node:test";
import assert from "node:assert/strict";
import { cfpRoundLabel, withLiveCfp } from "../src/lib/cfp-rounds.mjs";

test("CFP round labels follow phase metadata rather than raw source week",()=>{
  assert.equal(cfpRoundLabel({cfp_round:"cfp_first_round",week:1}),"CFP First Round");
  assert.equal(cfpRoundLabel({round_name:"cfp_quarterfinal"}),"CFP Quarterfinal");
  assert.equal(cfpRoundLabel({game_phase:"cfp_semifinal"}),"CFP Semifinal");
  assert.equal(cfpRoundLabel({cfp_round:"national_championship"}),"CFP National Championship");
  assert.equal(cfpRoundLabel({week:1}),"");
});

test("CFP-only display excludes other games while preserving the receipt input and have no invented scores or kickoff",()=>{
  const weekly={matchups:[{game_id:"army-navy"}],status:{selected_week:15}};
  const room={season:2026,first_round_dates:"December 18–19",official_tree:[{
    game_key:"first-5-12",round_name:"cfp_first_round",team_a:{team:"Texas",seed:5},team_b:{team:"Boise State",seed:12},
    probability:{favorite:"Texas",projected_margin_team_a:7, favorite_win_probability:.7},diagnostic:{}
  }]};
  const result=withLiveCfp(weekly,room);
  assert.equal(result.matchups.length,1);assert.equal(result.display_scope,"cfp_only");assert.equal(result.matchups.some(g=>g.game_id==="army-navy"),false);assert.equal(weekly.matchups.length,1);
  assert.equal(result.matchups[0].round_label,"CFP First Round");
  assert.equal(result.matchups[0].date,null);assert.equal(result.matchups[0].kickoff_at,undefined);
  assert.equal(result.matchups[0].home_score,undefined);
  assert.equal(withLiveCfp(weekly,null),weekly);
});
