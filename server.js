import express from "express";
import session from "express-session";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 14) throw new Error("Set ADMIN_PASSWORD to a strong password (at least 14 characters) in .env");
if (!SESSION_SECRET || SESSION_SECRET.length < 32) throw new Error("Set SESSION_SECRET to a random secret of at least 32 characters in .env");

const dataFile = path.join(__dirname, "thunder-data.json");
const defaults = {
  links: {
    discord:"https://discord.com/", youtube:"https://youtube.com/", github:"https://github.com/",
    instagram:"https://instagram.com/", tiktok:"https://tiktok.com/", twitch:"https://twitch.tv/",
    games:"https://t.me/", movies:"https://example.com/"
  },
  visits: []
};
let data = defaults;
try {
  if (fs.existsSync(dataFile)) data = {...defaults, ...JSON.parse(fs.readFileSync(dataFile,"utf8"))};
} catch (e) { console.error("Could not read thunder-data.json; starting with defaults.",e); }
function persist(){const temp=dataFile+".tmp";fs.writeFileSync(temp,JSON.stringify(data,null,2));fs.renameSync(temp,dataFile);}
const getLinks=()=>({...defaults.links,...data.links});
app.set("trust proxy",1);
app.use(helmet({contentSecurityPolicy:false}));
app.use(express.json({limit:"20kb"}));
app.use(session({
  name:"thunder.sid", secret:SESSION_SECRET, resave:false, saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",maxAge:1000*60*60*8}
}));
const loginLimiter=rateLimit({windowMs:15*60*1000,limit:8,standardHeaders:"draft-7",legacyHeaders:false});
const adminOnly=(req,res,next)=>req.session?.admin===true?next():res.status(401).json({error:"Authentication required"});
const validLink=v=>typeof v==="string" && v.length<=2048 && /^https?:\/\/[^\s]+$/i.test(v);

app.use((req,res,next)=>{
  if(req.method==="GET" && !req.path.startsWith("/api/") && !path.extname(req.path) && req.path!=="/favicon.ico"){
    data.visits.push({at:new Date().toISOString(),path:req.path.slice(0,300)});
    if(data.visits.length>100000)data.visits=data.visits.slice(-100000);
    try{persist()}catch(e){console.error("Could not save visitor analytics",e)}
  }
  next();
});
app.get("/api/links",(req,res)=>res.json(getLinks()));
app.get("/api/stats",(req,res)=>{
  const today=new Date().toISOString().slice(0,10);
  res.json({total:data.visits.length,today:data.visits.filter(v=>v.at.startsWith(today)).length});
});
app.post("/api/admin/login",loginLimiter,async(req,res)=>{
  const hash=await bcrypt.hash(ADMIN_PASSWORD,12);
  const ok=await bcrypt.compare(String(req.body?.password||""),hash);
  if(!ok)return res.status(401).json({error:"Invalid credentials"});
  req.session.regenerate(err=>{
    if(err)return res.status(500).json({error:"Could not create session"});
    req.session.admin=true;res.json({ok:true});
  });
});
app.post("/api/admin/logout",adminOnly,(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.put("/api/admin/links",adminOnly,(req,res)=>{
  const body=req.body||{},keys=Object.keys(defaults.links);
  if(keys.some(k=>!validLink(body[k])))return res.status(400).json({error:"All eight links must be valid HTTP(S) URLs"});
  data.links=Object.fromEntries(keys.map(k=>[k,body[k]]));
  try{persist();res.json({ok:true})}catch(e){res.status(500).json({error:"Could not save links"})}
});
app.get("/api/admin/analytics",adminOnly,(req,res)=>{
  const today=new Date().toISOString().slice(0,10);
  const daily=[];
  for(let i=6;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);const key=d.toISOString().slice(0,10);
    daily.push({date:key,visits:data.visits.filter(v=>v.at.startsWith(key)).length});
  }
  res.json({total:data.visits.length,today:data.visits.filter(v=>v.at.startsWith(today)).length,daily});
});
app.use(express.static(path.join(__dirname,"public")));
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log(`THUNDERGOTFAME running at http://localhost:${PORT}`));
