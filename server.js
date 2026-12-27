import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
dotenv.config();
const app=express(); const PORT=process.env.PORT||3000;
const __dirname=path.dirname(fileURLToPath(import.meta.url));
app.use(express.json()); app.use(express.static(path.join(__dirname,"public")));
const API="https://api.clashroyale.com/v1";
function tag(v){return String(v||"").replace(/^#/,"").toUpperCase().replace(/[^A-Z0-9]/g,"");}
async function cr(pathname){
 const token=process.env.CLASH_ROYALE_API_TOKEN;
 if(!token) throw Object.assign(new Error("Clé API absente. Ajoute CLASH_ROYALE_API_TOKEN dans les variables d'environnement."),{status:503});
 const r=await fetch(API+pathname,{headers:{Authorization:"Bearer "+token}});
 const data=await r.json().catch(()=>({}));
 if(!r.ok) throw Object.assign(new Error(data.message||"Erreur API Clash Royale ("+r.status+")"),{status:r.status});
 return data;
}
app.get("/api/health",(req,res)=>res.json({ok:true,configured:Boolean(process.env.CLASH_ROYALE_API_TOKEN),defaultTag:process.env.DEFAULT_PLAYER_TAG||"8PUYC8QYG"}));
app.get("/api/player/:tag",async(req,res)=>{
 try{const t=tag(req.params.tag);if(!t)return res.status(400).json({error:"Tag joueur invalide."});
 const data=await cr("/players/%23"+encodeURIComponent(t));res.json(data);
 }catch(e){res.status(e.status||500).json({error:e.message});}
});
app.get("/api/cards",async(req,res)=>{try{res.json(await cr("/cards"));}catch(e){res.status(e.status||500).json({error:e.message});}});
app.get("/api/player/:tag/battlelog",async(req,res)=>{try{const t=tag(req.params.tag);res.json(await cr("/players/%23"+encodeURIComponent(t)+"/battlelog"));}catch(e){res.status(e.status||500).json({error:e.message});}});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log("CLASH COMMAND running on http://localhost:"+PORT));
