(async function () {
  "use strict";
  const canvas = document.getElementById("world");
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const SAVE_KEY = "wave-rider-2-3d-save-v1";
  const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  const rides = [
    {id:"wooden",name:"Wooden Surfer",type:"SURFBOARD",cost:0,color:"#3d93d8",speed:2,turn:2,grip:2},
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
    {id:"steam",name:"Steam Surfer",type:"SURFBOARD",cost:2500,color:"#a7a49b",speed:4,turn:3,grip:5},
  ];
  const achievements = [
    ["newbie","Wave Rider's Newbie","Play 2 rides",20,p=>p.stats.runs>=2],
    ["newcomer","Wave's Newcomer","Travel 500 metres in one ride",35,p=>p.stats.longest>=500],
    ["tourist","Wave's Tourist","Travel 1,000 metres total",50,p=>p.stats.distance>=1000],
    ["air","Wave's Practitioner","Spend 250 metres in the air",70,p=>p.stats.air>=250],
    ["shells","Seashell Dabbler","Collect 100 seashells",75,p=>p.stats.starfish>=100],
    ["turtle","Turtle's Practitioner","Catch 10 turtles",80,p=>p.stats.turtles>=10],
    ["fleet","Surfer Owner","Unlock 2 unique rides",90,p=>p.unlocked.length>=2],
    ["steady","Long Current","Travel 2,500 metres in one ride",125,p=>p.stats.longest>=2500]
  ];
  const defaults = {starfish:0,best:0,unlocked:["wooden"],selected:"wooden",mode:"normal",sound:true,achievements:[],runs:[],stats:{runs:0,longest:0,distance:0,air:0,starfish:0,turtles:0,boats:0},missions:[],missionDate:""};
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
  let THREE=null,scene,camera,renderer,water,board,boardTop,boardBody,boardColorMat,waterUniforms;
  let worldObjects=[],decor=[],particles=[];
  let state="menu",page="home",lastTime=0,toastTimer=0,toastTimeout;
  let distance=0,score=0,runStarfish=0,spawnDistance=165,playerX=0,playerVel=0,jumpTime=0,jumpDuration=1.05,jumpHeight=0;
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
      {id:"shells",title:"Shell Collector",detail:"Collect 50 seashells in one ride",target:50,reward:50},
      {id:"air",title:"Catch Some Air",detail:"Spend 1,000 metres in the air",target:1000,reward:75},
      {id:"turtles",title:"Turtle Landing",detail:"Catch 5 turtles",target:5,reward:65},
      {id:"boats",title:"Boat Hopper",detail:"Land on 5 boats",target:5,reward:85},
      {id:"distance",title:"Follow the Current",detail:"Travel 2,000 metres",target:2000,reward:100}
    ];
    profile.missions=options.slice().sort(()=>Math.random()-.5).slice(0,3).map(m=>({...m,progress:0,done:false}));profile.missionDate=today();save();
  }
  function checkMissions(){if(profile.missionDate!==today()||!Array.isArray(profile.missions)||!profile.missions.length)makeDailyMissions();}
  function updateMission(id,amount){
    profile.missions.forEach(m=>{if(m.id!==id||m.done)return;m.progress=Math.min(m.target,m.progress+amount);if(m.progress>=m.target){m.done=true;profile.starfish+=m.reward;notify("Mission complete · +"+m.reward+" shells");sound(720,.12);}});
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
    THREE=T;initMats();
    try{
      renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight,false);
      renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    }catch(e){throw new Error("WebGL could not start. Try reloading with hardware acceleration enabled.");}
    scene=new THREE.Scene();scene.background=new THREE.Color("#a7dce5");scene.fog=new THREE.FogExp2("#9bd2d9",.0023);
    camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,500);camera.position.set(0,5.7,9.4);camera.lookAt(0,.05,-35);
    scene.add(new THREE.HemisphereLight("#e8ffff","#38656a",2.0));
    const sun=new THREE.DirectionalLight("#fff2d4",2.5);sun.position.set(-25,40,15);scene.add(sun);
    const fill=new THREE.DirectionalLight("#72d8ec",.75);fill.position.set(25,12,-45);scene.add(fill);
    createSky();createWater();createBanks();createDecor();createBoard();resize();
  }
  function createSky(){
    const skyGeo=new THREE.SphereGeometry(360,24,16);
    const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
      vertexShader:"varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:"varying vec3 vPos; void main(){float h=normalize(vPos).y;vec3 low=vec3(.63,.84,.86);vec3 high=vec3(.29,.68,.82);float t=smoothstep(-.18,.82,h);vec3 col=mix(low,high,t);float glow=pow(max(0.0,1.0-abs(h-.32)*2.4),5.0);col+=vec3(.20,.18,.10)*glow;gl_FragColor=vec4(col,1.0);\\n#include <tonemapping_fragment>\\n#include <colorspace_fragment>}"});
    scene.add(new THREE.Mesh(skyGeo,skyMat));
    const sun=new THREE.Mesh(new THREE.SphereGeometry(5,20,16),new THREE.MeshBasicMaterial({color:"#fff4c9"}));sun.position.set(-46,58,-190);scene.add(sun);
  }
  function createWater(){
    const geometry=new THREE.PlaneGeometry(40,420,76,300);
    const uniforms={uTime:{value:0},uTint:{value:new THREE.Color("#16a8b4")}};waterUniforms=uniforms;
    const vertex="uniform float uTime;varying vec3 vWorld;varying vec2 vLocal;varying vec3 vNormal;void main(){vec3 p=position;float a=p.x*.48+uTime*1.2;float b=p.y*.17-uTime*.82;float c=(p.x-p.y)*.25+uTime*1.5;float wave=sin(a)*.32+sin(b)*.22+sin(c)*.12;p.z+=wave;float dx=cos(a)*.48*.32+cos(c)*.25*.12;float dy=cos(b)*.17*.22-cos(c)*.25*.12;vec3 n=normalize(vec3(-dx,-dy,1.0));vec4 world=modelMatrix*vec4(p,1.0);vWorld=world.xyz;vLocal=position.xy;vNormal=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*world;}";
    const fragment="uniform float uTime;uniform vec3 uTint;varying vec3 vWorld;varying vec2 vLocal;varying vec3 vNormal;void main(){vec3 n=normalize(vNormal);vec3 light=normalize(vec3(-.42,.82,.35));vec3 viewDir=normalize(cameraPosition-vWorld);float diffuse=max(0.0,dot(n,light));float fresnel=pow(1.0-max(0.0,dot(n,viewDir)),3.0);float swell=sin(vLocal.x*.25+uTime*1.2)*sin(vLocal.y*.12-uTime*.7);float glint=pow(max(0.0,sin(vLocal.x*.62+vLocal.y*.16+uTime*1.5)),18.0)*.24;float caustic=pow(max(0.0,sin(vLocal.x*.24+sin(vLocal.y*.09+uTime)*2.4)*sin(vLocal.y*.25-uTime*.6)),7.0)*.14;vec3 deep=vec3(.035,.38,.50);vec3 shallow=vec3(.20,.78,.78);vec3 col=mix(deep,shallow,.58+.20*swell);col=mix(col,uTint,.10);col*=.78+.22*diffuse;col+=vec3(.42,.91,.87)*(glint+caustic);float streak=abs(sin(vLocal.y*.075+sin(vLocal.x*.16+uTime*.8)*2.8+uTime*.28+vLocal.x*.035));float foam=smoothstep(.965,.995,streak)*.58;float fineFoam=pow(max(0.0,sin(vLocal.y*.22+sin(vLocal.x*.38)*1.8+uTime*1.1)),24.0)*.16;col=mix(col,vec3(.82,.98,.94),max(foam,fineFoam));col=mix(col,vec3(.62,.94,.92),fresnel*.24);gl_FragColor=vec4(col,1.0);}";
    const material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:vertex,fragmentShader:fragment});
    water=new THREE.Mesh(geometry,material);water.rotation.x=-Math.PI/2;water.position.set(0,-.13,-92);scene.add(water);
  }
  function mat(color,rough=.75,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});}
  let mats;function initMats(){mats={sand:mat("#c3b28a"),grass:mat("#518d66"),rock:mat("#777c73"),rockLight:mat("#a5a596"),wood:mat("#79583b"),leaf:mat("#278568"),leafLight:mat("#48a276"),foam:mat("#e2ffff")};}
  function createBanks(){
    const groundGeo=new THREE.PlaneGeometry(42,420);
    [-1,1].forEach(side=>{
      const bank=new THREE.Mesh(groundGeo,mat("#4c9369"));bank.rotation.x=-Math.PI/2;bank.position.set(side*40,-.22,-192);scene.add(bank);
      const sand=new THREE.Mesh(new THREE.BoxGeometry(3,.34,420),mats.sand);sand.position.set(side*20.9,-.22,-192);scene.add(sand);
      const edge=new THREE.Mesh(new THREE.BoxGeometry(.34,.16,420),mats.foam);edge.position.set(side*19.92,-.055,-192);scene.add(edge);
    });
  }
  function palmTree(){
    const group=new THREE.Group();
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.26,.43,8,7),mats.wood);
    trunk.position.y=3.5;trunk.rotation.z=.06;group.add(trunk);
    const crown=new THREE.Group();crown.position.y=7.2;group.add(crown);
    const leafGeo=new THREE.ConeGeometry(.35,5.5,5);
    const leaves=new THREE.InstancedMesh(leafGeo,mats.leaf,7);
    const dummy=new THREE.Object3D();
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      dummy.position.set(Math.cos(a)*1.65,-.9,Math.sin(a)*1.65);
      dummy.rotation.set(Math.sin(a)*.95,-a,-Math.cos(a)*.95);
      dummy.scale.set(1,1,.7);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate=true;crown.add(leaves);
    const coconuts=new THREE.Mesh(new THREE.DodecahedronGeometry(.48,0),mat("#654c36"));
    coconuts.position.set(.25,-.18,.25);crown.add(coconuts);return group;
  }
  function makeReedCluster(){
    const group=new THREE.Group(),dummy=new THREE.Object3D();
    const stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.025,.07,1,5),mats.leaf,7);
    const blades=new THREE.InstancedMesh(new THREE.ConeGeometry(.12,.75,4),mats.leafLight,7);
    for(let i=0;i<7;i++){
      const x=random(-1.1,1.1),z=random(-.8,.8),h=random(1.6,3.8);
      dummy.position.set(x,h/2,z);dummy.rotation.set(0,0,random(-.2,.2));dummy.scale.set(1,h,1);dummy.updateMatrix();stems.setMatrixAt(i,dummy.matrix);
      dummy.position.set(x+random(-.22,.22),h*.82,z);dummy.rotation.set(0,0,random(-.55,.55));dummy.scale.set(1,random(.8,1.2),1);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);
    }
    stems.instanceMatrix.needsUpdate=true;blades.instanceMatrix.needsUpdate=true;
    group.add(stems,blades);return group;
  }
  function makeHut(){
    const g=new THREE.Group();
    const wood=mat("#95633d"),darkWood=mat("#68462f"),thatch=mat("#bd975b"),windowMat=new THREE.MeshStandardMaterial({color:"#70c6c6",roughness:.3,metalness:.08});
    [-1,1].forEach(x=>[-1,1].forEach(z=>{
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,3.2,6),darkWood);leg.position.set(x*1.55,1.35,z*1.25);g.add(leg);
    }));
    const deck=new THREE.Mesh(new THREE.BoxGeometry(4.1,.28,3.5),wood);deck.position.y=3;g.add(deck);
    const hut=new THREE.Mesh(new THREE.BoxGeometry(3.65,2.2,3.0),wood);hut.position.y=4.15;g.add(hut);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(2.75,1.65,4),thatch);roof.rotation.y=Math.PI/4;roof.position.y=6.05;g.add(roof);
    [-.95,.95].forEach(x=>{const win=new THREE.Mesh(new THREE.BoxGeometry(.66,.72,.06),windowMat);win.position.set(x,4.35,-1.54);g.add(win);});
    const door=new THREE.Mesh(new THREE.BoxGeometry(.75,1.5,.08),darkWood);door.position.set(0,3.95,-1.56);g.add(door);
    const railing=new THREE.Mesh(new THREE.BoxGeometry(4.2,.12,.12),darkWood);railing.position.set(0,3.52,-1.82);g.add(railing);
    return g;
  }
  function makeRockCluster(){
    const g=new THREE.Group(),dummy=new THREE.Object3D();
    const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),mats.rock,5);
    const moss=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.8,0),mats.grass,3);
    for(let i=0;i<5;i++){
      dummy.position.set(random(-2.6,2.6),-.25,random(-2.6,2.6));
      dummy.rotation.set(random(-.4,.4),random(0,6),random(-.25,.25));
      const rx=random(1.4,3.4),ry=random(1.1,2.7),rz=random(1.6,3.8);
      dummy.scale.set(rx,ry,rz);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
      if(i<3){dummy.position.set(dummy.position.x,ry*.72,dummy.position.z);dummy.rotation.set(0,random(0,6),0);dummy.scale.set(1.5,.13,1.2);dummy.updateMatrix();moss.setMatrixAt(i,dummy.matrix);}
    }
    rocks.instanceMatrix.needsUpdate=true;moss.instanceMatrix.needsUpdate=true;g.add(rocks,moss);return g;
  }
  function addDecor(mesh,kind){
    scene.add(mesh);decor.push({mesh,kind});
  }
  function createDecor(){
    for(let i=0;i<10;i++){
      const z=-20-i*42;
      [-1,1].forEach(side=>{
        const palm=palmTree();palm.scale.setScalar(random(.86,1.24));
        palm.position.set(side*random(24,29),-.17,z+random(-3,4));palm.rotation.z=side*random(.025,.12);addDecor(palm,"palm");
        const rocks=makeRockCluster();rocks.position.set(side*random(20.5,24.5),0,z+random(-8,8));addDecor(rocks,"rocks");
        const reeds=makeReedCluster();reeds.position.set(side*random(18.7,20.5),-.12,z+random(-10,10));reeds.scale.setScalar(random(.75,1.2));addDecor(reeds,"reeds");
        if(i%3===1&&side===(i%2?1:-1)){
          const hut=makeHut();hut.position.set(side*random(31,35),-.15,z-random(3,8));hut.rotation.y=side*random(-.15,.15);addDecor(hut,"hut");
        }
      });
    }
  }
  function createBoard(){
    board=new THREE.Group();scene.add(board);
    const shape=new THREE.Shape();shape.moveTo(0,3.45);shape.bezierCurveTo(.48,2.9,.78,1.9,.82,.7);shape.bezierCurveTo(.82,-.8,.58,-2.65,.24,-3.05);shape.quadraticCurveTo(0,-3.38,-.24,-3.05);shape.bezierCurveTo(-.58,-2.65,-.82,-.8,-.82,.7);shape.bezierCurveTo(-.78,1.9,-.48,2.9,0,3.45);
    const bodyGeo=new THREE.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.07,bevelThickness:.06});
    boardColorMat=mat(rides[0].color,.33,.12);const body=new THREE.Mesh(bodyGeo,boardColorMat);body.name="boardBody";boardBody=body;body.rotation.x=-Math.PI/2;body.position.y=.13;board.add(body);
    const topShape=new THREE.Shape();topShape.moveTo(0,3.13);topShape.bezierCurveTo(.35,2.5,.63,1.55,.65,.6);topShape.bezierCurveTo(.65,-.7,.45,-2.45,.18,-2.85);topShape.quadraticCurveTo(0,-3.05,-.18,-2.85);topShape.bezierCurveTo(-.45,-2.45,-.65,-.7,-.65,.6);topShape.bezierCurveTo(-.63,1.55,-.35,2.5,0,3.13);
    boardTop=new THREE.Mesh(new THREE.ShapeGeometry(topShape,18),mat("#2f82cf",.26,.08));boardTop.rotation.x=-Math.PI/2;boardTop.position.y=.29;board.add(boardTop);
    const stripeMat=mat("#f5ffff",.3);[1.35,.25].forEach(along=>{const chevron=new THREE.Shape();chevron.moveTo(-.62,along-.18);chevron.lineTo(0,along+.28);chevron.lineTo(.62,along-.18);chevron.lineTo(.62,along+.02);chevron.lineTo(0,along+.48);chevron.lineTo(-.62,along+.02);chevron.closePath();const stripe=new THREE.Mesh(new THREE.ShapeGeometry(chevron,10),stripeMat);stripe.rotation.x=-Math.PI/2;stripe.position.y=.315;board.add(stripe);});
    const foamMat=new THREE.MeshBasicMaterial({color:"#a9ffff",transparent:true,opacity:.36});
    for(let i=0;i<2;i++){const trail=new THREE.Mesh(new THREE.TorusGeometry(1.05+i*.34,.035,5,32),foamMat);trail.rotation.x=Math.PI/2;trail.position.set(i===0?-.8:.8,.14,2.7+i*.22);board.add(trail);}
    board.position.set(-1.8,.52,1.2);
  }
  function updateBoardAppearance(){
    activeRide=rides.find(r=>r.id===profile.selected)||rides[0];
    if(boardColorMat)boardColorMat.color.set(activeRide.color);
    if(boardBody)boardBody.visible=activeRide.type==="SURFBOARD";
    if(boardTop){boardTop.visible=activeRide.type==="SURFBOARD";boardTop.material.color.set(activeRide.type==="JET SKI"?"#1f809a":"#347fc5");}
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
  function addWorld(mesh,kind,x,z,extra={}){
    mesh.position.x=x;mesh.position.z=z;scene.add(mesh);
    const item={mesh,kind,x,z,checked:false,...extra};worldObjects.push(item);return item;
  }
  function rockObstacle(ice=false){
    const g=new THREE.Group();const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),mat(ice?"#a9dbe3":"#777d78",.92));
    rock.scale.set(random(1.1,1.7),random(1.0,1.7),random(1.1,1.6));rock.rotation.set(random(-.3,.3),random(0,6),random(-.2,.2));g.add(rock);
    const cap=new THREE.Mesh(new THREE.DodecahedronGeometry(.62,0),mat(ice?"#e1faff":"#a0a38f",.9));cap.scale.set(1.3,.35,1.1);cap.position.y=.85;g.add(cap);
    return g;
  }
  function makeLog(){
    const g=new THREE.Group();const log=new THREE.Mesh(new THREE.CylinderGeometry(.42,.52,6,9),mat("#80583a",.86));log.rotation.z=Math.PI/2;log.rotation.x=.04;log.position.y=.25;g.add(log);
    [-2.6,2.6].forEach(x=>{const end=new THREE.Mesh(new THREE.CylinderGeometry(.44,.44,.08,9),mat("#c18b5f"));end.rotation.z=Math.PI/2;end.position.x=x;end.position.y=.25;g.add(end);});
    return g;
  }
  function makeBuoy(){
    const g=new THREE.Group();const base=new THREE.Mesh(new THREE.SphereGeometry(.72,12,9),mat("#e75e4c",.42));base.scale.y=.82;base.position.y=.5;g.add(base);
    const band=new THREE.Mesh(new THREE.TorusGeometry(.62,.10,7,16),mat("#fff0cf",.42));band.position.y=.66;band.rotation.x=Math.PI/2;g.add(band);
    const top=new THREE.Mesh(new THREE.ConeGeometry(.28,.55,8),mat("#f3c65e"));top.position.y=1.22;g.add(top);return g;
  }
  function makeBoat(){
    const g=new THREE.Group(),wood=mat("#a4774b"),dark=mat("#65442f"),cream=mat("#e9d4a1");
    const hull=new THREE.Mesh(new THREE.BoxGeometry(4.4,.55,2.4),wood);hull.position.y=.62;g.add(hull);
    const bow=new THREE.Mesh(new THREE.ConeGeometry(1.18,1.9,4),wood);bow.rotation.x=-Math.PI/2;bow.position.set(0,.62,-1.92);g.add(bow);
    const deck=new THREE.Mesh(new THREE.BoxGeometry(3.7,.14,1.8),cream);deck.position.set(0,.96,.05);g.add(deck);
    const seat=new THREE.Mesh(new THREE.BoxGeometry(1.15,.28,.55),dark);seat.position.set(0,1.15,.52);g.add(seat);
    [-1,1].forEach(side=>{const rail=new THREE.Mesh(new THREE.BoxGeometry(.13,.38,2.15),dark);rail.position.set(side*2.05,.85,.05);g.add(rail);});
    return g;
  }
  function makeBarrier(){
    const g=new THREE.Group();const wood=mat("#8b5939");
    const beam=new THREE.Mesh(new THREE.BoxGeometry(5.5,.36,.42),wood);beam.position.y=1.0;g.add(beam);
    [-2.3,2.3].forEach(x=>{const post=new THREE.Mesh(new THREE.BoxGeometry(.3,1.4,.32),wood);post.position.set(x,.43,0);g.add(post);});
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(5.2,.15,.44),mat("#f4eee0"));stripe.position.y=1.02;g.add(stripe);return g;
  }
  function makePalmHazard(){
    const g=palmTree();g.scale.set(.85,.82,.85);g.rotation.z=.2;return g;
  }
  function makeShark(){
    const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat("#647f8f",.4));body.scale.set(.72,.65,2.1);body.position.y=.35;g.add(body);
    const fin=new THREE.Mesh(new THREE.ConeGeometry(.75,1.15,4),mat("#465f6e"));fin.position.set(0,1.1,-.15);g.add(fin);
    const tail=new THREE.Mesh(new THREE.ConeGeometry(.58,1.0,4),mat("#607e8b"));tail.position.set(0,.35,1.8);tail.rotation.x=Math.PI;g.add(tail);
    const snout=new THREE.Mesh(new THREE.ConeGeometry(.45,.9,8),mat("#718b98"));snout.rotation.x=-Math.PI/2;snout.position.set(0,.22,-1.4);g.add(snout);
    return g;
  }
  function makeDolphin(){
    const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(1,12,9),mat("#729eac",.35,.1));body.scale.set(.65,.65,1.8);body.position.y=.55;g.add(body);
    const nose=new THREE.Mesh(new THREE.ConeGeometry(.34,.85,8),mat("#84b7c1"));nose.rotation.x=-Math.PI/2;nose.position.set(0,.42,-1.72);g.add(nose);
    const dorsal=new THREE.Mesh(new THREE.ConeGeometry(.42,.95,4),mat("#527c8c"));dorsal.position.set(0,1.05,.1);g.add(dorsal);
    const tail=new THREE.Mesh(new THREE.ConeGeometry(.5,.8,4),mat("#527c8c"));tail.position.set(0,.45,1.7);tail.rotation.x=Math.PI/2;g.add(tail);return g;
  }
  function makeTurtle(){
    const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(.9,12,8),mat("#5dba83",.66));body.scale.set(1.2,.37,1.05);body.position.y=.38;g.add(body);
    const shell=new THREE.Mesh(new THREE.SphereGeometry(.86,10,8),mat("#49785b",.82));shell.scale.set(1.05,.72,1);shell.position.y=.68;g.add(shell);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),mat("#7cce91"));head.position.set(0,.42,-1.0);g.add(head);
    for(const x of [-.7,.7])for(const z of [-.55,.6]){const leg=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),mat("#65bd83"));leg.position.set(x,.23,z);g.add(leg);}
    return g;
  }
  function makeBubble(){
    const g=new THREE.Group();const bubble=new THREE.Mesh(new THREE.SphereGeometry(.62,14,10),new THREE.MeshPhysicalMaterial({color:"#a6f7ff",roughness:.08,metalness:.12,transparent:true,opacity:.72,clearcoat:1,clearcoatRoughness:.05}));g.add(bubble);
    const shine=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),new THREE.MeshBasicMaterial({color:"#ffffff"}));shine.position.set(-.2,.25,-.3);g.add(shine);return g;
  }
  function makeStarfish(){
    const shape=new THREE.Shape();
    shape.moveTo(-.62,0);shape.quadraticCurveTo(-.60,.54,-.34,.75);
    shape.quadraticCurveTo(-.12,.93,0,.78);shape.quadraticCurveTo(.12,.93,.34,.75);
    shape.quadraticCurveTo(.60,.54,.62,0);shape.quadraticCurveTo(.38,-.14,0,-.12);
    shape.quadraticCurveTo(-.38,-.14,-.62,0);
    const g=new THREE.Group();
    const shellMat=mat("#f2c36a",.32,.12);
    const shell=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:2}),shellMat);
    shell.rotation.x=-Math.PI/2;shell.position.y=.56;g.add(shell);
    const ribMat=mat("#fff0b2",.38,.05);
    for(let i=-2;i<=2;i++){
      const x=i*.19;
      const points=[new THREE.Vector3(x*.55,.585,-.05),new THREE.Vector3(x*.85,.59,.20),new THREE.Vector3(x,.59,.58)];
      const rib=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:"#ffe4a0"}));
      g.add(rib);
    }
    const halo=new THREE.Mesh(new THREE.TorusGeometry(.88,.028,5,22),new THREE.MeshBasicMaterial({color:"#ffe4a1",transparent:true,opacity:.40}));
    halo.rotation.x=Math.PI/2;halo.position.y=.58;g.add(halo);return g;
  }
  function makePower(type){
    const colors={shield:"#73e7e1",magnet:"#d89be9",double:"#f5d16f",wrench:"#a9dcae",freeze:"#9bcfff"};
    const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.075,7,24),mat(colors[type],.3,.24));ring.rotation.x=Math.PI/2;ring.position.y=1.3;g.add(ring);
    const gem=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,0),new THREE.MeshStandardMaterial({color:colors[type],roughness:.2,metalness:.35,emissive:colors[type],emissiveIntensity:.18}));gem.position.y=1.3;g.add(gem);
    return g;
  }
  function makeWaterfall(){
    const g=new THREE.Group();const sheet=new THREE.Mesh(new THREE.BoxGeometry(7,5,.28),new THREE.MeshPhysicalMaterial({color:"#b8f9fa",roughness:.13,transparent:true,opacity:.86,metalness:.08}));sheet.position.y=2.5;g.add(sheet);
    for(let x=-2.5;x<=2.5;x+=1.25){const streak=new THREE.Mesh(new THREE.BoxGeometry(.12,4.6,.33),new THREE.MeshBasicMaterial({color:"#efffff",transparent:true,opacity:.65}));streak.position.set(x,2.5,.2);g.add(streak);}
    return g;
  }
  function makeGap(){
    const g=new THREE.Group();const hole=new THREE.Mesh(new THREE.CircleGeometry(2.8,22),new THREE.MeshBasicMaterial({color:"#073548"}));hole.rotation.x=-Math.PI/2;hole.position.y=.035;g.add(hole);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(2.65,.14,6,32),mat("#d0ffff",.42));rim.rotation.x=Math.PI/2;rim.position.y=.06;g.add(rim);return g;
  }
  function buildObstacle(type,x,z,extra={}){
    let mesh;
    if(type==="rock")mesh=rockObstacle(false);
    else if(type==="ice")mesh=rockObstacle(true);
    else if(type==="log")mesh=makeLog();
    else if(type==="buoy")mesh=makeBuoy();
    else if(type==="boat")mesh=makeBoat();
    else if(type==="barrier")mesh=makeBarrier();
    else if(type==="palm")mesh=makePalmHazard();
    else if(type==="shark")mesh=makeShark();
    else if(type==="dolphin")mesh=makeDolphin();
    else if(type==="turtle")mesh=makeTurtle();
    else if(type==="bubble")mesh=makeBubble();
    else if(type==="star")mesh=makeStarfish();
    else if(type==="power")mesh=makePower(extra.power||"shield");
    else if(type==="waterfall")mesh=makeWaterfall();
    else if(type==="gap")mesh=makeGap();
    else mesh=rockObstacle(false);
    const item=addWorld(mesh,type,x,z,extra);item.baseY=mesh.position.y;return item;
  }
  const lanes=[-8,0,8];
  function spawnWave(z){
    const shuffled=lanes.slice().sort(()=>Math.random()-.5);
    const blockCount=runMode==="hard"?(Math.random()<.77?2:1):(Math.random()<.48?2:1);
    const blocked=shuffled.slice(0,blockCount),safe=lanes.filter(l=>!blocked.includes(l));
    const hazards=["rock","log","buoy","barrier","palm","ice","waterfall","gap","shark"];
    blocked.forEach((x,i)=>buildObstacle(choose(hazards),x,z-i*2,{jumpable:true}));
    const starLane=choose(safe.length?safe:lanes);
    for(let i=0;i<3+Math.floor(Math.random()*3);i++)buildObstacle("star",starLane,z-15-i*7,{});
    if(Math.random()<(runMode==="hard"?.035:.10)){
      const p=choose(["shield","magnet","double","wrench","freeze"]);buildObstacle("power",choose(safe.length?safe:lanes),z-35,{power:p});
    }
    if(Math.random()<.11)buildObstacle("turtle",choose(lanes),z-48);
    if(Math.random()<.07)buildObstacle("bubble",choose(lanes),z-62);
    if(Math.random()<.08)buildObstacle("dolphin",choose(lanes),z-30,{sway:true,phase:Math.random()*6});
    if(Math.random()<.10)buildObstacle("boat",choose(lanes),z-58);
  }
  function spawnAhead(){
    while(spawnDistance<distance+180){spawnWave(distance-spawnDistance);spawnDistance+=random(runMode==="hard"?38:48,runMode==="hard"?56:70);}
  }
  function updateDamageUI(){
    const bars=$("#health i");bars[0].classList.toggle("broken",sideDamage.left);bars[1].classList.toggle("broken",sideDamage.right);
    if(!board)return;
    ["left","right"].forEach(side=>{const old=board.getObjectByName("damage-"+side);if(old)board.remove(old);if(!sideDamage[side])return;
      const x=side==="left"?-.57:.57;const pts=[new THREE.Vector3(x,.34,-.6),new THREE.Vector3(x+(side==="left"?.17:-.17),.34,-.05),new THREE.Vector3(x+(side==="left"?.03:-.03),.34,.28),new THREE.Vector3(x+(side==="left"?.20:-.20),.34,.75)];
      const crack=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:"#263d43"}));crack.name="damage-"+side;board.add(crack);
    });
  }
  function updatePowersUI(){
    const label={shield:"SHIELD",magnet:"MAGNET",double:"×2 SCORE",freeze:"SLOW WATER"};
    $("#activePowers").innerHTML=Object.entries(powers).filter(([k,v])=>v>0).map(([k,v])=>'<span class="power-pill">'+label[k]+' · '+Math.ceil(v)+'s</span>').join("");
  }
  function updateHUD(force=false){
    const now=performance.now();if(!force&&now-lastHUD<90)return;lastHUD=now;
    $("#distance").innerHTML=Math.floor(distance).toLocaleString()+'<span>m</span>';
    $("#score").textContent=Math.floor(score).toLocaleString();
    $("#shells").textContent=runStarfish.toLocaleString();
    updateDamageUI();updatePowersUI();
  }
  function makeSplash(x,z,color="#d8ffff"){
    if(particles.length>60)return;
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(.08,5,4),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.75}));
    mesh.position.set(x,.2,z);scene.add(mesh);particles.push({mesh,life:.6,vx:random(-2,2),vy:random(.8,3),vz:random(-2,2)});
  }
  function burstAt(item,color){
    for(let i=0;i<7;i++)makeSplash(item.mesh.position.x+random(-.7,.7),item.mesh.position.z+random(-.4,.4),color);
  }
  function collectStar(item){
    item.checked=true;scene.remove(item.mesh);runStarfish++;profile.starfish++;profile.stats.starfish++;score+=40*(powers.double>0?2:1);
    updateMission("shells",1);burstAt(item,"#ffe6a0");sound(730+Math.min(runStarfish%6,5)*55,.06);
    updateProfileUI();if(runStarfish%5===0)save();
  }
  function activatePower(type,item){
    if(type==="wrench"){
      if(sideDamage.left||sideDamage.right){sideDamage.left=false;sideDamage.right=false;notify("Wrench · board repaired");}
      else {powers.shield=15;notify("Wrench · spare shield");}
    }else{
      powers[type]=15;
      const labels={shield:"Shield activated",magnet:"Shell magnet",double:"Double score",freeze:"Water slowed"};
      notify(labels[type]+" · 15 seconds");
    }
    item.checked=true;burstAt(item,"#aefaf2");sound(600,.14);updateDamageUI();
  }
  function boostFrom(type,item){
    jumpDuration=1.5;jumpTime=jumpDuration;jumpHeight=.03;item.checked=true;
    if(type==="turtle"){profile.stats.turtles++;updateMission("turtles",1);}
    notify(type==="turtle"?"Turtle launch!":"Bubble boost!");sound(460,.2);burstAt(item,"#d9ffff");save();
  }
  function hitObstacle(item,dx){
    if(powers.shield>0){powers.shield=0;notify("Shield absorbed the impact");sound(180,.12);return;}
    if(Math.abs(dx)<1.08){endRun("direct");return;}
    const side=dx<0?"left":"right";
    if(sideDamage[side]){endRun("broken");return;}
    sideDamage[side]=true;updateDamageUI();notify(side==="left"?"Left rail damaged":"Right rail damaged");sound(120,.18);
  }
  function collide(){
    for(const item of worldObjects){
      if(item.checked)continue;
      const z=item.mesh.position.z;
      if(z< -2.2||z>2.8)continue;
      const dx=item.mesh.position.x-playerX;
      if(item.kind==="star"){
        if(Math.abs(dx)<2.15||(powers.magnet>0&&Math.abs(dx)<7)){collectStar(item);}
        continue;
      }
      if(item.kind==="power"){
        if(Math.abs(dx)<1.9)activatePower(item.power,item);
        continue;
      }
      if(item.kind==="boat"){
        if(Math.abs(dx)<2.8&&jumpHeight>.45){item.checked=true;profile.stats.boats++;score+=180;updateMission("boats",1);notify("Clean boat landing!");sound(760,.12);}
        else if(Math.abs(dx)<2.2){item.checked=true;hitObstacle(item,dx);if(state!=="play")return;}
        continue;
      }
      if(item.kind==="turtle"||item.kind==="bubble"){
        if(Math.abs(dx)<2.0)boostFrom(item.kind,item);
        continue;
      }
      if(jumpHeight>.95&&item.kind!=="waterfall")continue;
      if(Math.abs(dx)<2.2){
        item.checked=true;
        hitObstacle(item,dx);
        if(state!=="play")return;
      }
    }
  }
  function disposeWorldItem(item){
    scene.remove(item.mesh);
    item.mesh.traverse?.(node=>{if(node.geometry)node.geometry.dispose();if(node.material){if(Array.isArray(node.material))node.material.forEach(m=>m.dispose());else node.material.dispose();}});
  }
  function clearRunObjects(){
    worldObjects.forEach(disposeWorldItem);worldObjects=[];
    particles.forEach(p=>scene.remove(p.mesh));particles=[];
  }
  const biomes=[
    {name:"PALM COVE",fog:"#9bd2d9",water:"#16a8b4",ground:"#548d74"},
    {name:"EMERALD GORGE",fog:"#8fcbd2",water:"#168c9d",ground:"#477b67"},
    {name:"FALLEN CITY",fog:"#abcfd4",water:"#288c9b",ground:"#827e70"},
    {name:"FROZEN SEA",fog:"#c1dfe6",water:"#4c9db5",ground:"#a4b7b5"},
    {name:"WATERFALL PASS",fog:"#9dd6dc",water:"#23a7c0",ground:"#4d8b83"}
  ];
  let biomeIndex=-1;
  function changeBiome(index){
    biomeIndex=index%biomes.length;const b=biomes[biomeIndex];
    scene.fog.color.set(b.fog);scene.background.set(b.fog);
    if(waterUniforms&&waterUniforms.uTint)waterUniforms.uTint.value.set(b.water);
    notify(b.name);
  }
  function startRide(){
    clearRunObjects();
    distance=0;score=0;runStarfish=0;spawnDistance=165;playerX=0;playerVel=0;jumpTime=0;jumpDuration=1.05;jumpHeight=0;
    sideDamage={left:false,right:false};powers={shield:0,magnet:0,double:0,freeze:0};
    runMode=profile.mode;speed=runMode==="hard"?32:23;biomeIndex=-1;landscapeCount=0;
    checkMissions();state="play";ui.menu.hidden=true;ui.pause.hidden=true;ui.end.hidden=true;ui.hud.hidden=false;
    ui.touch.hidden=!matchMedia("(pointer:coarse)").matches;
    updateBoardAppearance();board.position.set(-1.8,.52,1.2);board.rotation.set(0,0,0);
    camera.position.set(playerX,5.7,9.4);camera.lookAt(playerX,.05,-35);
    changeBiome(0);spawnAhead();updateHUD(true);lastTime=performance.now();sound(340,.14);
  }
  function pauseRide(){
    if(state!=="play")return;state="paused";ui.pause.hidden=false;ui.touch.hidden=true;
    keys.left=keys.right=keys.jump=false;
  }
  function resumeRide(){
    if(state!=="paused")return;state="play";ui.pause.hidden=true;
    ui.touch.hidden=!matchMedia("(pointer:coarse)").matches;lastTime=performance.now();
  }
  function endRun(reason){
    if(state!=="play")return;state="ended";ui.hud.hidden=true;ui.touch.hidden=true;ui.pause.hidden=true;
    const finalDistance=Math.floor(distance),finalScore=Math.floor(score),best=finalDistance>profile.best;
    profile.best=Math.max(profile.best,finalDistance);
    profile.stats.runs++;profile.stats.longest=Math.max(profile.stats.longest,finalDistance);
    profile.runs.push({date:new Date().toISOString(),distance:finalDistance,score:finalScore,ride:activeRide.name,mode:runMode});
    profile.runs=profile.runs.slice(-100);checkAchievements();save();updateProfileUI();
    $("#endKicker").textContent=best?"NEW PERSONAL BEST":"RIDE COMPLETE";
    $("#endTitle").textContent=reason==="direct"?"WIPEOUT":reason==="broken"?"BOARD BROKE":"RUN OVER";
    $("#endMessage").textContent=reason==="direct"?"A head-on hit ended the ride. Find a clearer line next time.":reason==="broken"?"That rail was already damaged. The second hit finished the board.":"The water caught you. Take another run.";
    $("#endDistance").textContent=finalDistance.toLocaleString()+"m";
    $("#endScore").textContent=finalScore.toLocaleString();
    $("#endShells").textContent=runStarfish.toLocaleString();
    $("#newBest").hidden=!best;ui.end.hidden=false;sound(120,.22);
  }
  function requestJump(){
    if(state!=="play"||jumpTime>0)return;
    jumpDuration=1.05;jumpTime=jumpDuration;profile.stats.air+=0;updateMission("air",0);sound(490,.1);
  }
  function applyPower(type){
    if(type==="wrench"){
      if(sideDamage.left||sideDamage.right){sideDamage.left=false;sideDamage.right=false;notify("Wrench · board repaired");}
      else{powers.shield=15;notify("Wrench · spare shield");}
      updateDamageUI();
    }else{
      powers[type]=15;
      const names={shield:"Shield",magnet:"Starfish magnet",double:"Double score",freeze:"Slow current"};
      notify(names[type]+" · 15 seconds");
    }
    sound(620,.14);
  }
  function updateRun(dt){
    if(state!=="play")return;
    const steer=(keys.right?1:0)-(keys.left?1:0);
    const handle=.88+activeRide.turn*.10;
    playerVel+=(steer*handle*7.6-playerVel*3.35)*dt;
    playerX=THREE.MathUtils.clamp(playerX+playerVel*dt,-10.5,10.5);
    const freeze=powers.freeze>0?.73:1;
    const base=runMode==="hard"?32:23;
    speed=Math.min(runMode==="hard"?67:57,base+distance*.009)*freeze*(1+(activeRide.speed-3)*.028);
    const travel=speed*dt;distance+=travel;profile.stats.distance+=travel;score+=travel*10*(powers.double>0?2:1);updateMission("distance",travel);
    if(jumpTime>0){
      jumpTime=Math.max(0,jumpTime-dt);
      const t=1-jumpTime/jumpDuration;jumpHeight=Math.sin(Math.max(0,Math.min(1,t))*Math.PI);
      profile.stats.air+=travel;updateMission("air",travel);
    }else jumpHeight=0;
    Object.keys(powers).forEach(k=>{if(powers[k]>0)powers[k]=Math.max(0,powers[k]-dt);});
    waterUniforms.uTime.value+=dt;
    // The river environment flows past the stationary camera to create forward travel.
    decor.forEach(d=>{
      d.mesh.position.z+=travel;
      if(d.mesh.position.z>23)d.mesh.position.z-=420;
    });
    worldObjects.forEach(item=>{
      item.mesh.position.z+=travel;
      if(item.sway)item.mesh.position.x=item.x+Math.sin(clock*2+item.phase)*1.05;
      if(item.kind==="star"||item.kind==="power"||item.kind==="bubble")item.mesh.rotation.y+=dt*1.6;
      if(item.kind==="turtle"||item.kind==="dolphin")item.mesh.position.y=.12+Math.sin(clock*3+item.x)*.14;
    });
    particles.forEach(p=>{p.life-=dt;p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.mesh.position.z+=p.vz*dt;p.vy-=5*dt;p.mesh.scale.setScalar(Math.max(.01,p.life));p.mesh.material.opacity=Math.max(0,p.life);});
    for(let i=particles.length-1;i>=0;i--)if(particles[i].life<=0){scene.remove(particles[i].mesh);particles[i].mesh.geometry.dispose();particles[i].mesh.material.dispose();particles.splice(i,1);}
    collide();
    for(let i=worldObjects.length-1;i>=0;i--){const item=worldObjects[i];if(item.checked||item.mesh.position.z>18){disposeWorldItem(item);worldObjects.splice(i,1);}}
    spawnAhead();
    const biome=Math.floor(distance/950)%biomes.length;
    if(biome!==biomeIndex)changeBiome(biome);
    board.position.x=playerX-1.8;board.position.y=.52+jumpHeight*2.65+Math.sin(clock*7)*.045;
    board.rotation.z=THREE.MathUtils.lerp(board.rotation.z,-playerVel*.025,.12);
    board.rotation.x=THREE.MathUtils.lerp(board.rotation.x,-jumpHeight*.055,.09);
    camera.position.x=THREE.MathUtils.lerp(camera.position.x,playerX,.10);
    camera.position.y=5.2+jumpHeight*.12;
    camera.lookAt(camera.position.x,.05,-35);
    camera.rotation.z=-playerVel*.0018;
    if(distance-lastAutoSave>30){lastAutoSave=distance;save();}
    updateHUD();
  }
  function idleScene(dt){
    waterUniforms.uTime.value+=dt*.75;
    decor.forEach(d=>{d.mesh.position.z+=dt*1.8;if(d.mesh.position.z>24)d.mesh.position.z-=420;});
    board.position.y=.52+Math.sin(clock*1.1)*.06;
    board.rotation.z=Math.sin(clock*.65)*.018;
  }
  function animate(now){
    requestAnimationFrame(animate);
    const dt=Math.min(.04,Math.max(0,(now-lastTime)/1000||0));lastTime=now;clock+=dt;
    if(state==="play")updateRun(dt);else idleScene(dt);
    if(renderer&&scene&&camera)renderer.render(scene,camera);
  }

  function renderGarage(){
    const html=rides.map(r=>{
      const unlocked=profile.unlocked.includes(r.id),selected=profile.selected===r.id,afford=profile.starfish>=r.cost;
      const action=selected?"EQUIPPED":unlocked?"EQUIP":"UNLOCK · "+r.cost.toLocaleString()+" ✦";
      const bars=v=>'<span class="bars">'+[1,2,3,4,5].map(n=>'<i class="'+(n<=v?"on":"")+'"></i>').join("")+'</span>';
      return '<article class="ride-card '+(selected?"selected":"")+'"><div class="ride-art"><span style="--paint:'+r.color+'"></span></div><span class="ride-type">'+r.type+'</span><h3>'+esc(r.name)+'</h3><div class="ride-stats"><div><small>SPEED</small>'+bars(r.speed)+'</div><div><small>TURN</small>'+bars(r.turn)+'</div><div><small>GRIP</small>'+bars(r.grip)+'</div></div><button class="ride-action" data-ride="'+r.id+'" '+(!unlocked&&!afford?"disabled":"")+'>'+action+'</button></article>';
    }).join("");
    return '<p class="section-intro">Start with the Wooden Surfer. Collect starfish during runs to unlock the rest of the fleet.</p><div class="ride-grid">'+html+'</div>';
  }
  function renderMissions(){
    const mission=profile.missions.map(m=>'<article class="mission"><div><h3>'+esc(m.title)+'</h3><p>'+esc(m.detail)+' · '+Math.floor(m.progress)+' / '+m.target+'</p><div class="mission-progress"><i style="width:'+Math.min(100,m.progress/m.target*100)+'%"></i></div></div><span class="reward">'+(m.done?"DONE":"+"+m.reward+" ✦")+'</span></article>').join("");
    const badges=achievements.map(a=>{const unlocked=profile.achievements.includes(a[0]);return '<article class="achievement '+(unlocked?"":"locked")+'"><span>'+(unlocked?"✦":"◇")+'</span><div><h3>'+esc(a[1])+'</h3><p>'+esc(a[2])+'</p></div><span class="achievement-status">'+(unlocked?"UNLOCKED":"+"+a[3]+" ✦")+'</span></article>';}).join("");
    return '<p class="section-intro">Daily challenges refresh each day. Finish them to earn more starfish. Achievements reward longer-term milestones.</p><div class="mission-list">'+mission+'</div><h3 class="subhead">ACHIEVEMENTS</h3><div class="achievement-list">'+badges+'</div>';
  }
  function startWeek(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);x.setHours(0,0,0,0);return x;}
  function renderLeaderboard(){
    const modes=[["day","TODAY"],["week","WEEK"],["month","MONTH"],["all","ALL TIME"]];
    const tabs=modes.map(([id,name])=>'<button class="'+(selectedRecord===id?"active":"")+'" data-period="'+id+'">'+name+'</button>').join("");
    const now=new Date();let since=0;if(selectedRecord==="day")since=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();if(selectedRecord==="week")since=startWeek(now).getTime();if(selectedRecord==="month")since=new Date(now.getFullYear(),now.getMonth(),1).getTime();
    const entries=profile.runs.filter(r=>new Date(r.date).getTime()>=since).sort((a,b)=>b.score-a.score).slice(0,10);
    const rows=entries.map((r,i)=>'<tr><td>'+String(i+1).padStart(2,"0")+'</td><td>'+new Date(r.date).toLocaleDateString(undefined,{month:"short",day:"numeric"})+'</td><td>'+r.ride+'</td><td>'+r.distance.toLocaleString()+'m</td><td>'+r.score.toLocaleString()+'</td></tr>').join("");
    return '<p class="section-intro">Local records saved on this browser. Online global rankings need an account service, which this prototype does not connect to.</p><div class="tabs">'+tabs+'</div>'+(entries.length?'<table class="records"><thead><tr><th>#</th><th>DATE</th><th>RIDE</th><th>DISTANCE</th><th>SCORE</th></tr></thead><tbody>'+rows+'</tbody></table>':'<div class="empty">No runs recorded in this period yet.<br>Get out on the water and set a score.</div>');
  }
  function renderSettings(){
    return '<div class="settings"><div class="setting"><div><strong>Sound effects</strong><small>Pickup and collision sounds generated in the browser</small></div><button data-setting="sound">'+(profile.sound?"ON":"OFF")+'</button></div><div class="setting"><div><strong>Export save</strong><small>Download a backup of your rides, shells and records</small></div><button data-setting="export">EXPORT</button></div><div class="setting"><div><strong>Import save</strong><small>Restore a Wave Rider 2 backup from this browser</small></div><button data-setting="import">IMPORT</button></div><div class="setting"><div><strong>Reset progress</strong><small>Clear local game progress. This cannot be undone.</small></div><button class="danger" data-setting="reset">RESET</button></div></div><p class="small-note">This playtest stores progress locally on this device. It does not connect to your original Wave Rider player ID or sync between devices.</p>';
  }
  const pageMeta={garage:["YOUR FLEET","GARAGE"],missions:["TODAY ON THE WATER","MISSIONS"],leaderboard:["YOUR BEST RUNS","LEADERBOARD"],settings:["GAME OPTIONS","SETTINGS"]};
  function showPage(which){
    page=which;ui.home.hidden=which!=="home";ui.inside.hidden=which==="home";
    if(which==="home"){ui.menu.hidden=false;return;}
    checkMissions();$("#pageKicker").textContent=pageMeta[which][0];$("#pageTitle").textContent=pageMeta[which][1];
    const markup=which==="garage"?renderGarage():which==="missions"?renderMissions():which==="leaderboard"?renderLeaderboard():renderSettings();
    ui.pageContent.innerHTML=markup;updateProfileUI();
  }
  function exportSave(){
    const blob=new Blob([JSON.stringify({version:2,profile},null,2)],{type:"application/json"});
    const link=document.createElement("a"),url=URL.createObjectURL(blob);link.href=url;link.download="wave-rider-2-save.json";link.click();URL.revokeObjectURL(url);notify("Save exported");
  }
  function importSave(){
    const input=document.createElement("input");input.type="file";input.accept=".json,application/json";
    input.addEventListener("change",()=>{const file=input.files&&input.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const raw=JSON.parse(String(reader.result));const p=raw.profile||raw;if(!Array.isArray(p.unlocked)||typeof p.starfish!=="number")throw new Error("bad save");localStorage.setItem(SAVE_KEY,JSON.stringify(p));profile=loadSave();checkMissions();updateProfileUI();updateBoardAppearance();showPage("garage");notify("Save restored");}catch(e){notify("That save file could not be read");}};reader.readAsText(file);});input.click();
  }
  function resetSave(){
    if(!confirm("Reset Wave Rider 2 progress on this browser? This cannot be undone."))return;
    localStorage.removeItem(SAVE_KEY);profile=structuredClone(defaults);checkMissions();updateProfileUI();updateBoardAppearance();showPage("home");notify("Progress reset");
  }
  // Menu and navigation
  $("#start").addEventListener("click",()=>{
    try{audioCtx=audioCtx||(window.AudioContext?new AudioContext():null);}catch(e){}
    startRide();
  });
  $$("[data-page]").forEach(button=>button.addEventListener("click",()=>showPage(button.dataset.page)));
  $("#back").addEventListener("click",()=>showPage("home"));
  $$("[data-mode]").forEach(button=>button.addEventListener("click",()=>{
    profile.mode=button.dataset.mode;$$("[data-mode]").forEach(b=>b.classList.toggle("active",b===button));save();
  }));
  $("#soundToggle").addEventListener("click",()=>{
    profile.sound=!profile.sound;updateProfileUI();save();
    if(profile.sound){try{audioCtx=audioCtx||(window.AudioContext?new AudioContext():null);}catch(e){}sound(620,.08);}
  });
  $("#pause").addEventListener("click",pauseRide);
  $("#resume").addEventListener("click",resumeRide);
  $("#restart").addEventListener("click",startRide);
  $("#quit").addEventListener("click",()=>{state="menu";ui.pause.hidden=true;ui.hud.hidden=true;ui.menu.hidden=false;showPage("home");});
  $("#again").addEventListener("click",startRide);
  $("#endMenu").addEventListener("click",()=>{state="menu";ui.end.hidden=true;ui.menu.hidden=false;showPage("home");});
  $("#endGarage").addEventListener("click",()=>{state="menu";ui.end.hidden=true;ui.menu.hidden=false;showPage("garage");});
  ui.pageContent.addEventListener("click",event=>{
    const rideButton=event.target.closest("[data-ride]");
    if(rideButton){
      const ride=rides.find(r=>r.id===rideButton.dataset.ride);if(!ride)return;
      if(profile.unlocked.includes(ride.id)){profile.selected=ride.id;notify(ride.name+" equipped");}
      else if(profile.starfish>=ride.cost){profile.starfish-=ride.cost;profile.unlocked.push(ride.id);profile.selected=ride.id;notify(ride.name+" unlocked");checkAchievements();}
      save();updateProfileUI();updateBoardAppearance();showPage("garage");sound(520,.09);return;
    }
    const period=event.target.closest("[data-period]");
    if(period){selectedRecord=period.dataset.period;showPage("leaderboard");return;}
    const setting=event.target.closest("[data-setting]");
    if(setting){
      if(setting.dataset.setting==="sound"){profile.sound=!profile.sound;save();showPage("settings");updateProfileUI();}
      if(setting.dataset.setting==="export")exportSave();
      if(setting.dataset.setting==="import")importSave();
      if(setting.dataset.setting==="reset")resetSave();
    }
  });
  window.addEventListener("keydown",event=>{
    const target=event.target;
    if(target&&(/INPUT|TEXTAREA|SELECT/.test(target.tagName)||target.isContentEditable))return;
    const key=event.key.toLowerCase();
    if(["arrowleft","arrowright","arrowup"," "].includes(key))event.preventDefault();
    if(key==="escape"){
      if(state==="play")pauseRide();
      else if(state==="paused")resumeRide();
      else if(page!=="home")showPage("home");
      return;
    }
    if(state!=="play")return;
    if(key==="a"||key==="arrowleft")keys.left=true;
    if(key==="d"||key==="arrowright")keys.right=true;
    if(key==="w"||key==="arrowup"||key===" "){if(!keys.jump){keys.jump=true;requestJump();}}
  });
  window.addEventListener("keyup",event=>{
    const key=event.key.toLowerCase();
    if(key==="a"||key==="arrowleft")keys.left=false;
    if(key==="d"||key==="arrowright")keys.right=false;
    if(key==="w"||key==="arrowup"||key===" ")keys.jump=false;
  });
  window.addEventListener("blur",()=>{keys.left=keys.right=keys.jump=false;if(state==="play")pauseRide();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="play")pauseRide();});
  $$("[data-touch]").forEach(button=>{
    const key=button.dataset.touch;
    const down=e=>{e.preventDefault();if(key==="left")keys.left=true;if(key==="right")keys.right=true;if(key==="jump"&&!keys.jump){keys.jump=true;requestJump();}};
    const up=e=>{e.preventDefault();if(key==="left")keys.left=false;if(key==="right")keys.right=false;if(key==="jump")keys.jump=false;};
    button.addEventListener("pointerdown",down);button.addEventListener("pointerup",up);button.addEventListener("pointercancel",up);button.addEventListener("pointerleave",up);
  });
  window.addEventListener("resize",resize);

  // Keep the course running behind the menu, but pause it when a run is inactive.
  function boot(){
    checkMissions();updateProfileUI();
    $$("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===profile.mode));
    requestAnimationFrame(animate);
  }
  try{
    const T=await import(THREE_CDN);
    buildThree(T);
    updateBoardAppearance();
    boot();
  }catch(error){
    console.error(error);
    ui.home.innerHTML='<div class="eyebrow">3D ENGINE UNAVAILABLE</div><h1>WAVE<br><em>RIDER</em><b>2</b></h1><p class="intro">The 3D engine could not start. Check your connection and reload this page.</p><button class="start" onclick="location.reload()">RELOAD</button>';
    ui.home.hidden=false;
    notify("Could not start the 3D scene");
  }
})();