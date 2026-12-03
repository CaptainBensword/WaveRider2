(async function () {
  "use strict";
  const canvas = document.getElementById("world");
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const SAVE_KEY = "wave-rider-2-3d-save-v1";
  const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  const rides = [
    {id:"wooden",name:"Wooden Surfer",type:"SURFBOARD",cost:0,color:"#c58c58",speed:2,turn:2,grip:2},
    {id:"sun",name:"Sun Surfer",type:"SURFBOARD",cost:250,color:"#f5c95c",speed:3,turn:3,grip:2},
    {id:"fireclub",name:"Fireclub Surfer",type:"SURFBOARD",cost:250,color:"#ef7549",speed:2,turn:4,grip:3},
    {id:"shark",name:"Shark Surfer",type:"SURFBOARD",cost:500,color:"#4b9cbd",speed:4,turn:3,grip:2},
    {id:"dolphin",name:"Dolphin Jetski",type:"JET SKI",cost:1000,color:"#61d0d2",speed:4,turn:3,grip:4},
    {id:"standard",name:"Standard Jetski",type:"JET SKI",cost:1000,color:"#ed7450",speed:3,turn:4,grip:4},
    {id:"wave",name:"Wave Rider Surfer",type:"SURFBOARD",cost:1500,color:"#387fda",speed:4,turn:4,grip:3},
    {id:"route66",name:"Route 66 Surfer",type:"SURFBOARD",cost:1500,color:"#f4f0d9",speed:3,turn:5,grip:4},
    {id:"splash",name:"Splash Master Rider",type:"JET SKI",cost:1500,color:"#4ebbd9",speed:5,turn:3,grip:3},
    {id:"scifi",name:"Scifi Surfer",type:"SURFBOARD",cost:2500,color:"#a98df2",speed:4,turn:4,grip:4},
    {id:"fantasy",name:"Fantasy Surfer",type:"SURFBOARD",cost:2500,color:"#68c58e",speed:3,turn:5,grip:4},
    {id:"hotrod",name:"Hotrod Surfer",type:"SURFBOARD",cost:2500,color:"#dc4d48",speed:5,turn:4,grip:2},
    {id:"poseidon",name:"Poseidon Surfer",type:"SURFBOARD",cost:2500,color:"#3978b9",speed:4,turn:4,grip:5},
    {id:"ray",name:"Ray Surfer",type:"SURFBOARD",cost:2500,color:"#e5d8f3",speed:5,turn:5,grip:3},
    {id:"steam",name:"Steam Surfer",type:"SURFBOARD",cost:2500,color:"#a7a49b",speed:4,turn:3,grip:5}
  ];
  const achievements = [
    ["newbie","Wave Rider's Newbie","Play 2 rides",20,p=>p.stats.runs>=2],
    ["newcomer","Wave's Newcomer","Travel 500 metres in one ride",35,p=>p.stats.longest>=500],
    ["tourist","Wave's Tourist","Travel 1,000 metres total",50,p=>p.stats.distance>=1000],
    ["air","Wave's Practitioner","Spend 250 metres in the air",70,p=>p.stats.air>=250],
    ["shells","Seashell Dabbler","Collect 100 starfish",75,p=>p.stats.starfish>=100],
    ["turtle","Turtle's Practitioner","Catch 10 turtles",80,p=>p.stats.turtles>=10],
    ["fleet","Surfer Owner","Unlock 2 unique rides",90,p=>p.unlocked.length>=2],
    ["steady","Long Current","Travel 2,500 metres in one ride",125,p=>p.stats.longest>=2500]
  ];
  const defaults = {starfish:0,best:0,unlocked:["wooden"],selected:"wooden",mode:"normal",sound:true,achievements:[],runs:[],stats:{runs:0,longest:0,distance:0,air:0,starfish:0,turtles:0},missions:[],missionDate:""};
  function loadSave(){
    try{
      const raw=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");
      if(!raw||typeof raw!=="object")return structuredClone(defaults);
      const p={...structuredClone(defaults),...raw};
      p.stats={...defaults.stats,...(raw.stats||{})};
      p.unlocked=Array.isArray(raw.unlocked)?raw.unlocked.filter(id=>rides.some(r=>r.id===id)):["wooden"];
      if(!p.unlocked.includes("wooden"))p.unlocked.unshift("wooden");
      p.selected=p.unlocked.includes(raw.selected)?raw.selected:"wooden";
      p.runs=Array.isArray(raw.runs)?raw.runs.slice(-100):[];
      p.achievements=Array.isArray(raw.achievements)?raw.achievements:[];
      return p;
    }catch(e){return structuredClone(defaults);}
  }
  let profile=loadSave();
  let THREE=null,scene,camera,renderer,water,board,boardTop,boardColorMat,waterUniforms;
  let worldObjects=[],decor=[],particles=[];
  let state="menu",page="home",lastTime=0,toastTimer=0,toastTimeout;
  let distance=0,score=0,runStarfish=0,spawnDistance=110,playerX=0,playerVel=0,jumpTime=0,jumpHeight=0;
  let sideDamage={left:false,right:false},powers={shield:0,magnet:0,double:0,freeze:0};
  let speed=25,runMode="normal",activeRide=rides[0],selectedRecord="all";
  const keys={left:false,right:false,jump:false};
  let width=innerWidth,height=innerHeight,clock=0,lastHUD=0,lastAutoSave=0,audioCtx=null;
  const ui={menu:$("#menu"),home:$("#homePanel"),inside:$("#insidePanel"),hud:$("#hud"),pause:$("#pauseScreen"),end:$("#endScreen"),touch:$("#touch"),pageContent:$("#pageContent"),toast:$("#toast")};
  function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(profile));}catch(e){notify("Browser storage is full");}}
  function notify(message){ui.toast.textContent=message;ui.toast.classList.add("show");clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>ui.toast.classList.remove("show"),2100);}
  function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
  function makeDailyMissions(){
    const options=[
      {id:"shells",title:"Star Collector",detail:"Collect 50 starfish in one ride",target:50,reward:50},
      {id:"air",title:"Catch Some Air",detail:"Spend 1,000 metres in the air",target:1000,reward:75},
      {id:"turtles",title:"Turtle Landing",detail:"Catch 5 turtles",target:5,reward:65},
      {id:"distance",title:"Follow the Current",detail:"Travel 2,000 metres",target:2000,reward:100}
    ];
    profile.missions=options.slice(0,3).map(m=>({...m,progress:0,done:false}));profile.missionDate=today();save();
  }
  function checkMissions(){if(profile.missionDate!==today()||!Array.isArray(profile.missions)||!profile.missions.length)makeDailyMissions();}
  function updateMission(id,amount){
    profile.missions.forEach(m=>{if(m.id!==id||m.done)return;m.progress=Math.min(m.target,m.progress+amount);if(m.progress>=m.target){m.done=true;profile.starfish+=m.reward;notify("Mission complete · +"+m.reward+" starfish");sound(720,.12);}});
  }
  function checkAchievements(){
    achievements.forEach(a=>{const [id,title,detail,reward,test]=a;if(!profile.achievements.includes(id)&&test(profile)){profile.achievements.push(id);profile.starfish+=reward;notify("Achievement · "+title+" · +"+reward);}});
    save();
  }
  function updateProfileUI(){
    $("#best").innerHTML=Math.floor(profile.best).toLocaleString()+" <small>m</small>";
    $("#banked").textContent=profile.starfish.toLocaleString();
    $("#rideCount").innerHTML=profile.unlocked.length+" <small>/ 15</small>";
    $("#wallet").textContent=profile.starfish.toLocaleString();
    $("#soundToggle").textContent=profile.sound?"♫":"×";
  }
  function sound(f=420,d=.08){
    if(!profile.sound||!audioCtx)return;
    try{if(audioCtx.state==="suspended")audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.065,audioCtx.currentTime+.012);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+d);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d+.02);}catch(e){}
  }
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function buildThree(T){
    THREE=T;
    try{
      renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight,false);
      renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    }catch(e){throw new Error("WebGL could not start. Try reloading with hardware acceleration enabled.");}
    scene=new THREE.Scene();scene.background=new THREE.Color("#a7dce5");scene.fog=new THREE.FogExp2("#9bd2d9",.0023);
    camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,500);camera.position.set(0,5.2,10.5);camera.lookAt(0,.1,-48);
    scene.add(new THREE.HemisphereLight("#e8ffff","#38656a",2.0));
    const sun=new THREE.DirectionalLight("#fff2d4",2.5);sun.position.set(-25,40,15);scene.add(sun);
    const fill=new THREE.DirectionalLight("#72d8ec",.75);fill.position.set(25,12,-45);scene.add(fill);
    createSky();createWater();createBanks();createDecor();createBoard();resize();
  }
  function createSky(){
    const skyGeo=new THREE.SphereGeometry(360,24,16);
    const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
      vertexShader:"varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:"varying vec3 vPos; void main(){float h=normalize(vPos).y;vec3 low=vec3(.63,.84,.86);vec3 high=vec3(.29,.68,.82);float t=smoothstep(-.18,.82,h);vec3 col=mix(low,high,t);float glow=pow(max(0.0,1.0-abs(h-.32)*2.4),5.0);col+=vec3(.20,.18,.10)*glow;gl_FragColor=vec4(col,1.0);}"});
    scene.add(new THREE.Mesh(skyGeo,skyMat));
    const sun=new THREE.Mesh(new THREE.SphereGeometry(5,20,16),new THREE.MeshBasicMaterial({color:"#fff4c9"}));sun.position.set(-46,58,-190);scene.add(sun);
  }
  function createWater(){
    const geometry=new THREE.PlaneGeometry(70,360,90,320);
    const uniforms={uTime:{value:0}};waterUniforms=uniforms;
    const vertex="uniform float uTime;varying vec3 vWorld;varying vec2 vLocal;varying vec3 vNormal;void main(){vec3 p=position;float a=p.x*.32+uTime*1.25;float b=p.y*.22-uTime*.92;float c=(p.x-p.y)*.16+uTime*1.65;float wave=sin(a)*.22+sin(b)*.15+sin(c)*.09;p.z+=wave;float dx=cos(a)*.32*.22+cos(c)*.16*.09;float dy=cos(b)*.22*.15-cos(c)*.16*.09;vec3 n=normalize(vec3(-dx,-dy,1.0));vec4 world=modelMatrix*vec4(p,1.0);vWorld=world.xyz;vLocal=position.xy;vNormal=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*world;}";
    const fragment="uniform float uTime;varying vec3 vWorld;varying vec2 vLocal;varying vec3 vNormal;void main(){vec3 n=normalize(vNormal);vec3 light=normalize(vec3(-.42,.82,.35));vec3 viewDir=normalize(cameraPosition-vWorld);float diffuse=max(0.0,dot(n,light));float fresnel=pow(1.0-max(0.0,dot(n,viewDir)),3.0);float swell=sin(vLocal.x*.39+uTime*1.4)*sin(vLocal.y*.16-uTime*.84);float glint=pow(max(0.0,sin(vLocal.x*.74+vLocal.y*.19+uTime*1.4)),22.0)*.20;float caustic=pow(max(0.0,sin(vLocal.x*.30+sin(vLocal.y*.1+uTime)*2.0)*sin(vLocal.y*.31-uTime*.55)),8.0)*.10;vec3 deep=vec3(.025,.31,.43);vec3 shallow=vec3(.10,.68,.72);vec3 col=mix(deep,shallow,.48+.24*swell);col*=.72+.28*diffuse;col+=vec3(.39,.89,.88)*(glint+caustic);col=mix(col,vec3(.52,.91,.91),fresnel*.42);float foam=pow(max(0.0,sin(vLocal.y*.24+sin(vLocal.x*.42)*1.4+uTime*1.0)),26.0)*.11;col=mix(col,vec3(.78,.98,.96),foam);gl_FragColor=vec4(col,1.0);#include <tonemapping_fragment>#include <colorspace_fragment>}";
    const material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:vertex,fragmentShader:fragment});
    water=new THREE.Mesh(geometry,material);water.rotation.x=-Math.PI/2;water.position.set(0,-.13,-92);scene.add(water);
  }
  function mat(color,rough=.75,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});}
  const mats={sand:mat("#c3b28a"),grass:mat("#518d66"),rock:mat("#777c73"),rockLight:mat("#a5a596"),wood:mat("#79583b"),leaf:mat("#278568"),leafLight:mat("#48a276"),foam:mat("#e2ffff")};
  function createBanks(){
    const groundGeo=new THREE.PlaneGeometry(55,360);
    [-1,1].forEach(side=>{
      const bank=new THREE.Mesh(groundGeo,mat("#548d74"));bank.rotation.x=-Math.PI/2;bank.position.set(side*42,-.2,-92);scene.add(bank);
      const shore=new THREE.Mesh(new THREE.BoxGeometry(4,.7,360),mat("#b6a67f"));shore.position.set(side*16.5,-.36,-92);scene.add(shore);
      const edge=new THREE.Mesh(new THREE.BoxGeometry(.28,.12,360),mats.foam);edge.position.set(side*14.8,-.12,-92);scene.add(edge);
    });
  }
  function palmTree(){
    const group=new THREE.Group();
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.26,.43,8,7),mats.wood);trunk.position.y=3.5;trunk.rotation.z=.06;group.add(trunk);
    const crown=new THREE.Group();crown.position.y=7.2;group.add(crown);
    for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=new THREE.Mesh(new THREE.ConeGeometry(.35,5.5,5),i%2?mats.leaf:mats.leafLight);leaf.position.set(Math.cos(a)*1.65,-.9,Math.sin(a)*1.65);leaf.rotation.z=-Math.cos(a)*.95;leaf.rotation.x=Math.sin(a)*.95;leaf.rotation.y=a;leaf.scale.set(1,1,.7);crown.add(leaf);}
    const coconuts=new THREE.Mesh(new THREE.DodecahedronGeometry(.48,0),mat("#654c36"));coconuts.position.set(.25,-.18,.25);crown.add(coconuts);return group;
  }
  function lowRock(){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),Math.random()>.5?mats.rock:mats.rockLight);rock.rotation.set(Math.random(),Math.random(),Math.random());return rock;}
  function createDecor(){
    for(let i=0;i<22;i++){const z=-12-i*10.5;[-1,1].forEach(side=>{
      const palm=palmTree();palm.scale.setScalar(.75+Math.random()*.7);palm.position.set(side*(18+Math.random()*9),-.2,z+Math.random()*5);palm.rotation.z=side*random(.03,.18);scene.add(palm);decor.push({mesh:palm,kind:"palm"});
      for(let r=0;r<2;r++){const rock=lowRock();rock.scale.set(random(1.2,3.5),random(.8,2.4),random(1.5,3.8));rock.position.set(side*(16+Math.random()*11),-.25,z-r*4-random(0,3));scene.add(rock);decor.push({mesh:rock,kind:"rock"});}
    });}
  }
  function createBoard(){
    board=new THREE.Group();scene.add(board);
    const shape=new THREE.Shape();shape.moveTo(0,3.45);shape.bezierCurveTo(.48,2.9,.78,1.9,.82,.7);shape.bezierCurveTo(.82,-.8,.58,-2.65,.24,-3.05);shape.quadraticCurveTo(0,-3.38,-.24,-3.05);shape.bezierCurveTo(-.58,-2.65,-.82,-.8,-.82,.7);shape.bezierCurveTo(-.78,1.9,-.48,2.9,0,3.45);
    const bodyGeo=new THREE.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.07,bevelThickness:.06});
    boardColorMat=mat(rides[0].color,.33,.12);const body=new THREE.Mesh(bodyGeo,boardColorMat);body.rotation.x=-Math.PI/2;body.position.y=.13;board.add(body);
    const topShape=new THREE.Shape();topShape.moveTo(0,3.13);topShape.bezierCurveTo(.35,2.5,.63,1.55,.65,.6);topShape.bezierCurveTo(.65,-.7,.45,-2.45,.18,-2.85);topShape.quadraticCurveTo(0,-3.05,-.18,-2.85);topShape.bezierCurveTo(-.45,-2.45,-.65,-.7,-.65,.6);topShape.bezierCurveTo(-.63,1.55,-.35,2.5,0,3.13);
    boardTop=new THREE.Mesh(new THREE.ShapeGeometry(topShape,18),mat("#2f82cf",.26,.08));boardTop.rotation.x=-Math.PI/2;boardTop.position.y=.29;board.add(boardTop);
    const stripeMat=mat("#efffff",.35);[-.95,0,.95].forEach((z,i)=>{const stripe=new THREE.Mesh(new THREE.BoxGeometry(i===1?1.08:.95,.018,.26),stripeMat);stripe.position.set(0,.31,z);board.add(stripe);});
    const foamMat=new THREE.MeshBasicMaterial({color:"#a9ffff",transparent:true,opacity:.36});
    for(let i=0;i<2;i++){const trail=new THREE.Mesh(new THREE.TorusGeometry(1.05+i*.34,.035,5,32),foamMat);trail.rotation.x=Math.PI/2;trail.position.set(i===0?-.8:.8,.14,2.7+i*.22);board.add(trail);}
    board.position.set(0,.52,1.2);
  }
  function updateBoardAppearance(){
    activeRide=rides.find(r=>r.id===profile.selected)||rides[0];
    if(boardColorMat)boardColorMat.color.set(activeRide.color);
    if(boardTop)boardTop.material.color.set(activeRide.type==="JET SKI"?"#1f809a":"#347fc5");
    if(!board)return;
    const old=board.getObjectByName("jetskiParts");if(old)board.remove(old);
    if(activeRide.type==="JET SKI"){
      const jet=new THREE.Group();jet.name="jetskiParts";
      const hull=new THREE.Mesh(new THREE.CapsuleGeometry(.53,3.45,4,8),mat(activeRide.color,.3,.22));hull.rotation.x=Math.PI/2;hull.position.set(0,.26,0);jet.add(hull);
      const nose=new THREE.Mesh(new THREE.ConeGeometry(.52,1.25,6),mat("#e5ffff",.35,.08));nose.rotation.x=-Math.PI/2;nose.position.set(0,.3,-2.1);jet.add(nose);
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1.5,8),mat("#263d49"));handle.rotation.z=Math.PI/2;handle.position.set(0,1.05,-.1);jet.add(handle);
      const seat=new THREE.Mesh(new THREE.BoxGeometry(.72,.28,1.2),mat("#253c4a"));seat.position.set(0,.78,1);jet.add(seat);board.add(jet);
    }
  }
  function resize(){width=innerWidth;height=innerHeight;if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));renderer.setSize(width,height,false);}if(camera){camera.aspect=width/height;camera.updateProjectionMatrix();}}
  function random(min,max){return min+Math.random()*(max-min);}
  function choose(a){return a[Math.floor(Math.random()*a.length)];}
