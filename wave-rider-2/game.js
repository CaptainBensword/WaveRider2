(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const SAVE_KEY = "wave-rider-2-save-v1";
  const rides = [
    { id:"driftwood", name:"Driftwood", type:"SURFBOARD", cost:0, color:"#76dce0", speed:2, handling:3, stability:3, note:"A steady first board. Nothing fancy, just the right place to start." },
    { id:"sunflash", name:"Sunflash", type:"SURFBOARD", cost:180, color:"#f4c76b", speed:3, handling:4, stability:2, note:"Light on the water, quick through a turn." },
    { id:"reef-runner", name:"Reef Runner", type:"SURFBOARD", cost:260, color:"#52c8a7", speed:3, handling:3, stability:4, note:"A balanced board built for narrow channels." },
    { id:"bluefin", name:"Bluefin", type:"SURFBOARD", cost:420, color:"#5598e9", speed:4, handling:3, stability:3, note:"A little more speed without losing its line." },
    { id:"kelp-cruiser", name:"Kelp Cruiser", type:"SURFBOARD", cost:580, color:"#89a96f", speed:2, handling:5, stability:4, note:"Easy to guide when the river gets crowded." },
    { id:"coral-sprint", name:"Coral Sprint", type:"SURFBOARD", cost:760, color:"#ed8e7b", speed:5, handling:4, stability:2, note:"Fast, lively and happiest in open water." },
    { id:"tideglass", name:"Tideglass", type:"SURFBOARD", cost:950, color:"#9fe5ed", speed:4, handling:4, stability:4, note:"A clean, responsive ride with plenty of control." },
    { id:"stormline", name:"Stormline", type:"SURFBOARD", cost:1250, color:"#687fba", speed:5, handling:3, stability:4, note:"Made for rougher currents and longer runs." },
    { id:"harbor-jet", name:"Harbor Jet", type:"JET SKI", cost:1550, color:"#e3a34e", speed:4, handling:4, stability:5, note:"A compact jet ski with a forgiving hull." },
    { id:"sunray", name:"Sunray", type:"SURFBOARD", cost:1900, color:"#f0dc76", speed:5, handling:5, stability:3, note:"Sharp turns and a bright burst of speed." },
    { id:"deep-current", name:"Deep Current", type:"JET SKI", cost:2300, color:"#5d9bc2", speed:5, handling:4, stability:5, note:"A strong all-rounder for changing water." },
    { id:"tempest", name:"Tempest", type:"SURFBOARD", cost:2800, color:"#a78adc", speed:5, handling:5, stability:4, note:"A fast board that stays precise under pressure." },
    { id:"pearl-runner", name:"Pearl Runner", type:"JET SKI", cost:3400, color:"#e9f3ed", speed:5, handling:5, stability:5, note:"Smooth, quick and exceptionally stable." },
    { id:"sea-crown", name:"Sea Crown", type:"SURFBOARD", cost:4200, color:"#d6b9f3", speed:5, handling:5, stability:5, note:"The last word in open-water control." }
  ];
  const achievements = [
    { id:"first-swell", title:"First Swell", detail:"Finish your first ride", reward:40, test:p=>p.stats.runs>=1 },
    { id:"long-haul", title:"Long Haul", detail:"Travel 1,000 metres in one run", reward:90, test:p=>p.stats.longestRun>=1000 },
    { id:"shell-stack", title:"Shell Stack", detail:"Collect 100 shells across all rides", reward:110, test:p=>p.stats.totalShells>=100 },
    { id:"airborne", title:"Catch Some Air", detail:"Spend 30 seconds in the air", reward:100, test:p=>p.stats.airSeconds>=30 },
    { id:"turtle-friend", title:"Turtle Friend", detail:"Catch 5 turtle boosts", reward:100, test:p=>p.stats.turtleBoosts>=5 },
    { id:"fleet", title:"Full Fleet", detail:"Unlock 5 different rides", reward:160, test:p=>p.unlocked.length>=5 },
    { id:"steady-hands", title:"Steady Hands", detail:"Reach 2,500 metres in one run", reward:180, test:p=>p.stats.longestRun>=2500 },
    { id:"mission-board", title:"Mission Board", detail:"Complete 10 daily missions", reward:200, test:p=>p.stats.missionsDone>=10 }
  ];

  const canvas = $("#ocean");
  const ctx = canvas.getContext("2d", { alpha:false });
  const menuLayer = $("#menuLayer");
  const homePanel = $("#homePanel");
  const subPanel = $("#subPanel");
  const subContent = $("#subContent");
  const runHud = $("#runHud");
  const pauseLayer = $("#pauseLayer");
  const resultLayer = $("#resultLayer");
  const touchControls = $("#touchControls");
  const toastNode = $("#toast");

  const blankStats = () => ({ runs:0, longestRun:0, totalDistance:0, totalShells:0, airSeconds:0, turtleBoosts:0, missionsDone:0, jumps:0 });
  const initialProfile = () => ({
    shells:0, best:0, unlocked:["driftwood"], selected:"driftwood", mode:"normal", sound:true, quality:"high",
    achievements:[], runs:[], stats:blankStats(), missionDate:"", missions:[]
  });
  let profile = loadProfile();
  let screen = "home";
  let recordPeriod = "all";
  let gameState = "menu";
  let toastTimer = 0;
  let lastFrame = 0;
  let canvasWidth = 0;
  let canvasHeight = 0;
  let pixelRatio = 1;
  let audioContext = null;
  let lastHudUpdate = 0;
  let lastMissionSave = 0;
  const input = { left:false, right:false, jump:false };
  const run = {};

  function loadProfile() {
    const fallback = initialProfile();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!saved || typeof saved !== "object") return fallback;
      const result = { ...fallback, ...saved };
      result.stats = { ...blankStats(), ...(saved.stats || {}) };
      result.unlocked = Array.isArray(saved.unlocked) ? saved.unlocked.filter(id=>rides.some(r=>r.id===id)) : ["driftwood"];
      if (!result.unlocked.includes("driftwood")) result.unlocked.unshift("driftwood");
      result.achievements = Array.isArray(saved.achievements) ? saved.achievements : [];
      result.runs = Array.isArray(saved.runs) ? saved.runs.slice(-100) : [];
      result.selected = result.unlocked.includes(saved.selected) ? saved.selected : "driftwood";
      result.mode = saved.mode === "hard" ? "hard" : "normal";
      result.sound = saved.sound !== false;
      result.quality = saved.quality === "low" ? "low" : "high";
      return result;
    } catch (error) { return fallback; }
  }
  function saveProfile() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)); }
    catch (error) { showToast("Save could not fit in this browser"); }
  }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }
  function createDailyMissions() {
    profile.missionDate = todayKey();
    profile.missions = [
      { id:"shells", type:"shells", title:"Pocketful of shells", detail:"Collect 30 shells", target:30, progress:0, reward:65, done:false },
      { id:"distance", type:"distance", title:"Follow the current", detail:"Travel 1,200 metres", target:1200, progress:0, reward:90, done:false },
      { id:"jumps", type:"jumps", title:"Clear the chop", detail:"Jump 8 times", target:8, progress:0, reward:75, done:false }
    ];
    saveProfile();
  }
  function checkDailyReset() {
    if (profile.missionDate !== todayKey() || !Array.isArray(profile.missions) || profile.missions.length !== 3) createDailyMissions();
  }
  function addMissionProgress(type, amount) {
    let changed = false;
    let completed = false;
    profile.missions.forEach(mission => {
      if (mission.type !== type || mission.done) return;
      mission.progress = Math.min(mission.target, mission.progress + amount);
      changed = true;
      if (mission.progress >= mission.target) {
        mission.done = true;
        completed = true;
        profile.shells += mission.reward;
        profile.stats.missionsDone += 1;
        showToast(`Mission complete · +${mission.reward} shells`);
        playTone(760, .13, "sine");
      }
    });
    const now = Date.now();
    if (completed || (changed && (type !== "distance" || now-lastMissionSave > 1000))) {
      lastMissionSave = now;
      saveProfile();
    }
  }
  function checkAchievements() {
    achievements.forEach(item => {
      if (!profile.achievements.includes(item.id) && item.test(profile)) {
        profile.achievements.push(item.id);
        profile.shells += item.reward;
        showToast(`Achievement · ${item.title} · +${item.reward} shells`);
      }
    });
    saveProfile();
  }
  function currentRide() { return rides.find(ride => ride.id === profile.selected) || rides[0]; }
  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  }
  function showToast(message) {
    toastNode.textContent = message;
    toastNode.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastNode.classList.remove("show"), 1900);
  }
  function playTone(frequency = 440, duration = .08, wave = "sine") {
    if (!profile.sound) return;
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(frequency, audioContext.currentTime);
      gain.gain.setValueAtTime(.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.075, audioContext.currentTime + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
      osc.connect(gain); gain.connect(audioContext.destination);
      osc.start(); osc.stop(audioContext.currentTime + duration + .015);
    } catch (error) { /* Audio is optional. */ }
  }
  function setSoundButton() {
    $("#soundGlyph").textContent = profile.sound ? "♪" : "×";
    $("#soundToggle").setAttribute("aria-label", profile.sound ? "Turn sound off" : "Turn sound on");
  }
  function updateHomeStats() {
    $("#menuBest").innerHTML = `${Math.floor(profile.best).toLocaleString()} <em>m</em>`;
    $("#menuShells").textContent = profile.shells.toLocaleString();
    $("#menuRides").innerHTML = `${profile.unlocked.length} <em>/ 14</em>`;
    $("#subShells").textContent = profile.shells.toLocaleString();
    setSoundButton();
  }
  function setScreen(name) {
    screen = name;
    homePanel.hidden = name !== "home";
    subPanel.hidden = name === "home";
    if (name === "home") {
      menuLayer.hidden = false;
      $$("[data-mode]").forEach(item=>item.classList.toggle("selected",item.dataset.mode===profile.mode));
      return;
    }
    const names = { garage:["THE FLEET","GARAGE"], missions:["TODAY ON THE WATER","MISSIONS"], records:["YOUR RUN HISTORY","RECORDS"], settings:["MAKE IT YOURS","SETTINGS"] };
    $("#subKicker").textContent = names[name][0];
    $("#subTitle").textContent = names[name][1];
    updateHomeStats();
    renderSubScreen();
  }
  function statBars(value) {
    return `<span class="stat-bars">${[1,2,3,4,5].map(n=>`<i class="${n<=value?"on":""}"></i>`).join("")}</span>`;
  }
  function renderGarage() {
    const html = rides.map(ride => {
      const unlocked = profile.unlocked.includes(ride.id);
      const selected = profile.selected === ride.id;
      const action = selected ? "SELECTED" : unlocked ? "SELECT RIDE" : `UNLOCK · ${ride.cost.toLocaleString()} ✦`;
      const canBuy = !unlocked && profile.shells >= ride.cost;
      return `<article class="ride-card ${selected?"active":""} ${unlocked?"":"locked"}">
        <div class="ride-top"><span class="ride-swatch ${ride.type==="JET SKI"?"jet":""}" style="--ride-color:${ride.color}"></span><span class="ride-tag">${ride.type}</span></div>
        <h3>${escapeHTML(ride.name)}</h3><p>${escapeHTML(ride.note)}</p>
        <div class="ride-stats"><div class="ride-stat"><small>SPEED</small>${statBars(ride.speed)}</div><div class="ride-stat"><small>TURN</small>${statBars(ride.handling)}</div><div class="ride-stat"><small>GRIP</small>${statBars(ride.stability)}</div></div>
        <button class="ride-action" type="button" data-ride-action="${unlocked?"select":"buy"}" data-ride-id="${ride.id}" ${(!unlocked&&!canBuy)?"disabled":""}>${action}<
/button>
      </article>`;
    }).join("");
    return `<p class="section-intro">Fourteen rides, each with its own balance of speed, turning and stability. Unlock a new ride with shells collected on the water.</p><div class="ride-grid">${html}</div>`;
  }
  function renderMissions() {
    const missionHtml = profile.missions.map(m => `<article class="mission-row"><div><h3>${escapeHTML(m.title)}</h3><p>${escapeHTML(m.detail)} · ${Math.floor(m.progress).toLocaleString()} / ${m.target.toLocaleString()}</p><div class="mission-track"><i style="width:${Math.min(100,100*m.progress/m.target)}%"></i></div></div><div class="mission-reward">${m.done?"CLAIMED":`+${m.reward} ✦`}</div></article>`).join("");
    const achievementHtml = achievements.map(a => {
      const unlocked = profile.achievements.includes(a.id);
      return `<article class="achievement-row ${unlocked?"unlocked":"locked"}"><span class="achievement-icon">${unlocked?"✦":"◇"}</span><div><h3>${escapeHTML(a.title)}</h3><p>${escapeHTML(a.detail)}</p></div><span class="achievement-status">${unlocked?"UNLOCKED":`+${a.reward} ✦`}</span></article>`;
    }).join("");
    return `<p class="section-intro">A fresh set of daily challenges arrives each day. Rewards are added automatically when you finish one.</p><div class="mission-list">${missionHtml}</div><div class="sub-section-title">ACHIEVEMENTS</div><div class="achievement-list">${achievementHtml}</div>`;
  }
  function startOfWeek(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = (d.getDay()+6)%7;
    d.setDate(d.getDate()-day); d.setHours(0,0,0,0); return d;
  }
  function filteredRuns() {
    const now = new Date();
    let start = 0;
    if (recordPeriod === "day") start = new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
    if (recordPeriod === "week") start = startOfWeek(now).getTime();
    if (recordPeriod === "month") start = new Date(now.getFullYear(),now.getMonth(),1).getTime();
    return profile.runs.filter(r=>new Date(r.date).getTime()>=start).sort((a,b)=>b.score-a.score).slice(0,10);
  }
  function renderRecords() {
    const periods = [["day","TODAY"],["week","THIS WEEK"],["month","THIS MONTH"],["all","ALL TIME"]];
    const tabs = periods.map(([id,label])=>`<button type="button" class="record-tab ${recordPeriod===id?"active":""}" data-period="${id}">${label}</button>`).join("");
    const records = filteredRuns();
    const rows = records.map((r,i)=>`<tr><td>${String(i+1).padStart(2,"0")}</td><td>${new Date(r.date).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</td><td>${Math.floor(r.distance).toLocaleString()}m</td><td>${Math.floor(r.score).toLocaleString()}</td></tr>`).join("");
    return `<p class="section-intro">Your best ten runs for each period. These records are saved in this browser and are not a global leaderboard.</p><div class="record-tabs">${tabs}</div>${records.length?`<table class="record-table"><thead><tr><th>#</th><th>DATE</th><th>DISTANCE</th><th>SCORE</th></tr></thead><tbody>${rows}</tbody></table>`:`<div class="empty-records">No rides in this period yet.<br>Head out and put a score on the board.</div>`}<p class="sub-note">Personal best: ${Math.floor(profile.best).toLocaleString()} metres · ${profile.stats.runs} total rides completed</p>`;
  }
  function renderSettings() {
    return `<div class="settings-list">
      <div class="setting-row"><div><strong>Sound effects</strong><small>Small water and pickup sounds, generated locally</small></div><button class="toggle ${profile.sound?"on":""}" data-setting="sound" type="button" aria-label="Toggle sound"><i></i></button></div>
      <div class="setting-row"><div><strong>Visual quality</strong><small>Lower quality can help on older laptops</small></div><select class="setting-select" data-setting="quality"><option value="high" ${profile.quality==="high"?"selected":""}>High</option><option value="low" ${profile.quality==="low"?"selected":""}>Low</option></select></div>
      <div class="setting-row"><div><strong>Difficulty</strong><small>Normal starts slower. Hard starts faster with fewer boosts.</small></div><select class="setting-select" data-setting="mode"><option value="normal" ${profile.mode==="normal"?"selected":""}>Normal</option><option value="hard" ${profile.mode==="hard"?"selected":""}>Hard</option></select></div>
      <div class="setting-row"><div><strong>Save data</strong><small>Export a backup or restore one on this device.</small></div><div style="display:flex;gap:6px"><button class="ride-action" data-save="export" type="button">EXPORT</button><button class="ride-action" data-save="import" type="button">IMPORT</button></div></div>
      <div class="setting-row"><div><strong>Reset progress</strong><small>Remove local shells, rides, missions and records.</small></div><button class="danger-button" data-save="reset" type="button">RESET</button></div>
    </div><p class="sub-note">Progress is stored locally in this browser. It does not sync to the original Wave Rider account or to other devices.</p>`;
  }
  function renderSubScreen() {
    checkDailyReset();
    const markup = screen === "garage" ? renderGarage() : screen === "missions" ? renderMissions() : screen === "records" ? renderRecords() : renderSettings();
    subContent.innerHTML = markup;
    updateHomeStats();
  }

  function resizeCanvas() {
    const box = canvas.getBoundingClientRect();
    canvasWidth = Math.max(1, box.width); canvasHeight = Math.max(1, box.height);
    pixelRatio = profile.quality === "low" ? 1 : Math.min(window.devicePixelRatio || 1, 1.45);
    canvas.width = Math.round(canvasWidth * pixelRatio); canvas.height = Math.round(canvasHeight * pixelRatio);
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  }
  function clamp(value,min,max) { return Math.max(min,Math.min(max,value)); }
  function random(min,max) { return min + Math.random()*(max-min); }
  function choose(list) { return list[Math.floor(Math.random()*list.length)]; }
  function riverCenter(z, time) {
    const distance = gameState === "play" || gameState === "paused" ? run.distance : 0;
    return canvasWidth*.5 + Math.sin((distance+z)*.00115 + time*.00017)*canvasWidth*.072 + Math.sin((distance+z)*.00043)*canvasWidth*.025;
  }
  function riverScale(z) { return 170/(z+170); }
  function riverHalfWidth(z) { return canvasWidth*(.035 + .55*riverScale(z)); }
  function project(x,z,time) {
    const scale = riverScale(z);
    return { x:riverCenter(z,time) + (x - (run.playerX||0)*.78)*riverHalfWidth(z)*.78, y:canvasHeight*.245 + scale*canvasHeight*.66, scale };
  }
  function drawCloud(x,y,scale,alpha) {
    ctx.save(); ctx.globalAlpha=alpha; ctx.fillStyle="#efffff";
    ctx.beginPath(); ctx.ellipse(x,y,42*scale,12*scale,0,0,Math.PI*2); ctx.ellipse(x-18*scale,y-7*scale,20*scale,15*scale,0,0,Math.PI*2); ctx.ellipse(x+8*scale,y-11*scale,25*scale,18*scale,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  }
  function drawPalm(x,y,s,lean=0) {
    ctx.save(); ctx.translate(x,y); ctx.scale(s,s); ctx.fillStyle="#6b533a";
    ctx.beginPath(); ctx.moveTo(-2,0); ctx.quadraticCurveTo(lean-8,-34,lean,-64); ctx.lineTo(lean+5,-63); ctx.quadraticCurveTo(lean+1,-29,3,0); ctx.fill();
    ctx.strokeStyle="#22594e"; ctx.lineWidth=5; ctx.lineCap="round";
    for(let i=0;i<6;i++){const a=-Math.PI*.95+i*.39;ctx.beginPath();ctx.moveTo(lean,-62);ctx.quadraticCurveTo(lean+Math.cos(a)*23,-80+Math.sin(a)*8,lean+Math.cos(a)*44,-63+Math.sin(a)*24);ctx.stroke();}
    ctx.restore();
  }
  function drawEnvironment(time) {
    const w=canvasWidth,h=canvasHeight;
    const backgroundDistance = gameState === "play" || gameState === "paused" ? (run.distance||0) : 0;
    let biome = Math.floor(backgroundDistance/950)%4;
    const skies = [ ["#a2e3e7","#5db7c5"], ["#a9d5df","#6296ab"], ["#9fc7dc","#66889f"], ["#8bced8","#3b9aa9"] ];
    const waters = [ ["#1d9bad","#08617b","#06475f"], ["#388ca2","#125b77","#073c58"], ["#307e9a","#164e6a","#092f49"], ["#35aab2","#0c6a84","#06445f"] ];
    const sky=ctx.createLinearGradient(0,0,0,h*.52); sky.addColorStop(0,skies[biome][0]); sky.addColorStop(1,skies[biome][1]);
    ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
    const sunX=w*(.74+Math.sin(time*.00008)*.035), sunY=h*.16;
    const sunGlow=ctx.createRadialGradient(sunX,sunY,5,sunX,sunY,w*.18); sunGlow.addColorStop(0,"#fffbd8aa"); sunGlow.addColorStop(1,"#fffbd800"); ctx.fillStyle=sunGlow;ctx.fillRect(sunX-w*.2,sunY-w*.2,w*.4,w*.4);
    ctx.fillStyle="#fff4c8";ctx.beginPath();ctx.arc(sunX,sunY,Math.max(13,w*.018),0,Math.PI*2);ctx.fill();
    drawCloud(w*.18+Math.sin(time*.00004)*18,h*.13,.8,.42); drawCloud(w*.48,h*.18,.5,.3); drawCloud(w*.84,h*.25,.66,.3);
    const horizon=h*.245;
    // Far cliffs and low islands
    ctx.fillStyle=biome===2?"#465e69":"#397b78";
    ctx.beginPath();ctx.moveTo(0,horizon+20);ctx.lineTo(0,horizon-35);ctx.lineTo(w*.08,horizon-52);ctx.lineTo(w*.16,horizon-22);ctx.lineTo(w*.25,horizon-62);ctx.lineTo(w*.34,horizon-18);ctx.lineTo(w*.43,horizon-45);ctx.lineTo(w*.52,horizon-19);ctx.lineTo(w*.61,horizon-55);ctx.lineTo(w*.72,horizon-22);ctx.lineTo(w*.82,horizon-45);ctx.lineTo(w*.92,horizon-15);ctx.lineTo(w,horizon-38);ctx.lineTo(w,horizon+20);ctx.closePath();ctx.fill();
    ctx.fillStyle=biome===2?"#7a8a8c":"#629e85";
    ctx.beginPath();ctx.moveTo(0,horizon+10);ctx.lineTo(0,horizon-12);ctx.lineTo(w*.13,horizon-20);ctx.lineTo(w*.24,horizon+3);ctx.lineTo(w*.38,horizon-23);ctx.lineTo(w*.48,horizon+3);ctx.lineTo(w*.64,horizon-14);ctx.lineTo(w*.78,horizon+7);ctx.lineTo(w*.9,horizon-11);ctx.lineTo(w,horizon+6);ctx.lineTo(w,horizon+25);ctx.closePath();ctx.fill();

    const left=[],right=[];
    for(let i=0;i<=34;i++){
      const p=i/34; const z=(1-p)*1100; const c=riverCenter(z,time); const hw=riverHalfWidth(z);
      const y=horizon+p*(h-horizon+18); left.push([c-hw,y]);right.push([c+hw,y]);
    }
    const bank=ctx.createLinearGradient(0,horizon,0,h);bank.addColorStop(0,"#4e9c82");bank.addColorStop(.45,"#277d70");bank.addColorStop(1,"#174c43");
    ctx.fillStyle=bank;ctx.beginPath();ctx.moveTo(0,horizon);left.forEach(p=>ctx.lineTo(p[0],p[1]));ctx.lineTo(0,h);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(w,horizon);right.forEach(p=>ctx.lineTo(p[0],p[1]));ctx.lineTo(w,h);ctx.closePath();ctx.fill();
    const water=ctx.createLinearGradient(0,horizon,0,h);water.addColorStop(0,waters[biome][0]);water.addColorStop(.45,waters[biome][1]);water.addColorStop(1,waters[biome][2]);
    ctx.fillStyle=water;ctx.beginPath();left.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));right.slice().reverse().forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.fill();
    // Foam at the banks
    ctx.strokeStyle="#c9ffffa8";ctx.lineWidth=2;ctx.beginPath();left.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.beginPath();right.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
    // Long perspective streaks and moving ripples
    for(let i=0;i<36;i++){
      const phase=((i/36 + time*.000065)%1); const z=(1-phase)*980; const c=riverCenter(z,time); const hw=riverHalfWidth(z); const y=horizon+phase*(h-horizon);
      const width=Math.max(3,hw*randomSeed(i)*.16); const x=c+Math.sin(i*18.3+time*.0002)*hw*.45;
      ctx.globalAlpha=.07+phase*.16;ctx.strokeStyle=i%4===0?"#e4ffff":"#b1f8f4";ctx.lineWidth=Math.max(.5,riverScale(z)*2.5);ctx.beginPath();ctx.moveTo(x-width,y);ctx.quadraticCurveTo(x,y+3+phase*9,x+width,y+1);ctx.stroke();
    }
    ctx.globalAlpha=1;
    // Palm silhouettes recede along the river banks
    for(let i=0;i<8;i++){
      const z=90+i*150-((run.distance||0)%150); if(z<20)continue;
      const scale=riverScale(z)*1.35; const y=horizon+scale*h*.66; const c=riverCenter(z,time);const hw=riverHalfWidth(z);
      drawPalm(c-hw*1.22,y,scale, -8*scale);drawPalm(c+hw*1.22,y,scale, 9*scale);
    }
  }
  function randomSeed(i){return .7+((i*37)%11)/20;}
  function drawRock(x,y,s,ice=false) {
    ctx.save();ctx.translate(x,y);c