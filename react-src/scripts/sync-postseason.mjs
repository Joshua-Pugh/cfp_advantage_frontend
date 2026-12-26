import { readFile, writeFile } from "node:fs/promises";
import { postseasonSlate, mergePostseasonSlates } from "../src/lib/postseason-slate.mjs";
const [manifestPath,outputPath]=process.argv.slice(2);
if(!manifestPath||!outputPath)throw Error("Usage: node scripts/sync-postseason.mjs PUBLICATION_JSON OUTPUT_JSON");
const publication=JSON.parse(await readFile(manifestPath,"utf8"));
let previous=null;
try{previous=JSON.parse(await readFile(outputPath,"utf8"));}catch(error){if(error.code!=="ENOENT")throw error;}
let payload=previous;
const existingIds=new Set((previous?.matchups||[]).map(g=>String(g.game_id)));
const correcting=Number(publication.receipt_version||1)>1 && Boolean(publication.correction_reason);
if(correcting || !publication.games.every(g=>existingIds.has(String(g.game_id)))) {
 const url=`https://api.cfpadvantage.com/api/product-a/current-week?season=${publication.season}&week=${publication.week}&limit=150&publication=${publication.receipt_sha256}`;
 const response=await fetch(url,{headers:{Origin:"https://cfpadvantage.com",Referer:"https://cfpadvantage.com/","User-Agent":"CFP-Advantage-Publication"}});
 if(!response.ok)throw Error(`Postseason API failed ${response.status}`);
 payload=await response.json();
}
const result=mergePostseasonSlates(previous,postseasonSlate(payload,publication));
await writeFile(outputPath,JSON.stringify(result,null,2)+"\n");
console.log(`Verified ${result.matchups.length} postseason games against frozen receipt ${publication.receipt_sha256}`);
