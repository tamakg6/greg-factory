// Greg Factory — GregTech風の段階制オートメーション
// 資源 -> 加工 -> 部品 -> 回路 -> 上位素材 -> 核融合炉、というチェーンを
// 機械を置くことで自動化していく。材料が足りない機械はその秒は止まる。

const RES = [
  ["ironOre","鉄鉱石"],["copperOre","銅鉱石"],["coal","石炭"],["sand","砂"],
  ["iron","鉄インゴット"],["copper","銅インゴット"],["steel","鋼鉄"],["glass","ガラス"],
  ["wire","銅ワイヤー"],["plate","鉄板"],["circuitLV","LV回路"],["plastic","プラスチック"],
  ["silicon","シリコン"],["aluminium","アルミニウム"],["circuitMV","MV回路"],
  ["titanium","チタン"],["circuitHV","HV回路"],["tungsten","タングステン"],
  ["deuterium","重水素"],["tritium","三重水素"],["plasma","ヘリウムプラズマ"],
];
const resName = Object.fromEntries(RES);

// 機械: cost=設置コスト, costGrow=台数ごとの値上がり, inputs/outputs=毎秒/台
// unlock=その機械が出る時代インデックス
const MACHINES = [
  { id:"miner", name:"採掘機", unlock:0, cost:{ironOre:5}, grow:1.25,
    desc:"鉄鉱石+1, 銅鉱石+0.6, 石炭+0.6, 砂+0.4 /s",
    inputs:{}, outputs:{ironOre:1, copperOre:0.6, coal:0.6, sand:0.4} },
  { id:"furnace", name:"製錬炉", unlock:0, cost:{ironOre:10, coal:5}, grow:1.3,
    desc:"鉄鉱石1+石炭0.2 → 鉄1 / 銅鉱石1 → 銅1",
    inputs:{ironOre:1, copperOre:0, coal:0.2}, outputs:{iron:1},
    alt:{ inputs:{copperOre:1}, outputs:{copper:1} } },
  { id:"crusher", name:"粉砕機", unlock:0, cost:{iron:8}, grow:1.3,
    desc:"砂2 → ガラス材料は精錬側へ。実際は砂1 → シリコン前駆体ではなくガラス1（製錬扱い）",
    inputs:{sand:1}, outputs:{glass:1} },
  { id:"alloy", name:"合金炉", unlock:1, cost:{iron:20, coal:10}, grow:1.35,
    desc:"鉄2+石炭1 → 鋼鉄1",
    inputs:{iron:2, coal:1}, outputs:{steel:1} },
  { id:"wiremill", name:"ワイヤーミル", unlock:1, cost:{iron:15, copper:10}, grow:1.3,
    desc:"銅1 → 銅ワイヤー2",
    inputs:{copper:1}, outputs:{wire:2} },
  { id:"bender", name:"曲げ加工機", unlock:1, cost:{steel:10}, grow:1.3,
    desc:"鉄1 → 鉄板1",
    inputs:{iron:1}, outputs:{plate:1} },
  { id:"circuitLV", name:"回路組立機 (LV)", unlock:1, cost:{steel:15, wire:10}, grow:1.4,
    desc:"銅ワイヤー2+鉄板1+ガラス1 → LV回路1",
    inputs:{wire:2, plate:1, glass:1}, outputs:{circuitLV:1} },
  { id:"chem", name:"化学プラント", unlock:2, cost:{steel:25, circuitLV:5}, grow:1.4,
    desc:"石炭2 → プラスチック1（石油ルートの代用。エタノールルートは今後の拡張候補）",
    inputs:{coal:2}, outputs:{plastic:1} },
  { id:"smelter2", name:"電気炉 (MV)", unlock:2, cost:{steel:30, circuitLV:8}, grow:1.4,
    desc:"砂2+石炭1 → シリコン1 / 鉄板2+プラスチック1 → アルミニウム代用材ではなくアルミニウム1",
    inputs:{sand:2, coal:1}, outputs:{silicon:1},
    alt:{ inputs:{plate:2, plastic:1}, outputs:{aluminium:1} } },
  { id:"circuitMV", name:"回路組立機 (MV)", unlock:2, cost:{aluminium:20, circuitLV:10}, grow:1.45,
    desc:"LV回路2+プラスチック2+シリコン1 → MV回路1",
    inputs:{circuitLV:2, plastic:2, silicon:1}, outputs:{circuitMV:1} },
  { id:"ebf", name:"工業用電気炉 (EBF)", unlock:3, cost:{steel:60, circuitMV:10}, grow:1.5,
    desc:"アルミニウム2+シリコン1 → チタン1（高温精錬）",
    inputs:{aluminium:2, silicon:1}, outputs:{titanium:1} },
  { id:"circuitHV", name:"回路組立機 (HV)", unlock:3, cost:{titanium:20, circuitMV:10}, grow:1.5,
    desc:"MV回路2+チタン1+プラスチック2 → HV回路1",
    inputs:{circuitMV:2, titanium:1, plastic:2}, outputs:{circuitHV:1} },
  { id:"centrifuge", name:"遠心分離機", unlock:4, cost:{titanium:40, circuitHV:10}, grow:1.5,
    desc:"チタン2+HV回路の力で重水を分離: (材料なし, 電力のみ) → 重水素1 / 三重水素は0.3",
    inputs:{}, outputs:{deuterium:1, tritium:0.3} },
  { id:"tungstenLine", name:"タングステン精錬ライン", unlock:4, cost:{titanium:50, circuitHV:15}, grow:1.5,
    desc:"チタン3 → タングステン1（核融合炉の外殻材）",
    inputs:{titanium:3}, outputs:{tungsten:1} },
];

// 時代: 条件を満たすと次が解放され、新しい機械が出る
const TIERS = [
  { name:"蒸気時代", goal:{iron:10}, goalText:"鉄インゴットを 10 個作る" },
  { name:"LV時代", goal:{circuitLV:5}, goalText:"LV回路を 5 個作る" },
  { name:"MV時代", goal:{circuitMV:5}, goalText:"MV回路を 5 個作る" },
  { name:"HV時代", goal:{circuitHV:5}, goalText:"HV回路を 5 個作る" },
  { name:"EV時代", goal:{tungsten:10}, goalText:"タングステンを 10 個作る" },
  { name:"核融合時代", goal:{plasma:10}, goalText:"ヘリウムプラズマを 10 個作って全クリ" },
];

let S = fresh();
function fresh(){
  const r = {}; RES.forEach(([k])=>r[k]=0);
  const m = {}; MACHINES.forEach(x=>m[x.id]=0);
  return { res:r, machines:m, tier:0, eu:0, fusionBuilt:false, won:false, log:[] };
}
function save(){ localStorage.setItem("greg-factory", JSON.stringify(S)); }
function load(){ try{ const d = JSON.parse(localStorage.getItem("greg-factory")); if(d && d.res) S = d; }catch(e){} }
function log(msg){ S.log.unshift(msg); S.log = S.log.slice(0,30); }
function fmt(n){ return n>=1000 ? n.toFixed(0) : (Math.round(n*10)/10).toString(); }
function costOf(m){
  const c = {}; const n = S.machines[m.id];
  for(const k in m.cost) c[k] = Math.ceil(m.cost[k] * Math.pow(m.grow, n));
  return c;
}
function canPay(c){ return Object.entries(c).every(([k,v])=>S.res[k]>=v); }
function pay(c){ Object.entries(c).forEach(([k,v])=>S.res[k]-=v); }
function costText(c){ return Object.entries(c).map(([k,v])=>`${resName[k]} ${fmt(v)}`).join(" / ") || "無料"; }

function buy(id){
  const m = MACHINES.find(x=>x.id===id); const c = costOf(m);
  if(!canPay(c)) return;
  pay(c); S.machines[id]++; log(`${m.name} を設置したよ（${S.machines[id]}台目）`); render();
}
function tryRun(m, inputs, outputs, count){
  // 入力が足りる台数だけ動かす
  let runs = count;
  for(const k in inputs){ if(inputs[k]>0) runs = Math.min(runs, Math.floor(S.res[k]/inputs[k])); }
  if(runs<=0) return 0;
  for(const k in inputs) S.res[k] -= inputs[k]*runs;
  for(const k in outputs) S.res[k] += outputs[k]*runs;
  return runs;
}
function tick(){
  let euGain = 0;
  for(const m of MACHINES){
    const n = S.machines[m.id]; if(!n) continue;
    let ran = tryRun(m, m.inputs, m.outputs, n);
    // 代替レシピ: 主レシピで余った台数ぶんを第2レシピで回す（製錬炉と電気炉）
    if(m.alt && ran < n) tryRun(m, m.alt.inputs, m.alt.outputs, n - ran);
    euGain += ran * 2; // 動いた機械が電力を生む、という簡易モデル（発電は今後の拡張）
  }
  if(S.fusionBuilt){
    const runs = Math.min(1, Math.floor(S.res.deuterium/2), Math.floor(S.res.tritium/2));
    if(runs>0){ S.res.deuterium-=2; S.res.tritium-=2; S.res.plasma+=1; euGain += 100; log("核融合炉が点火した！ ヘリウムプラズマ +1"); }
  }
  S.eu += euGain;
  // 時代判定
  const t = TIERS[S.tier];
  if(t && Object.entries(t.goal).every(([k,v])=>S.res[k]>=v)){
    if(S.tier < TIERS.length-1){ S.tier++; log(`🎉 ${TIERS[S.tier].name} に進んだよ！ 新しい機械が解放されたよ`); }
    else if(!S.won){ S.won = true; log("🏆 全クリ！ 核融合炉が安定稼働したよ。おめでとう！"); }
  }
  render(euGain);
}
function buildFusion(){
  const cost = { tungsten:20, circuitHV:10, titanium:30 };
  if(S.fusionBuilt || !canPay(cost)) return;
  pay(cost); S.fusionBuilt = true; log("☢️ 核融合炉を建設したよ！ 重水素2+三重水素2 → プラズマ1 で回るよ"); render();
}
function render(euRate){
  document.getElementById("tierName").textContent = TIERS[S.tier].name;
  document.getElementById("eu").textContent = fmt(S.eu);
  if(euRate!==undefined) document.getElementById("euRate").textContent = "+"+fmt(euRate);
  document.getElementById("goalText").textContent = S.won ? "全クリ済み！おめでとう" : TIERS[S.tier].goalText;
  document.getElementById("resources").innerHTML = RES.map(([k,name])=>
    `<div class="res"><span>${name}</span><b>${fmt(S.res[k])}</b></div>`).join("");
  document.getElementById("machines").innerHTML = MACHINES.map(m=>{
    const locked = m.unlock > S.tier; const c = costOf(m);
    return `<div class="machine ${locked?"locked":""}">
      <div><strong>${m.name}</strong> × <span class="count">${S.machines[m.id]}</span>
      <p>${locked ? TIERS[m.unlock].name+"で解放" : m.desc}<br>コスト: ${costText(c)}</p></div>
      <button ${locked||!canPay(c)?"disabled":""} onclick="buy('${m.id}')">設置する</button></div>`;
  }).join("");
  document.getElementById("tiers").innerHTML = TIERS.map((t,i)=>
    `<div class="tier ${i<S.tier?"done":i===S.tier?"current":""}">${i<S.tier?"✅":i===S.tier?"▶":"🔒"} ${t.name} — ${t.goalText}</div>`).join("");
  const fc = { tungsten:20, circuitHV:10, titanium:30 };
  document.getElementById("fusion").innerHTML = S.won
    ? `<div class="win">🏆 <strong>全クリ！</strong> 核融合炉が安定稼働して、ヘリウムプラズマが ${fmt(S.res.plasma)} 個たまったよ。ここから先はラインを太くして数を伸ばすエンドゲームだよ。</div>`
    : S.fusionBuilt
      ? `<p>☢️ <strong>核融合炉: 稼働中</strong> — 重水素 ${fmt(S.res.deuterium)} / 三重水素 ${fmt(S.res.tritium)} / プラズマ ${fmt(S.res.plasma)} / 10</p>`
      : `<p>☢️ <strong>核融合炉</strong>（EV時代で建設可能）<br>コスト: ${costText(fc)}<br>重水素2 + 三重水素2 → ヘリウムプラズマ1 + 大量の電力</p>
         <button ${S.tier<4||!canPay(fc)?"disabled":""} onclick="buildFusion()">核融合炉を建設する</button>`;
  document.getElementById("log").innerHTML = S.log.map(x=>`<li>${x}</li>`).join("");
}
document.querySelectorAll("[data-mine]").forEach(b=>{
  b.addEventListener("click",()=>{ S.res[b.dataset.mine]++; render(); });
  // スマホ・iPad向け: 長押しで連続で掘れる（0.15秒ごと）
  let hold = null;
  b.addEventListener("pointerdown",()=>{ hold = setInterval(()=>{ S.res[b.dataset.mine]++; render(); }, 150); });
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>{ clearInterval(hold); }));
});
document.getElementById("saveBtn").addEventListener("click",()=>{ save(); log("セーブしたよ"); render(); });
document.getElementById("resetBtn").addEventListener("click",()=>{ if(confirm("最初からやり直す？")){ S = fresh(); save(); render(); } });
window.buy = buy; window.buildFusion = buildFusion;
load(); render(); setInterval(()=>{ tick(); }, 1000); setInterval(save, 10000);
