/* game.js — 完全版（ヒロイン7人ルート + ミニゲーム統合 + モーダル安全化） */

/* ---------- Config & Data ---------- */
const HERO_ID = "aoi";

const gameSpec = {
  subjects: ["数学","国語","歴史","体育","美術","音楽","公民"],
  items: [
    {id:"bracelet", name:"ブレスレット", price:2500, baseAff:12},
    {id:"note", name:"ノート", price:200, baseAff:4},
    {id:"pen", name:"高級シャーペン", price:10000, baseAff:20},
    {id:"charger", name:"充電器とコード", price:4000, baseAff:8},
    {id:"choco", name:"バレンタインチョコ", price:1500, baseAff:10},
    {id:"fan", name:"携帯扇風機", price:3000, baseAff:6},
    {id:"chips", name:"ポテチ", price:200, baseAff:3}
  ],
  placeFirst: ["ゲームセンター","レストラン","映画館","水族館","遊園地"],
  placeSecond: ["カフェ","メイドカフェ","映画館","水族館","遊園地"],
  placeThird: ["タワーの展望台","ヒロインの家に泊まる","主人公の家に泊まる"]
};

const assets = {
  backgrounds: {
    home: "assets/backgrounds/home.png",
    school: "assets/backgrounds/school.png",
    corridor: "assets/backgrounds/corridor.png",
    commute: "assets/backgrounds/commute.png"
  },
  characters: {
    aoi: {
      default: "assets/characters/aoi/normal.png",
      smile:  "assets/characters/aoi/smile.png",
      shy:    "assets/characters/aoi/shy.png",
      sad:    "assets/characters/aoi/sad.png"
    },
    miyu:  { default:"assets/characters/miyu/normal.png", smile:"assets/characters/miyu/smile.png", shy:"assets/characters/miyu/shy.png", sad:"assets/characters/miyu/sad.png" },
    haruka:{ default:"assets/characters/haruka/normal.png", smile:"assets/characters/haruka/smile.png", shy:"assets/characters/haruka/shy.png", sad:"assets/characters/haruka/sad.png" },
    rin:   { default:"assets/characters/rin/normal.png", smile:"assets/characters/rin/smile.png", shy:"assets/characters/rin/shy.png", sad:"assets/characters/rin/sad.png" },
    sayo:  { default:"assets/characters/sayo/normal.png", smile:"assets/characters/sayo/smile.png", shy:"assets/characters/sayo/shy.png", sad:"assets/characters/sayo/sad.png" },
    nao:   { default:"assets/characters/nao/normal.png", smile:"assets/characters/nao/smile.png", shy:"assets/characters/nao/shy.png", sad:"assets/characters/nao/sad.png" },
    emi:   { default:"assets/characters/emi/normal.png", smile:"assets/characters/emi/smile.png", shy:"assets/characters/emi/shy.png", sad:"assets/characters/emi/sad.png" }
  }
};

/* ---------- State (including heroines) ---------- */
let state = {
  playerName: "",
  day: 1,
  timeLabel: "朝",
  location: "自宅",
  dayCounter: 0,
  schedule: [],
  chars: {
    aoi: { id:"aoi", name:"葵", affection:20, max:100, prefTags:["美術","甘い物"], favoriteItems:["choco","bracelet"], desc:"恥ずかしがり屋。美術と甘い物が好き。" }
  },
  money: 1000,
  inventory: {},
  achievements: {},
  currentNode: null,
  datePending: false,
  currentDateFlow: null,
  savesCount: 10,
  dateScheduled: false
};

// Add the other heroines
Object.assign(state.chars, {
  miyu:  { id:"miyu",  name:"美優", affection:20, max:100, prefTags:["文芸","読書"], favoriteItems:["note"], desc:"真面目で落ち着いた図書委員タイプ。読書とノートが好き。" },
  haruka:{ id:"haruka",name:"遥", affection:18, max:100, prefTags:["スポーツ","明るい"], favoriteItems:["fan","chips"], desc:"明るく活発、部活好き。" },
  rin:   { id:"rin",   name:"凛", affection:22, max:100, prefTags:["美術","写真"], favoriteItems:["bracelet","pen"], desc:"クールな美術部員。高級感のある贈り物を好む。" },
  sayo:  { id:"sayo",  name:"沙世", affection:16, max:100, prefTags:["料理","家事"], favoriteItems:["choco","chips"], desc:"家庭的で甘い物が好き。" },
  nao:   { id:"nao",   name:"奈央", affection:19, max:100, prefTags:["音楽","カフェ"], favoriteItems:["charger","note"], desc:"音楽好きの穏やか系。" },
  emi:   { id:"emi",   name:"恵美", affection:15, max:100, prefTags:["おしゃれ","ゲーム"], favoriteItems:["pen","fan"], desc:"オシャレで社交的。" }
});

/* ---------- DOM refs & input guard ---------- */
const $ = id => document.getElementById(id);
let dom = {};
let inputEnabled = true;
let modalOnClose = null;

function cacheDom(){
  dom.playerName = $("player-name");
  dom.dayInfo = $("day-info");
  dom.charSprite = $("char-sprite");
  dom.charPlaceholder = $("char-placeholder");
  dom.affFill = $("aff-fill");
  dom.affValue = $("aff-value");
  dom.affEffects = $("aff-effects");
  dom.messageWindow = $("message-text");
  dom.speaker = $("speaker-name");
  dom.choices = $("choices");
  dom.nextIndicator = $("next-indicator");
  dom.modal = $("modal");
  dom.modalContent = $("modal-content");
  dom.modalClose = $("modal-close");
  dom.saveModal = $("save-modal");
  dom.saveSlots = $("save-slots");
  dom.saveClose = $("save-close");
  dom.menuBtn = $("menu-btn");
  dom.menuPopover = $("menu-popover");
  dom.menuSave = $("menu-save");
  dom.menuAchievements = $("menu-achievements");
  dom.menuExport = $("menu-export");
  dom.menuImport = $("menu-import");
  dom.menuSettings = $("menu-settings");
  dom.menuClose = $("menu-close");
}

/* ---------- Utilities ---------- */
function randInt(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }
function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
function shuffle(arr){ const a = arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function stripHtml(s){ return String(s).replace(/<\/?[^>]+(>|$)/g, ""); }

/* ---------- Initialization ---------- */
window.addEventListener("DOMContentLoaded", ()=>{
  cacheDom();
  bindUI();

  const savedName = localStorage.getItem("vn_player_name");
  if(!savedName){
    location.href = "name.html";
    return;
  }
  state.playerName = savedName;
  applyStateToUI();

  newDay();
});

/* ---------- UI Binding ---------- */
function bindUI(){
  if(dom.modalClose) dom.modalClose.onclick = ()=> { try { closeModal(); } catch(e){ console.error(e); inputEnabled = true; } };
  if(dom.saveClose) dom.saveClose.onclick = ()=> { try { closeSaveModal(); } catch(e){ console.error(e); inputEnabled = true; } };

  if(dom.menuBtn) dom.menuBtn.onclick = ()=> toggleMenu();
  if(dom.menuSave) dom.menuSave.onclick = ()=> { openSaveModal(); closeMenu(); };
  if(dom.menuAchievements) dom.menuAchievements.onclick = ()=> { showAchievements(); closeMenu(); };
  if(dom.menuExport) dom.menuExport.onclick = ()=> { exportSave(); closeMenu(); };
  if(dom.menuImport) dom.menuImport.onclick = ()=> { importSavePrompt(); closeMenu(); };
  if(dom.menuSettings) dom.menuSettings.onclick = ()=> { showSettings(); closeMenu(); };
  if(dom.menuClose) dom.menuClose.onclick = ()=> closeMenu();

  if(dom.messageWindow) dom.messageWindow.onclick = ()=> messageAdvanceOrSkip();
  window.addEventListener("keydown", (e)=>{
    if(e.key === "Enter") messageAdvanceOrSkip();
    if(e.key === "Escape"){ try{ closeModal(); closeSaveModal(); closeMenu(); } catch(e){} }
  });
}

/* ---------- Apply state to UI ---------- */
function applyStateToUI(){
  if(dom.playerName) dom.playerName.innerText = state.playerName || "—";
  if(dom.dayInfo) dom.dayInfo.innerText = `Day ${state.day} — ${state.timeLabel}`;
  updateAffectionUI();
  updateSprite();
}
function updateAffectionUI(){
  const a = clamp(state.chars.aoi.affection, 0, state.chars.aoi.max);
  const pct = Math.round((a/state.chars.aoi.max)*100);
  if(dom.affFill) dom.affFill.style.width = pct + "%";
  if(dom.affValue) dom.affValue.innerText = `${a} / ${state.chars.aoi.max}`;
}

/* ---------- Sprite loading ---------- */
function updateSprite(expression = "default", charId = "aoi"){
  const charAssets = assets.characters[charId] || assets.characters.aoi;
  const path = (charAssets[expression] || charAssets.default);
  if(!dom.charSprite || !dom.charPlaceholder) return;
  dom.charSprite.classList.add("hidden");
  dom.charPlaceholder.classList.remove("hidden");
  const img = new Image();
  img.onload = ()=>{ dom.charSprite.src = path; dom.charSprite.classList.remove("hidden"); dom.charPlaceholder.classList.add("hidden"); };
  img.onerror = ()=>{ dom.charSprite.classList.add("hidden"); dom.charPlaceholder.classList.remove("hidden"); };
  img.src = path;
}

/* ---------- Typewriter (stable callback + indicator) ---------- */
let typer = { timer:null, pos:0, fullText:"", speed:28, callback:null };

function speak({speaker="—", text="", expression=null, callback=null}){
  if(dom.speaker){
    if(typeof speaker === "string" && state.chars[speaker]) dom.speaker.innerText = state.chars[speaker].name;
    else dom.speaker.innerText = (speaker === "player" ? state.playerName : speaker);
  }
  if(typeof speaker === "string" && state.chars[speaker] && expression) updateSprite(expression, speaker);
  startTypewriter(text, callback);
}

function startTypewriter(text, callback){
  if(typer.timer) clearInterval(typer.timer);
  typer.fullText = text;
  typer.pos = 0;
  typer.callback = callback || null;
  if(dom.nextIndicator) dom.nextIndicator.classList.add("hidden");
  if(dom.messageWindow) dom.messageWindow.innerText = "";
  if(dom.choices) dom.choices.innerHTML = "";
  typer.timer = setInterval(()=>{
    typer.pos++;
    if(dom.messageWindow) dom.messageWindow.innerText = typer.fullText.slice(0, typer.pos);
    if(typer.pos >= typer.fullText.length){
      clearInterval(typer.timer);
      typer.timer = null;
      if(dom.nextIndicator) dom.nextIndicator.classList.remove("hidden");
    }
  }, typer.speed);
}

function messageAdvanceOrSkip(){
  if(!inputEnabled) return;
  if(typer.timer){
    clearInterval(typer.timer);
    typer.timer = null;
    if(dom.messageWindow) dom.messageWindow.innerText = typer.fullText;
    if(dom.nextIndicator) dom.nextIndicator.classList.remove("hidden");
    return;
  }
  if(typer.callback){
    const cb = typer.callback;
    typer.callback = null;
    if(dom.nextIndicator) dom.nextIndicator.classList.add("hidden");
    try{ cb(); }catch(e){ console.error(e); }
  }
}

/* ---------- Choices helper ---------- */
function showChoices(options){
  if(!dom.choices) return;
  dom.choices.innerHTML = "";
  options.forEach(opt=>{
    const b = document.createElement("button");
    b.className = "choice-btn";
    b.innerText = opt.text;
    b.onclick = ()=> {
      inputEnabled = false;
      dom.choices.innerHTML = "";
      try{
        if(opt.onChoose) opt.onChoose();
      }catch(e){ console.error(e); }
      setTimeout(()=> {
        if((dom.modal && !dom.modal.classList.contains("hidden")) || (dom.saveModal && !dom.saveModal.classList.contains("hidden"))){
          inputEnabled = false;
        } else {
          inputEnabled = true;
          if(dom.messageWindow) dom.messageWindow.focus();
        }
      }, 50);
    };
    if(opt.disabled) b.disabled = true;
    dom.choices.appendChild(b);
  });
}

/* ---------- Day flow & commute (下校中のデート発生) ---------- */
function newDay(){
  const pool = gameSpec.subjects.slice();
  const arr = [];
  for(let i=0;i<6;i++) arr.push(pool[i % pool.length]);
  state.schedule = shuffle(arr).slice(0,6);
  state.timeLabel = "朝";
  state.location = "自宅";
  applyStateToUI();
  setTimeout(()=> commuteToSchool(), 600);
}

function commuteToSchool(){
  const bg = assets.backgrounds.commute || "";
  if(bg) {
    const bgLayer = document.getElementById("bg-layer");
    if(bgLayer) bgLayer.style.backgroundImage = `url('${bg}')`;
  }
  speak({speaker:"narrator", text:`${state.playerName}は通学路を歩いている。`, callback: ()=> {
    enterClass(0);
  }});
}

function enterClass(idx){
  if(idx >= state.schedule.length) return afterSchool();
  const subj = state.schedule[idx];
  state.timeLabel = `第${idx+1}限 (${subj})`;
  state.location = "教室";
  applyStateToUI();

  if(subj === "美術"){
    speak({speaker:"teacher", text:"今日は美術の授業だ。作品を作ろう。", callback: ()=> {
      showChoices([
        { text: "ルーレットで勝負する", onChoose: ()=> openRoulette(()=> enterClass(idx+1)) },
        { text: "静かに作る", onChoose: ()=> { speak({speaker:"narrator", text:"穏やかに作品を作った。", callback: ()=> enterClass(idx+1) }); } }
      ]);
    }});
  } else if(subj === "体育"){
    speak({speaker:"teacher", text:"体育の授業。", callback: ()=> {
      showChoices([
        { text: "全力で走る", onChoose: ()=> miniRace(()=> enterClass(idx+1)) },
        { text: "見学する", onChoose: ()=> { speak({speaker:"narrator", text:"今日は見学した。", callback: ()=> enterClass(idx+1) }); } }
      ]);
    }});
  } else {
    speak({speaker:"teacher", text:`${subj}の授業が始まった。`, callback: ()=> {
      showChoices([
        { text: "面白いことを言ってみる", onChoose: ()=> classJoke(()=> enterClass(idx+1)) },
        { text: "静かに聞く", onChoose: ()=> enterClass(idx+1) }
      ]);
    }});
  }
}

function afterSchool(){
  state.timeLabel = "放課後"; state.location = "校庭"; applyStateToUI();
  speak({speaker:"narrator", text:"授業が終わった。帰宅します。", callback: ()=> {
    commuteHome();
  }});
}

/* commuteHome: this is where a date is scheduled if dayCounter in 5..7 and not scheduled yet */
function commuteHome(){
  const bg = assets.backgrounds.commute || "";
  if(bg){
    const bgLayer = document.getElementById("bg-layer");
    if(bgLayer) bgLayer.style.backgroundImage = `url('${bg}')`;
  }

  speak({speaker:"narrator", text:"下校中、通りを歩いている。", callback: ()=> {
    if(state.dayCounter >= 5 && state.dayCounter <= 7 && !state.dateScheduled){
      // For now, default to aoi; future: random heroine encounter
      speak({speaker:"aoi", text:"「今日、少し時間ありますか？一緒にどこか行きませんか？」", expression:"shy", callback: ()=> {
        showChoices([
          { text: "行きたい！", onChoose: ()=> {
              state.dateScheduled = true;
              state.dayCounter = 0;
              state.currentDateFlow = { who: HERO_ID, first: null, second: null, third: null };
              showFirstDate();
            } },
          { text: "今日は無理", onChoose: ()=> {
              speak({speaker:"player", text:"ごめん、今日はちょっと…", callback: ()=> { goHome(); }});
            } }
        ]);
      }});
    } else {
      goHome();
    }
  }});
}

function goHome(){
  state.location = "自宅"; state.timeLabel = "夜"; applyStateToUI();
  speak({speaker:"narrator", text:"家に帰った。夜はAmazanで買い物できる。", callback: ()=> {
    showChoices([
      { text: "Amazanを開く", onChoose: ()=> { try { openShop_safe(); } catch(e){ console.error(e); } } },
      { text: "そのまま寝る", onChoose: ()=> sleepAndAdvanceDay() }
    ]);
  }});
}

function sleepAndAdvanceDay(){
  state.day++; state.dayCounter++;
  if(state.dayCounter > 7) state.dayCounter = 7;
  state.dateScheduled = false;
  newDay();
}

/* ---------- classJoke (授業のネタ) ---------- */
function classJoke(callback){
  const choices = [
    {label:"ネタA（無難）", base:0.20},
    {label:"ネタB（賭け）", base:0.35},
    {label:"ネタC（挑戦）", base:0.15},
    {label:"ネタD（ギリギリ）", base:0.10}
  ];
  const opts = choices.map(c => ({
    text: c.label,
    onChoose: () => {
      setTimeout(() => {
        const roll = Math.random();
        let result = "スベリ";
        if(roll < c.base * 0.45) result = "大ウケ";
        else if(roll < c.base) result = "ウケ";

        if(result === "大ウケ"){
          changeAffection(HERO_ID, 8);
          showModal(`<h3>大ウケ！</h3><p>教室が大爆笑に包まれた。好感度が大きく上がった。</p>`, ()=> {
            if(typeof callback === "function") callback();
          });
        } else if(result === "ウケ"){
          changeAffection(HERO_ID, 4);
          showModal(`<h3>ウケた</h3><p>そこそこウケた。好感度が少し上がった。</p>`, ()=> {
            if(typeof callback === "function") callback();
          });
        } else {
          changeAffection(HERO_ID, -3);
          const amt = 200 + randInt(0,300);
          state.money += amt;
          showModal(`<h3>スベった…</h3><p>場がしらけた。好感度が下がったが、慰め金で¥${amt}獲得。</p>`, ()=> {
            if(typeof callback === "function") callback();
          });
        }
      }, 10);
    }
  }));
  opts.push({ text:"やめる", onChoose: ()=> { if(typeof callback === "function") callback(); } });
  showChoices(opts);
}

/* ---------- miniRace (体育) ---------- */
function miniRace(callback){
  const p = randInt(40,100), e = randInt(50,95);
  if(p > e){
    changeAffection(HERO_ID,6);
    showModal(`<p>一位になった！好感度が上がった。</p>`, ()=> { if(callback) callback(); });
  } else {
    const amt = 300 + randInt(0,500);
    state.money += amt;
    showModal(`<p>惜しかった… 慰めで¥${amt}獲得。</p>`, ()=> { if(callback) callback(); });
  }
}

/* ---------- Roulette (美術) ---------- */
function openRoulette(onComplete){
  const html = `<h3>美術ルーレット</h3>
    <canvas id="roulette" width="560" height="300" style="border:1px solid #ddd;background:#fff;"></canvas>
    <div style="margin-top:8px"><button id="spin" class="vn-btn">スタート</button> <button id="stop" class="vn-btn">止める</button></div>
    <div id="roulette-result" style="margin-top:8px"></div>`;
  showModal(html, ()=>{ if(typeof onComplete === "function"){ try{ onComplete(); }catch(e){ console.error("onComplete error:", e); } } });
  setTimeout(()=> {
    try{
      const canvas = document.getElementById("roulette");
      if(!canvas) throw new Error("ルーレット用キャンバスが見つかりません。");
      initRoulette(canvas);
    }catch(err){
      console.error("Roulette init failed:", err);
      const res = document.getElementById("roulette-result");
      if(res) res.innerText = "ルーレットの初期化に失敗しました（詳細はコンソール参照）。";
      inputEnabled = true;
    }
  }, 80);
}

function initRoulette(canvas){
  try{
    const ctx = canvas.getContext("2d");
    if(!ctx) throw new Error("Canvas 2D コンテキストが取得できませんでした。");
    const segments = ["微妙","そこそこ","普通","うまい","ピカソ"];
    const colors = ["#ddd","#cfe","#8fd","#6fa","#ffd166"];
    const segCount = segments.length;
    const cx = canvas.width/2, cy = canvas.height/2, r = Math.min(cx,cy)-10;
    let angle = 0, vel = 0, spinning=false, stopped=false;

    function draw(){
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for(let i=0;i<segCount;i++){
        const start = (i*(Math.PI*2/segCount)) + angle;
        const end = ((i+1)*(Math.PI*2/segCount)) + angle;
        ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,start,end); ctx.closePath();
        ctx.fillStyle = colors[i%colors.length]; ctx.fill();
        ctx.save(); ctx.translate(cx,cy); ctx.rotate((start+end)/2); ctx.fillStyle="#111"; ctx.textAlign="right"; ctx.font="16px sans-serif";
        ctx.fillText(segments[i], r-8, 6); ctx.restore();
      }
      ctx.fillStyle="#222"; ctx.beginPath(); ctx.moveTo(cx, cy - r - 8); ctx.lineTo(cx-12, cy - r + 16); ctx.lineTo(cx+12, cy - r + 16); ctx.closePath(); ctx.fill();
    }

    function animate(){
      angle += vel;
      vel *= 0.993;
      draw();
      if(Math.abs(vel) > 0.0001 && !stopped) requestAnimationFrame(animate);
      else {
        spinning = false;
        const norm = ((angle%(Math.PI*2)) + Math.PI*2) % (Math.PI*2);
        const idx = Math.floor(((Math.PI*2 - norm) / (Math.PI*2)) * segCount) % segCount;
        const res = segments[idx];
        const out = document.getElementById("roulette-result");
        if(out) out.innerText = `結果: ${res}`;
        applyRouletteResult(res);
      }
    }

    function start(){
      if(spinning) return;
      spinning = true; stopped=false;
      vel = (Math.random()*0.2) + 0.15;
      animate();
    }
    function stop(){
      stopped = true;
      vel *= 0.12;
    }

    const spinBtn = document.getElementById("spin");
    const stopBtn = document.getElementById("stop");
    if(spinBtn) spinBtn.onclick = start;
    if(stopBtn) stopBtn.onclick = stop;

  }catch(e){
    console.error("initRoulette runtime error:", e);
    const res = document.getElementById("roulette-result");
    if(res) res.innerText = "ルーレットのエラーが発生しました（コンソールを確認）。";
    inputEnabled = true;
  }
}

/* ---------- applyRouletteResult (preserve modalOnClose) ---------- */
function applyRouletteResult(res){
  let delta = 0;
  switch(res){
    case "微妙": delta = 1; break;
    case "そこそこ": delta = 4; break;
    case "普通": delta = 8; break;
    case "うまい": delta = 16; break;
    case "ピカソ": delta = 50; break;
  }
  changeAffection(HERO_ID, delta);

  if(dom.modal && !dom.modal.classList.contains("hidden") && modalOnClose){
    try{
      dom.modalContent.innerHTML = `<h3>作品判定</h3><p>結果: ${res}（好感度 +${delta}）</p><div style="margin-top:12px"><button id="modal-close-inner" class="vn-btn">閉じる</button></div>`;
      const inner = document.getElementById("modal-close-inner");
      if(inner) inner.onclick = ()=> closeModal();
    }catch(err){
      console.error("applyRouletteResult update modal failed:", err);
      showModal(`<p>作品判定: ${res}（好感度 +${delta}）</p>`);
    }
  } else {
    showModal(`<p>作品判定: ${res}（好感度 +${delta}）</p>`);
  }

  if(res === "ピカソ"){
    state.achievements.roulette_picaso = true;
  }
}

/* ---------- Affection helpers ---------- */
function changeAffection(who, delta){
  if(!state.chars[who]) return;
  state.chars[who].affection = clamp(Math.round(state.chars[who].affection + delta), 0, state.chars[who].max);
  updateAffectionUI();
  showAffEffect(delta);
}
function showAffEffect(delta){
  if(!dom.affEffects) return;
  const el = document.createElement("div");
  if(delta > 0){ el.innerText = "❤"; el.className = "aff-heart"; } else { el.innerText = "💧"; el.className = "aff-sad"; }
  dom.affEffects.appendChild(el);
  setTimeout(()=> { if(el.parentNode) el.parentNode.removeChild(el); }, 1200);
  console.log(delta>0 ? `好感度 +${delta}` : `好感度 ${delta}`);
}

/* ---------- Shop / Give ---------- */
function openShop(){
  try {
    let html = `<h3>Amazan</h3><p>所持金: ¥${state.money}</p><ul>`;
    gameSpec.items.forEach(it=>{ html += `<li>${it.name} ¥${it.price} <button data-id="${it.id}" class="buy-btn vn-btn">購入</button></li>`; });
    html += `</ul><p>購入は「プレゼントを渡す」で渡せます。</p>`;
    showModal(html);
    setTimeout(()=>{ Array.from(document.getElementsByClassName("buy-btn")).forEach(b=>{ b.onclick = (e)=> buyItem(e.target.dataset.id); }); }, 80);
  } catch(err){
    console.error("openShop error:", err);
    inputEnabled = true;
    modalOnClose = null;
    alert("Amazan を開く際にエラーが発生しました（コンソール参照）。");
  }
}
function openShop_safe(){ try{ openShop(); }catch(e){ console.error(e); inputEnabled = true; modalOnClose = null; } }

function buyItem(itemId){
  const item = gameSpec.items.find(i=>i.id===itemId);
  if(!item) return alert("アイテムが見つかりません");
  if(state.money < item.price) return alert("お金が足りません");
  state.money -= item.price;
  state.inventory[itemId] = (state.inventory[itemId]||0)+1;
  applyStateToUI();
  showModal(`<p>${item.name} を購入しました。所持: ${state.inventory[itemId]}</p>`);
}

function givePresentTo(whoId, itemId){
  const it = gameSpec.items.find(i=>i.id===itemId);
  if(!it || !state.inventory[itemId]) return;
  const hero = state.chars[whoId];
  if(!hero) return;
  let delta = it.baseAff + randInt(-2,2);
  if(Array.isArray(hero.favoriteItems) && hero.favoriteItems.includes(itemId)) delta += 4;
  changeAffection(whoId, delta);
  state.inventory[itemId]--; if(state.inventory[itemId] <=0) delete state.inventory[itemId];
  applyStateToUI();
  showModal(`<p>${hero.name}はプレゼントを受け取った。好感度 ${delta} 上昇。</p>`);
}

/* ---------- Date flows (選択→当日実行) ---------- */
function openDateSelection(){ showModal(`<h3>デート</h3><p>葵とデートしますか？</p><button id="choose-aoi" class="vn-btn primary">葵とデートする</button>`); setTimeout(()=>{ const btn = document.getElementById("choose-aoi"); if(btn) btn.onclick = ()=>{ closeModal(); startDateWith(HERO_ID); }; },80); }
function startDateWith(who){ state.currentDateFlow = { who, first:null, second:null, third:null }; showFirstDate(); }
function showFirstDate(){ speak({speaker:"narrator", text:"デート1：行き先を選んでください", callback: ()=> {
  const opts = gameSpec.placeFirst.map(p=>({ text:p, onChoose: ()=>{ state.currentDateFlow.first = p; showSecondDate(); } }));
  opts.push({ text:"やめる", onChoose: ()=> showModal(`<p>デートをやめた。</p>`) });
  showChoices(opts);
}}); }
function showSecondDate(){ speak({speaker:"narrator", text:"デート2：行き先を選んでください（1stと同じ場所は選べません）", callback: ()=> {
  const possible = gameSpec.placeSecond.filter(p=>p !== state.currentDateFlow.first);
  const opts = possible.map(p=>({ text:p, onChoose: ()=>{ state.currentDateFlow.second = p; showThirdDate(); } }));
  opts.push({ text:"やめる", onChoose: ()=> showModal(`<p>デートをやめた。</p>`) });
  showChoices(opts);
}}); }
function showThirdDate(){ speak({speaker:"narrator", text:"デート3：最後の場所を選んでください", callback: ()=> {
  const opts = gameSpec.placeThird.map(p=>({ text:p, onChoose: ()=>{ state.currentDateFlow.third = p; finalizeDate(); } }));
  opts.push({ text:"やめる", onChoose: ()=> showModal(`<p>デートをやめた。</p>`) });
  showChoices(opts);
}}); }

function finalizeDate(){
  const df = state.currentDateFlow;
  let delta = randInt(3,8);
  if(df.first === "レストラン") delta += 3;
  if(df.second === "カフェ" || df.second === "メイドカフェ") delta += 2;
  changeAffection(df.who, delta);
  applyStateToUI();

  if(df.third === "タワーの展望台"){
    if(Math.random() < 0.03 + (state.chars[df.who].affection / 100) * 0.05){
      state.achievements[`${df.who}_confessed_by_her`] = true;
      showModal(`<h3>驚きの展開！</h3><p>${state.chars[df.who].name}があなたに告白してきた。<br><button id="acc" class="vn-btn primary">OKする</button> <button id="rej" class="vn-btn">断る</button></p>`);
      setTimeout(()=>{ const acc=document.getElementById("acc"); const rej=document.getElementById("rej"); if(acc) acc.onclick = ()=>{ closeModal(); winRomance(df.who, true); }; if(rej) rej.onclick = ()=>{ closeModal(); changeAffection(df.who, -10); showModal(`<p>断った。関係はぎこちなくなった。</p>`); }; },80);
      return;
    } else {
      showModal(`<h3>夜景が綺麗だ</h3><p>告白する？<br><button id="conf" class="vn-btn primary">告白する</button> <button id="noconf" class="vn-btn">やめておく</button></p>`);
      setTimeout(()=>{ const conf=document.getElementById("conf"); const noconf=document.getElementById("noconf"); if(conf) conf.onclick = ()=>{ attemptPlayerConfess(df.who); }; if(noconf) noconf.onclick = ()=>{ closeModal(); showModal(`<p>告白はしなかった。</p>`); }; },80);
      return;
    }
  } else {
    showModal(`<h3>デート終了</h3><p>楽しい時間を過ごした（好感度 +${delta}）。</p>`);
  }
}

function attemptPlayerConfess(who){
  closeModal();
  const aff = state.chars[who].affection;
  let prob = 0.2 + (aff * 0.006);
  prob = clamp(prob, 0.05, 0.95);
  if(Math.random() < prob){
    winRomance(who, false);
  } else {
    changeAffection(who, -8);
    showModal(`<h3>残念</h3><p>告白は失敗した。${state.chars[who].name}は戸惑っている。</p>`);
  }
}

function winRomance(who, byHer){
  if(byHer) state.achievements[`${who}_confessed_by_her`] = true; else state.achievements[`${who}_confessed_by_player`] = true;
  state.achievements[`${who}_kissed_event`] = true;
  showModal(`<h2>交際成立！</h2><p>${state.chars[who].name}と交際を開始しました。</p>`);
}

/* ---------- Modal (safe) ---------- */
function showModal(html, onClose=null){
  try {
    if(!dom || !dom.modal || !dom.modalContent){
      console.error("showModal: modal DOM missing");
      alert(stripHtml(html));
      return;
    }
    dom.modalContent.innerHTML = html;
    dom.modal.classList.remove("hidden");
    inputEnabled = false;
    modalOnClose = (typeof onClose === "function") ? onClose : null;
  } catch(err){
    console.error("showModal error:", err);
    inputEnabled = true;
    modalOnClose = null;
    try { alert(stripHtml(typeof html === "string" ? html : String(html))); } catch(e){}
  }
}

function closeModal(){
  try {
    if(!dom || !dom.modal || !dom.modalContent){
      inputEnabled = true; modalOnClose = null; return;
    }
    dom.modal.classList.add("hidden");
    dom.modalContent.innerHTML = "";
  } catch(err){
    console.error("closeModal hide error:", err);
  }

  inputEnabled = true;
  try { if(dom.messageWindow) dom.messageWindow.focus(); } catch(e){}

  const fn = modalOnClose;
  modalOnClose = null;
  if(typeof fn === "function"){
    try{
      fn();
    }catch(err){
      console.error("modal onClose error:", err);
    } finally {
      inputEnabled = true;
      try { if(dom.messageWindow) dom.messageWindow.focus(); } catch(e){}
    }
  }
}

function closeSaveModal(){
  try {
    if(dom && dom.saveModal) dom.saveModal.classList.add("hidden");
  }catch(e){ console.error(e); }
  inputEnabled = true;
  try { if(dom.messageWindow) dom.messageWindow.focus(); } catch(e){}
}

/* ---------- Save / Load / Export / Import ---------- */
function renderSaveSlots(){
  if(!dom.saveSlots) return;
  dom.saveSlots.innerHTML = "";
  for(let i=1;i<=state.savesCount;i++){
    const key = `vn_save_slot_${i}`;
    const raw = localStorage.getItem(key);
    let info = "空き";
    if(raw){
      try{ const s = JSON.parse(raw); info = s.savedAt ? new Date(s.savedAt).toLocaleString() : "保存済"; } catch(e){ info = "保存済（読取失敗）"; }
    }
    const slot = document.createElement("div"); slot.className = "slot";
    slot.innerHTML = `<div>スロット ${i}<div class="small">${info}</div></div>`;
    const controls = document.createElement("div");
    const saveBtn = document.createElement("button"); saveBtn.innerText = "セーブ"; saveBtn.onclick = ()=>{ saveToSlot(i); renderSaveSlots(); };
    const loadBtn = document.createElement("button"); loadBtn.innerText = "ロード"; loadBtn.onclick = ()=>{ loadFromSlot(i); renderSaveSlots(); closeSaveModal(); };
    const delBtn = document.createElement("button"); delBtn.innerText = "削除"; delBtn.onclick = ()=>{ if(confirm("削除しますか？")){ localStorage.removeItem(key); renderSaveSlots(); } };
    controls.appendChild(saveBtn); controls.appendChild(loadBtn); controls.appendChild(delBtn);
    slot.appendChild(controls);
    dom.saveSlots.appendChild(slot);
  }
}
window.renderSaveSlots = renderSaveSlots;

function saveToSlot(i){
  try {
    const key = `vn_save_slot_${i}`;
    const snap = { state, savedAt: new Date().toISOString() };
    localStorage.setItem(key, JSON.stringify(snap));
    alert(`スロット${i}にセーブしました`);
  } catch(e){ console.error("saveToSlot error:", e); alert("セーブに失敗しました"); }
}
function loadFromSlot(i){
  try{
    const key = `vn_save_slot_${i}`;
    const raw = localStorage.getItem(key);
    if(!raw) return alert("セーブが見つかりません");
    const snap = JSON.parse(raw);
    state = snap.state;
    applyStateToUI();
    alert(`スロット${i}をロードしました`);
  }catch(e){ console.error("loadFromSlot error:", e); alert("ロードに失敗しました"); }
}

function exportSave(){
  const snapshot = { state, exportedAt: new Date().toISOString() };
  const data = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([data], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "vn_export.json"; a.click(); URL.revokeObjectURL(url); alert("エクスポートしました");
}

function importSavePrompt(){
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "application/json";
  inp.onchange = (e) => {
    const f = e.target.files[0];
    const r = new FileReader();
    r.onload = (ev) => {
      try{
        const data = JSON.parse(ev.target.result);
        if(data.state){
          state = data.state;
          applyStateToUI();
          alert("インポートしてロードしました");
          closeModal();
        } else alert("不正なデータです");
      }catch(err){ alert("読み込みに失敗しました"); }
    };
    r.readAsText(f);
  };
  inp.click();
}

/* ---------- Achievements ---------- */
function showAchievements(){
  let html = `<h3>実績</h3><ul>`;
  Object.keys(state.chars).forEach(id=>{
    const key = `${id}_confessed_by_player`;
    const title = `${state.chars[id].name}と交際開始（自分の告白）`;
    const unlocked = !!state.achievements[key];
    html += `<li>${title} : ${unlocked ? "解除" : "未解除"}</li>`;
  });
  html += `<li>ルーレット: ピカソを出す : ${state.achievements.roulette_picaso ? "解除" : "未解除"}</li>`;
  html += `</ul>`;
  showModal(html);
}

/* ---------- Menu popover ---------- */
function toggleMenu(){ if(dom.menuPopover.classList.contains("hidden")) openMenu(); else closeMenu(); }
function openMenu(){ dom.menuPopover.classList.remove("hidden"); dom.menuPopover.setAttribute("aria-hidden","false"); dom.menuBtn.setAttribute("aria-expanded","true"); }
function closeMenu(){ dom.menuPopover.classList.add("hidden"); dom.menuPopover.setAttribute("aria-hidden","true"); dom.menuBtn.setAttribute("aria-expanded","false"); }

/* ---------- MiniGame runner (simple promise-based) ---------- */
function startMiniGame(type, params){
  return new Promise((resolve, reject)=>{
    try{
      switch(type){
        case "roulette": {
          const seg = ["微妙","そこそこ","普通","うまい","ピカソ"];
          const r = Math.random();
          const idx = Math.floor(r * seg.length);
          const res = seg[idx];
          setTimeout(()=> resolve({ result: res }), 500);
          break;
        }
        case "writing": {
          const base = params && params.difficulty === "hard" ? 0.45 : (params && params.difficulty === "medium" ? 0.65 : 0.85);
          if(Math.random() < base) setTimeout(()=> resolve({ score: "ok" }), 400);
          else setTimeout(()=> reject({ score: "bad" }), 400);
          break;
        }
        case "sports": {
          const rounds = (params && params.rounds) || 5;
          let ok = 0;
          for(let i=0;i<rounds;i++) if(Math.random() < 0.6) ok++;
          setTimeout(()=> { if(ok >= Math.ceil(rounds*0.6)) resolve({ ok, rounds }); else reject({ ok, rounds }); }, 400);
          break;
        }
        case "composition": {
          const chance = 0.6;
          if(Math.random() < chance) setTimeout(()=> resolve({ score: "good" }), 300);
          else setTimeout(()=> reject({ score: "bad" }), 300);
          break;
        }
        case "cooking": {
          const steps = (params && params.steps) || 3;
          let success = 0;
          for(let i=0;i<steps;i++) if(Math.random() < 0.7) success++;
          setTimeout(()=> {
            if(success === steps) resolve({ success: true });
            else if(success >= Math.ceil(steps*0.6)) resolve({ success: "ok" });
            else reject({ success: false });
          }, 600);
          break;
        }
        case "rhythm": {
          const pattern = params && params.patternLength || 6;
          let matched = 0;
          for(let i=0;i<pattern;i++) if(Math.random() < 0.65) matched++;
          setTimeout(()=> { if(matched >= Math.ceil(pattern*0.7)) resolve({ matched }); else reject({ matched }); }, 600);
          break;
        }
        case "eventCoordination": {
          const budget = params && params.budget || 1000;
          const successProb = Math.min(0.9, 0.4 + (budget/5000));
          if(Math.random() < successProb) setTimeout(()=> resolve({ success: true }), 500);
          else setTimeout(()=> reject({ success: false }), 500);
          break;
        }
        default:
          setTimeout(()=> reject({ error: "unknown minigame" }), 10);
      }
    }catch(e){
      console.error("startMiniGame error:", e);
      reject({ error: e });
    }
  });
}

/* ---------- Scenes (nodes) for all heroines ---------- */
const scenes = {
  // Aoi scenes (abbreviated but functional)
  "aoi.node1_meet": {
    speaker:"narrator",
    text:"朝の通学路。桜の並木を歩いていると、ベンチで絵を描く少女がいる。彼女は下を向いて、熱心に鉛筆を動かしている――葵だ。",
    choices:[ { text:"声をかける", next:"aoi.node2_intro" }, { text:"そっとしておく", next:"aoi.node1_skip", affectionDelta:-1 } ]
  },
  "aoi.node1_skip": { speaker:"narrator", text:"声をかけずに通り過ぎる。あとで、少し後悔するかもしれない。", next:null },
  "aoi.node2_intro": { speaker:"aoi", text:"「あ、あの……見られると、ちょっと恥ずかしいですけど…」", choices:[ {text:"見せて", next:"aoi.node3_smalltalk", affectionDelta:2}, {text:"すごいね", next:"aoi.node3_smalltalk", affectionDelta:1} ] },
  "aoi.node3_smalltalk": { speaker:"narrator", text:"彼女は美術部に所属しているという。ちょっとした会話の後、授業で隣になることが決まる。", next:"aoi.node4_class" },
  "aoi.node4_class": { speaker:"teacher", text:"今日は創作の日。出来に応じて評価しますよ。", minigame:{type:"roulette", params:{}, successNext:"aoi.node5_afterart_success", failNext:"aoi.node5_afterart_fail"} },
  "aoi.node5_afterart_success": { speaker:"narrator", text:"あなたたちの作品は評判が良かった。葵は嬉しそうに笑う。", affectionEffect:8, next:"aoi.node6_afterschool" },
  "aoi.node5_afterart_fail": { speaker:"narrator", text:"作品は思ったほど注目されない。葵は肩を落とすが、あなたが慰める。", affectionEffect:-3, next:"aoi.node6_afterschool" },
  "aoi.node6_afterschool": { speaker:"narrator", text:"放課後、彼女が声をかけてきた。「一緒に画材屋さん、行きませんか？」", choices:[ {text:"行く", next:"aoi.node7_date", affectionDelta:4}, {text:"今日は無理", next:null, affectionDelta:-2} ] },
  "aoi.node7_date": { speaker:"aoi", text:"「この紙、とても描きやすいんです…先輩にはどれがいいか、選んでほしいです」", choices:[ {text:"似合うのを選ぶ", next:"aoi.node8_conflict", affectionDelta:6}, {text:"任せるよ", next:"aoi.node8_conflict", affectionDelta:3} ] },
  "aoi.node8_conflict": { speaker:"narrator", text:"作品の方向性で意見が分かれ、小さな衝突が生まれる。しかし互いに歩み寄り、アイディアは融合する。", affectionEffect:10, next:"aoi.node9_climax" },
  "aoi.node9_climax": { speaker:"aoi", text:"「…先輩、これからも一緒に描いてくれますか？」", choices:[ {text:"告白する", next:"aoi.node10_confess_player"}, {text:"待つ／様子を見る", next:"aoi.node10_confess_byher"} ] },
  "aoi.node10_confess_player": { speaker:"player", text:"「俺は、ずっと…」", affectionEffect:20, next:"aoi.node11_epilogue" },
  "aoi.node10_confess_byher": { speaker:"aoi", text:"「実は私…先輩のこと、ずっと意識してました。」", affectionEffect:20, next:"aoi.node11_epilogue" },
  "aoi.node11_epilogue": { speaker:"narrator", text:"2人は互いに気持ちを確かめ合い、静かに未来を描き始める。", next:null },

  // Miyu
  "miyu.node1_meet": { speaker:"narrator", text:"図書館の静かな棚の前で、彼女は一冊の本を手にしている。美優――落ち着いた雰囲気だ。", choices:[ {text:"本を貸すのを手伝う", next:"miyu.node2_chat", affectionDelta:3}, {text:"静かにする", next:"miyu.node1_skip"} ] },
  "miyu.node1_skip": { speaker:"narrator", text:"あなたは静かに棚を離れた。後で後悔するかもしれない。", next:null },
  "miyu.node2_chat": { speaker:"miyu", text:"「この本、とても好きなんです。よければ感想を聞かせてください」", choices:[ {text:"感想を伝える", next:"miyu.node3_reading", affectionDelta:4}, {text:"相槌をうつ", next:"miyu.node3_reading", affectionDelta:2} ] },
  "miyu.node3_reading": { speaker:"narrator", text:"図書室で小さな読書会を開催。互いの好みが重なると、距離は縮まる。", affectionEffect:5, next:"miyu.node4_project" },
  "miyu.node4_project": { speaker:"miyu", text:"「文化祭で文芸誌を作ります。一緒に詩を一つ書いてほしいです」", minigame:{type:"writing", params:{difficulty:"medium"}, successNext:"miyu.node5_success", failNext:"miyu.node5_fail"} },
  "miyu.node5_success": { speaker:"miyu", text:"「とても素敵です…あなたの言葉は心に響きます」", affectionEffect:8, next:"miyu.node6_cafe" },
  "miyu.node5_fail": { speaker:"miyu", text:"「……大丈夫。あなたと一緒にもう一度考えられてよかったです」", affectionEffect:2, next:"miyu.node6_cafe" },
  "miyu.node6_cafe": { speaker:"miyu", text:"夜のカフェで、彼女は静かに本の話と家庭のことを語る。", choices:[ {text:"受け止める", next:"miyu.node7_confess", affectionDelta:6}, {text:"やや距離を置く", next:null, affectionDelta:-4} ] },
  "miyu.node7_confess": { speaker:"miyu", text:"「こんな私ですが、あなたといると安心します。好きです。」", affectionEffect:20, next:"miyu.node8_epilogue" },
  "miyu.node8_epilogue": { speaker:"narrator", text:"静かな関係が結ばれる。彼女のペースに寄り添う物語の終わり。", next:null },

  // Haruka
  "haruka.node1_meet": { speaker:"narrator", text:"運動場で部活をしている彼女に、ボールがぶつかる。気まずいが、すぐに話が弾む。", choices:[ {text:"謝る", next:"haruka.node2_help", affectionDelta:2}, {text:"笑って流す", next:"haruka.node2_help", affectionDelta:1} ] },
  "haruka.node2_help": { speaker:"haruka", text:"「ちょっと手伝ってくれませんか？タイミングよくボールを返して！」", minigame:{type:"sports", params:{rounds:5}, successNext:"haruka.node3_success", failNext:"haruka.node3_fail"} },
  "haruka.node3_success": { speaker:"haruka", text:"「すごい！ありがとう、先輩！」", affectionEffect:8, next:"haruka.node4_festival" },
  "haruka.node3_fail": { speaker:"haruka", text:"「惜しいね！でも楽しかったよ、また一緒にやろうね」", affectionEffect:3, next:"haruka.node4_festival" },
  "haruka.node4_festival": { speaker:"narrator", text:"合宿での夜、二人は焚き火を囲んで互いの夢を語る。", choices:[ {text:"本音を話す", next:"haruka.node5_confess", affectionDelta:6}, {text:"冗談でごまかす", next:null, affectionDelta:-2} ] },
  "haruka.node5_confess": { speaker:"haruka", text:"「…先輩といると、安心するんです。好きです！」", affectionEffect:20, next:"haruka.node6_epilogue" },
  "haruka.node6_epilogue": { speaker:"narrator", text:"二人で走り続ける未来を誓う。", next:null },

  // Rin
  "rin.node1_meet": { speaker:"narrator", text:"美術室で、鋭い視線を投げるクールな少女――凛。彼女の作品に心を奪われる。", choices:[ {text:"作品について訊ねる", next:"rin.node2_challenge", affectionDelta:3}, {text:"黙って見る", next:"rin.node2_challenge", affectionDelta:1} ] },
  "rin.node2_challenge": { speaker:"rin", text:"「この線はもっと鋭く。感情は線で表現するものだ」", choices:[ {text:"真摯に応える", next:"rin.node3_coop", affectionDelta:6}, {text:"感覚で描く", next:"rin.node3_conflict", affectionDelta:-2} ] },
  "rin.node3_coop": { speaker:"narrator", text:"彼女と一枚の作品を作る。構図を合わせるミニゲーム。", minigame:{type:"composition", params:{}, successNext:"rin.node4_success", failNext:"rin.node4_fail"} },
  "rin.node4_success": { speaker:"rin", text:"「…悪くない。貴方、少しはやるのね」", affectionEffect:10, next:"rin.node5_conflict" },
  "rin.node4_fail": { speaker:"rin", text:"「…ふむ、思ったより未熟ね」", affectionEffect:-3, next:"rin.node5_conflict" },
  "rin.node5_conflict": { speaker:"narrator", text:"家庭のプレッシャーが原因で彼女は迷う。あなたは寄り添って支えるか、それとも距離を置くか。", choices:[ {text:"寄り添う", next:"rin.node6_confess", affectionDelta:8}, {text:"距離を置く", next:null, affectionDelta:-6} ] },
  "rin.node6_confess": { speaker:"rin", text:"「本当は…自分で強くありたいの。けど、あなたがいてくれると救われる。」", affectionEffect:20, next:"rin.node7_epilogue" },
  "rin.node7_epilogue": { speaker:"narrator", text:"彼女はあなたと共に、自分の表現を取り戻す。", next:null },

  // Sayo
  "sayo.node1_meet": { speaker:"narrator", text:"購買で見かけた彼女は、温かいお弁当を手にしていた。素朴な笑顔が魅力的だ。", choices:[ {text:"料理の話題を振る", next:"sayo.node2_cooking", affectionDelta:2}, {text:"手伝いを申し出る", next:"sayo.node2_cooking", affectionDelta:4} ] },
  "sayo.node2_cooking": { speaker:"sayo", text:"「クッキー作り、一緒にやりましょう！」", minigame:{type:"cooking", params:{steps:4}, successNext:"sayo.node3_success", failNext:"sayo.node3_fail"} },
  "sayo.node3_success": { speaker:"sayo", text:"「すごい、上手！一緒に作れて嬉しいです」", affectionEffect:8, next:"sayo.node4_homevisit" },
  "sayo.node3_fail": { speaker:"sayo", text:"「あらら、でも一緒に作るのが楽しいから大丈夫です」", affectionEffect:2, next:"sayo.node4_homevisit" },
  "sayo.node4_homevisit": { speaker:"sayo", text:"「家に来る？お母さんにも会ってほしいです」", choices:[ {text:"行く", next:"sayo.node5_confess", affectionDelta:6}, {text:"遠慮する", next:null, affectionDelta:-3} ] },
  "sayo.node5_confess": { speaker:"sayo", text:"「家族が喜んでくれるのが一番の幸せなんです。先輩はどうですか…？」", choices:[ {text:"将来について話す（共感）", next:"sayo.node6_epilogue", affectionDelta:8}, {text:"軽く流す", next:null, affectionDelta:-4} ] },
  "sayo.node6_epilogue": { speaker:"narrator", text:"家庭的な温かさに包まれた未来を二人で考える。", next:null },

  // Nao
  "nao.node1_meet": { speaker:"narrator", text:"イヤホンから漏れるメロディに惹かれて声をかける。彼女は奈央、音楽が好きだという。", choices:[ {text:"曲の話をする", next:"nao.node2_practice", affectionDelta:2}, {text:"共通の曲を聴かせる", next:"nao.node2_practice", affectionDelta:4} ] },
  "nao.node2_practice": { speaker:"nao", text:"「一緒に合わせてみましょう。リズムを刻んでください」", minigame:{type:"rhythm", params:{patternLength:6}, successNext:"nao.node3_success", failNext:"nao.node3_fail"} },
  "nao.node3_success": { speaker:"nao", text:"「最高でした！一緒に演奏すると心が通じますね」", affectionEffect:8, next:"nao.node4_live" },
  "nao.node3_fail": { speaker:"nao", text:"「惜しいけど面白かったです、またやりましょう」", affectionEffect:2, next:"nao.node4_live" },
  "nao.node4_live": { speaker:"narrator", text:"校内ライブで、あなたは彼女のサポートをする。成功すると…。", choices:[ {text:"全力でサポート", next:"nao.node5_confess", affectionDelta:8}, {text:"遠慮する", next:null, affectionDelta:-3} ] },
  "nao.node5_confess": { speaker:"nao", text:"「ありがとう、あなたがいたから出来たの…好きです」", affectionEffect:20, next:"nao.node6_epilogue" },
  "nao.node6_epilogue": { speaker:"narrator", text:"音楽で繋がる二人。ゆっくりと日々を重ねるエンディング。", next:null },

  // Emi
  "emi.node1_meet": { speaker:"narrator", text:"流行の話題でにぎわう廊下。彼女は恵美、明るく社交的な女の子だ。", choices:[ {text:"一緒に写真撮ろう", next:"emi.node2_event", affectionDelta:2}, {text:"お勧めの店を訊く", next:"emi.node2_event", affectionDelta:2} ] },
  "emi.node2_event": { speaker:"emi", text:"「文化祭で一緒にブースをやろう！アイデアが必要です」", minigame:{type:"eventCoordination", params:{budget:1000}, successNext:"emi.node3_success", failNext:"emi.node3_fail"} },
  "emi.node3_success": { speaker:"emi", text:"「やった！大成功！先輩すごい！」", affectionEffect:10, next:"emi.node4_themepark" },
  "emi.node3_fail": { speaker:"emi", text:"「惜しかったけど、楽しかったね。次はもっといいの作ろう！」", affectionEffect:3, next:"emi.node4_themepark" },
  "emi.node4_themepark": { speaker:"emi", text:"一日遊んで、夜の観覧車で二人の距離が縮まる。", choices:[ {text:"写真を撮る", next:"emi.node5_confess", affectionDelta:4}, {text:"景色を眺める", next:"emi.node5_confess", affectionDelta:3} ] },
  "emi.node5_confess": { speaker:"emi", text:"「先輩、今日楽しかった。…私、先輩のこと好きです！」", affectionEffect:20, next:"emi.node6_epilogue" },
  "emi.node6_epilogue": { speaker:"narrator", text:"みんなが祝福するような明るい未来が始まる。", next:null }
};

/* ---------- Scene runner (startScene) ---------- */
function startScene(nodeId){
  const node = scenes[nodeId];
  if(!node) {
    console.warn("startScene: node not found:", nodeId);
    return;
  }
  state.currentNode = nodeId;

  // immediate affection effect
  if(typeof node.affectionEffect === "number"){
    changeAffection(HERO_ID, node.affectionEffect);
  }

  // If node has text, show via speak
  const speaker = node.speaker || "narrator";
  const text = node.text || "";
  const expression = node.expression || null;

  // After speak completes, handle choices/minigame/next
  speak({
    speaker: speaker,
    text: text,
    expression: expression,
    callback: ()=> {
      // minigame handling
      if(node.minigame){
        const mg = node.minigame;
        startMiniGame(mg.type, mg.params || {}).then(result => {
          const next = mg.successNext || node.next;
          if(next) startScene(next);
        }).catch(err => {
          const next = mg.failNext || node.next;
          if(next) startScene(next);
        });
        return;
      }

      // choices
      if(Array.isArray(node.choices) && node.choices.length > 0){
        const opts = node.choices.map(c => {
          return {
            text: c.text,
            onChoose: ()=> {
              if(typeof c.affectionDelta === "number") changeAffection(HERO_ID, c.affectionDelta);
              if(c.next) {
                // small delay to let UI settle
                setTimeout(()=> startScene(c.next), 40);
              }
            },
            disabled: c.disabled
          };
        });
        showChoices(opts);
        return;
      }

      // next node
      if(node.next){
        setTimeout(()=> startScene(node.next), 80);
      }
    }
  });
}

/* ---------- Mini-game integration examples ----------
   - startMiniGame(type, params) returns Promise
   - In scenes, use minigame:{type,params,successNext,failNext}
*/

/* ---------- Helpers ---------- */
function log(msg){ console.log("[game]", msg); }