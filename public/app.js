let cards=[];let player=null;let recentBattles=[];let battleErrorMessage=null;let battleFilter="all";const $=id=>document.getElementById(id);
const fields=["gold","gems","common","rare","epic","legendary","champion","potionBoost","shards","heroicCoins","crystals","stars"];
function numericValue(value){const digits=String(value??"").replace(/[^0-9]/g,"");return digits?Number(digits):0;}
function formatValue(value){return numericValue(value).toLocaleString("en-US");}
function resources(){return Object.fromEntries(fields.filter(k=>$(k)).map(k=>[k,numericValue($(k).value)]));}
function loadResources(){try{const r=JSON.parse(localStorage.getItem("cc_resources")||"{}");if(r.potionBoost===undefined&&r.books!==undefined)r.potionBoost=r.books;fields.forEach(k=>{if($(k))$(k).value=r[k]===undefined?"":formatValue(r[k]);});}catch{}}
function saveResources(){try{localStorage.setItem("cc_resources",JSON.stringify(resources()));}catch(e){}}
fields.forEach(k=>{if($(k)){ $(k).addEventListener("input",()=>{saveResources();renderPlanner();}); $(k).addEventListener("change",()=>{saveResources();renderPlanner();}); }});
// Automatic saving: no button required.
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function art(c,cls="card-art"){const src=c.iconUrls?.medium||c.iconUrls?.evolutionMedium||"";return src?'<img class="'+cls+'" src="'+esc(src)+'" alt="" loading="lazy" onerror="this.style.display=\'none\'">':'<span class="card-art-placeholder">♛</span>';}
function rankedName(p){
 const n=Number(p.currentPathOfLegendSeasonResult?.leagueNumber);
 const names={1:"Master I",2:"Master II",3:"Master III",4:"Champion",5:"Grand Champion",6:"Royal Champion",7:"Ultimate Champion"};
 return names[n]||"Unranked";
}
function rankedImage(p){
 const n=Number(p.currentPathOfLegendSeasonResult?.leagueNumber);
 const images={1:"master-1",2:"master-2",3:"master-3",4:"champion-tier",5:"grand-champion",6:"royal-champion",7:"ultimate-champion"};
 return n>=1&&n<=7?"assets/rank-"+images[n]+".webp?v=20261231-official":"assets/rank-unranked.svg?v=20261231-audit";
}
function parseBattleDate(s){
 const m=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(s||"");
 return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])):null;
}
function renderBattles(){
 if(battleErrorMessage&&!recentBattles.length){$("winRate").textContent="—";$("battleRecord").innerHTML="";$("battleSummary").textContent="Battle history unavailable";$("battleStrip").innerHTML='<div class="empty">Could not load the battle log: '+esc(battleErrorMessage)+'. Try refreshing the player data.</div>';return;}
 const list=recentBattles.filter(b=>battleFilter==="all"||(battleFilter==="ranked"&&b.ranked)||(battleFilter==="crownSeries"&&b.crownSeries));
 const wins=list.filter(b=>b.result==="win").length,losses=list.filter(b=>b.result==="loss").length,draws=list.filter(b=>b.result==="draw").length;
 const decided=wins+losses;
 $("winRate").textContent=decided?(wins/decided*100).toFixed(2)+"%":"—";
 $("battleRecord").innerHTML='<span class="record-win">'+wins+'V</span><span class="record-loss">'+losses+'D</span><span class="record-draw">'+draws+'N</span>';
 $("battleSummary").textContent=list.length+(list.length===1?" battle shown":" battles shown")+(battleFilter==="ranked"?" in Ranked mode":battleFilter==="crownSeries"?" in Crown Series":" · "+recentBattles.filter(b=>b.ranked).length+" Ranked · "+recentBattles.filter(b=>b.crownSeries).length+" Crown Series")+(battleErrorMessage?" · partial data":"");
 $("battleStrip").innerHTML=list.length?list.slice().reverse().map((b,i)=>{
  const d=parseBattleDate(b.time),label=(d?d.toLocaleString("en-US"):"Unknown date")+" · "+b.mode+" · "+b.opponent+" · "+(b.crowns??"?")+"-"+(b.opponentCrowns??"?");
  return '<button type="button" class="battle-bar '+esc(b.result)+'" data-battle-index="'+i+'" onclick="openBattleModalByIndex('+i+')" title="'+esc(label)+'" aria-label="Open battle details: '+esc(label)+'"></button>';
 }).join(""):'<div class="empty">No battles in this category among the available recent battles.</div>';
}
function openBattleModalByIndex(index){
 const list=recentBattles.filter(b=>battleFilter==="all"||(battleFilter==="ranked"&&b.ranked)||(battleFilter==="crownSeries"&&b.crownSeries)).slice().reverse();
 const battle=list[Number(index)];
 if(battle)openBattleModal(battle);
}
function battleCardArt(name){
 const card=cards.find(c=>c.name===name);
 return card?art(card,"battle-modal-card-art"):'<span class="battle-modal-card-placeholder">♛</span>';
}
function ensureBattleModal(){
 let modal=$("battleModal");
 if(modal)return modal;
 modal=document.createElement("div");
 modal.id="battleModal";modal.className="battle-modal";modal.hidden=true;
 modal.innerHTML='<div class="battle-modal-backdrop" data-battle-close></div><section class="battle-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="battleModalTitle"><button type="button" class="battle-modal-close" data-battle-close aria-label="Close battle details">×</button><div id="battleModalContent"></div></section>';
 document.body.appendChild(modal);
 modal.addEventListener("click",e=>{if(e.target.closest("[data-battle-close]"))closeBattleModal();});
 return modal;
}
function closeBattleModal(){
 const modal=$("battleModal");if(!modal)return;
 modal.hidden=true;document.body.classList.remove("battle-modal-open");
}
function openBattleModal(b){
 const modal=ensureBattleModal(),date=parseBattleDate(b.time);
 const resultLabel=b.result==="win"?"Victory":b.result==="loss"?"Defeat":b.result==="draw"?"Draw":"Result unknown";
 const resultClass=b.result==="win"?"win":b.result==="loss"?"loss":"draw";
 const modeLabel=({Ranked1v1_NewArena:"Ranked 1v1 · New Arena",Competitive_Multideck:"Crown Series · Multideck",CW_Battle_1v1:"Clan Wars · 1v1 Battle",CW_Duel_1v1:"Clan Wars · 1v1 Duel"}[b.mode]||String(b.mode||"Unknown").replace(/_/g," "));
 const deck=(names)=>names?.length?names.map(name=>'<div class="battle-modal-card" title="'+esc(name)+'">'+battleCardArt(name)+'<span>'+esc(name)+'</span></div>').join(""):'<p class="battle-modal-empty">Card details unavailable</p>';
 $("battleModalContent").innerHTML='<div class="battle-modal-kicker">BATTLE DETAILS</div><h2 id="battleModalTitle">'+esc(modeLabel)+'</h2><p class="battle-modal-date">'+esc(date?date.toLocaleString("en-US",{dateStyle:"medium",timeStyle:"short"}):"Date unavailable")+'</p><div class="battle-modal-score '+resultClass+'"><div><strong>'+(b.crowns??"—")+'</strong><span>YOU</span></div><div class="battle-modal-outcome"><b>'+resultLabel+'</b><small>VS</small></div><div><strong>'+(b.opponentCrowns??"—")+'</strong><span>'+esc(b.opponent||"Opponent")+'</span></div></div><div class="battle-modal-decks"><section><h3>YOUR DECK</h3><div class="battle-modal-grid">'+deck(b.deck)+'</div></section><section><h3>OPPONENT · '+esc(b.opponent||"Opponent")+'</h3><div class="battle-modal-grid">'+deck(b.enemyDeck)+'</div></section></div></section>';
 modal.hidden=false;document.body.classList.add("battle-modal-open");
 const close=modal.querySelector(".battle-modal-close");close?.focus();
}
$("battleStrip").addEventListener("click",e=>{
 const button=e.target.closest("[data-battle-index]");if(!button)return;
 const list=recentBattles.filter(b=>battleFilter==="all"||(battleFilter==="ranked"&&b.ranked)||(battleFilter==="crownSeries"&&b.crownSeries)).slice().reverse();
 const battle=list[Number(button.dataset.battleIndex)];if(battle)openBattleModal(battle);
});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeBattleModal();});
document.querySelectorAll(".battle-tab").forEach(btn=>btn.addEventListener("click",()=>{
 battleFilter=btn.dataset.filter;
 document.querySelectorAll(".battle-tab").forEach(b=>b.classList.toggle("active",b===btn));
 renderBattles();
}));
function rarityKey(card){const raw=String(card?.rarity?.name||card?.rarity||"").trim().toLowerCase().replace(/[^a-z]/g,"");const name=String(card?.name||"").trim().toLowerCase().replace(/[^a-z]/g,"");const towerRarity={princesstower:"common",cannoneer:"epic",daggerduchess:"legendary",royalchef:"champion"};if(towerRarity[name])return towerRarity[name];if(["towertroop","towertroops","towerunit","support"].includes(raw))return towerRarity[name]||"";return raw;}
const startLevel={common:1,rare:3,epic:6,legendary:9,champion:11};
const upgradeRequirements={
 common:{start:1,cards:{2:2,3:4,4:10,5:20,6:50,7:100,8:200,9:400,10:800,11:1000,12:1500,13:2500,14:3500,15:5500,16:7500}},
 rare:{start:3,cards:{4:2,5:4,6:10,7:20,8:50,9:100,10:200,11:300,12:400,13:550,14:750,15:1000,16:1400}},
 epic:{start:6,cards:{7:2,8:4,9:10,10:20,11:30,12:50,13:70,14:100,15:130,16:180}},
 legendary:{start:9,cards:{10:2,11:4,12:6,13:9,14:12,15:14,16:20}},
 champion:{start:11,cards:{12:2,13:5,14:8,15:11,16:15}}
};
const upgradeGold={2:5,3:20,4:50,5:150,6:400,7:1000,8:2000,9:4000,10:8000,11:15000,12:25000,13:40000,14:60000,15:90000,16:120000};
function cardLevel(card){const r=rarityKey(card);return Math.max(startLevel[r]||1,Number(card?.level)||startLevel[r]||1);}
function cardsNeeded(card){const rules=upgradeRequirements[rarityKey(card)];if(!rules)return 0;let total=0;for(let level=cardLevel(card)+1;level<=16;level++)total+=Number(rules.cards[level])||0;return total;}
function goldNeeded(card){let total=0;for(let level=cardLevel(card)+1;level<=16;level++){let cost=Number(upgradeGold[level])||0;if(rarityKey(card)==="epic"&&level===7)cost=400;if(rarityKey(card)==="legendary"&&level===10)cost=5000;total+=cost;}return total;}
function nextCardRequirement(card){if(cardLevel(card)>=16)return 0;const rules=upgradeRequirements[rarityKey(card)];return rules?.cards?.[cardLevel(card)+1]??0;}
function recommend(p,battleCount){
 const usable=(p.cards||[]).filter(c=>c.unlocked!==false&&cardLevel(c)<16&&Number(c.usageBattles)>0);
 const ranked=usable.map(c=>{
  const decided=(Number(c.cardWins)||0)+(Number(c.cardLosses)||0),raw=decided?(Number(c.cardWins)||0)/decided*100:50;
  const conservative=(raw*decided+50*8)/(decided+8);
  const score=Math.round((Number(c.usageRate)||0)*.25+conservative*.45+Math.min(16-cardLevel(c),5)*6+20);
  return {...c,score:Math.min(100,score),decided};
 }).sort((a,b)=>b.score-a.score).slice(0,6);
 $("recommendations").innerHTML=ranked.length?ranked.map((c,i)=>'<article class="rec"><div class="rec-top">'+art(c,"rec-art")+'<div><div class="score">PRIORITY '+(i+1)+' · '+c.score+'/100</div><h3>'+esc(c.name)+'</h3><b>Level '+cardLevel(c)+' / 16</b></div></div><p>Used in '+c.usageBattles+' of '+battleCount+' recent battles ('+c.usageRate+'%). Observed win rate: '+(c.decided?((Number(c.cardWins)||0)/c.decided*100).toFixed(1)+'%':'not enough data')+' · '+c.decided+' matches.</p><small>Priority uses recent usage, a win rate cautiously adjusted toward 50% for small samples, and remaining upgrade levels. It is a planning aid, not a deck-strength prediction.</small></article>').join(""):'<div class="empty">Not enough recent battle data to calculate card priorities.</div>';
}

function renderUpgradeProgress(){
 const root=$("upgradeProgress");if(!root)return;
 const rarities=[["common","Common"],["rare","Rare"],["epic","Epic"],["legendary","Legendary"],["champion","Champion"]];
 const rows=rarities.map(([key,label])=>{
  const all=cards.filter(c=>rarityKey(c)===key),group=all.filter(c=>c.unlocked!==false);if(!all.length)return "";
  const locked=all.length-group.length;
  const maxTotal=group.reduce((sum,c)=>sum+Object.values(upgradeRequirements[key].cards).reduce((a,n)=>a+Number(n||0),0),0);
  let missingTotal=0,goldTotal=0,upgradeable=0;
  group.forEach(card=>{if(cardLevel(card)>=16)return;const required=cardsNeeded(card),owned=Math.max(0,Number(card.count)||0);missingTotal+=Math.max(0,required-owned);goldTotal+=goldNeeded(card);const next=nextCardRequirement(card);if(next>0&&owned>=next)upgradeable++;});
  const collected=Math.max(0,maxTotal-missingTotal),percent=maxTotal?Math.min(100,collected/maxTotal*100):0,shown=percent.toFixed(2).replace(/\\.?0+$/,"");
  return '<div class="upgrade-row"><div class="upgrade-rarity">'+label+'<small>'+group.length+' unlocked'+(locked?' · '+locked+' locked':'')+'</small></div><div class="upgrade-progress"><span class="upgrade-percent">'+shown+'%</span><div class="upgrade-track" role="progressbar" aria-valuenow="'+shown+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+label+' progress to max"><div class="upgrade-fill" style="width:'+percent.toFixed(2)+'%"></div></div></div><div class="upgrade-value">'+goldTotal.toLocaleString("en-US")+'<small>Gold to max</small></div><div class="upgrade-value upgrade-missing">'+missingTotal.toLocaleString("en-US")+'<small>Missing · '+collected.toLocaleString("en-US")+' / '+maxTotal.toLocaleString("en-US")+' copies · '+upgradeable+' ready</small></div></div>';
 }).join("");
 const catalogue=cards.filter(c=>c.unlocked!==false||player?.catalogueComplete);
 const evolutionCards=catalogue.filter(c=>(Number(c.maxEvolutionLevel||0)&1)!==0||c.iconUrls?.evolutionMedium||c.iconUrls?.evolution||c.hasEvolution===true||c.evolutionAvailable===true||c.id===26000033||c.name==="Sparky");
 const evolutionOwned=evolutionCards.filter(c=>c.unlocked!==false&&(((Number(c.evolutionLevel||0)&1)!==0)||c.evolutionUnlocked===true||c.hasEvolutionUnlocked===true));
 const heroCards=catalogue.filter(c=>(Number(c.maxEvolutionLevel||0)&2)!==0||/zappies/i.test(String(c.name||"")));
 const heroesOwned=heroCards.filter(c=>c.unlocked!==false&&(((Number(c.evolutionLevel||0)&2)!==0)||c.heroUnlocked===true||c.isHero===true));
 let goldSpent=0,goldMax=0;
 catalogue.forEach(card=>{
  const rarity=rarityKey(card),start=startLevel[rarity];if(!start)return;
  for(let level=start+1;level<=16;level++){let cost=Number(upgradeGold[level])||0;if(rarity==="epic"&&level===7)cost=400;if(rarity==="legendary"&&level===10)cost=5000;goldMax+=cost;if(card.unlocked!==false&&cardLevel(card)>=level)goldSpent+=cost;}
 });
 const metric=(label,owned,total,detail,color)=>{const pct=total?Math.min(100,owned/total*100):0,shown=pct.toFixed(1).replace(/\\.0$/,"");return '<div class="global-progress-row"><div class="global-progress-top"><b>'+label+'</b><strong>'+shown+'%</strong></div><div class="upgrade-track"><div class="upgrade-fill '+color+'" style="width:'+pct.toFixed(2)+'%"></div></div><small>'+detail+'</small></div>';};
 const globalMetrics='<div class="global-progress"><div class="global-progress-heading">GLOBAL COLLECTION PROGRESS</div>'+
  metric("Evolutions",evolutionOwned.length,evolutionCards.length,evolutionCards.length?evolutionOwned.length+" / "+evolutionCards.length+" unlocked":"Evolution availability not provided by catalogue","evolution-fill")+
  metric("Heroes",heroesOwned.length,heroCards.length,heroCards.length?heroesOwned.length+" / "+heroCards.length+" unlocked":"Hero category not identified in catalogue","hero-fill")+
  metric("Gold spent",goldSpent,goldMax,goldSpent.toLocaleString("en-US")+" / "+goldMax.toLocaleString("en-US")+" estimated upgrade gold invested","gold-fill")+
  '</div>';
 root.innerHTML=(rows||'<div class="upgrade-empty">No cards found in your collection yet.</div>')+globalMetrics+(player?.catalogueComplete?'':'<p class="muted data-warning">Global card catalogue unavailable: totals are limited to cards returned by your player profile.</p>');
 if(player?.towerCatalogueComplete===false)root.innerHTML+='<p class="muted data-warning">Tower Troop catalogue is incomplete in the API response; its total may be partial.</p>';
}

function renderAnalytics(){
 const root=$("battleAnalytics");if(!root)return;
 if(battleErrorMessage&&!recentBattles.length){root.innerHTML='<p class="muted data-warning">Battle analytics unavailable because the battle log could not be loaded: '+esc(battleErrorMessage)+'. Refresh player data to try again.</p>';return;}
 const decided=recentBattles.filter(b=>b.result==="win"||b.result==="loss"),wins=decided.filter(b=>b.result==="win").length;
 const modeMap=new Map(),deckMap=new Map(),cardMap=new Map();
 recentBattles.forEach(b=>{
  const mode=b.mode||"Unknown",m=modeMap.get(mode)||{games:0,wins:0,losses:0};m.games++;if(b.result==="win")m.wins++;if(b.result==="loss")m.losses++;modeMap.set(mode,m);
  const deck=(b.deck||[]).slice().sort().join("|");if(deck){const d=deckMap.get(deck)||{cards:b.deck,games:0,wins:0,losses:0};d.games++;if(b.result==="win")d.wins++;if(b.result==="loss")d.losses++;deckMap.set(deck,d);}
  (b.deck||[]).forEach(name=>{const c=cardMap.get(name)||{games:0,wins:0,losses:0};c.games++;if(b.result==="win")c.wins++;if(b.result==="loss")c.losses++;cardMap.set(name,c);});
 });
 const modeLabel=name=>({Ranked1v1_NewArena:"Ranked 1v1 · New Arena",Competitive_Multideck:"Competitive · Multideck",CW_Battle_1v1:"Clan Wars · 1v1 Battle",CW_Duel_1v1:"Clan Wars · 1v1 Duel"}[name]||name.replace(/_/g," "));
 const modeRows=[...modeMap.entries()].sort((a,b)=>b[1].games-a[1].games).map(([name,s])=>{const d=s.wins+s.losses,rate=d?s.wins/d*100:0,lossRate=d?s.losses/d*100:0;return '<article class="mode-performance"><div class="mode-performance-top"><div class="mode-title"><b>'+esc(modeLabel(name))+'</b><small>'+s.games+' '+(s.games===1?'game':'games')+' played</small></div><strong class="mode-rate">'+(d?rate.toFixed(1)+'%':'—')+'</strong></div><div class="mode-bar" role="img" aria-label="'+s.wins+' wins, '+s.losses+' losses"><span class="mode-wins" style="width:'+rate+'%"></span><span class="mode-losses" style="width:'+lossRate+'%"></span></div><div class="mode-performance-foot"><span><i class="mode-dot win-dot"></i>'+s.wins+'W</span><span><i class="mode-dot loss-dot"></i>'+s.losses+'L</span><span class="mode-sample">'+d+' / '+s.games+' matches with a result</span></div></article>';}).join("");
 const deckRows=[...deckMap.values()].filter(d=>d.wins+d.losses>=3).sort((a,b)=>(b.wins/(b.wins+b.losses))-(a.wins/(a.wins+a.losses))||b.games-a.games).slice(0,6).map(d=>{const decided=d.wins+d.losses,rate=decided?d.wins/decided*100:0;return '<article class="best-deck-row"><div class="best-deck-cards">'+d.cards.map(name=>{const card=cards.find(c=>c.name===name);return '<div class="best-deck-card" title="'+esc(name)+'">'+(card?art(card,"best-deck-card-art"):'<span class="best-deck-card-placeholder">♛</span>')+'<span>'+esc(name)+'</span></div>';}).join("")+'</div><div class="best-deck-stats"><strong>'+rate.toFixed(1)+'%</strong><span>'+d.wins+'W / '+d.losses+'L</span><small>'+d.games+' matches · '+decided+' decided</small><div class="best-deck-winbar" role="img" aria-label="'+d.wins+' wins and '+d.losses+' losses"><span class="best-deck-winbar-wins" style="width:'+rate+'%"></span><span class="best-deck-winbar-losses" style="width:'+(100-rate)+'%"></span></div></div></article>';}).join("");
 const cardRows=[...cardMap.entries()].filter(([,s])=>s.wins+s.losses>=3).sort((a,b)=>b[1].games-a[1].games).slice(0,8).map(([name,s])=>'<div class="analytics-row"><b>'+esc(name)+'</b><span>'+s.games+' uses · '+(s.wins+s.losses)+' matches with a result</span><strong>'+(s.wins/(s.wins+s.losses)*100).toFixed(1)+'%</strong></div>').join("");
 root.innerHTML='<div class="analytics-summary"><div><strong>'+recentBattles.length+'</strong><span>recent battles</span></div><div><strong>'+(decided.length?(wins/decided.length*100).toFixed(1)+'%':'—')+'</strong><span>win rate</span></div><div><strong>'+modeMap.size+'</strong><span>game modes</span></div></div><div class="analytics-columns"><section><h3>Performance by mode</h3>'+(modeRows||'<p class="muted">No mode data.</p>')+'</section><section><h3>Best-performing decks</h3>'+(deckRows||'<p class="muted">No deck has at least 3 matches with a result in this sample.</p>')+'</section><section><h3>Card performance</h3>'+(cardRows||'<p class="muted">No card has at least 3 uses with a result in this sample.</p>')+'</section></div><p class="muted analytics-note">Based on '+recentBattles.length+' recent battles, not lifetime statistics. Draws and unknown outcomes are excluded from win rates. Deck and card rankings require at least 3 matches with a result and always show sample sizes.</p>';
}

function populatePlanner(){
 const slots=[...document.querySelectorAll("[data-deck-slot]")];
 slots.forEach(select=>{
  const previous=select.value;
  const options=cards.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(c=>'<option value="'+esc(c.name)+'">'+esc(c.name)+(c.unlocked===false?' · locked':'')+'</option>').join("");
  select.innerHTML='<option value="">Choose a card…</option>'+options;
  if(previous&&cards.some(c=>c.name===previous))select.value=previous;
 });
}
function renderPlanner(){
 const root=$("plannerResults");if(!root)return;
 const slots=[...document.querySelectorAll("[data-deck-slot]")],selected=slots.map(s=>cards.find(c=>c.name===s.value)).filter(Boolean);
 if(!selected.length){root.innerHTML='<p class="muted">Choose cards above to calculate the resources required for your deck.</p>';return;}
 const totals={};let gold=0;
 selected.forEach(c=>{const r=rarityKey(c);if(upgradeRequirements[r])totals[r]=(totals[r]||0)+Math.max(0,cardsNeeded(c)-Math.max(0,Number(c.count)||0));gold+=goldNeeded(c);});
 const pool={common:numericValue($("common")?.value),rare:numericValue($("rare")?.value),epic:numericValue($("epic")?.value),legendary:numericValue($("legendary")?.value),champion:numericValue($("champion")?.value)};
 const missing=Object.entries(totals).reduce((o,[r,n])=>(o[r]=Math.max(0,n-(pool[r]||0)),o),{});
 const totalMissing=Object.values(missing).reduce((a,n)=>a+n,0),availableGold=numericValue($("gold")?.value);
 const rows=selected.map(c=>{const owned=Math.max(0,Number(c.count)||0),next=nextCardRequirement(c),nextGap=Math.max(0,next-owned),unsupported=!upgradeRequirements[rarityKey(c)];return '<div class="planner-card">'+art(c,"planner-art")+'<div><b>'+esc(c.name)+'</b><small>Level '+cardLevel(c)+' → 16 · '+(c.unlocked===false?'Not unlocked':unsupported?'Special card · verify in game':'Next: '+(nextGap?nextGap+' cards missing':'Ready'))+'</small></div><strong>'+goldNeeded(c).toLocaleString("en-US")+' gold</strong></div>';}).join("");
 root.innerHTML='<div class="planner-summary"><div><strong>'+gold.toLocaleString("en-US")+'</strong><span>Gold to max deck</span></div><div><strong>'+totalMissing.toLocaleString("en-US")+'</strong><span>Standard cards missing after Wild Cards</span></div><div><strong>'+Math.max(0,gold-availableGold).toLocaleString("en-US")+'</strong><span>Gold still needed</span></div></div><div class="planner-list">'+rows+'</div><p class="muted planner-note">Wild Cards are deducted from the matching rarity pool, including Tower Troops. Check the in-game upgrade screen before confirming a spend.</p>';
}

let selectedCards=new Set();
let historyPeriod="30";
function loadProgressHistory(){
 try{return JSON.parse(localStorage.getItem("cc_progress_history")||"[]");}catch{return [];}
}
function saveProgressSnapshot(data){
 if(!data?.generatedAt||!data.player)return;
 const history=loadProgressHistory(),stamp=data.generatedAt;if(history.some(x=>x.generatedAt===stamp))return;
 const all=(data.player.cards||[]),unlocked=all.filter(c=>c.unlocked!==false);
 const maxed=unlocked.filter(c=>cardLevel(c)>=16).length;
 const missing=unlocked.reduce((sum,c)=>sum+(cardLevel(c)>=16?0:Math.max(0,cardsNeeded(c)-Math.max(0,Number(c.count)||0))),0);
 const gold=unlocked.reduce((sum,c)=>sum+goldNeeded(c),0);
 const tag=String(data.tag||data.player.tag||"").trim().replace(/^#/,"").toUpperCase();const snapshot={tag,generatedAt:stamp,maxed,unlocked:unlocked.length,average:unlocked.length?unlocked.reduce((s,c)=>s+cardLevel(c),0)/unlocked.length:0,missing,gold,wins:Number(data.player.wins)||0,trophies:Number(data.player.trophies)||0};
 history.push(snapshot);history.sort((a,b)=>Date.parse(a.generatedAt)-Date.parse(b.generatedAt));
 try{localStorage.setItem("cc_progress_history",JSON.stringify(history.slice(-1000)));}catch{}
}

function renderHistory(){
 const root=$("progressHistory");if(!root)return;
 if(!player){root.innerHTML='<p class="muted">Sync a player tag to view account progress history.</p>';return;}
 const activeTag=String(player.tag||"").trim().replace(/^#/,"").toUpperCase(),all=loadProgressHistory().filter(x=>x.tag===activeTag),now=Date.now(),cutoff=historyPeriod==="all"?0:now-Number(historyPeriod)*86400000;
 const points=all.filter(x=>Date.parse(x.generatedAt)>=cutoff);
 if(!points.length){root.innerHTML='<p class="muted">History starts with each new published account sync. It is stored locally in this browser.</p>';return;}
 const first=points[0],last=points[points.length-1],delta=(key)=>last[key]-first[key],fmt=n=>Math.round(n).toLocaleString("en-US");
 const stat=(label,value,change,inverse=false)=>'<div class="history-stat"><span>'+label+'</span><strong>'+value+'</strong><small class="'+(change===0?'neutral':((change>0)!==inverse?'positive':'negative'))+'">'+(change>0?'+':'')+fmt(change)+' since start</small></div>';
 root.innerHTML='<div class="history-summary">'+stat("Max-level cards",fmt(last.maxed),delta("maxed"))+stat("Average card level",last.average.toFixed(2),delta("average"))+stat("Missing cards",fmt(last.missing),delta("missing"),true)+stat("Gold to max",fmt(last.gold),delta("gold"),true)+'</div><p class="muted history-note">'+points.length+' saved snapshots · '+new Date(first.generatedAt).toLocaleString("en-US")+' → '+new Date(last.generatedAt).toLocaleString("en-US")+'. History is stored on this device (up to 1,000 snapshots) and begins accumulating from the first new sync.</p>';
}
function render(){
 const q=$("filter").value.toLowerCase();
 const rarityFilter=$("rarityFilter")?.value||"all",statusFilter=$("statusFilter")?.value||"all",sortMode=$("sortCards")?.value||"name";
 const rarityOrder=[["common","Common"],["rare","Rare"],["epic","Epic"],["legendary","Legendary"],["champion","Champion"]];
 const filtered=cards.map((c,index)=>({...c,_index:index})).filter(c=>{
  const level=cardLevel(c),locked=c.unlocked===false,ready=!locked&&level<16&&nextCardRequirement(c)>0&&Number(c.count||0)>=nextCardRequirement(c);
  return c.name.toLowerCase().includes(q)&&(rarityFilter==="all"||rarityKey(c)===rarityFilter)&&(statusFilter==="all"||(statusFilter==="locked"&&locked)||(statusFilter==="maxed"&&level>=16)||(statusFilter==="upgradeable"&&ready)||(statusFilter==="not-ready"&&!locked&&level<16&&!ready));
 }).sort((a,b)=>sortMode==="name"?a.name.localeCompare(b.name):sortMode==="level"?cardLevel(b)-cardLevel(a):sortMode==="upgrade"?goldNeeded(a)-goldNeeded(b):sortMode==="missing"?cardsNeeded(a)-Math.max(0,Number(a.count)||0)-(cardsNeeded(b)-Math.max(0,Number(b.count)||0)):0);
 const isTowerTroop=isTowerTroopCard;
 const renderRows=group=>group.map(c=>{
  const level=cardLevel(c),maxed=level>=16,locked=c.unlocked===false,needed=nextCardRequirement(c),owned=Math.max(0,Number(c.count)||0),upgradeable=!locked&&!maxed&&needed>0&&owned>=needed;
  const levelLabel=maxed?'MAX':locked?'LOCKED':level;
  return '<div class="card-collection-item"><label class="card-select" title="Add to multi-card cost estimate"><input type="checkbox" data-select-card="'+c._index+'" '+(selectedCards.has(c._index)?'checked':'')+' aria-label="Select '+esc(c.name)+'"></label><button type="button" class="cardrow'+(maxed?' maxed':upgradeable?' upgradeable':locked?' locked':'')+'" data-card-index="'+c._index+'" aria-label="View '+esc(c.name)+' card details"><span class="card-main">'+art(c)+'<span><b>'+esc(c.name)+'</b><small>'+(c.rarity||"Card")+'</small></span></span><span class="level"'+(upgradeable?' title="'+owned+' / '+needed+' cards owned"':'')+'>'+levelLabel+'</span></button></div>';
 }).join("");
 const towerGroup=filtered.filter(isTowerTroop).sort((a,b)=>a.name.localeCompare(b.name));
 const towerSection=towerGroup.length?'<section class="rarity-group rarity-tower"><div class="rarity-heading"><h3>Tower Troops</h3><span>'+towerGroup.length+' cards</span></div><div class="rarity-cards">'+renderRows(towerGroup)+'</div></section>':"";
 const raritySections=rarityOrder.map(([key,label])=>{
  const group=filtered.filter(c=>!isTowerTroop(c)&&String(c.rarity||"").toLowerCase()===key).sort((a,b)=>a.name.localeCompare(b.name));
  if(!group.length)return "";
  return '<section class="rarity-group rarity-'+key+'"><div class="rarity-heading"><h3>'+label+'</h3><span>'+group.length+' cards</span></div><div class="rarity-cards">'+renderRows(group)+'</div></section>';
 }).join("");
 $("collection").innerHTML=raritySections+towerSection||'<div class="empty">No results.</div>';
 renderSelectionSummary();
}
function renderSelectionSummary(){
 const root=$("selectionSummary");if(!root)return;
 const chosen=[...selectedCards].map(i=>cards[i]).filter(Boolean),gold=chosen.reduce((s,c)=>s+goldNeeded(c),0),missing=chosen.reduce((s,c)=>s+Math.max(0,cardsNeeded(c)-Math.max(0,Number(c.count)||0)),0);
 root.innerHTML=chosen.length?'<strong>'+chosen.length+' cards selected</strong><span>'+gold.toLocaleString("en-US")+' gold to max · '+missing.toLocaleString("en-US")+' cards missing</span><button type="button" id="clearSelection" class="clear-selection">Clear selection</button>':'<span>Select cards to estimate their combined upgrade cost.</span>';
 const clear=$("clearSelection");if(clear)clear.onclick=()=>{selectedCards.clear();render();};
}
function openCardDetails(index){const card=cards[index];if(!card)return;const level=cardLevel(card),owned=Math.max(0,Number(card.count)||0),needed=nextCardRequirement(card),locked=card.unlocked===false,ready=!locked&&needed>0&&owned>=needed;$("cardModalArt").innerHTML=art(card,"card-modal-art");$("cardModalName").textContent=card.name;$("cardModalRarity").textContent=(card.rarity||"Card")+" · "+(locked?"Not unlocked":"Level "+level+" / 16");$("cardModalCount").textContent=locked?"—":level>=16?"MAX":owned.toLocaleString("en-US")+" / "+(needed?needed.toLocaleString("en-US"):"—");$("cardModalStatus").textContent=locked?"NOT UNLOCKED":level>=16?"MAX LEVEL":ready?"UPGRADEABLE":"Not upgradeable yet";$("cardModalStatus").className="card-modal-status"+(ready?" ready":"");$("cardModalHint").textContent=locked?"This card is part of the global catalogue but is not yet unlocked on your account.":level>=16?"This card is already at the maximum level.":ready?"You have enough cards for the next upgrade.":!needed?"Upgrade requirements are not available for this special card; verify its in-game upgrade screen.":(needed-owned).toLocaleString("en-US")+" more cards needed for the next upgrade. Estimated gold to level 16: "+goldNeeded(card).toLocaleString("en-US")+".";
$("cardModal").hidden=false;document.body.classList.add("modal-open");$("cardModalClose").focus();}
function closeCardDetails(){$("cardModal").hidden=true;document.body.classList.remove("modal-open");}
$("collection").addEventListener("click",e=>{const row=e.target.closest("[data-card-index]");if(row)openCardDetails(Number(row.dataset.cardIndex));});
$("collection").addEventListener("change",e=>{const box=e.target.closest("[data-select-card]");if(!box)return;const index=Number(box.dataset.selectCard);if(box.checked)selectedCards.add(index);else selectedCards.delete(index);renderSelectionSummary();});
$("cardModalClose").addEventListener("click",closeCardDetails);
$("cardModal").addEventListener("click",e=>{if(e.target===$("cardModal"))closeCardDetails();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("cardModal").hidden)closeCardDetails();});

function isTowerTroopCard(c){const t=[c.type?.name,c.type,c.cardType?.name,c.cardType,c.category?.name,c.category].map(v=>String(v||"").toLowerCase().replace(/[^a-z]/g,""));const n=String(c.name||"").toLowerCase().replace(/[^a-z]/g,"");return t.some(v=>v==="towertroop"||v==="towertroops"||v==="towerunit")||["princesstower","cannoneer","daggerduchess","royalchef"].includes(n);}
function renderCollectionMastery(){
 const root=$("collectionMasteryContent");if(!root)return;
 const standard=cards,unlocked=standard.filter(c=>c.unlocked!==false),towers=cards.filter(isTowerTroopCard),towerOwned=towers.filter(c=>c.unlocked!==false);
 const maxed=unlocked.filter(c=>cardLevel(c)>=16).length,upgradeable=unlocked.filter(c=>cardLevel(c)<16&&nextCardRequirement(c)>0&&Number(c.count||0)>=nextCardRequirement(c)).length;
 const completion=unlocked.length?maxed/unlocked.length*100:0;
 const goldRemaining=unlocked.reduce((s,c)=>s+goldNeeded(c),0),gold=numericValue($("gold")?.value);
 const pct=(n,d)=>d?Math.min(100,n/d*100):0;
 root.innerHTML='<div class="new-feature-grid"><div class="new-feature-card"><small>ACCOUNT COMPLETION · MAX LEVEL</small><strong>'+completion.toFixed(1)+'%</strong><div class="new-feature-bar"><span style="width:'+completion.toFixed(2)+'%"></span></div><small>'+maxed+' / '+unlocked.length+' unlocked cards maxed</small></div><div class="new-feature-card"><small>TOWER TROOPS</small><strong>'+towerOwned.length+' / '+towers.length+'</strong><div class="new-feature-bar"><span style="width:'+pct(towerOwned.length,towers.length)+'%"></span></div><small>'+towers.filter(c=>c.unlocked===false).length+' still locked · excluded from rarity totals</small></div><div class="new-feature-card"><small>UPGRADE EFFICIENCY</small><strong>'+upgradeable+'</strong><small>Cards ready to upgrade</small><strong>'+goldRemaining.toLocaleString("en-US")+'</strong><small>Estimated gold to max · '+(gold?Math.max(0,goldRemaining-gold).toLocaleString("en-US")+" gold still needed":"enter your gold balance above")+'</small></div></div><p class="new-feature-note">Completion is based on unlocked cards at level 16. Gold is an estimate from current levels, not a record of historical spending. Tower Troops are counted separately.</p>';
}
function renderDeckIntelligence(){
 const root=$("deckIntelligenceContent");if(!root)return;
 const chosen=[...document.querySelectorAll("[data-deck-slot]")].map(s=>cards.find(c=>c.name===s.value)).filter(Boolean);
 if(!chosen.length){root.innerHTML='<p class="muted">Choose cards in Upgrade Planner to analyze your deck.</p>';return;}
 const costs=chosen.filter(c=>c.elixirCost!==null&&c.elixirCost!==undefined&&c.elixirCost!=="").map(c=>Number(c.elixirCost)).filter(Number.isFinite),avg=costs.length?costs.reduce((a,b)=>a+b,0)/costs.length:null;
 const levels=chosen.map(cardLevel),avgLevel=levels.reduce((a,b)=>a+b,0)/levels.length;
 const rarity={};chosen.forEach(c=>rarity[rarityKey(c)]=(rarity[rarityKey(c)]||0)+1);
 const ready=chosen.filter(c=>c.unlocked!==false&&cardLevel(c)<16&&nextCardRequirement(c)>0&&Number(c.count||0)>=nextCardRequirement(c)).length;
 const locked=chosen.filter(c=>c.unlocked===false).length;
 root.innerHTML='<div class="new-feature-grid"><div class="new-feature-card"><small>AVERAGE ELIXIR</small><strong>'+(avg===null?"N/A":avg.toFixed(2))+'</strong><small>'+costs.length+' / '+chosen.length+' cards with elixir data</small></div><div class="new-feature-card"><small>AVERAGE CARD LEVEL</small><strong>'+avgLevel.toFixed(1)+' / 16</strong><small>'+ready+' cards upgradeable · '+locked+' locked</small></div><div class="new-feature-card"><small>DECK COMPOSITION</small><strong>'+chosen.length+' / 8</strong><small>'+Object.entries(rarity).map(([k,v])=>esc(k)+': '+v).join(' · ')+'</small></div></div><div class="new-feature-list">'+chosen.map(c=>'<div class="new-feature-row"><span>'+esc(c.name)+'</span><b>Lvl '+cardLevel(c)+(c.elixirCost!==null&&c.elixirCost!==undefined&&c.elixirCost!==""&&Number.isFinite(Number(c.elixirCost))?' · '+Number(c.elixirCost)+' elixir':'')+'</b></div>').join("")+'</div><p class="new-feature-note">Elixir is shown only when supplied by the card catalogue. This is a composition summary, not an automated tactical rating.</p>';
}
function renderMatchupDashboard(){
 const root=$("matchupDashboardContent");if(!root)return;
 const map=new Map();
 recentBattles.forEach(b=>(b.enemyDeck||[]).forEach(name=>{const s=map.get(name)||{seen:0,wins:0,losses:0};s.seen++;if(b.result==="win")s.wins++;if(b.result==="loss")s.losses++;map.set(name,s);}));
 const rows=[...map.entries()].filter(([,s])=>s.wins+s.losses>=3).sort((a,b)=>b[1].seen-a[1].seen).slice(0,10).map(([name,s])=>{const d=s.wins+s.losses,rate=s.wins/d*100;return '<div class="new-feature-row"><span>'+esc(name)+' <small>· faced '+s.seen+'× · '+decided+' matches with a result</small></span><b>'+rate.toFixed(1)+'% · '+s.wins+'W/'+s.losses+'L</b></div>';}).join("");
 const total=recentBattles.filter(b=>(b.enemyDeck||[]).length).length,decided=recentBattles.filter(b=>(b.enemyDeck||[]).length&&(b.result==="win"||b.result==="loss")).length;
 root.innerHTML=total?'<div class="new-feature-grid"><div class="new-feature-card"><small>BATTLES WITH OPPONENT DECK DATA</small><strong>'+total+'</strong></div><div class="new-feature-card"><small>UNIQUE OPPONENT CARDS</small><strong>'+map.size+'</strong></div><div class="new-feature-card"><small>MATCHUPS WITH A RESULT</small><strong>'+decided+'</strong><small>With opponent deck data</small></div></div><div class="new-feature-list">'+(rows||'<p class="muted">No card matchup has at least 3 matches with a result in this sample.</p>')+'</div><p class="new-feature-note">Based on up to 30 recent battles. Every displayed win rate has at least 3 matches with a result and shows its sample size. This is descriptive data, not proof of a matchup advantage.</p>':'<p class="muted">Opponent deck data is not available in this sync yet. Refresh the GitHub Actions workflow after this update.</p>';
}

const API_ORIGIN="https://clash-royale-collection.fpsfpkpfpg.workers.dev";
async function sync(){$("load").disabled=true;$("load").textContent="Loading…";$("sync").textContent="Fetching player data securely…";try{const requestedTag=$("tag").value.trim();if(!requestedTag){$("sync").textContent="Enter a player tag to load a profile.";return;}const cleanTag=requestedTag.replace(/^#/,"").toUpperCase();if(!/^[0289PYLQGRJCUV]{3,15}$/.test(cleanTag))throw Error("Invalid Clash Royale player tag.");const r=await fetch(API_ORIGIN+"/api/player/"+encodeURIComponent(cleanTag)+"/analysis",{cache:"no-store"});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||("API request failed · HTTP "+r.status));if(data.error)throw Error(data.error);player=data.player;cards=player.cards||[];const unlocked=cards.filter(c=>c.unlocked!==false);$("count").textContent=unlocked.length;$("avg").textContent=unlocked.length?(unlocked.reduce((s,c)=>s+(c.level||0),0)/unlocked.length).toFixed(1):"—";$("profileCollectionLevel").textContent=player.collectionLevel??player.badges?.find(b=>b.name==="CollectionLevel")?.progress??"—";$("wins").textContent=player.wins==null?"—":Number(player.wins).toLocaleString("en-US");const accountBattles=Number(player.wins||0)+Number(player.losses||0);$("accountWinRate").textContent=accountBattles?(Number(player.wins||0)/accountBattles*100).toFixed(2)+"%":"—";$("profileName").textContent=player.name||"Clash Royale Player";$("profileTag").textContent=player.tag||("#"+(data.tag||""));$("profileClan").textContent=player.clan?.name?player.clan.name+" · "+(player.clan.tag||""):"No clan";const currentSeasonKey="seasonal-trophy-road-"+new Date().toISOString().slice(0,7).replace("-","");
const seasonalRoad=player.progress?.[currentSeasonKey]||null;
const seasonalTrophies=Number(seasonalRoad?.trophies);
const displayedTrophies=Number.isFinite(seasonalTrophies)&&seasonalTrophies>=14000?seasonalTrophies:Number(player.trophies);
$("profileTrophies").textContent=Number.isFinite(displayedTrophies)?displayedTrophies.toLocaleString("en-US"):"—";const rankLabel=rankedName(player),rankSrc=rankedImage(player);$("profileRank").textContent=rankLabel;const csBadge=(player.badges||[]).find(b=>/crown.*series.*league|league.*crown.*series/i.test(String(b.name||"")));const csLevel=Number(csBadge?.progress??csBadge?.level);const csNames={1:"Dagger",2:"Pancakes",3:"Mustache",4:"Magic",5:"Hammer",6:"Armor",7:"Phantom",8:"Queen",9:"King I",10:"King II",11:"King III",12:"King IV",13:"King V"};$("profileCrownSeries").textContent=Number.isInteger(csLevel)&&csNames[csLevel]?csNames[csLevel]:"—";$("rankBadge").querySelector("b").textContent=rankLabel;document.querySelectorAll("#rankBadge img,.rank-icon").forEach(img=>{img.src=rankSrc;img.alt=rankLabel;img.style.display="";const emoji=img.parentElement.querySelector(".rank-emoji");if(emoji)emoji.style.display="none";});$("tag").value="#"+(data.tag||cleanTag);try{localStorage.setItem("cc_player_tag",$("tag").value);}catch{}$("sync").textContent="Last API sync · "+new Date(data.generatedAt).toLocaleString("en-US")+" · "+data.battleCount+" battles"+(data.battleError?" · Battlelog unavailable":"");saveProgressSnapshot(data);$("status").textContent="Data synced";recentBattles=data.battles||[];battleErrorMessage=data.battleError||null;recommend(player,data.battleCount);render();renderUpgradeProgress();renderBattles();renderAnalytics();populatePlanner();renderPlanner();renderHistory();renderCollectionMastery();renderDeckIntelligence();renderMatchupDashboard();}catch(e){$("status").textContent="Waiting for data";$("sync").textContent="Sync unavailable · "+(e?.message||"Unknown error");}finally{$("load").disabled=false;$("load").innerHTML="<span>↻</span> Refresh";}}
$("load").onclick=sync;$("filter").oninput=render;

$("changePlayer").onclick=()=>{const tag=$("tag").value.trim().replace(/^#/,"").toUpperCase();if(!/^[0289PYLQGRJCUV]{3,15}$/.test(tag)){alert("Enter a valid Clash Royale player tag.");return;}sync();};
["rarityFilter","statusFilter","sortCards"].forEach(id=>$(id)?.addEventListener("change",render));
document.querySelectorAll(".history-tab").forEach(btn=>btn.addEventListener("click",()=>{historyPeriod=btn.dataset.period;document.querySelectorAll(".history-tab").forEach(b=>b.classList.toggle("active",b===btn));renderHistory();}));
try{const savedTag=localStorage.getItem("cc_player_tag");if(savedTag&&/^[0289PYLQGRJCUV]{3,15}$/i.test(savedTag.replace(/^#/,"").trim()))$("tag").value="#"+savedTag.replace(/^#/,"").trim().toUpperCase();}catch{}
loadResources();renderHistory();
document.querySelectorAll("[data-deck-slot]").forEach(select=>select.addEventListener("change",()=>{if(select.value&&[...document.querySelectorAll("[data-deck-slot]")].some(other=>other!==select&&other.value===select.value)){select.value="";}renderPlanner();renderDeckIntelligence();}));
