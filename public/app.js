let cards=[];let player=null;let recentBattles=[];let battleFilter="all";const $=id=>document.getElementById(id);
const fields=["gold","gems","common","rare","epic","legendary","champion","potionBoost","shards","heroicCoins","crystals","stars"];
function numericValue(value){const digits=String(value??"").replace(/[^0-9]/g,"");return digits?Number(digits):0;}
function formatValue(value){return numericValue(value).toLocaleString("fr-FR").replace(/\u202f/g," ");}
function resources(){return Object.fromEntries(fields.filter(k=>$(k)).map(k=>[k,numericValue($(k).value)]));}
function loadResources(){try{const r=JSON.parse(localStorage.getItem("cc_resources")||"{}");if(r.potionBoost===undefined&&r.books!==undefined)r.potionBoost=r.books;fields.forEach(k=>{if($(k))$(k).value=r[k]===undefined?"":formatValue(r[k]);});}catch{}}
function saveResources(){try{localStorage.setItem("cc_resources",JSON.stringify(resources()));$("saved").textContent="✦ Inventaire sauvegardé automatiquement sur cet appareil.";}catch(e){$("saved").textContent="Sauvegarde impossible : stockage du navigateur indisponible.";}}
fields.forEach(k=>{if($(k)){ $(k).addEventListener("input",saveResources); $(k).addEventListener("change",saveResources); }});
// Sauvegarde automatique : aucun bouton nécessaire.
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function art(c,cls="card-art"){const src=c.iconUrls?.medium||c.iconUrls?.evolutionMedium||"";return src?'<img class="'+cls+'" src="'+esc(src)+'" alt="" loading="lazy" onerror="this.style.display=\'none\'">':'<span class="card-art-placeholder">♛</span>';}
function rankedName(p){
 const n=p.currentPathOfLegendSeasonResult?.leagueNumber;
 const names={1:"Master I",2:"Master II",3:"Master III",4:"Champion",5:"Grand Champion",6:"Royal Champion",7:"Ultimate Champion"};
 return n?names[n]||"Classé":"Non classé";
}
function parseBattleDate(s){
 const m=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(s||"");
 return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])):null;
}
function renderBattles(){
 const list=recentBattles.filter(b=>battleFilter==="all"||b.ranked);
 const wins=list.filter(b=>b.result==="win").length,losses=list.filter(b=>b.result==="loss").length,draws=list.filter(b=>b.result==="draw").length;
 const decided=wins+losses;
 $("winRate").textContent=decided?Math.round(wins/decided*100)+"%":"—";
 $("battleRecord").innerHTML='<span class="record-win">'+wins+'V</span><span class="record-loss">'+losses+'D</span><span class="record-draw">'+draws+'N</span>';
 $("battleSummary").textContent=list.length+" combat"+(list.length>1?"s":"")+" affiché"+(list.length>1?"s":"")+(battleFilter==="ranked"?" en classé":" · "+recentBattles.filter(b=>b.ranked).length+" classés");
 $("battleStrip").innerHTML=list.length?list.slice().reverse().map((b,i)=>{
  const d=parseBattleDate(b.time),label=(d?d.toLocaleString("fr-FR"):"Date inconnue")+" · "+b.mode+" · "+b.opponent+" · "+(b.crowns??"?")+"-"+(b.opponentCrowns??"?");
  return '<div class="battle-bar '+b.result+'" title="'+esc(label)+'" aria-label="'+esc(label)+'"></div>';
 }).join(""):'<div class="empty">Aucun combat dans cette catégorie parmi les combats récents disponibles.</div>';
}
document.querySelectorAll(".battle-tab").forEach(btn=>btn.addEventListener("click",()=>{
 battleFilter=btn.dataset.filter;
 document.querySelectorAll(".battle-tab").forEach(b=>b.classList.toggle("active",b===btn));
 renderBattles();
}));
function recommend(p,battleCount){const owned=p.cards||[];const usable=owned.filter(c=>(c.level||1)<(c.maxLevel||16));const ranked=usable.map(c=>{const gap=(c.maxLevel||16)-(c.level||1);const usage=c.usageRate||0;const score=Math.round(usage*0.7+Math.min(gap,5)*6);return {...c,score,gap};}).filter(c=>c.usageBattles>0).sort((a,b)=>b.score-a.score).slice(0,6);
$("recommendations").innerHTML=ranked.length?ranked.map((c,i)=>'<article class="rec"><div class="rec-top">'+art(c,"rec-art")+'<div><div class="score">PRIORITÉ '+(i+1)+' · '+c.score+'/100</div><h3>'+esc(c.name)+'</h3><b>Niveau '+c.level+' / '+c.maxLevel+'</b></div></div><p>Présente dans '+c.usageBattles+' de tes '+battleCount+' combats analysés ('+c.usageRate+' %). Écart au niveau maximal : '+c.gap+'.</p><small>Conseil provisoire : carte fréquemment jouée et encore améliorable. Le coût et les cartes nécessaires seront ajoutés avant une recommandation de dépense.</small></article>').join(""):'<div class="empty">Pas assez de combats récents exploitables pour recommander une carte. Les combats seront actualisés automatiquement.</div>';}
function render(){const q=$("filter").value.toLowerCase();const list=cards.filter(c=>c.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));$("collection").innerHTML=list.map(c=>'<div class="cardrow"><div class="card-main">'+art(c)+'<div><b>'+esc(c.name)+'</b><small>'+(c.rarity||"Carte")+' · '+(c.count||0)+' cartes · '+(c.usageRate||0)+' % combats</small></div></div><span class="level">Niv. '+(c.level||"—")+' / 16</span></div>').join("")||'<div class="empty">Aucun résultat.</div>';}
async function sync(){$("load").disabled=true;$("load").textContent="Chargement…";$("sync").textContent="Lecture de la dernière synchronisation automatique…";try{const r=await fetch("./data/analysis.json?t="+Date.now());if(!r.ok)throw Error("Données pas encore publiées. Lance le workflow GitHub Actions « Actualiser CLASH COMMAND ».");const data=await r.json();if(data.error)throw Error(data.error);player=data.player;cards=player.cards||[];$("count").textContent=cards.length;$("avg").textContent=cards.length?(cards.reduce((s,c)=>s+(c.level||0),0)/cards.length).toFixed(1):"—";$("profileCollectionLevel").textContent=player.collectionLevel??player.badges?.find(b=>b.name==="CollectionLevel")?.progress??"—";$("wins").textContent=player.wins??"—";$("profileName").textContent=player.name||"Joueur Clash Royale";$("profileTag").textContent=player.tag||("#"+(data.tag||""));$("profileClan").textContent=player.clan?.name?player.clan.name+" · "+(player.clan.tag||""):"Aucun clan";const currentSeasonKey="seasonal-trophy-road-"+new Date().toISOString().slice(0,7).replace("-","");
const seasonalRoad=player.progress?.[currentSeasonKey]||null;
const seasonalTrophies=Number(seasonalRoad?.trophies);
const displayedTrophies=Number.isFinite(seasonalTrophies)&&seasonalTrophies>=14000?seasonalTrophies:Number(player.trophies);
$("profileTrophies").textContent=Number.isFinite(displayedTrophies)?displayedTrophies.toLocaleString("fr-FR"):"—";$("profileRank").textContent=rankedName(player);$("rankBadge").querySelector("b").textContent=rankedName(player);$("rankBadge").querySelector("span").textContent=rankedName(player)==="Non classé"?"♛":"🏅";$("tag").value="#"+(data.tag||"8PUYC8QYG");$("sync").textContent="Dernière synchronisation · "+new Date(data.generatedAt).toLocaleString("fr-FR")+" · "+data.battleCount+" combats";$("status").textContent="Données synchronisées";$("notice").innerHTML='<span class="notice-icon">✦</span><span>Collection réelle récupérée via GitHub Actions. Mise à jour automatique environ toutes les 6 heures. Les ressources privées restent enregistrées dans ton navigateur.</span>';$("notice").style.borderColor="#6d9d7e";$("notice").style.background="linear-gradient(90deg,#214b3d,#203d35)";recentBattles=data.battles||[];recommend(player,data.battleCount);render();renderBattles();}catch(e){$("status").textContent="En attente des données";$("sync").textContent="Synchronisation indisponible";$("notice").textContent=e.message;}finally{$("load").disabled=false;$("load").innerHTML="<span>↻</span> Actualiser";}}
$("load").onclick=sync;$("filter").oninput=render;loadResources();sync();