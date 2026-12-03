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
