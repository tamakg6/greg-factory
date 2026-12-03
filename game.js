// Greg Factory v3 — マップに機械を置き、ベルトでつないで素材を流す自動化ゲーム
// v3の改善: 画面を毎回作り直さない（タップが消えない）、ベルトはなぞって引けて
// なぞった方向に自動で向く、一時停止と倍速、お手本ラインのボタン。

const W = 12, H = 8;
const DIRS = [ [1,0,"→"], [0,1,"↓"], [-1,0,"←"], [0,-1,"↑"] ];

const ITEMS = {
  ironOre:{name:"鉄鉱石",label:"鉄鉱",color:"#c9ced6"}, copperOre:{name:"銅鉱石",label:"銅鉱",color:"#f0a35e"},
  coal:{name:"石炭",label:"石炭",color:"#9aa0a6"}, sand:{name:"砂",label:"砂",color:"#f2d38a"},
  water:{name:"水",label:"水",color:"#7ec8f7"},
  iron:{name:"鉄インゴット",label:"鉄",color:"#e8edf2"}, copper:{name:"銅インゴット",label:"銅",color:"#ffb37e"},
  glass:{name:"ガラス",label:"硝",color:"#bfeef2"}, steel:{name:"鋼鉄",label:"鋼",color:"#aebdd0"},
  wire:{name:"銅ワイヤー",label:"線",color:"#ffcf99"}, plate:{name:"鉄板",label:"板",color:"#d7dee8"},
  plastic:{name:"プラスチック",label:"プ",color:"#f7f0a0"}, silicon:{name:"シリコン",label:"珪",color:"#c3b2f7"},
  aluminium:{name:"アルミニウム",label:"ア",color:"#dce9f5"}, titanium:{name:"チタン",label:"チ",color:"#f2c9d8"},
  circuitLV:{name:"LV回路",label:"LV",color:"#8ef0a0"}, circuitMV:{name:"MV回路",label:"MV",color:"#7ec8f7"},
  circuitHV:{name:"HV回路",label:"HV",color:"#f7a0e0"},
  deuterium:{name:"重水素",label:"重",color:"#a0e8f7"}, tritium:{name:"三重水素",label:"三",color:"#f7d38a"},
  plasma:{name:"ヘリウムプラズマ",label:"炎",color:"#ffb37e"},
};

const PATCHES = {
  "1,6":"ironOre","2,6":"ironOre","1,7":"ironOre","2,7":"ironOre","0,6":"ironOre",
  "4,6":"copperOre","4,7":"copperOre","5,7":"copperOre",
  "9,6":"coal","10,6":"coal","10,7":"coal",
  "7,6":"sand","7,7":"sand","8,7":"sand",
  "11,2":"water","11,3":"water","10,3":"water",
};
const HUB = { x:6, y:0 };

const MACHINES = {
  belt:      { name:"ベルト", mark:"", unlock:0, desc:"向きの方向へ素材を運ぶ" },
  miner:     { name:"採掘機", mark:"掘", unlock:0, desc:"鉱石・砂・水の地面から資源を掘って向きの方向へ出す" },
  furnace:   { name:"製錬炉", mark:"炉", unlock:0, desc:"鉄鉱石→鉄 / 銅鉱石→銅 / 砂→ガラス",
               recipes:[ {inn:{ironOre:1},out:{iron:1},time:2}, {inn:{copperOre:1},out:{copper:1},time:2}, {inn:{sand:1},out:{glass:1},time:2} ] },
  alloy:     { name:"合金炉", mark:"合", unlock:1, desc:"鉄+石炭→鋼鉄",
               recipes:[ {inn:{iron:1,coal:1},out:{steel:1},time:3} ] },
  wiremill:  { name:"ワイヤーミル", mark:"線", unlock:1, desc:"銅→銅ワイヤー×2",
               recipes:[ {inn:{copper:1},out:{wire:2},time:2} ] },
  bender:    { name:"圧縮成型機", mark:"型", unlock:1, desc:"鉄→鉄板",
               recipes:[ {inn:{iron:1},out:{plate:1},time:2} ] },
  circuitLV: { name:"回路組立機(LV)", mark:"回", unlock:1, desc:"鉄板+銅ワイヤー+ガラス→LV回路",
               recipes:[ {inn:{plate:1,wire:1,glass:1},out:{circuitLV:1},time:4} ] },
  chem:      { name:"化学プラント", mark:"化", unlock:2, desc:"石炭×2→プラスチック（石油ルート）",
               recipes:[ {inn:{coal:2},out:{plastic:1},time:3} ] },
  ebf:       { name:"工業用電気炉", mark:"電", unlock:2, desc:"砂+石炭→シリコン / アルミニウム+シリコン→チタン",
               recipes:[ {inn:{sand:1,coal:1},out:{silicon:1},time:4}, {inn:{aluminium:1,silicon:1},out:{titanium:1},time:5} ] },
  circuitMV: { name:"回路組立機(MV)", mark:"回", unlock:2, desc:"LV回路+プラスチック+シリコン→MV回路",
               recipes:[ {inn:{circuitLV:1,plastic:1,silicon:1},out:{circuitMV:1},time:5} ] },
  electrolyzer:{ name:"電解槽", mark:"解", unlock:3, desc:"シリコン+プラスチック→アルミニウム / 水→重水素",
               recipes:[ {inn:{silicon:1,plastic:1},out:{aluminium:1},time:4}, {inn:{water:1},out:{deuterium:1},time:3} ] },
  circuitHV: { name:"回路組立機(HV)", mark:"回", unlock:3, desc:"MV回路+チタン+プラスチック→HV回路",
               recipes:[ {inn:{circuitMV:1,titanium:1,plastic:1},out:{circuitHV:1},time:6} ] },
  centrifuge:{ name:"遠心分離機", mark:"遠", unlock:4, desc:"重水素×2→三重水素",
               recipes:[ {inn:{deuterium:2},out:{tritium:1},time:5} ] },
  fusion:    { name:"核融合炉", mark:"融", unlock:4, desc:"重水素+三重水素→ヘリウムプラズマ",
               recipes:[ {inn:{deuterium:1,tritium:1},out:{plasma:1},time:6} ] },
};
const TOOLS = ["belt","miner","furnace","alloy","wiremill","bender","circuitLV","chem","ebf","circuitMV","electrolyzer","circuitHV","centrifuge","fusion","erase","rotate"];

const TIERS = [
  { name:"蒸気時代", goal:{iron:10}, goalText:"鉄インゴットをハブに 10 個納品する" },
  { name:"LV時代", goal:{circuitLV:5}, goalText:"LV回路をハブに 5 個納品する" },
  { name:"MV時代", goal:{circuitMV:5}, goalText:"MV回路をハブに 5 個納品する" },
  { name:"HV時代", goal:{circuitHV:5}, goalText:"HV回路をハブに 5 個納品する" },
  { name:"核融合時代", goal:{plasma:5}, goalText:"ヘリウムプラズマをハブに 5 個納品して全クリ" },
];

let S = fresh();
function fresh(){
  return { cells:{}, delivered:{}, tier:0, won:false, log:["工場を始めよう。「お手本ラインを置く」を押すと鉄のラインが流れるよ。自分でやるなら鉄鉱石の地面に採掘機を置いてね。"], step:0 };
}
const key = (x,y)=>x+","+y;
function cellAt(x,y){ return S.cells[key(x,y)] || null; }
function inBoard(x,y){ return x>=0 && x<W && y>=0 && y<H; }
function isHub(x,y){ return x===HUB.x && y===HUB.y; }
function log(m){ S.log.unshift(m); S.log = S.log.slice(0,30); }
function save(){ localStorage.setItem("greg-factory-v2", JSON.stringify(S)); }
function load(){ try{ const d = JSON.parse(localStorage.getItem("greg-factory-v2")); if(d && d.cells) S = d; }catch(e){} }

let tool = "miner", dir = 0, paused = false, speed = 1;
let painting = false, lastPaint = null;

// ---- 配置 ----
function placeAt(x,y,dirOverride){
  if(!inBoard(x,y) || isHub(x,y)) return;
  const c = cellAt(x,y);
  if(tool==="erase"){ if(c){ delete S.cells[key(x,y)]; } renderBoard(true); return; }
  if(tool==="rotate"){ if(c){ c.dir = (c.dir+1)%4; renderBoard(true); } return; }
  const def = MACHINES[tool];
  if(def.unlock > S.tier){ log(`🔒 ${def.name} は ${TIERS[def.unlock].name} で解放されるよ`); renderLog(); return; }
  if(c && c.type===tool){ c.dir = (c.dir+1)%4; renderBoard(true); return; }
  if(c) return;
  if(tool==="miner" && !PATCHES[key(x,y)]){ log("採掘機は鉱石・砂・水の地面の上に置いてね"); renderLog(); return; }
  S.cells[key(x,y)] = { type:tool, dir:(dirOverride!==undefined?dirOverride:dir), inn:{}, out:{}, item:null, timer:0, current:null, born:0 };
  renderBoard(true);
}
function tap(x,y){ placeAt(x,y); } // 互換用

function dirFromDelta(dx,dy){
  if(Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
  return dy >= 0 ? 1 : 3;
}
function paintTo(x,y){
  if(!painting || !lastPaint) return;
  if(x===lastPaint.x && y===lastPaint.y) return;
  const d = dirFromDelta(x-lastPaint.x, y-lastPaint.y);
  // 直前のベルトを、新しいマスの方向へ向ける
  const prev = cellAt(lastPaint.x, lastPaint.y);
  if(prev && prev.type==="belt") prev.dir = d;
  if(tool==="belt"){
    const c = cellAt(x,y);
    if(!c && !isHub(x,y)) S.cells[key(x,y)] = { type:"belt", dir:d, inn:{}, out:{}, item:null, timer:0, current:null, born:0 };
    else if(c && c.type==="belt") c.dir = d;
  } else if(tool==="erase"){ delete S.cells[key(x,y)]; }
  lastPaint = {x,y};
  renderBoard(true);
}

// ---- シミュレーション ----
function canAccept(x,y,item){
  if(!inBoard(x,y)) return false;
  if(isHub(x,y)) return true;
  const c = cellAt(x,y); if(!c) return false;
  if(c.type==="belt") return !c.item;
  const def = MACHINES[c.type]; if(!def.recipes) return false;
  return def.recipes.some(r => (r.inn[item]||0) > (c.inn[item]||0));
}
function accept(x,y,item){
  if(isHub(x,y)){ S.delivered[item]=(S.delivered[item]||0)+1; return; }
  const c = cellAt(x,y);
  if(c.type==="belt") c.item = item; else c.inn[item]=(c.inn[item]||0)+1;
}
function frontOf(c,x,y){ const d = DIRS[c.dir]; return [x+d[0], y+d[1]]; }

function stepOnce(){
  S.step++;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const c = cellAt(x,y);
    if(!c || c.type!=="belt" || !c.item || c.born===S.step) continue;
    const [nx,ny] = frontOf(c,x,y);
    if(canAccept(nx,ny,c.item)){ const it=c.item; c.item=null; accept(nx,ny,it); const n=cellAt(nx,ny); if(n&&n.type==="belt") n.born=S.step; }
  }
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const c = cellAt(x,y); if(!c) continue;
    if(c.type==="miner"){
      if(S.step % 3 === 0){ const r = PATCHES[key(x,y)]; if(r) c.out[r]=(c.out[r]||0)+1; }
    } else if(MACHINES[c.type] && MACHINES[c.type].recipes){
      if(c.current){
        c.timer--;
        if(c.timer<=0){ for(const k in c.current.out) c.out[k]=(c.out[k]||0)+c.current.out[k]; c.current=null; }
      } else {
        const r = MACHINES[c.type].recipes.find(r => Object.entries(r.inn).every(([k,v])=>(c.inn[k]||0)>=v));
        if(r){ for(const k in r.inn) c.inn[k]-=r.inn[k]; c.current=r; c.timer=r.time; }
      }
    }
    if(c.type!=="belt"){
      const outItem = Object.keys(c.out).find(k=>c.out[k]>0);
      if(outItem){
        const [nx,ny] = frontOf(c,x,y);
        if(canAccept(nx,ny,outItem)){ c.out[outItem]--; accept(nx,ny,outItem); const n=cellAt(nx,ny); if(n&&n.type==="belt") n.born=S.step; }
      }
    }
  }
  const t = TIERS[S.tier];
  if(t && Object.entries(t.goal).every(([k,v])=>(S.delivered[k]||0)>=v)){
    if(S.tier < TIERS.length-1){ S.tier++; log(`🎉 ${TIERS[S.tier].name} に進んだよ！ 新しい機械が解放されたよ`); renderPalette(); }
    else if(!S.won){ S.won = true; log("🏆 全クリ！ 核融合炉のプラズマがハブに届いたよ。おめでとう！"); }
  }
}
function tick(){ if(paused) return; for(let i=0;i<speed;i++) stepOnce(); renderBoard(false); renderStatus(); }

// ---- お手本ライン ----
function setCell(x,y,type,d){ S.cells[key(x,y)] = { type, dir:d, inn:{}, out:{}, item:null, timer:0, current:null, born:0 }; }
function buildSample(){
  // 鉄鉱石(1,6) -> ベルト -> 製錬炉(3,6) -> ベルトを右へ -> 上へ曲がってハブ(6,0)へ
  setCell(1,6,"miner",0);
  setCell(2,6,"belt",0);
  setCell(3,6,"furnace",0);
  setCell(4,6,"belt",0); setCell(5,6,"belt",0); setCell(6,6,"belt",3);
  for(let y=1;y<=5;y++) setCell(6,y,"belt",3);
  log("お手本ラインを置いたよ。鉄鉱石が流れて、鉄になってハブへ届くはずだよ");
  renderBoard(true); renderStatus();
}

// ---- 描画（マスは作り直さず、中身が変わったマスだけ書き換える） ----
const cellEls = [], cellSigs = [];
function itemDot(item){
  if(!item) return "";
  const d = ITEMS[item];
  return `<span class="item" style="background:${d.color}">${d.label}</span>`;
}
function cellSig(x,y){
  const c = cellAt(x,y);
  if(isHub(x,y)) return "hub";
  if(!c) return "patch:"+(PATCHES[key(x,y)]||"");
  if(c.type==="belt") return "belt:"+c.dir+":"+(c.item||"");
  const outItem = Object.keys(c.out).find(k=>c.out[k]>0) || "";
  const prog = c.current ? Math.round((1 - c.timer / c.current.time)*4) : 0;
  return "m:"+c.type+":"+c.dir+":"+outItem+":"+prog;
}
function drawCell(x,y){
  const el = cellEls[y*W+x]; const c = cellAt(x,y); const patch = PATCHES[key(x,y)];
  if(isHub(x,y)){ el.className = "cell hub"; el.innerHTML = "🏭"; return; }
  let cls = "cell" + (patch ? " terrain-"+patch : ""), content = "";
  if(c){
    if(c.type==="belt"){ cls += " belt"; content = DIRS[c.dir][2] + itemDot(c.item); }
    else {
      cls += " machine";
      const outItem = Object.keys(c.out).find(k=>c.out[k]>0);
      const prog = c.current ? Math.round(100*(1 - c.timer / c.current.time)) : 0;
      content = `${MACHINES[c.type].mark}<span class="dir">${DIRS[c.dir][2]}</span>` + itemDot(outItem)
        + (c.current ? `<span class="prog" style="width:${prog}%"></span>` : "");
    }
  } else if(patch){ content = {ironOre:"🪨",copperOre:"🟧",coal:"⬛",sand:"🏖️",water:"💧"}[patch]; }
  el.className = cls; el.innerHTML = content;
}
function buildBoard(){
  const b = document.getElementById("board");
  b.innerHTML = "";
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const el = document.createElement("div");
    el.dataset.x = x; el.dataset.y = y;
    el.addEventListener("pointerdown", (e)=>{ e.preventDefault(); painting = (tool==="belt"||tool==="erase"); lastPaint = {x,y}; placeAt(x,y); });
    el.addEventListener("pointerenter", ()=>{ paintTo(x,y); });
    b.appendChild(el); cellEls.push(el); cellSigs.push("");
    drawCell(x,y); cellSigs[y*W+x] = cellSig(x,y);
  }
  document.addEventListener("pointerup", ()=>{ painting = false; lastPaint = null; });
}
function renderBoard(force){
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const s = cellSig(x,y);
    if(force || s !== cellSigs[y*W+x]){ drawCell(x,y); cellSigs[y*W+x] = s; }
  }
}
function renderPalette(){
  document.getElementById("palette").innerHTML = TOOLS.map(t=>{
    if(t==="erase") return `<button class="${tool===t?"selected":""}" onclick="pick('erase')">🧹 消す</button>`;
    if(t==="rotate") return `<button class="${tool===t?"selected":""}" onclick="pick('rotate')">🔄 回す</button>`;
    const d = MACHINES[t]; const locked = d.unlock > S.tier;
    return `<button class="${tool===t?"selected":""} ${locked?"locked":""}" onclick="pick('${t}')">${locked?"🔒":""} ${d.name}</button>`;
  }).join("");
  document.getElementById("recipes").innerHTML = TOOLS.filter(t=>MACHINES[t] && MACHINES[t].recipes && MACHINES[t].unlock<=S.tier)
    .map(t=>`<div><strong>${MACHINES[t].name}</strong> — ${MACHINES[t].desc}</div>`).join("") || "まだレシピはないよ";
}
let lastStatusSig = "";
function renderStatus(){
  const sig = S.tier+"|"+(S.won?1:0)+"|"+JSON.stringify(S.delivered)+"|"+S.log[0];
  document.getElementById("tierName").textContent = TIERS[S.tier].name;
  document.getElementById("goalText").textContent = S.won ? "全クリ済み！ 🏆" : TIERS[S.tier].goalText;
  if(sig !== lastStatusSig){
    lastStatusSig = sig;
    document.getElementById("delivered").innerHTML = Object.keys(ITEMS).map(k=>
      `<div class="res"><span>${ITEMS[k].name}</span><b>${S.delivered[k]||0}</b></div>`).join("");
    renderLog();
  }
}
function renderLog(){ document.getElementById("log").innerHTML = S.log.map(x=>`<li>${x}</li>`).join(""); }
function renderAll(){ renderBoard(true); renderPalette(); renderStatus(); }
function pick(t){ tool = t; renderPalette(); }
window.tap = tap; window.pick = pick;

document.getElementById("rotateBtn").addEventListener("click",()=>{ dir=(dir+1)%4; document.getElementById("dirLabel").textContent = DIRS[dir][2]; });
document.getElementById("saveBtn").addEventListener("click",()=>{ save(); log("セーブしたよ"); renderLog(); });
document.getElementById("resetBtn").addEventListener("click",()=>{ if(confirm("最初からやり直す？")){ S=fresh(); save(); renderAll(); } });
const sampleBtn = document.getElementById("sampleBtn"); if(sampleBtn) sampleBtn.addEventListener("click", buildSample);
const pauseBtn = document.getElementById("pauseBtn"); if(pauseBtn) pauseBtn.addEventListener("click", ()=>{ paused=!paused; pauseBtn.textContent = paused ? "▶ 再開" : "⏸ 一時停止"; });
const speedBtn = document.getElementById("speedBtn"); if(speedBtn) speedBtn.addEventListener("click", ()=>{ speed = speed>=4 ? 1 : speed*2; speedBtn.textContent = "速度: ×"+speed; });

load(); buildBoard(); renderPalette(); renderStatus();
setInterval(tick, 450); setInterval(save, 10000);
