import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
dotenv.config();
const app=express(); const PORT=process.env.PORT||3000;
const __dirname=path.dirname(fileURLToPath(import.meta.url));
app.use(express.json()); app.use(express.static(path.join(__dirname,"public")));
const API=(process.env.CLASH_ROYALE_API_BASE_URL||"https://proxy.royaleapi.dev/v1").replace(/\/$/,"");
function tag(v){return String(v||"").replace(/^#/,"").toUpperCase().replace(/[^A-Z0-9]/g,"");}
async function cr(pathname){
 const token=process.env.CLASH_ROYALE_API_TOKEN;
 if(!token) throw Object.assign(new Error("API key missing. Add CLASH_ROYALE_API_TOKEN to the server environment variables."),{status:503});
 const r=await fetch(API+pathname,{headers:{Authorization:"Bearer "+token,Accept:"application/json"}});
 const data=await r.json().catch(()=>({}));
 if(!r.ok) throw Object.assign(new Error(data.message||"Erreur API Clash Royale ("+r.status+")"),{status:r.status});
 return data;
}
function validateTag(v){const t=tag(v);if(!t||!/^[0289CGJLPQRUV]+$/.test(t))throw Object.assign(new Error("Invalid player tag. Check the characters and the # prefix."),{status:400});return t;}
app.get("/api/health",(req,res)=>res.json({ok:true,configured:Boolean(process.env.CLASH_ROYALE_API_TOKEN),proxy:API.includes("royaleapi.dev")?"RoyaleAPI proxy":"Supercell API",defaultTag:process.env.DEFAULT_PLAYER_TAG||"8PUYC8QYG"}));
app.get("/api/player/:tag",async(req,res)=>{try{const t=validateTag(req.params.tag);res.json(await cr("/players/%23"+encodeURIComponent(t)));}catch(e){res.status(e.status||500).json({error:e.message});}});
app.get("/api/player/:tag/analysis",async(req,res)=>{
 try{
  const t=validateTag(req.params.tag);
  const [player,battles]=await Promise.all([cr("/players/%23"+encodeURIComponent(t)),cr("/players/%23"+encodeURIComponent(t)+"/battlelog")]);
  const usage=new Map();let total=0;
  for(const battle of (Array.isArray(battles)?battles:[])){
   const own=battle.team?.[0];if(!own?.cards)continue;total++;
   for(const c of own.cards){const key=c.name;const old=usage.get(key)||{name:key,battles:0};old.battles++;usage.set(key,old);}
  }
  const cards=(player.cards||[]).map(c=>{
   const apiMaxLevel=Number(c.maxLevel),apiLevel=Number(c.level);
   const level=Number.isFinite(apiLevel)&&Number.isFinite(apiMaxLevel)?Math.min(16,apiLevel+Math.max(0,16-apiMaxLevel)):apiLevel;
   return {...c,apiLevel,apiMaxLevel,level,maxLevel:16,usageBattles:usage.get(c.name)?.battles||0,usageRate:total?Math.round((usage.get(c.name)?.battles||0)/total*100):0};
  });
  res.json({player:{...player,cards},battleCount:total,battlelogAvailable:Array.isArray(battles)});
 }catch(e){res.status(e.status||500).json({error:e.message});}
});
app.get("/api/cards",async(req,res)=>{try{res.json(await cr("/cards"));}catch(e){res.status(e.status||500).json({error:e.message});}});
app.get("/api/player/:tag/battlelog",async(req,res)=>{try{const t=validateTag(req.params.tag);res.json(await cr("/players/%23"+encodeURIComponent(t)+"/battlelog"));}catch(e){res.status(e.status||500).json({error:e.message});}});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log("CLASH COMMAND running on port "+PORT));
