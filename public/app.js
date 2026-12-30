let cards=[];let player=null;let recentBattles=[];let battleFilter="all";const $=id=>document.getElementById(id);
const fields=["gold","gems","common","rare","epic","legendary","champion","potionBoost","shards","heroicCoins","crystals","stars"];
function numericValue(value){const digits=String(value??"").replace(/[^0-9]/g,"");return digits?Number(digits):0;}
function formatValue(value){return numericValue(value).toLocaleString("fr-FR");}
function resources(){return Object.fromEntries(fields.filter(k=>$(k)).map(k=>[k,numericValue($(k).value)]));}
function loadResources(){try{const r=JSON.parse(localStorage.getItem("cc_resources")||"{}");if(r.potionBoost===undefined&&r.books!==undefined)r.potionBoost=r.books;fields.forEach(k=>{if($(k))$(k).value=r[k]===undefined?"":formatValue(r[k]);});}catch{}}
function saveResources(){try{localStorage.setItem("cc_resources",JSON.stringify(resources()));}catch(e){}}
fields.forEach(k=>{if($(k)){ $(k).addEventListener("input",saveResources); $(k).addEventListener("change",saveResources); }});
// Automatic saving: no button required.
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function art(c,cls="card-art"){const src=c.iconUrls?.medium||c.iconUrls?.evolutionMedium||"";return src?'<img class="'+cls+'" src="'+esc(src)+'" alt="" loading="lazy" onerror="this.style.display=\'none\'">':'<span class="card-art-placeholder">♛</span>';}
function rankedName(p){
 const n=p.currentPathOfLegendSeasonResult?.leagueNumber;
 const names={1:"Master I",2:"Master II",3:"Master III",4:"Champion",5:"Grand Champion",6:"Royal Champion",7:"Ultimate Champion"};
 return n?names[n]||"Ranked":"Unranked";
}
function parseBattleDate(s){
 const m=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(s||"");
 return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])):null;
}
function renderBattles(){
 const list=recentBattles.filter(b=>battleFilter==="all"||b.ranked);
 const wins=list.filter(b=>b.result==="win").length,losses=list.filter(b=>b.result==="loss").length,draws=list.filter(b=>b.result==="draw").length;
 const decided=wins+losses;
 $("winRate").textContent=decided?(wins/decided*100).toFixed(2)+"%":"—";
 $("battleRecord").innerHTML='<span class="record-win">'+wins+'V</span><span class="record-loss">'+losses+'D</span><span class="record-draw">'+draws+'N</span>';
 $("battleSummary").textContent=list.length+(list.length===1?" battle shown":" battles shown")+(battleFilter==="ranked"?" in ranked mode":" · "+recentBattles.filter(b=>b.ranked).length+" ranked");
 $("battleStrip").innerHTML=list.length?list.slice().reverse().map((b,i)=>{
  const d=parseBattleDate(b.time),label=(d?d.toLocaleString("fr-FR"):"Unknown date")+" · "+b.mode+" · "+b.opponent+" · "+(b.crowns??"?")+"-"+(b.opponentCrowns??"?");
  return '<div class="battle-bar '+b.result+'" title="'+esc(label)+'" aria-label="'+esc(label)+'"></div>';
 }).join(""):'<div class="empty">No battles in this category among the available recent battles.</div>';
}
document.querySelectorAll(".battle-tab").forEach(btn=>btn.addEventListener("click",()=>{
 battleFilter=btn.dataset.filter;
 document.querySelectorAll(".battle-tab").forEach(b=>b.classList.toggle("active",b===btn));
 renderBattles();
}));
function recommend(p,battleCount){const owned=p.cards||[];const usable=owned.filter(c=>(c.level||1)<(c.maxLevel||16));const ranked=usable.map(c=>{const gap=(c.maxLevel||16)-(c.level||1);const usage=c.usageRate||0;const score=Math.round(usage*0.7+Math.min(gap,5)*6);return {...c,score,gap};}).filter(c=>c.usageBattles>0).sort((a,b)=>b.score-a.score).slice(0,6);
$("recommendations").innerHTML=ranked.length?ranked.map((c,i)=>'<article class="rec"><div class="rec-top">'+art(c,"rec-art")+'<div><div class="score">PRIORITY '+(i+1)+' · '+c.score+'/100</div><h3>'+esc(c.name)+'</h3><b>Level '+c.level+' / '+c.maxLevel+'</b></div></div><p>Played in '+c.usageBattles+' of your '+battleCount+' analyzed battles ('+c.usageRate+'% of the time). Levels to max: '+c.gap+'.</p><small>Provisional tip: this card is frequently used and can still be upgraded. Upgrade costs and required cards will be added before spending recommendations.</small></article>').join(""):'<div class="empty">Not enough usable recent battles to recommend a card. Battles will be refreshed automatically.</div>';}

const upgradeRequirements={
 common:{start:1,cards:{2:2,3:4,4:10,5:20,6:50,7:100,8:200,9:400,10:800,11:1000,12:1500,13:2500,14:3500,15:5500,16:7500}},
 rare:{start:3,cards:{4:2,5:4,6:10,7:20,8:50,9:100,10:200,11:300,12:400,13:550,14:750,15:1000,16:1400}},
 epic:{start:6,cards:{7:2,8:4,9:10,10:20,11:30,12:50,13:70,14:100,15:130,16:180}},
 legendary:{start:9,cards:{10:2,11:4,12:6,13:9,14:12,15:14,16:20}},
 champion:{start:11,cards:{12:2,13:5,14:8,15:11,16:15}}
};
const upgradeGold={2:5,3:20,4:50,5:150,6:400,7:1000,8:2000,9:4000,10:8000,11:15000,12:25000,13:40000,14:60000,15:90000,16:120000};
function renderUpgradeProgress(){
 const root=$("upgradeProgress");if(!root)return;
 const rarities=[["common","Common",30],["rare","Rare",31],["epic","Epic",33],["legendary","Legendary",22],["champion","Champion",9]];
 const rows=rarities.map(([key,label,cardTotal])=>{
  const group=cards.filter(c=>String(c.rarity||"").toLowerCase()===key);
  if(!group.length)return "";
  const rules=upgradeRequirements[key];
  const perCardMax=Object.values(rules.cards).reduce((sum,n)=>sum+Number(n||0),0);
  const maxTotal=perCardMax*cardTotal;
  let missingTotal=0,goldTotal=0,upgradable=0;
  group.forEach(card=>{
   const level=Math.max(rules.start,Number(card.level)||rules.start);
   if(level>=16)return;
   let remainingRequired=0,remainingGold=0;
   for(let target=level+1;target<=16;target++){
    remainingRequired+=Number(rules.cards[target])||0;
    remainingGold+=Number(upgradeGold[target])||0;
   }
   const owned=Math.max(0,Number(card.count)||0);
   missingTotal+=Math.max(0,remainingRequired-owned);
   goldTotal+=remainingGold;
   if(owned>=(Number(rules.cards[level+1])||Infinity))upgradable++;
  });
  const collected=Math.max(0,maxTotal-missingTotal);
  const percent=maxTotal?Math.min(100,collected/maxTotal*100):100;
  const shown=percent.toFixed(2).replace(/\\.?0+$/,"");
  return '<div class="upgrade-row"><div class="upgrade-rarity">'+label+'</div><div class="upgrade-progress"><span class="upgrade-percent">'+shown+'%</span><div class="upgrade-track" role="progressbar" aria-valuenow="'+shown+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+label+' progress to max level"><div class="upgrade-fill" style="width:'+percent.toFixed(2)+'%"></div></div></div><div class="upgrade-value">'+goldTotal.toLocaleString("fr-FR")+'<small>Gold to max</small></div><div class="upgrade-value upgrade-missing">'+missingTotal.toLocaleString("fr-FR")+'<small>Needed · '+collected.toLocaleString("fr-FR")+' collected / '+maxTotal.toLocaleString("fr-FR")+' max · '+upgradable+' upgradeable</small></div></div>';
 }).join("");
 root.innerHTML=rows||'<div class="upgrade-empty">No cards found in your collection yet.</div>';
}
function render(){
 const q=$("filter").value.toLowerCase();
 const rarityOrder=[["common","Common"],["rare","Rare"],["epic","Epic"],["legendary","Legendary"],["champion","Champion"]];
 const filtered=cards.map((c,index)=>({...c,_index:index})).filter(c=>c.name.toLowerCase().includes(q));
 const isTowerTroop=c=>String(c.type||"").toLowerCase().replace(/[^a-z]/g,"")==="towertroop";
 const renderRows=group=>group.map(c=>{
  const maxLevel=Number(c.maxLevel)||16,level=Number(c.level)||1,maxed=level>=maxLevel;
  const rarity=String(c.rarity||"").trim().toLowerCase(),needed=upgradeRequirements[rarity]?.cards?.[level+1];
  const owned=Math.max(0,Number(String(c.count??0).replace(/[^0-9]/g,""))||0);
  const required=needed===undefined?NaN:Number(needed);
  const upgradeable=!maxed&&Number.isFinite(required)&&owned>=required;
  const levelLabel=maxed?'MAX':'<span class="level-number">'+level+'</span>'+(upgradeable?'<small class="upgrade-label">UPGRADEABLE</small>':'');
  return '<button type="button" class="cardrow'+(maxed?' maxed':upgradeable?' upgradeable':'')+'" data-card-index="'+c._index+'" aria-label="View '+esc(c.name)+' card details"><span class="card-main">'+art(c)+'<span><b>'+esc(c.name)+'</b><small>'+(c.rarity||"Card")+'</small></span></span><span class="level"'+(upgradeable?' title="'+owned+' / '+required+' cards owned"':'')+'>'+levelLabel+'</span></button>';
 }).join("");
 const towerGroup=filtered.filter(isTowerTroop).sort((a,b)=>a.name.localeCompare(b.name));
 const towerSection=towerGroup.length?'<section class="rarity-group rarity-tower"><div class="rarity-heading"><h3>Tower Troops</h3><span>'+towerGroup.length+' cards</span></div><div class="rarity-cards">'+renderRows(towerGroup)+'</div></section>':"";
 const raritySections=rarityOrder.map(([key,label])=>{
  const group=filtered.filter(c=>!isTowerTroop(c)&&String(c.rarity||"").toLowerCase()===key).sort((a,b)=>a.name.localeCompare(b.name));
  if(!group.length)return "";
  return '<section class="rarity-group rarity-'+key+'"><div class="rarity-heading"><h3>'+label+'</h3><span>'+group.length+' cards</span></div><div class="rarity-cards">'+renderRows(group)+'</div></section>';
 }).join("");
 $("collection").innerHTML=raritySections+towerSection||'<div class="empty">No results.</div>';
}
function openCardDetails(index){const card=cards[index];if(!card)return;const rarity=String(card.rarity||"").toLowerCase();const rules=upgradeRequirements[rarity];const level=Math.max(rules?.start||1,Number(card.level)||rules?.start||1);const owned=Math.max(0,Number(card.count)||0);const needed=level>=16?null:Number(rules?.cards?.[level+1]);$("cardModalArt").innerHTML=art(card,"card-modal-art");$("cardModalName").textContent=card.name;$("cardModalRarity").textContent=(card.rarity||"Card")+" · Level "+level+" / 16";$("cardModalCount").textContent=needed===null?"MAX":owned.toLocaleString("fr-FR")+" / "+(Number.isFinite(needed)?needed.toLocaleString("fr-FR"):"—");const ready=needed!==null&&Number.isFinite(needed)&&owned>=needed;$("cardModalStatus").textContent=level>=16?"MAX LEVEL":ready?"UPGRADEABLE":needed===null?"Requirement unavailable":"Not upgradeable yet";$("cardModalStatus").className="card-modal-status"+(ready?" ready":"");$("cardModalHint").textContent=level>=16?"This card is already at the maximum level.":needed===null?"The next-level requirement is not configured.":ready?"You have enough cards for the next upgrade.":(needed-owned).toLocaleString("fr-FR")+" more cards needed for the next upgrade.";$("cardModal").hidden=false;document.body.classList.add("modal-open");$("cardModalClose").focus();}
function closeCardDetails(){$("cardModal").hidden=true;document.body.classList.remove("modal-open");}
$("collection").addEventListener("click",e=>{const row=e.target.closest("[data-card-index]");if(row)openCardDetails(Number(row.dataset.cardIndex));});
$("cardModalClose").addEventListener("click",closeCardDetails);
$("cardModal").addEventListener("click",e=>{if(e.target===$("cardModal"))closeCardDetails();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("cardModal").hidden)closeCardDetails();});
async function sync(){$("load").disabled=true;$("load").textContent="Loading…";$("sync").textContent="Fetching the latest automatic sync…";try{const r=await fetch("./data/analysis.json?t="+Date.now());if(!r.ok)throw Error("Data has not been published yet. Run the GitHub Actions workflow “Refresh CLASH COMMAND”.");const data=await r.json();if(data.error)throw Error(data.error);player=data.player;cards=player.cards||[];$("count").textContent=cards.length;$("avg").textContent=cards.length?(cards.reduce((s,c)=>s+(c.level||0),0)/cards.length).toFixed(1):"—";$("profileCollectionLevel").textContent=player.collectionLevel??player.badges?.find(b=>b.name==="CollectionLevel")?.progress??"—";$("wins").textContent=player.wins==null?"—":Number(player.wins).toLocaleString("fr-FR");const accountBattles=Number(player.wins||0)+Number(player.losses||0);$("accountWinRate").textContent=accountBattles?(Number(player.wins||0)/accountBattles*100).toFixed(2)+"%":"—";$("profileName").textContent=player.name||"Clash Royale Player";$("profileTag").textContent=player.tag||("#"+(data.tag||""));$("profileClan").textContent=player.clan?.name?player.clan.name+" · "+(player.clan.tag||""):"No clan";const currentSeasonKey="seasonal-trophy-road-"+new Date().toISOString().slice(0,7).replace("-","");
const seasonalRoad=player.progress?.[currentSeasonKey]||null;
const seasonalTrophies=Number(seasonalRoad?.trophies);
const displayedTrophies=Number.isFinite(seasonalTrophies)&&seasonalTrophies>=14000?seasonalTrophies:Number(player.trophies);
$("profileTrophies").textContent=Number.isFinite(displayedTrophies)?displayedTrophies.toLocaleString("fr-FR"):"—";$("profileRank").textContent=rankedName(player);$("rankBadge").querySelector("b").textContent=rankedName(player);$("rankBadge").querySelector("span").textContent=rankedName(player)==="Unranked"?"♛":"🏅";$("tag").value="#"+(data.tag||"8PUYC8QYG");$("sync").textContent="Last synced · "+new Date(data.generatedAt).toLocaleString("fr-FR")+" · "+data.battleCount+" battles";$("status").textContent="Data synced";recentBattles=data.battles||[];recommend(player,data.battleCount);render();renderUpgradeProgress();renderBattles();}catch(e){$("status").textContent="Waiting for data";$("sync").textContent="Sync unavailable";}finally{$("load").disabled=false;$("load").innerHTML="<span>↻</span> Refresh";}}
$("load").onclick=sync;$("filter").oninput=render;loadResources();sync();