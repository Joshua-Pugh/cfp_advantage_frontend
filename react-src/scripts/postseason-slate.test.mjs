import test from "node:test";
import assert from "node:assert/strict";
import { postseasonSlate, publishedPostseasonForPath } from "../src/lib/postseason-slate.mjs";
import { withLiveCfp } from "../src/lib/cfp-rounds.mjs";
const publication={publication_status:"final-public",receipt_sha256:"verified-hash",season:2026,week:16,
 published_at_utc:"2026-12-15T22:00:00Z",games:[{game_id:"123",home_team:"Tulsa",away_team:"Kennesaw State",model_lean:"Tulsa",published_margin_home:3.214,kickoff_at:"2026-12-15T22:30:00Z",raw_week:1,is_neutral:true,game_phase:"bowl",game_name:"Salute to Veterans Bowl"}]};
const payload={matchups:[{game_id:"123",home_team:"Tulsa",away_team:"Kennesaw State",projected_winner:"Tulsa",projected_margin_abs:3.21}]};
test("postseason slate binds provider IDs, kickoff and bowl names to the receipt",()=>{
 const result=postseasonSlate(payload,publication);
 assert.equal(result.matchups.length,1);assert.equal(result.matchups[0].raw_week,1);
 assert.equal(result.week,16);assert.equal(result.matchups[0].kickoff_at,publication.games[0].kickoff_at);
 assert.equal(result.matchups[0].is_neutral,true);assert.equal(result.matchups[0].context_label,"Salute to Veterans Bowl");
 assert.equal(withLiveCfp(result,{official_tree:[]}),result);
});
test("postseason slate rejects changed picks and forecasts published after kickoff",()=>{
 assert.throws(()=>postseasonSlate({...payload,matchups:[{...payload.matchups[0],projected_winner:"Kennesaw State"}]},publication),/forecast mismatch/);
 assert.throws(()=>postseasonSlate(payload,{...publication,published_at_utc:"2026-12-15T22:31:00Z"}),/Post-kickoff/);
 assert.throws(()=>postseasonSlate(payload,{...publication,publication_status:"preliminary"}),/final-public/);
});

test("current postseason selection preserves explicit historical browsing",()=>{
 const snapshot=postseasonSlate(payload,publication);
 assert.equal(publishedPostseasonForPath("/api/product-a/current-week?limit=8",snapshot),snapshot);
 assert.equal(publishedPostseasonForPath("/api/product-a/current-week?season=2026&week=16",snapshot),snapshot);
 assert.equal(publishedPostseasonForPath("/api/product-a/current-week?season=2026&week=1",snapshot),null);
 assert.equal(publishedPostseasonForPath("/api/product-a/current-week?season=2025&week=16",snapshot),null);
});
