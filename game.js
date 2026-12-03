// Greg Factory v4 — 3D版。マップは Three.js の立体表示で、機械は箱、素材は
// 小さなキューブとしてベルトの上を流れる。仕組み（レシピ・時代・核融合）は v3 と同じ。
// カメラはボタンで回転とズーム。配置はタップ、ベルトはなぞるだけ。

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
  miner:     { name:"採掘機", mark:"掘", unlock:0, desc:"鉱石・砂・水の地面から資源を掘って向きの方向へ出す", color:0x8a6d3b, h:0.8 },
  furnace:   { name:"製錬炉", mark:"炉", unlock:0, desc:"鉄鉱石→鉄 / 銅鉱石→銅 / 砂→ガラス", color:0xb3543a, h:1.0,
               recipes:[ {inn:{ironOre:1},out:{iron:1},time:2}, {inn:{copperOre:1},out:{copper:1},time:2}, {inn:{sand:1},out:{glass:1},time:2} ] },
  alloy:     { name:"合金炉", mark:"合", unlock:1, desc:"鉄+石炭→鋼鉄", color:0x707a88, h:1.0,
               recipes:[ {inn:{iron:1,coal:1},out:{steel:1},time:3} ] },
  wiremill:  { name:"ワイヤーミル", mark:"線", unlock:1, desc:"銅→銅ワイヤー×2", color:0xc98a4b, h:0.7,
               recipes:[ {inn:{copper:1},out:{wire:2},time:2} ] },
  bender:    { name:"圧縮成型機", mark:"型", unlock:1, desc:"鉄→鉄板", color:0x5b7fa6, h:0.7,
               recipes:[ {inn:{iron:1},out:{plate:1},time:2} ] },
  circuitLV: { name:"回路組立機(LV)", mark:"回", unlock:1, desc:"鉄板+銅ワイヤー+ガラス→LV回路", color:0x4b9e57, h:0.9,
               recipes:[ {inn:{plate:1,wire:1,glass:1},out:{circuitLV:1},time:4} ] },
  chem:      { name:"化学プラント", mark:"化", unlock:2, desc:"石炭×2→プラスチック（石油ルート）", color:0x9e9e4b, h:1.1,
               recipes:[ {inn:{coal:2},out:{plastic:1},time:3} ] },
  ebf:       { name:"工業用電気炉", mark:"電", unlock:2, desc:"砂+石炭→シリコン / アルミニウム+シリコン→チタン", color:0xd06a2d, h:1.2,
               recipes:[ {inn:{sand:1,coal:1},out:{silicon:1},time:4}, {inn:{aluminium:1,silicon:1},out:{titanium:1},time:5} ] },
  circuitMV: { name:"回路組立機(MV)", mark:"回", unlock:2, desc:"LV回路+プラスチック+シリコン→MV回路", color:0x3a7bd5, h:0.9,
               recipes:[ {inn:{circuitLV:1,plastic:1,silicon:1},out:{circuitMV:1},time:5} ] },
  electrolyzer:{ name:"電解槽", mark:"解", unlock:3, desc:"シリコン+プラスチック→アルミニウム / 水→重水素", color:0x4bb3c9, h:0.9,
               recipes:[ {inn:{silicon:1,plastic:1},out:{aluminium:1},time:4}, {inn:{water:1},out:{deuterium:1},time:3} ] },
  circuitHV: { name:"回路組立機(HV)", mark:"回", unlock:3, desc:"MV回路+チタン+プラスチック→HV回路", color:0xa64bd5, h:0.9,
               recipes:[ {inn:{circuitMV:1,titanium:1,plastic:1},out:{circuitHV:1},time:6} ] },
  centrifuge:{ name:"遠心分離機", mark:"遠", unlock:4, desc:"重水素×2→三重水素", color:0xc9c94b, h:1.0,
               recipes:[ {inn:{deuterium:2},out:{tritium:1},time:5} ] },
  fusion:    { name:"核融合炉", mark:"融", unlock:4, desc:"重水素+三重水素→ヘリウムプラズマ", color:0x8e44ad, h:1.6,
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
  return { cells:{}, delivered:{}, tier:0, won:false, log:["工場を始めよう。「お手本ラインを置く」を押すと鉄のラインが3Dで流れるよ。"], step:0 };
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
function tap(x,y){ placeAt(x,y); }
function dirFromDelta(dx,dy){
  if(Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
  return dy >= 0 ? 1 : 3;
}
function paintTo(x,y){
  if(!painting || !lastPaint) return;
  if(x===lastPaint.x && y===lastPaint.y) return;
  const d = dirFromDelta(x-lastPaint.x, y-lastPaint.y);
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

function setCell(x,y,type,d){ S.cells[key(x,y)] = { type, dir:d, inn:{}, out:{}, item:null, timer:0, current:null, born:0 }; }
function buildSample(){
  setCell(1,6,"miner",0);
  setCell(2,6,"belt",0);
  setCell(3,6,"furnace",0);
  setCell(4,6,"belt",0); setCell(5,6,"belt",0); setCell(6,6,"belt",3);
  for(let y=1;y<=5;y++) setCell(6,y,"belt",3);
  log("お手本ラインを置いたよ。鉄鉱石が流れて、鉄になってハブへ届くはずだよ");
  renderBoard(true); renderStatus();
}

// ---- 3D描画 ----
let three = null;
const cellGroups = [], cellSigs = [];
let itemMeshes = [];
function wx(x){ return x - W/2 + 0.5; }
function wz(y){ return y - H/2 + 0.5; }
function labelSprite(text, color){
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
  const g = cv.getContext("2d");
  g.font = "bold 72px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "rgba(0,0,0,0.9)"; g.shadowBlur = 10;
  g.fillStyle = color || "#ffffff"; g.fillText(text, 64, 68);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent:true, depthTest:false }));
  sp.scale.set(0.85, 0.85, 1);
  return sp;
}
function box(w,h,d,color,x,y,z){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x,y,z);
  return m;
}
function cellSig(x,y){
  const c = cellAt(x,y);
  if(isHub(x,y)) return "hub";
  if(!c) return "empty";
  if(c.type==="belt") return "belt:"+c.dir+":"+(c.item||"");
  const outItem = Object.keys(c.out).find(k=>c.out[k]>0) || "";
  const prog = c.current ? Math.round((1 - c.timer / c.current.time)*4) : 0;
  return "m:"+c.type+":"+c.dir+":"+outItem+":"+prog;
}
function drawCell3D(x,y){
  const old = cellGroups[y*W+x];
  if(old){ three.scene.remove(old); }
  const grp = new THREE.Group();
  const c = cellAt(x,y);
  if(isHub(x,y)){
    grp.add(box(0.92, 1.15, 0.92, 0x2e8b47, 0, 0.58, 0));
    const sp = labelSprite("ハブ", "#b8ffd0"); sp.position.set(0, 1.75, 0); grp.add(sp);
  } else if(c){
    if(c.type==="belt"){
      grp.add(box(0.94, 0.1, 0.94, 0x59636d, 0, 0.16, 0));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 4), new THREE.MeshLambertMaterial({ color: 0xffffff }));
      if(c.dir===0) cone.rotation.z = -Math.PI/2;
      if(c.dir===1) cone.rotation.x = Math.PI/2;
      if(c.dir===2) cone.rotation.z = Math.PI/2;
      if(c.dir===3) cone.rotation.x = -Math.PI/2;
      cone.position.set(0, 0.28, 0);
      grp.add(cone);
      if(c.item){
        const im = box(0.42, 0.42, 0.42, parseInt(ITEMS[c.item].color.slice(1), 16), 0, 0.55, 0);
        grp.add(im); itemMeshes.push(im);
      }
    } else {
      const def = MACHINES[c.type];
      grp.add(box(0.88, def.h || 0.9, 0.88, def.color || 0x607d9b, 0, (def.h || 0.9)/2 + 0.1, 0));
      grp.add(box(0.5, 0.14, 0.5, 0x222a33, 0, (def.h || 0.9) + 0.18, 0));
      const sp = labelSprite(def.mark, "#ffffff"); sp.position.set(0, (def.h || 0.9) + 0.75, 0); grp.add(sp);
      const outItem = Object.keys(c.out).find(k=>c.out[k]>0);
      if(outItem){
        const im = box(0.42, 0.42, 0.42, parseInt(ITEMS[outItem].color.slice(1), 16), 0, (def.h || 0.9) + 0.45, 0);
        grp.add(im); itemMeshes.push(im);
      }
      if(c.current){
        const p = 1 - c.timer / c.current.time;
        const bar = box(0.8 * p, 0.09, 0.12, 0x3fb950, -0.4 + 0.4 * p, 0.28, 0.5);
        grp.add(bar);
      }
    }
  }
  grp.position.set(wx(x), 0, wz(y));
  three.scene.add(grp);
  cellGroups[y*W+x] = grp;
}
function renderBoard(force){
  if(!three) return;
  if(force) itemMeshes = itemMeshes.filter(()=>false);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const s = cellSig(x,y);
    if(force || s !== cellSigs[y*W+x]){ drawCell3D(x,y); cellSigs[y*W+x] = s; }
  }
  if(!force){
    // アイテム一覧を作り直す（消えたアイテムの掃除）
    itemMeshes = [];
    cellGroups.forEach(g=>{ if(g) g.traverse(o=>{ if(o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width===0.42) itemMeshes.push(o); }); });
  }
}
let camAngle = Math.PI / 4, camDist = 15;
function placeCamera(){
  if(!three) return;
  const polar = 0.95; // 地面からの見下ろし角
  three.camera.position.set(
    Math.sin(camAngle) * Math.sin(polar) * camDist,
    Math.cos(polar) * camDist + 4,
    Math.cos(camAngle) * Math.sin(polar) * camDist
  );
  three.camera.lookAt(0, 0, 0);
}
function initThree(){
  const container = document.getElementById("board3d");
  if(!container || typeof THREE === "undefined"){ if(container) container.innerHTML = "<p style='padding:12px'>3Dの読み込みに失敗したよ。ネット接続を確認して再読み込みしてね。</p>"; return; }
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f13);
  const camera = new THREE.PerspectiveCamera(45, 2, 0.1, 200);
  const renderer = new THREE.WebGLRenderer({ antialias:true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const dl = new THREE.DirectionalLight(0xffffff, 0.65); dl.position.set(6, 12, 4); scene.add(dl);
  // 地面
  const groundColors = { ironOre:0x565d66, copperOre:0x7d5636, coal:0x2a2d33, sand:0x8a7a4a, water:0x20638c };
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const patch = PATCHES[key(x,y)];
    const base = patch ? groundColors[patch] : ((x+y)%2 ? 0x27333f : 0x232f3a);
    const tile = box(0.97, 0.12, 0.97, isHub(x,y) ? 0x1d5c33 : base, wx(x), 0.06, wz(y));
    scene.add(tile);
    cellGroups.push(null); cellSigs.push("");
  }
  three = { scene, camera, renderer };
  placeCamera();
  function resize(){
    const w = container.clientWidth || 640;
    const h = Math.max(320, Math.min(560, Math.round(w * 0.62)));
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); window.addEventListener("resize", resize);
  // タップ・なぞり操作（地面の平面との交点からマスを求める）
  const ray = new THREE.Raycaster(); const plane = new THREE.Plane(new THREE.Vector3(0,1,0), 0); const hit = new THREE.Vector3();
  function pickCell(e){
    const r = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera({ x:nx, y:ny }, camera);
    if(!ray.ray.intersectPlane(plane, hit)) return null;
    const gx = Math.floor(hit.x + W/2), gy = Math.floor(hit.z + H/2);
    return inBoard(gx,gy) ? { x:gx, y:gy } : null;
  }
  renderer.domElement.addEventListener("pointerdown", (e)=>{ e.preventDefault(); const cell = pickCell(e); if(!cell) return; painting = (tool==="belt"||tool==="erase"); lastPaint = cell; placeAt(cell.x, cell.y); });
  renderer.domElement.addEventListener("pointermove", (e)=>{ if(!painting) return; const cell = pickCell(e); if(cell) paintTo(cell.x, cell.y); });
  document.addEventListener("pointerup", ()=>{ painting = false; lastPaint = null; });
  // 描画ループ（アイテムを少し浮き沈みさせる）
  function animate(t){
    requestAnimationFrame(animate);
    itemMeshes.forEach((m,i)=>{ m.position.y += Math.sin(t/280 + i*1.7) * 0.0015; });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
  renderBoard(true);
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
const camLeft = document.getElementById("camLeft"); if(camLeft) camLeft.addEventListener("click", ()=>{ camAngle -= Math.PI/4; placeCamera(); });
const camRight = document.getElementById("camRight"); if(camRight) camRight.addEventListener("click", ()=>{ camAngle += Math.PI/4; placeCamera(); });
const zoomIn = document.getElementById("zoomIn"); if(zoomIn) zoomIn.addEventListener("click", ()=>{ camDist = Math.max(9, camDist-2); placeCamera(); });
const zoomOut = document.getElementById("zoomOut"); if(zoomOut) zoomOut.addEventListener("click", ()=>{ camDist = Math.min(22, camDist+2); placeCamera(); });

load(); initThree(); renderPalette(); renderStatus();
setInterval(tick, 450); setInterval(save, 10000);
