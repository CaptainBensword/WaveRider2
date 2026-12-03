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
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ctx.fillStyle=ice?"#9ddbe2":"#716d63";ctx.beginPath();ctx.moveTo(-25,0);ctx.lineTo(-19,-23);ctx.lineTo(-4,-36);ctx.lineTo(17,-31);ctx.lineTo(30,-10);ctx.lineTo(24,2);ctx.closePath();ctx.fill();
    ctx.fillStyle=ice?"#e0ffff":"#aaa18c";ctx.beginPath();ctx.moveTo(-19,-23);ctx.lineTo(-4,-36);ctx.lineTo(17,-31);ctx.lineTo(4,-16);ctx.lineTo(-9,-13);ctx.closePath();ctx.fill();
    ctx.fillStyle="#273d42";ctx.beginPath();ctx.ellipse(0,0,26,5,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawLog(x,y,s) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(-.12);
    ctx.fillStyle="#583d2d";ctx.fillRect(-35,-10,70,19);ctx.fillStyle="#966749";ctx.fillRect(-31,-10,62,5);
    ctx.fillStyle="#c08b61";ctx.beginPath();ctx.ellipse(-34,-.5,6,9,0,0,Math.PI*2);ctx.ellipse(35,-.5,6,9,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#5a4030";ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(-18,-5);ctx.lineTo(-12,5);ctx.moveTo(4,-4);ctx.lineTo(10,6);ctx.stroke();ctx.restore();
  }
  function drawBuoy(x,y,s) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle="#d8f5ed";ctx.beginPath();ctx.ellipse(0,1,12,7,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#e86d57";ctx.beginPath();ctx.moveTo(-10,-1);ctx.lineTo(-7,-17);ctx.lineTo(7,-17);ctx.lineTo(10,-1);ctx.closePath();ctx.fill();ctx.fillStyle="#fff1cf";ctx.fillRect(-7,-13,14,4);ctx.fillStyle="#f2f4e9";ctx.beginPath();ctx.ellipse(0,-17,7,3,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawReeds(x,y,s) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.strokeStyle="#327c67";ctx.lineWidth=4;ctx.lineCap="round";
    for(let i=0;i<5;i++){const dx=(i-2)*7;ctx.beginPath();ctx.moveTo(dx,0);ctx.quadraticCurveTo(dx-5,-17,dx+(i%2?9:-7),-34-(i%3)*5);ctx.stroke();}
    ctx.fillStyle="#a0d2ad";ctx.beginPath();ctx.ellipse(0,-2,24,5,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawDock(x,y,s) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle="#604832";ctx.fillRect(-34,-8,68,12);ctx.fillStyle="#b88a5b";ctx.fillRect(-31,-13,62,7);
    ctx.fillStyle="#4b382b";ctx.fillRect(-28,1,5,20);ctx.fillRect(23,1,5,20);ctx.restore();
  }
  function drawTurtle(x,y,s) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle="#70ba8e";ctx.beginPath();ctx.ellipse(0,0,22,11,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#427e67";ctx.beginPath();ctx.ellipse(-2,-3,15,12,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#a5d6a8";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-14,-3);ctx.lineTo(10,-3);ctx.moveTo(-2,-13);ctx.lineTo(-2,8);ctx.stroke();
    ctx.fillStyle="#70ba8e";ctx.beginPath();ctx.arc(22,-2,7,0,Math.PI*2);ctx.fill();ctx.fillStyle="#172d30";ctx.beginPath();ctx.arc(24,-4,1.2,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawShell(x,y,s) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.shadowColor="#ffe7a2";ctx.shadowBlur=14;ctx.fillStyle="#f5d48b";ctx.beginPath();ctx.arc(0,0,8,Math.PI,0);ctx.quadraticCurveTo(9,11,0,12);ctx.quadraticCurveTo(-9,11,-8,0);ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle="#c48c4d";ctx.lineWidth=1;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(0,1);ctx.quadraticCurveTo(i*3,-1,i*3.1,9);ctx.stroke();}ctx.restore();
  }
  function drawPower(x,y,s,type) {
    const colors={shield:"#82dfe3",magnet:"#e0a6e8",double:"#ffdf8e",wrench:"#c6e4b4",freeze:"#a3c9ff"};
    const labels={shield:"S",magnet:"M",double:"×2",wrench:"W",freeze:"❄"};
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.shadowColor=colors[type];ctx.shadowBlur=15;ctx.fillStyle=colors[type];ctx.globalAlpha=.23;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.strokeStyle=colors[type];ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#efffff";ctx.font=`bold ${type==="double"?10:13}px ui-monospace,monospace`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(labels[type],0,1);ctx.restore();
  }
  function drawObstacle(item,z,time) {
    const p=project(item.x,z,time);const s=p.scale*Math.min(canvasWidth,canvasHeight)*.52;
    if (s<.035) return;
    switch(item.type){
      case "rock": drawRock(p.x,p.y,s,false);break;
      case "ice": drawRock(p.x,p.y,s,true);break;
      case "log": drawLog(p.x,p.y,s);break;
      case "buoy": drawBuoy(p.x,p.y,s);break;
      case "reeds": drawReeds(p.x,p.y,s);break;
      case "dock": drawDock(p.x,p.y,s);break;
      case "waterfall":
        ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.fillStyle="#dbffff";ctx.globalAlpha=.84;ctx.beginPath();ctx.moveTo(-25,-4);ctx.quadraticCurveTo(-21,-28,0,-29);ctx.quadraticCurveTo(23,-26,25,-4);ctx.lineTo(16,6);ctx.lineTo(-18,6);ctx.closePath();ctx.fill();ctx.globalAlpha=1;ctx.fillStyle="#3aafc3";ctx.fillRect(-18,-3,36,8);ctx.strokeStyle="#f3ffff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-13,-17);ctx.lineTo(-8,-3);ctx.moveTo(2,-22);ctx.lineTo(4,-3);ctx.moveTo(13,-16);ctx.lineTo(11,-3);ctx.stroke();ctx.restore();break;
      case "gap":
        ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.fillStyle="#062d43";ctx.beginPath();ctx.ellipse(0,0,35,12,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#b8ffff";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-2,36,12,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#7be0e4";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-23,4);ctx.quadraticCurveTo(0,12,22,4);ctx.stroke();ctx.restore();break;
      case "dolphin":
        ctx.save();ctx.translate(p.x,p.y-7*s);ctx.scale(s,s);ctx.fillStyle="#6d9faf";ctx.beginPath();ctx.moveTo(-21,6);ctx.quadraticCurveTo(-17,-9,0,-12);ctx.quadraticCurveTo(14,-12,20,-2);ctx.lineTo(30,-9);ctx.lineTo(25,3);ctx.lineTo(16,2);ctx.quadraticCurveTo(3,17,-13,10);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-3,-9);ctx.lineTo(4,-22);ctx.lineTo(10,-8);ctx.closePath();ctx.fill();ctx.fillStyle="#f1ffff";ctx.beginPath();ctx.arc(12,-5,1.3,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#e5ffff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-23,14);ctx.quadraticCurveTo(0,19,22,14);ctx.stroke();ctx.restore();break;
      case "turtle": drawTurtle(p.x,p.y,s);break;
      case "shell": drawShell(p.x,p.y,s*.85);break;
      case "power": drawPower(p.x,p.y,s,item.power);break;
      case "bubble":
        ctx.save();ctx.translate(p.x,p.y-8*s);ctx.scale(s,s);ctx.strokeStyle="#d9ffff";ctx.lineWidth=2;ctx.shadowColor="#b7ffff";ctx.shadowBlur=13;ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#bfffff28";ctx.fill();ctx.beginPath();ctx.arc(-4,-5,3,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.restore();break;
    }
  }
  function drawBoard(time) {
    const w=canvasWidth,h=canvasHeight;const ride=currentRide();const jump = gameState==="play" || gameState==="paused" ? (run.jumpHeight||0) : .02*Math.sin(time*.002);
    const cx=riverCenter(0,time)+(run.playerX||0)*riverHalfWidth(0)*.78;const baseY=h*.89-jump*h*.19;
    const boardW=Math.min(w*.145,124);const boardH=boardW*.72;
    ctx.save();ctx.translate(cx,baseY);ctx.rotate(clamp((run.playerX||0)*-.12,-.16,.16));
    ctx.fillStyle="#052c3e55";ctx.beginPath();ctx.ellipse(0,boardH*.32,boardW*.66,boardH*.22,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(0,-boardH*.83);ctx.bezierCurveTo(boardW*.44,-boardH*.48,boardW*.56,boardH*.34,boardW*.25,boardH*.66);ctx.quadraticCurveTo(0,boardH*.86,-boardW*.25,boardH*.66);ctx.bezierCurveTo(-boardW*.56,boardH*.34,-boardW*.44,-boardH*.48,0,-boardH*.83);ctx.closePath();
    const deck=ctx.createLinearGradient(-boardW*.4,-boardH*.4,boardW*.4,boardH*.5);deck.addColorStop(0,"#e8ffff");deck.addColorStop(.48,ride.color);deck.addColorStop(1,"#164e79");ctx.fillStyle=deck;ctx.shadowColor="#052a3e7a";ctx.shadowBlur=18;ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle="#f1ffff";ctx.lineWidth=Math.max(2,boardW*.035);ctx.beginPath();ctx.moveTo(-boardW*.27,-boardH*.2);ctx.lineTo(0,-boardH*.52);ctx.lineTo(boardW*.27,-boardH*.2);ctx.stroke();
    ctx.strokeStyle="#f3ffffa8";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-boardW*.18,0);ctx.lineTo(boardW*.18,0);ctx.moveTo(-boardW*.14,boardH*.2);ctx.lineTo(boardW*.14,boardH*.2);ctx.stroke();
    if(run.damage&&run.damage.left){ctx.strokeStyle="#382b38";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-boardW*.34,boardH*.06);ctx.lineTo(-boardW*.18,boardH*.2);ctx.lineTo(-boardW*.28,boardH*.32);ctx.stroke();}
    if(run.damage&&run.damage.right){ctx.strokeStyle="#382b38";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(boardW*.34,boardH*.06);ctx.lineTo(boardW*.18,boardH*.2);ctx.lineTo(boardW*.28,boardH*.32);ctx.stroke();}
    ctx.restore();
  }
  function drawObjects(time) {
    if (!run.objects) return;
    const objects=run.objects.slice().sort((a,b)=>b.world-a.world);
    for(const item of objects){const z=item.world-run.distance;if(z>0&&z<1300)drawObstacle(item,z,time);}
  }
  function drawScene(time) {
    if (!canvasWidth || !canvasHeight) return;
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    drawEnvironment(time);
    if (run.objects && (gameState === "play" || gameState === "paused")) drawObjects(time);
    drawBoard(time);
    if (gameState==="play" && run.jumpHeight>.1) {
      const p=riverCenter(0,time)+(run.playerX||0)*riverHalfWidth(0)*.78;
      ctx.save();ctx.globalAlpha=.35*run.jumpHeight;ctx.fillStyle="#edffff";ctx.beginPath();ctx.ellipse(p,canvasHeight*.94,canvasWidth*.1,8,0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }

  function createRun() {
    const ride=currentRide();
    Object.assign(run,{
      distance:0,score:0,shells:0,playerX:0,playerVelocity:0,speed:profile.mode==="hard"?31:24,
      jumpTimer:0,jumpDuration:0,jumpHeight:0,airSeconds:0,damage:{left:false,right:false},
      objects:[],spawnCursor:150,powerTimers:{shield:0,magnet:0,double:0,freeze:0},
      ride,mode:profile.mode,active:true,hitCooldown:0,particles:[],lastMilestone:0
    });
    spawnAhead();
  }
  function addObject(type,x,world,extra={}) { run.objects.push({type,x,world,checked:false,...extra}); }
  function spawnAhead() {
    const max=run.distance+1160;
    while(run.spawnCursor<max){
      const z=run.spawnCursor;
      const lanes=[-.82,0,.82];
      const shuffled=lanes.slice().sort(()=>Math.random()-.5);
      const hard=run.mode==="hard";
      const blockCount=Math.random()<(hard?.62:.4)?2:1;
      const blocked=shuffled.slice(0,blockCount);
      const hazardTypes=["rock","log","buoy","reeds","dock","ice","waterfall","gap"];
      blocked.forEach((lane,index)=>addObject(choose(hazardTypes),lane,z+index*2,{jumpable:Math.random()>.2}));
      const safe=lanes.filter(l=>!blocked.some(b=>Math.abs(b-l)<.1));
      const shellLane=choose(safe.length?safe:lanes);
      const shellCount=2+Math.floor(Math.random()*3);
      for(let i=0;i<shellCount;i++)addObject("shell",shellLane,z+24+i*13);
      if(Math.random()<(hard?.035:.085)){
        const powers=["shield","magnet","double","wrench","freeze"];
        addObject("power",choose(safe.length?safe:lanes),z+43,{power:choose(powers)});
      }
      if(Math.random()<.095)addObject("turtle",choose(lanes),z+54);
      if(Math.random()<.045)addObject("bubble",choose(lanes),z+68);
      if(Math.random()<.10){const lane=choose(lanes);addObject("dolphin",lane,z+36,{moving:true,baseX:lane,phase:random(0,Math.PI*2)});}
      // Light scenery adds a sense of a changing river without blocking the route.
      if(Math.random()<.28)addObject("reeds",Math.random()<.5?-1.1:1.1,z+13,{decor:true});
      run.spawnCursor+=random(hard?46:54,hard?76:88);
    }
  }
  function updateDamageUI() {
    const parts=$$("#damageMeter i");
    parts[0].classList.toggle("damaged",!!run.damage.left);
    parts[1].classList.toggle("damaged",!!run.damage.right);
  }
  function updatePowerUI() {
    const names={shield:"SHIELD",magnet:"MAGNET",double:"×2 SCORE",freeze:"SLOW WATER"};
    const markup=Object.entries(run.powerTimers||{}).filter(([name,time])=>name!=="wrench"&&time>0).map(([name,time])=>`<span class="power-chip">${names[name]} · ${Math.ceil(time)}s</span>`).join("");
    $("#powerupStrip").innerHTML=markup;
  }
  function updateHUD(force=false) {
    if (!run.active && !force) return;
    const now=performance.now();if(!force&&now-lastHudUpdate<80)return;lastHudUpdate=now;
    $("#distanceValue").innerHTML=`${Math.floor(run.distance).toLocaleString()}<span>m</span>`;
    const multiplier=run.powerTimers.double>0?2:1;
    $("#scoreValue").textContent=Math.floor(run.score).toLocaleString();
    $("#shellValue").textContent=run.shells;
    updateDamageUI();updatePowerUI();
  }
  function collectShell() {
    run.shells++;run.score+=25*(run.powerTimers.double>0?2:1);profile.shells++;profile.stats.totalShells++;
    addMissionProgress("shells",1);playTone(700+Math.min(run.shells%5,4)*70,.055,"sine");
    if(run.shells%10===0)showToast(`+${run.shells} shells this ride`);
    saveProfile();
  }
  function activatePower(type) {
    if(type==="wrench"){
      if(run.damage.left)run.damage.left=false;else if(run.damage.right)run.damage.right=false;
      else {run.powerTimers.shield=15;showToast("Wrench · shield topped up");}
      showToast("Wrench · board repaired");playTone(520,.16,"triangle");
      return;
    }
    run.powerTimers[type]=15;
    const labels={shield:"Shield up",magnet:"Shell magnet on",double:"Double score",freeze:"Current slowed"};
    showToast(`${labels[type]} · 15 seconds`);playTone(610,.12,"triangle");
  }
  function boostJump(kind) {
    run.jumpDuration=Math.max(run.jumpDuration,1.3);run.jumpTimer=run.jumpDuration;run.jumpHeight=.01;
    if(kind==="turtle"){profile.stats.turtleBoosts++;addMissionProgress("jumps",1);showToast("Turtle boost · catch some air");}
    else showToast("Bubble lift · up you go");
    playTone(420,.22,"sine");saveProfile();
  }
  function hitObstacle(item,dx) {
    if(run.powerTimers.shield>0){run.powerTimers.shield=0;showToast("Shield absorbed the bump");playTone(180,.12,"triangle");return;}
    if(Math.abs(dx)<.24){endRun("front");return;}
    const side=item.x>run.playerX?"right":"left";
    if(run.damage[side]){endRun("side");return;}
    run.damage[side]=true;showToast(`${side==="left"?"Left":"Right"} rail damaged · find a wrench`);playTone(125,.22,"sawtooth");updateDamageUI();
  }
  function processObjects() {
    const magnet=run.powerTimers.magnet>0;
    for(const item of run.objects){
      if(item.checked)continue;
      const z=item.world-run.distance;
      if(z>27||z< -7)continue;
      const dx=item.x-run.playerX;
      if(item.type==="shell"){
        if(Math.abs(dx)<.43||(magnet&&Math.abs(dx)<1.12)){item.checked=true;collectShell();}
        continue;
      }
      if(item.type==="power"){
        if(Math.abs(dx)<.5){item.checked=true;activatePower(item.power);}
        continue;
      }
      if(item.type==="turtle"||item.type==="bubble"){
        if(Math.abs(dx)<.43){item.checked=true;boostJump(item.type);}
        continue;
      }
      if(item.decor)continue;
      if(Math.abs(dx)<.62){
        item.checked=true;
        if(item.jumpable&&run.jumpHeight>.42){playTone(300,.08,"sine");continue;}
        hitObstacle(item,dx);
        if(gameState!=="play")return;
      }
    }
    run.objects=run.objects.filter(item=>!item.checked&&item.world-run.distance>-35);
  }
  function jump() {
    if(gameState!=="play"||run.jumpTimer>0)return;
    run.jumpDuration=.83;run.jumpTimer=.83;run.jumpHeight=.01;
    profile.stats.jumps++;addMissionProgress("jumps",1);saveProfile();playTone(490,.12,"sine");
  }
  function updateRun(dt) {
    if(gameState!=="play")return;
    const ride=run.ride;
    const max=run.mode==="hard"?66:54;
    const base=run.mode==="hard"?31:24;
    const rideFactor=1+(ride.speed-3)*.035;
    const slowFactor = run.powerTimers.freeze > 0 ? 0.75 : 1;
    const targetSpeed=Math.min(max,base+run.distance*.012)*rideFactor*slowFactor;
    run.speed += (targetSpeed-run.speed)*Math.min(1,dt*.7);
    const direction=(input.right?1:0)-(input.left?1:0);
    const handling=.88+ride.handling*.11;
    run.playerVelocity+=(direction*handling*4.4-run.playerVelocity*3.2)*dt;
    run.playerX=clamp(run.playerX+run.playerVelocity*dt,-1.18,1.18);
    run.distance+=run.speed*dt;
    run.score+=run.speed*dt*10*(run.powerTimers.double>0?2:1);
    run.objects.forEach(item=>{if(item.moving)item.x=item.baseX+Math.sin(run.distance*.055+item.phase)*.15;});
    profile.stats.totalDistance+=run.speed*dt;
    addMissionProgress("distance",run.speed*dt);
    Object.keys(run.powerTimers).forEach(key=>{if(run.powerTimers[key]>0)run.powerTimers[key]=Math.max(0,run.powerTimers[key]-dt);});
    if(run.jumpTimer>0){
      run.jumpTimer=Math.max(0,run.jumpTimer-dt);
      const p=1-run.jumpTimer/run.jumpDuration;
      run.jumpHeight=Math.sin(p*Math.PI);
      run.airSeconds+=dt;profile.stats.airSeconds+=dt;
    }else run.jumpHeight=0;
    run.hitCooldown=Math.max(0,run.hitCooldown-dt);
    spawnAhead();processObjects();
    if(Math.floor(run.distance/950)>run.lastMilestone){
      run.lastMilestone=Math.floor(run.distance/950);
      const regions=["Palm Cove","Emerald Gorge","Sunken Passage","Open Sea"];
      showToast(`Entering ${regions[run.lastMilestone%regions.length]}`);
    }
    updateHUD();
  }
  function startRide() {
    checkDailyReset();createRun();gameState="play";menuLayer.hidden=true;pauseLayer.hidden=true;resultLayer.hidden=true;runHud.hidden=false;
    touchControls.hidden=!window.matchMedia("(pointer:coarse)").matches;
    lastFrame=performance.now();lastHudUpdate=0;updateHUD(true);playTone(330,.15,"triangle");
  }
  function pauseRide() {
    if(gameState!=="play")return;
    gameState="paused";pauseLayer.hidden=false;touchControls.hidden=true;input.left=input.right=input.jump=false;
  }
  function resumeRide() {
    if(gameState!=="paused")return;
    gameState="play";pauseLayer.hidden=true;touchControls.hidden=!window.matchMedia("(pointer:coarse)").matches;lastFrame=performance.now();
  }
  function endRun(reason) {
    if(gameState!=="play")return;
    gameState="result";run.active=false;runHud.hidden=true;touchControls.hidden=true;pauseLayer.hidden=true;
    const distance=Math.floor(run.distance);const score=Math.floor(run.score);
    const wasBest=distance>profile.best;profile.best=Math.max(profile.best,distance);profile.stats.runs++;profile.stats.longestRun=Math.max(profile.stats.longestRun,distance);
    profile.runs.push({date:new Date().toISOString(),distance,score,mode:run.mode,ride:run.ride.name});profile.runs=profile.runs.slice(-100);
    checkAchievements();saveProfile();
    $("#resultKicker").textContent=wasBest?"NEW PERSONAL BEST":"THE RIDE IS OVER";
    $("#resultTitle").textContent=reason==="front"?"WIPEOUT":reason==="side"?"BOARD GAVE OUT":"RUN COMPLETE";
    $("#resultMessage").textContent=reason==="front"?"That obstacle caught you head-on. Take another line next time.":reason==="side"?"One rail was already damaged. The next hit ended the run.":"Nice run. The current is always moving.";
    $("#resultDistance").textContent=`${distance.toLocaleString()}m`;
    $("#resultScore").textContent=score.toLocaleString();
    $("#resultShells").textContent=run.shells.toLocaleString();
    $("#newRecord").hidden=!wasBest;
    resultLayer.hidden=false;updateHomeStats();playTone(reason==="front"||reason==="side"?95:520,.3,"triangle");
  }

  function exportSave() {
    const blob=new Blob([JSON.stringify({version:1,profile},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="wave-rider-2-save.json";a.click();URL.revokeObjectURL(url);showToast("Save backup exported");
  }
  function importSave() {
    const picker=document.createElement("input");picker.type="file";picker.accept="application/json,.json";
    picker.addEventListener("change",()=>{
      const file=picker.files&&picker.files[0];if(!file)return;
      const reader=new FileReader();reader.onload=()=>{
        try{
          const parsed=JSON.parse(String(reader.result));const incoming=parsed.profile||parsed;
          if(!incoming||!Array.isArray(incoming.unlocked)||!Array.isArray(incoming.runs)||typeof incoming.shells!=="number")throw new Error("bad backup");
          localStorage.setItem(SAVE_KEY,JSON.stringify(incoming));profile=loadProfile();checkDailyReset();renderSubScreen();updateHomeStats();showToast("Save restored");
        }catch(error){showToast("That save file could not be read");}
      };reader.readAsText(file);
    });picker.click();
  }
  function resetSave() {
    if(!window.confirm("Reset Wave Rider 2 progress on this browser? This cannot be undone."))return;
    localStorage.removeItem(SAVE_KEY);profile=initialProfile();checkDailyReset();renderSubScreen();updateHomeStats();showToast("Local progress reset");
  }

  // Main menu actions
  $("#startRide").addEventListener("click",startRide);
  $$("[data-screen]").forEach(button=>button.addEventListener("click",()=>setScreen(button.dataset.screen)));
  $("#backHome").addEventListener("click",()=>setScreen("home"));
  $("#pauseButton").addEventListener("click",pauseRide);
  $("#resumeRide").addEventListener("click",resumeRide);
  $("#restartRide").addEventListener("click",startRide);
  $("#quitRide").addEventListener("click",()=>{gameState="menu";pauseLayer.hidden=true;runHud.hidden=true;menuLayer.hidden=false;setScreen("home");});
  $("#retryRide").addEventListener("click",startRide);
  $("#resultMenu").addEventListener("click",()=>{gameState="menu";resultLayer.hidden=true;menuLayer.hidden=false;setScreen("home");});
  $("#resultGarage").addEventListener("click",()=>{gameState="menu";resultLayer.hidden=true;menuLayer.hidden=false;setScreen("garage");});
  $("#soundToggle").addEventListener("click",()=>{profile.sound=!profile.sound;saveProfile();setSoundButton();if(profile.sound)playTone(600,.08);});
  $$("[data-mode]").forEach(button=>button.addEventListener("click",()=>{
    profile.mode=button.dataset.mode;saveProfile();$$("[data-mode]").forEach(item=>item.classList.toggle("selected",item===button));
  }));
  subContent.addEventListener("click",event=>{
    const rideButton=event.target.closest("[data-ride-action]");
    if(rideButton){
      const ride=rides.find(r=>r.id===rideButton.dataset.rideId);if(!ride)return;
      if(rideButton.dataset.rideAction==="buy"){
        if(profile.shells<ride.cost)return;
        profile.shells-=ride.cost;profile.unlocked.push(ride.id);profile.selected=ride.id;showToast(`${ride.name} unlocked`);checkAchievements();
      }else profile.selected=ride.id;
      saveProfile();renderSubScreen();updateHomeStats();playTone(500,.09);return;
    }
    const period=event.target.closest("[data-period]");if(period){recordPeriod=period.dataset.period;renderSubScreen();return;}
    const toggle=event.target.closest("[data-setting='sound']");if(toggle){profile.sound=!profile.sound;saveProfile();renderSubScreen();setSoundButton();return;}
    const save=event.target.closest("[data-save]");if(save){
      if(save.dataset.save==="export")exportSave();
      if(save.dataset.save==="import")importSave();
      if(save.dataset.save==="reset")resetSave();
    }
  });
  subContent.addEventListener("change",event=>{
    if(event.target.dataset.setting==="quality"){profile.quality=event.target.value;saveProfile();resizeCanvas();showToast("Visual quality updated");}
    if(event.target.dataset.setting==="mode"){
      profile.mode=event.target.value;saveProfile();$$("[data-mode]").forEach(item=>item.classList.toggle("selected",item.dataset.mode===profile.mode));
    }
  });
  window.addEventListener("keydown",event=>{
    const key=event.key.toLowerCase();
    if(["arrowleft","arrowright","arrowup"," "].includes(key))event.preventDefault();
    if(key==="escape"){
      if(gameState==="play")pauseRide();else if(gameState==="paused")resumeRide();else if(screen!=="home")setScreen("home");return;
    }
    if(gameState!=="play")return;
    if(key==="a"||key==="arrowleft")input.left=true;
    if(key==="d"||key==="arrowright")input.right=true;
    if(key==="w"||key==="arrowup"||key===" "){if(!input.jump){input.jump=true;jump();}}
){if(!input.jump){input.jump=true;jump();}}
  });
  window.addEventListener("keyup",event=>{
    const key=event.key.toLowerCase();
    if(key==="a"||key==="arrowleft")input.left=false;
    if(key==="d"||key==="arrowright")input.right=false;
    if(key==="w"||key==="arrowup"||key===" ")input.jump=false;
  });
  window.addEventListener("blur",()=>{input.left=input.right=input.jump=false;if(gameState==="play")pauseRide();});
  $$("[data-touch]").forEach(button=>{
    const key=button.dataset.touch;
    const down=event=>{event.preventDefault();if(key==="left")input.left=true;if(key==="right")input.right=true;if(key==="jump"&&!input.jump){input.jump=true;jump();}};
    const up=event=>{event.preventDefault();if(key==="left")input.left=false;if(key==="right")input.right=false;if(key==="jump")input.jump=false;};
    button.addEventListener("pointerdown",down);button.addEventListener("pointerup",up);button.addEventListener("pointercancel",up);button.addEventListener("pointerleave",up);
  });
  window.addEventListener("resize",resizeCanvas);

  function frame(time) {
    const dt=Math.min(.04,(time-lastFrame)/1000||0);lastFrame=time;
    if(gameState==="play")updateRun(dt);
    drawScene(time);
    requestAnimationFrame(frame);
  }

  checkDailyReset();
  $("[data-mode='normal']").classList.toggle("selected",profile.mode==="normal");
  $("[data-mode='hard']").classList.toggle("selected",profile.mode==="hard");
  updateHomeStats();resizeCanvas();
  lastFrame=performance.now();requestAnimationFrame(frame);
})();