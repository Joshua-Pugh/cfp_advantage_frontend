import test from "node:test";
import assert from "node:assert/strict";
import { postseasonSlate, publishedPostseasonForPath, mergePostseasonSlates, featuredPostseasonMatchups, frozenFinalScore } from "../src/lib/postseason-slate.mjs";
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

test("round merge preserves pending bowl picks and displays only verified finals",()=>{
 const old=postseasonSlate(payload,publication);old.matchups[0].week=16;
 const next={...old,week:17,matchups:[{...old.matchups[0],game_id:"quarter",week:17,cfp_round:"cfp_quarterfinal"}]};
 const merged=mergePostseasonSlates(old,next);
 assert.equal(merged.matchups.length,2);assert.deepEqual(merged.matchups.find(g=>g.game_id==="123"),old.matchups[0]);
 assert.equal(featuredPostseasonMatchups(merged.matchups)[0].game_id,"quarter");
 assert.equal(publishedPostseasonForPath("/api/product-a/current-week?season=2026&week=16",merged).matchups.length,1);
 assert.equal(frozenFinalScore(old.matchups[0]),null);
 assert.equal(frozenFinalScore({...old.matchups[0],grade_status:"graded",final_score:{home:29,away:23}}).home_team.points,29);
 assert.throws(()=>mergePostseasonSlates(old,{...old,matchups:[{...old.matchups[0],projected_margin_abs:99}]}),/Frozen pick changed/);
});


test("versioned pregame correction preserves original and blocks unbound or graded changes",()=>{
 const old=postseasonSlate(payload,publication);
 const correctedPublication={...publication,receipt_sha256:"new-hash",receipt_version:2,
  supersedes_receipt_sha256:publication.receipt_sha256,correction_reason:"Operational input correction",
  published_at_utc:"2026-12-15T22:10:00Z",games:[{...publication.games[0],model_lean:"Kennesaw State",published_margin_home:-1.2}]};
 const updated=postseasonSlate({matchups:[{...payload.matchups[0],projected_winner:"Kennesaw State",projected_margin_abs:1.2}]},correctedPublication);
 const merged=mergePostseasonSlates(old,updated);
 assert.equal(merged.matchups[0].superseded_forecasts[0].projected_winner,"Tulsa");
 assert.equal(merged.matchups[0].receipt_version,2);
 assert.throws(()=>mergePostseasonSlates(old,{...updated,publication:{...updated.publication,supersedes_receipt_sha256:"wrong"}}),/Frozen pick changed/);
 assert.throws(()=>mergePostseasonSlates({...old,matchups:[{...old.matchups[0],grade_status:"graded"}]},updated),/Frozen pick changed/);
});
