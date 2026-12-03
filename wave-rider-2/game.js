import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const SAVE_KEY = "wave-rider-2-profile-v2";
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const rand = (a,b) => a + Math.random()*(b-a);
  const choice = list => list[Math.floor(Math.random()*list.length)];
  const nowDay = () => {const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};

  const rides = [
    {id:"wooden",name:"Wooden Surfer",type:"SURFBOARD",cost:0,color:0x2f87d4,speed:2,handling:3,durability:3,description:"The simple board that started it all."},
    {id:"sun",name:"Sun Surfer",type:"SURFBOARD",cost:250,color:0xf4c34e,speed:3,handling:3,durability:3,description:"A bright board for clear-water days."},
    {id:"fireclub",name:"Fireclub Surfer",type:"SURFBOARD",cost:250,color:0xec704b,speed:4,handling:2,durability:2,description:"Quick off the line, a little less forgiving."},
    {id:"shark",name:"Shark Surfer",type:"SURFBOARD",cost:500,color:0x378ec5,speed:3,handling:4,durability:3,description:"A sharp shape with confident turning."},
    {id:"dolphin",name:"Dolphin Jetski",type:"JET SKI",cost:1000,color:0x42b9c7,speed:4,handling:3,durability:4,description:"A lively little jet ski."},
    {id:"standard",name:"Standard Jetski",type:"JET SKI",cost:1000,color:0xe5e7e1,speed:3,handling:4,durability:4,description:"A steady machine for long runs."},
    {id:"wave",name:"Wave Rider Surfer",type:"SURFBOARD",cost:1500,color:0x32b3db,speed:4,handling:4,durability:3,description:"A balanced ride made for open water."},
    {id:"route66",name:"Route 66 Surfer",type:"SURFBOARD",cost:1500,color:0xe6a34e,speed:3,handling:5,durability:4,description:"Wide, stable and easy to guide."},
    {id:"splash",name:"Splash Master Rider",type:"JET SKI",cost:1500,color:0x41c8b2,speed:5,handling:3,durability:3,description:"Built to carry speed through the bends."},
    {id:"scifi",name:"Scifi Surfer",type:"SURFBOARD",cost:2500,color:0x8b8fea,speed:5,handling:4,durability:3,description:"A bright, futuristic board."},
    {id:"fantasy",name:"Fantasy Surfer",type:"SURFBOARD",cost:2500,color:0xb68bd9,speed:4,handling:4,durability:5,description:"A graceful board with a calm ride."},
    {id:"hotrod",name:"Hotrod Surfer",type:"SURFBOARD",cost:2500,color:0xd95141,speed:5,handling:3,durability:4,description:"A bold board with a fast top end."},
    {id:"poseidon",name:"Poseidon Surfer",type:"SURFBOARD",cost:2500,color:0x246fbd,speed:4,handling:5,durability:4,description:"Designed for precision through rough water."},
    {id:"ray",name:"Ray Surfer",type:"SURFBOARD",cost:2500,color:0xd2c58d,speed:4,handling:4,durability:5,description:"Quietly reliable, with room to maneuver."}
  ];
  const achievements = [
    {id:"first-run",name:"First Wave",detail:"Complete your first run",reward:40,test:p=>p.stats.runs>=1},
    {id:"long-run",name:"Long Ride",detail:"Travel 1,000 metres in one run",reward:90,test:p=>p.stats.best>=1000},
    {id:"shells",name:"Shell Collector",detail:"Collect 100 shells in total",reward:100,test:p=>p.stats.shells>=100},
    {id:"air",name:"Catch Air",detail:"Spend 30 seconds in the air",reward:100,test:p=>p.stats.air>=30},
    {id:"fleet",name:"Build a Fleet",detail:"Unlock five rides",reward:150,test:p=>p.unlocked.length>=5},
    {id:"distance",name:"River Runner",detail:"Travel 10,000 metres in total",reward:200,test:p=>p.stats.totalDistance>=10000},
    {id:"turtle",name:"Turtle Time",detail:"Use five turtle boosts",reward:100,test:p=>p.stats.turtles>=5},
    {id:"missions",name:"Daily Regular",detail:"Complete ten daily missions",reward:200,test:p=>p.stats.missions>=10}
  ];
  const emptyStats = () => ({runs:0,best:0,totalDistance:0,shells:0,air:0,turtles:0,missions:0});
  const defaultProfile = () => ({shells:0,best:0,unlocked:["wooden"],selected:"wooden",mode:"normal",sound:true,quality:"high",achievements:[],runs:[],stats:emptyStats(),missionDay:"",missions:[]});
  function loadProfile(){
    try{
      const raw=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");
      if(!raw||typeof raw!=="object")return defaultProfile();
      const p={...defaultProfile(),...raw};
      p.stats={...emptyStats(),...(raw.stats||{})};
      p.unlocked=Array.isArray(raw.unlocked)?raw.unlocked.filter(id=>rides.some(r=>r.id===id)):["wooden"];
      if(!p.unlocked.includes("wooden"))p.unlocked.unshift("wooden");
      p.selected=p.unlocked.includes(raw.selected)?raw.selected:"wooden";
      p.achievements=Array.isArray(raw.achievements)?raw.achievements:[];
      p.runs=Array.isArray(raw.runs)?raw.runs.slice(-100):[];
      p.mode=raw.mode==="hard"?"hard":"normal";
      p.sound=raw.sound!==false;p.quality=raw.quality==="low"?"low":"high";
      return p;
    }catch(e){return defaultProfile();}
  }
  let profile=loadProfile();
  function saveProfile(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(profile));}catch(e){toast("Could not save in this browser.");}}
  function currentRide(){return rides.find(r=>r.id===profile.selected)||rides[0];}

  const canvas=$("#world");
  const loadScreen=$("#loadScreen");
  const homeScreen=$("#homeScreen");
  const subScreen=$("#subScreen");
  const pauseScreen=$("#pauseScreen");
  const endScreen=$("#endScreen");
  const gameHud=$("#gameHud");
  const touchPad=$("#touchPad");
  const subContent=$("#subContent");
  const toastNode=$("#toast");

  let toastTimer=0;
  function toast(message){toastNode.textContent=message;toastNode.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastNode.classList.remove("show"),2100);}
  let audioContext=null;
  function tone(freq=460,duration=.08,type="sine"){
    if(!profile.sound)return;
    try{
      audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();
      if(audioContext.state==="suspended")audioContext.resume();
      const o=audioContext.createOscillator(),g=audioContext.createGain();
      o.type=type;o.frequency.setValueAtTime(freq,audioContext.currentTime);
      g.gain.setValueAtTime(.0001,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.06,audioContext.currentTime+.012);g.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+duration);
      o.connect(g);g.connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+duration+.02);
    }catch(e){}
  }

  let renderer,scene,camera,water,boardGroup,boardMesh,boardRideId="";
  let waterMaterial;
  let scenery=[];
  let hazards=[];
  let worldReady=false;
  let lastTime=0;
  const input={left:false,right:false,jump:false};
  const game={state:"menu",distance:0,score:0,shells:0,speed:0,playerX:0,velocityX:0,jumpTime:0,jumpDuration:0,jumpHeight:0,damage:{left:false,right:false},powers:{shield:0,magnet:0,double:0,freeze:0},spawnDistance:0,lastHud:0,runMode:"normal",active:false};
  const BOARD_Z=5.2;
  const LANE_SPACING=5.2;

  function init3D(){
    try{
      renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power"});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.45));
      renderer.setSize(window.innerWidth,window.innerHeight,false);
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.12;
      scene=new THREE.Scene();
      scene.background=new THREE.Color(0x92dce0);
      scene.fog=new THREE.Fog(0x86cbd2,75,190);
      camera=new THREE.PerspectiveCamera(69,window.innerWidth/window.innerHeight,.1,260);
      camera.position.set(0,2.9,12);
      camera.lookAt(0,-4.2,-35);
      scene.add(new THREE.HemisphereLight(0xc9f7ff,0x536c51,2.15));
      const sun=new THREE.DirectionalLight(0xfff4d8,2.25);sun.position.set(-24,35,18);scene.add(sun);
      const fill=new THREE.DirectionalLight(0x68d8e8,.65);fill.position.set(22,10,-45);scene.add(fill);
      scene.add(camera);
      createSky();createWater();createBanks();createScenery();createBoard();
      window.addEventListener("resize",resizeRenderer);
      resizeRenderer();worldReady=true;
      loadScreen.classList.add("done");setTimeout(()=>loadScreen.remove(),450);
      updateMenuStats();requestAnimationFrame(frame);
    }catch(error){
      console.error(error);
      loadScreen.innerHTML='<div class="load-logo">3D GRAPHICS UNAVAILABLE</div><small>Try enabling WebGL or refreshing the page.</small>';
    }
  }
  function createSky(){
    const skyGeo=new THREE.SphereGeometry(220,20,12);
    const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
      vertexShader:"varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:"varying vec3 vP; void main(){float h=normalize(vP).y;vec3 low=vec3(.53,.80,.82);vec3 high=vec3(.28,.66,.77);vec3 c=mix(low,high,smoothstep(-.12,.72,h));gl_FragColor=vec4(c,1.0);}"
    });
    scene.add(new THREE.Mesh(skyGeo,skyMat));
    const sunMesh=new THREE.Mesh(new THREE.SphereGeometry(3.6,18,12),new THREE.MeshBasicMaterial({color:0xfff4c6}));
    sunMesh.position.set(-43,52,-160);scene.add(sunMesh);
  }
  function createWater(){
    const geo=new THREE.PlaneGeometry(38,280,76,360);
    waterMaterial=new THREE.ShaderMaterial({
      uniforms:{uTime:{value:0},uLow:{value:new THREE.Color(0x117b8c)},uHigh:{value:new THREE.Color(0x72d8d2)}},
      vertexShader:"uniform float uTime; varying vec2 vUv; varying float vWave; void main(){vec3 p=position;float w=sin(p.x*.48+uTime*1.05)*.13+sin(p.y*.19-uTime*1.28)*.095+sin((p.x+p.y)*.31+uTime*.78)*.045;p.z+=w;vWave=w;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}",
      fragmentShader:"uniform float uTime;uniform vec3 uLow;uniform vec3 uHigh;varying vec2 vUv;varying float vWave;void main(){float d=smoothstep(.05,.92,vUv.y);vec3 base=mix(uLow,uHigh,d*.78+.12);float ripple=sin(vUv.y*480.0+sin(vUv.x*47.0)*2.3+uTime*2.8)*.5+.5;float glint=smoothstep(.82,.99,ripple)*.20;float fine=sin(vUv.x*320.0+vUv.y*150.0-uTime*3.8)*.035;float broad=sin(vUv.y*54.0+sin(vUv.x*23.0)*2.0+uTime*1.8)*.035;vec3 color=base+vec3(glint+fine+broad)+vec3(max(vWave,0.0)*.11);gl_FragColor=vec4(color,1.0);}"
    });
    water=new THREE.Mesh(geo,waterMaterial);water.rotation.x=-Math.PI/2;water.position.set(0,-.12,-105);scene.add(water);
    for(const side of [-1,1]){
      const points=[];for(let i=0;i<=50;i++)points.push(new THREE.Vector3(side*14.1,.02,-245+i*5.1));
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xd4ffff,transparent:true,opacity:.54})));
      const bank=new THREE.Mesh(new THREE.BoxGeometry(10,3,280),new THREE.MeshStandardMaterial({color:0x547c62,roughness:1,flatShading:true}));
      bank.position.set(side*19,-1.45,-105);scene.add(bank);
    }
  }
  function createBanks(){
    const sand=new THREE.MeshStandardMaterial({color:0xc4b17a,roughness:1,flatShading:true});
    const grass=new THREE.MeshStandardMaterial({color:0x44865d,roughness:1,flatShading:true});
    const rockMat=new THREE.MeshStandardMaterial({color:0x777a6c,roughness:1,flatShading:true});
    for(const side of [-1,1]){
      const shore=new THREE.Mesh(new THREE.BoxGeometry(7,.5,280),sand);shore.position.set(side*15.9,-.28,-105);scene.add(shore);
      const top=new THREE.Mesh(new THREE.BoxGeometry(13,2.5,280),grass);top.position.set(side*23,-.7,-105);scene.add(top);
      for(let i=0;i<13;i++){
        const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1.0,2.8),0),rockMat);
        rock.scale.set(rand(.8,1.5),rand(.65,1.2),rand(.8,1.7));rock.position.set(side*rand(15,25),rand(.1,1.1),-rand(0,255));rock.rotation.set(rand(0,1),rand(0,6),rand(0,1));scene.add(rock);
      }
    }
    for(let i=0;i<12;i++){
      const side=i%2?1:-1;
      const hill=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(7,13),1),new THREE.MeshStandardMaterial({color:choice([0x66796f,0x52745f,0x8b8a70]),roughness:1,flatShading:true}));
      hill.scale.set(rand(.8,1.6),rand(.7,1.2),rand(.6,1.2));hill.position.set(side*rand(25,52),rand(2,9),-rand(90,185));scene.add(hill);
    }
  }
  function makePalm(){
    const g=new THREE.Group();
    const trunkMat=new THREE.MeshStandardMaterial({color:0x986d40,roughness:1,flatShading:true});
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.42,7.2,7,4),trunkMat);trunk.position.y=3.5;trunk.rotation.z=rand(-.09,.09);g.add(trunk);
    const leafMats=[0x27794d,0x348b52,0x4a9a59].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true,side:THREE.DoubleSide}));
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      const leaf=new THREE.Mesh(new THREE.ConeGeometry(.43,4.7,5,1),leafMats[i%leafMats.length]);
      leaf.position.set(Math.cos(angle)*1.45,7.1+Math.sin(i*1.2)*.22,Math.sin(angle)*1.45);
      leaf.rotation.z=-Math.cos(angle)*.75;leaf.rotation.x=Math.sin(angle)*.75;leaf.rotation.y=-angle;g.add(leaf);
    }
    const coconuts=new THREE.Mesh(new THREE.DodecahedronGeometry(.42,0),new THREE.MeshStandardMaterial({color:0x76512e,flatShading:true}));coconuts.position.set(0,6.9,0);g.add(coconuts);
    return g;
  }
  function makeHut(){
    const g=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:0x9a673c,roughness:1,flatShading:true});
    const wall=new THREE.Mesh(new THREE.BoxGeometry(5.5,2.7,4),wood);wall.position.y=2.3;g.add(wall);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(4.5,2.3,4),new THREE.MeshStandardMaterial({color:0xb77a43,roughness:1,flatShading:true}));roof.position.y=4.65;roof.rotation.y=Math.PI/4;g.add(roof);
    const door=new THREE.Mesh(new THREE.BoxGeometry(.9,1.65,.09),new THREE.MeshStandardMaterial({color:0x4d3427}));door.position.set(0,1.75,2.05);g.add(door);
    for(const x of [-2.1,2.1]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,3.4,5),wood);post.position.set(x,.1,1.4);g.add(post);}
    return g;
  }
  function createScenery(){
    const foliageMat=new THREE.MeshStandardMaterial({color:0x348a55,flatShading:true});
    for(let i=0;i<18;i++){
      const z=-rand(12,255);
      for(const side of [-1,1]){
        const group=new THREE.Group(),palm=makePalm();palm.position.set(rand(-1.8,1.8),0,rand(-2,2));palm.scale.setScalar(rand(.65,1.15));group.add(palm);
        for(let r=0;r<3;r++){const bush=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(.6,1.25),0),foliageMat);bush.position.set(rand(-2.4,2.4),rand(.3,1.0),rand(-2,2));bush.scale.y=.75;group.add(bush);}
        group.position.set(side*rand(16.7,21.5),-.1,z);scene.add(group);scenery.push({group});
        if(i%5===0){const hut=makeHut();hut.scale.setScalar(rand(.65,.9));hut.position.set(side*rand(20,24),-.25,z-rand(6,10));scene.add(hut);scenery.push({group:hut});}
      }
    }
  }
  function createSurfShape(){
    const shape=new THREE.Shape();
    shape.moveTo(0,2.18);shape.quadraticCurveTo(.42,1.7,.58,.7);shape.quadraticCurveTo(.62,-.6,.47,-1.75);shape.quadraticCurveTo(.32,-2.25,0,-2.42);shape.quadraticCurveTo(-.32,-2.25,-.47,-1.75);shape.quadraticCurveTo(-.62,-.6,-.58,.7);shape.quadraticCurveTo(-.42,1.7,0,2.18);
    return shape;
  }
  function createBoard(){
    boardGroup=new THREE.Group();camera.add(boardGroup);
    const geo=new THREE.ExtrudeGeometry(createSurfShape(),{depth:.12,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.055,bevelThickness:.05,curveSegments:5});geo.rotateX(-Math.PI/2);
    boardMesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:currentRide().color,roughness:.4,metalness:.04,flatShading:true}));boardGroup.add(boardMesh);
    const stripeShape=new THREE.Shape();stripeShape.moveTo(0,1.55);stripeShape.quadraticCurveTo(.17,1.2,.19,.4);stripeShape.lineTo(.13,-1.55);stripeShape.quadraticCurveTo(0,-1.87,-.13,-1.55);stripeShape.lineTo(-.19,.4);stripeShape.quadraticCurveTo(-.17,1.2,0,1.55);
    const stripeGeo=new THREE.ShapeGeometry(stripeShape);stripeGeo.rotateX(-Math.PI/2);
    const stripe=new THREE.Mesh(stripeGeo,new THREE.MeshBasicMaterial({color:0xe8ffff,side:THREE.DoubleSide}));stripe.position.y=.14;boardGroup.add(stripe);
    const deckLine=new THREE.Mesh(new THREE.BoxGeometry(.17,.018,2.4),new THREE.MeshBasicMaterial({color:0x163c65}));deckLine.position.set(0,.16,0);boardGroup.add(deckLine);
    boardGroup.position.set(-.7,-1.75,-3.15);
    setRideModel(profile.selected);
    addDamageMarkers();
  }

  function addDamageMarkers(){
    if(!boardGroup||boardGroup.getObjectByName("damage-markers"))return;
    const group=new THREE.Group();group.name="damage-markers";
    const ink=new THREE.MeshBasicMaterial({color:0x253b43});
    for(const side of [-1,1]){
      const crack=new THREE.Mesh(new THREE.BoxGeometry(.035,.026,.66),ink);
      crack.position.set(side*.34,.17,side*.18);crack.rotation.y=side*.34;group.add(crack);
    }
    boardGroup.add(group);group.visible=false;
  }
  function setRideModel(id){
    const ride=rides.find(r=>r.id===id)||rides[0];if(!boardGroup)return;
    boardMesh.material.color.setHex(ride.color);
    if(boardRideId===ride.id)return;boardRideId=ride.id;
    const old=boardGroup.getObjectByName("jet-details");if(old)boardGroup.remove(old);
    if(ride.type==="JET SKI"){
      const details=new THREE.Group();details.name="jet-details";
      const seat=new THREE.Mesh(new THREE.BoxGeometry(.46,.22,.78),new THREE.MeshStandardMaterial({color:0x253c42,roughness:.8}));seat.position.set(0,.29,.1);details.add(seat);
      const nose=new THREE.Mesh(new THREE.BoxGeometry(.5,.17,.56),new THREE.MeshStandardMaterial({color:ride.color,roughness:.35}));nose.position.set(0,.21,-.86);details.add(nose);
      const bar=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.9,7),new THREE.MeshStandardMaterial({color:0x4d6060}));bar.rotation.z=Math.PI/2;bar.position.set(0,.49,-.25);details.add(bar);boardGroup.add(details);
    }
  }

  function mat(color,roughness=1,extra={}){return new THREE.MeshStandardMaterial({color,roughness,flatShading:true,...extra});}
  function addBox(group,w,h,d,color,x,y,z,rotY=0){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,.9));mesh.position.set(x,y,z);mesh.rotation.y=rotY;group.add(mesh);return mesh;
  }
  function makeRock(){
    const g=new THREE.Group();
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1.35,1.9),0),mat(choice([0x7c7667,0x968c78,0x666e65])));
    rock.scale.set(rand(.85,1.2),rand(.7,1.1),rand(.9,1.35));rock.position.y=.55;rock.rotation.set(rand(-.3,.3),rand(0,6),rand(-.3,.3));g.add(rock);
    const foam=new THREE.Mesh(new THREE.TorusGeometry(1.4,.12,5,12),new THREE.MeshBasicMaterial({color:0xeaffff}));
    foam.rotation.x=Math.PI/2;foam.scale.set(1.1,.7,1);foam.position.y=.09;g.add(foam);
    return g;
  }
  function makeLog(){
    const g=new THREE.Group();
    const wood=mat(0x87542e,.95),end=mat(0xc18a59,.95);
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,3.2,8),wood);body.rotation.z=Math.PI/2;body.position.y=.45;g.add(body);
    for(const side of [-1,1]){const cap=new THREE.Mesh(new THREE.CircleGeometry(.43,8),end);cap.position.set(side*1.61,.45,0);cap.rotation.y=side*Math.PI/2;g.add(cap);}
    return g;
  }
  function makeBuoy(){
    const g=new THREE.Group();
    const base=new THREE.Mesh(new THREE.SphereGeometry(.72,10,7),mat(0xe4e9d8));base.scale.y=.58;base.position.y=.38;g.add(base);
    const cone=new THREE.Mesh(new THREE.CylinderGeometry(.28,.54,1.05,8),mat(0xe75c43));cone.position.y=.95;g.add(cone);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.49,.42,.18,8),mat(0xffe8bb));band.position.y=.95;g.add(band);
    const top=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),mat(0x4d6e76));top.position.y=1.52;g.add(top);
    return g;
  }
  function makeTreeObstacle(){
    const g=new THREE.Group();
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.3,.48,3.4,7),mat(0x865a36));trunk.position.y=1.7;g.add(trunk);
    const crown=new THREE.Mesh(new THREE.DodecahedronGeometry(1.25,0),mat(0x398952));crown.position.y=3.1;g.add(crown);
    for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.38,2.8,5),mat(0x2d7d4c));leaf.position.set(Math.cos(i*1.25)*.7,3.25,Math.sin(i*1.25)*.7);leaf.rotation.z=-Math.cos(i*1.25)*.65;leaf.rotation.x=Math.sin(i*1.25)*.65;g.add(leaf);}
    return g;
  }
  function makeGap(){
    const g=new THREE.Group();
    const hole=new THREE.Mesh(new THREE.CircleGeometry(2.45,20),new THREE.MeshBasicMaterial({color:0x043246}));hole.rotation.x=-Math.PI/2;hole.position.y=.03;g.add(hole);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(2.35,.18,6,22),new THREE.MeshBasicMaterial({color:0xe1ffff}));rim.rotation.x=Math.PI/2;rim.position.y=.08;g.add(rim);
    return g;
  }
  function makeShell(){
    const g=new THREE.Group();
    const shell=new THREE.Mesh(new THREE.SphereGeometry(.48,10,7),new THREE.MeshStandardMaterial({color:0xffd77b,metalness:.18,roughness:.34,flatShading:true}));
    shell.scale.set(1.1,.72,.42);shell.position.y=1.05;g.add(shell);
    const ribs=mat(0xb98243,.42);
    for(let i=-2;i<=2;i++){const line=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.54,4),ribs);line.position.set(i*.13,1.1,.01);line.rotation.z=(i*.17);line.rotation.x=.12;g.add(line);}
    const glow=new THREE.Mesh(new THREE.TorusGeometry(.58,.028,5,18),new THREE.MeshBasicMaterial({color:0xffefad,transparent:true,opacity:.7}));glow.position.y=1.05;g.add(glow);
    return g;
  }
  function makeTurtle(){
    const g=new THREE.Group();
    const green=mat(0x65ad79),shell=mat(0x477b59),belly=mat(0xb0cf8a);
    const body=new THREE.Mesh(new THREE.SphereGeometry(.83,10,7),belly);body.scale.set(1.1,.4,1);body.position.y=.53;g.add(body);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(.78,10,7),shell);dome.scale.set(1,.72,1.1);dome.position.y=.89;g.add(dome);
    for(const side of [-1,1])for(const front of [-1,1]){const leg=new THREE.Mesh(new THREE.SphereGeometry(.28,7,6),green);leg.scale.set(1,.55,1.2);leg.position.set(side*.67,.38,front*.48);g.add(leg);}
    const head=new THREE.Mesh(new THREE.SphereGeometry(.32,8,6),green);head.position.set(0,.68,1.0);g.add(head);
    const eyeMat=new THREE.MeshBasicMaterial({color:0x142c2c});for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.045,5,4),eyeMat);eye.position.set(side*.18,.78,1.22);g.add(eye);}
    return g;
  }
  function makeBubble(){
    const g=new THREE.Group();
    const bubble=new THREE.Mesh(new THREE.SphereGeometry(.72,12,9),new THREE.MeshPhysicalMaterial({color:0x9cf4ee,transparent:true,opacity:.48,roughness:.08,metalness:.1,transmission:.3}));
    bubble.position.y=1.2;g.add(bubble);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.84,.055,7,24),new THREE.MeshBasicMaterial({color:0xc5ffff}));ring.position.y=1.2;g.add(ring);
    return g;
  }
  const powerColors={shield:0x86e8ec,magnet:0xe0a6ed,double:0xffd57e,wrench:0xb5e99e,freeze:0xa7d2ff};
  function makePower(type){
    const g=new THREE.Group(),color=powerColors[type]||0xffffff;
    const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.58,1),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.55,roughness:.25,metalness:.12}));core.position.y=1.15;g.add(core);
    const hoop=new THREE.Mesh(new THREE.TorusGeometry(.83,.055,7,24),new THREE.MeshBasicMaterial({color}));hoop.position.y=1.15;g.add(hoop);
    const halo=new THREE.Mesh(new THREE.TorusGeometry(1.05,.025,5,24),new THREE.MeshBasicMaterial({color:0xeaffff,transparent:true,opacity:.6}));halo.position.y=1.15;halo.rotation.x=.5;g.add(halo);
    return g;
  }
  function makeHazard(type,extra={}){
    const g=type==="rock"?makeRock():type==="log"?makeLog():type==="buoy"?makeBuoy():type==="tree"?makeTreeObstacle():type==="gap"?makeGap():type==="shell"?makeShell():type==="turtle"?makeTurtle():type==="bubble"?makeBubble():type==="power"?makePower(extra.power):makeRock();
    if(type==="shell"||type==="power"||type==="bubble")g.position.y=.15;
    return g;
  }
  function addWorldItem(type,lane,z,extra={}){
    const group=makeHazard(type,extra);group.position.x=lane;group.position.z=z;scene.add(group);
    const item={type,lane,z,group,extra,checked:false};
    hazards.push(item);return item;
  }
  function spawnPattern(z){
    const lanes=[-LANE_SPACING,0,LANE_SPACING];
    const shuffled=lanes.slice().sort(()=>Math.random()-.5);
    const harder=game.runMode==="hard";
    const count=Math.random()<(harder?.58:.36)?2:1;
    const blocked=shuffled.slice(0,count);
    const hazardTypes=["rock","log","buoy","tree","gap"];
    blocked.forEach((lane,index)=>addWorldItem(choice(hazardTypes),lane,z+index*3));
    const safe=lanes.filter(l=>!blocked.includes(l));
    const shellLane=choice(safe.length?safe:lanes);
    const shellCount=3+Math.floor(Math.random()*3);
    for(let i=0;i<shellCount;i++)addWorldItem("shell",shellLane,z+18+i*6.5);
    if(Math.random()<(harder?.035:.11)){
      const power=choice(["shield","magnet","double","wrench","freeze"]);
      addWorldItem("power",choice(safe.length?safe:lanes),z+38,{power});
    }
    if(Math.random()<.09)addWorldItem("turtle",choice(lanes),z+45);
    if(Math.random()<.045)addWorldItem("bubble",choice(lanes),z+56);
    if(Math.random()<.08)addWorldItem("log",choice(lanes),z+62);
  }
  function clearHazards(){
    hazards.forEach(item=>scene.remove(item.group));hazards=[];game.spawnDistance=-165;
  }
  function spawnAhead(){
    while(game.spawnDistance>-Math.max(170,game.distance+150)){
      spawnPattern(game.spawnDistance);game.spawnDistance-=rand(42,65);
    }
  }
  function updateScenery(dt){
    const move=game.state==="play"?game.speed*dt:5*dt;
    scenery.forEach(entry=>{
      entry.group.position.z+=move;
      if(entry.group.position.z>28)entry.group.position.z-=275;
    });
    if(waterMaterial)waterMaterial.uniforms.uTime.value+=dt;
  }
  function updateBoardVisual(){
    if(!boardGroup)return;
    const jump=game.jumpHeight||0;
    boardGroup.position.x=-.2+game.playerX*.105;
    boardGroup.position.y=-1.16+jump*.13;
    boardGroup.rotation.z=clamp(-game.velocityX*.008,-.22,.22);
    boardGroup.rotation.x=jump*.018;
    boardGroup.rotation.y=clamp(-game.velocityX*.012,-.22,.22);
    const sideCracks=boardGroup.getObjectByName("damage-markers");
    if(sideCracks)sideCracks.visible=game.damage.left||game.damage.right;
  }
  function addDamageMarkers(){
    const cracks=new THREE.Group();cracks.name="damage-markers";
    const material=new THREE.MeshBasicMaterial({color:0x2c3434});
    for(const side of [-1,1]){
      const line=new THREE.Mesh(new THREE.BoxGeometry(.028,.025,.6),material);
      line.position.set(side*.32,.17,side*.15);line.rotation.y=side*.42;cracks.add(line);
    }
    boardGroup.add(cracks);
  }
  function updateHealth(){
    const parts=$$("#boardHealth i");
    parts[0].classList.toggle("damaged",!!game.damage.left);
    parts[1].classList.toggle("damaged",!!game.damage.right);
    const marker=boardGroup&&boardGroup.getObjectByName("damage-markers");
    if(marker)marker.visible=game.damage.left||game.damage.right;
  }

  function makeMissions(){
    profile.missionDay=nowDay();
    profile.missions=[
      {id:"shells",title:"A pocket full",detail:"Collect 35 seashells",target:35,progress:0,reward:70,done:false,type:"shells"},
      {id:"distance",title:"Keep the current",detail:"Travel 1,200 metres",target:1200,progress:0,reward:90,done:false,type:"distance"},
      {id:"air",title:"Turtle time",detail:"Spend 20 seconds airborne",target:20,progress:0,reward:80,done:false,type:"air"}
    ];
    saveProfile();
  }
  function checkMissions(){if(profile.missionDay!==nowDay()||!Array.isArray(profile.missions)||profile.missions.length!==3)makeMissions();}
  function missionProgress(type,amount){
    let completed=false;
    profile.missions.forEach(m=>{
      if(m.done||m.type!==type)return;
      m.progress=Math.min(m.target,m.progress+amount);
      if(m.progress>=m.target){m.done=true;completed=true;profile.shells+=m.reward;profile.stats.missions++;toast("Mission complete · +"+m.reward+" shells");tone(740,.14);}
    });
    if(completed||type!=="distance")saveProfile();
  }
  function checkAchievements(){
    achievements.forEach(a=>{
      if(!profile.achievements.includes(a.id)&&a.test(profile)){
        profile.achievements.push(a.id);profile.shells+=a.reward;toast("Achievement · "+a.name+" · +"+a.reward);
      }
    });
    saveProfile();
  }

  function updateMenuStats(){
    $("#bestDistance").innerHTML=`${Math.floor(profile.best).toLocaleString()} <span>m</span>`;
    $("#bankedShells").textContent=profile.shells.toLocaleString();
    $("#rideCount").innerHTML=`${profile.unlocked.length}<span>/14</span>`;
    $("#subShells").textContent=profile.shells.toLocaleString();
    $("#soundToggle").textContent=profile.sound?"♪":"×";
    $$("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===profile.mode));
  }
  function switchScreen(name){
    homeScreen.hidden=name!=="home";
    subScreen.hidden=name==="home";
    if(name==="home"){updateMenuStats();return;}
    checkMissions();
    const labels={garage:["YOUR FLEET","GARAGE"],missions:["TODAY ON THE WATER","MISSIONS"],records:["YOUR BEST RUNS","RECORDS"],settings:["MAKE IT YOURS","SETTINGS"]};
    $("#subEyebrow").textContent=labels[name][0];$("#subTitle").textContent=labels[name][1];
    renderSubScreen(name);
  }
  function bars(n){
    return `<span class="stat-bars">${[1,2,3,4,5].map(i=>`<i class="${i<=n?"on":""}"></i>`).join("")}</span>`;
  }
  function renderGarage(){
    return `<p class="section-intro">Unlock new boards and jet skis with shells collected on the river. Each ride has its own speed, handling and durability.</p><div class="ride-grid">${rides.map(r=>{
      const owned=profile.unlocked.includes(r.id),selected=profile.selected===r.id,afford=profile.shells>=r.cost;
      return `<article class="ride-card ${selected?"selected":""}">
        <div class="ride-top"><span class="ride-swatch ${r.type==="JET SKI"?"jet":""}" style="--ride:#${r.color.toString(16)}"></span><span class="ride-tag">${r.type}</span></div>
        <h3>${r.name}</h3><p>${r.description}</p>
        <div class="ride-stats"><div class="ride-stat"><small>SPEED</small>${bars(r.speed)}</div><div class="ride-stat"><small>TURN</small>${bars(r.handling)}</div><div class="ride-stat"><small>GRIP</small>${bars(r.durability)}</div></div>
        <button class="ride-action" data-ride="${r.id}" ${!owned&&!afford?"disabled":""}>${selected?"CURRENT RIDE":owned?"SELECT RIDE":`UNLOCK · ${r.cost.toLocaleString()} ✦`}</button>
      </article>`;
    }).join("")}</div>`;
  }
  function renderMissions(){
    const missions=profile.missions.map(m=>`<article class="mission-row"><div><h3>${m.title}</h3><p>${m.detail} · ${Math.floor(m.progress)} / ${m.target}</p><div class="mission-track"><i style="width:${Math.min(100,m.progress/m.target*100)}%"></i></div></div><div class="mission-reward">${m.done?"COMPLETE":`+${m.reward} ✦`}</div></article>`).join("");
    const badges=achievements.map(a=>{
      const owned=profile.achievements.includes(a.id);
      return `<article class="achievement-row ${owned?"unlocked":""}"><span class="achievement-icon">${owned?"✦":"◇"}</span><div><h3>${a.name}</h3><p>${a.detail}</p></div><span class="achievement-status">${owned?"EARNED":`+${a.reward} ✦`}</span></article>`;
    }).join("");
    return `<p class="section-intro">Daily challenges refresh each day. Completing them adds shells to your garage balance.</p><div class="mission-list">${missions}</div><div class="sub-section-title">ACHIEVEMENTS</div><div class="achievement-list">${badges}</div>`;
  }
  let recordPeriod="all";
  function recordRuns(){
    const current=new Date();let start=0;
    if(recordPeriod==="day")start=new Date(current.getFullYear(),current.getMonth(),current.getDate()).getTime();
    if(recordPeriod==="week"){const d=new Date(current);d.setDate(d.getDate()-((d.getDay()+6)%7));d.setHours(0,0,0,0);start=d.getTime();}
    if(recordPeriod==="month")start=new Date(current.getFullYear(),current.getMonth(),1).getTime();
    return profile.runs.filter(r=>new Date(r.date).getTime()>=start).sort((a,b)=>b.score-a.score).slice(0,10);
  }
  function renderRecords(){
    const tabs=[["day","TODAY"],["week","THIS WEEK"],["month","THIS MONTH"],["all","ALL TIME"]].map(([id,label])=>`<button class="record-tab ${recordPeriod===id?"active":""}" data-period="${id}">${label}</button>`).join("");
    const runs=recordRuns();
    const rows=runs.map((r,i)=>`<tr><td>${String(i+1).padStart(2,"0")}</td><td>${new Date(r.date).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</td><td>${r.distance.toLocaleString()}m</td><td>${r.score.toLocaleString()}</td></tr>`).join("");
    return `<p class="section-intro">Your best local runs. These records are saved on this device; this prototype does not connect to the original game's global leaderboard.</p><div class="record-tabs">${tabs}</div>${runs.length?`<table class="record-table"><thead><tr><th>#</th><th>DATE</th><th>DISTANCE</th><th>SCORE</th></tr></thead><tbody>${rows}</tbody></table>`:`<div class="empty-records">No runs in this period yet.<br>Get out on the water and set a record.</div>`}<p class="sub-note">Personal best: ${Math.floor(profile.best).toLocaleString()}m · ${profile.stats.runs} completed runs</p>`;
  }
  function renderSettings(){
    return `<div class="settings-list">
      <div class="setting-row"><div><strong>Sound effects</strong><small>Short pickup and bump sounds</small></div><button class="ride-action" data-setting="sound">${profile.sound?"ON":"OFF"}</button></div>
      <div class="setting-row"><div><strong>Visual quality</strong><small>Lower quality can help on older laptops</small></div><select class="setting-select" data-setting="quality"><option value="high" ${profile.quality==="high"?"selected":""}>High</option><option value="low" ${profile.quality==="low"?"selected":""}>Low</option></select></div>
      <div class="setting-row"><div><strong>Difficulty</strong><small>Hard begins faster and has fewer power-ups</small></div><select class="setting-select" data-setting="mode"><option value="normal" ${profile.mode==="normal"?"selected":""}>Normal</option><option value="hard" ${profile.mode==="hard"?"selected":""}>Hard</option></select></div>
      <div class="setting-row"><div><strong>Save data</strong><small>Back up or restore your local progress</small></div><div class="setting-buttons"><button class="ride-action" data-save="export">EXPORT</button><button class="ride-action" data-save="import">IMPORT</button></div></div>
      <div class="setting-row"><div><strong>Reset progress</strong><small>Remove shells, rides, achievements and records</small></div><button class="danger-button" data-save="reset">RESET</button></div>
    </div><p class="sub-note">Progress is stored locally in this browser. It does not sign in to, or sync with, your original Wave Rider account.</p>`;
  }
  function renderSubScreen(name){
    subContent.innerHTML=name==="garage"?renderGarage():name==="missions"?renderMissions():name==="records"?renderRecords():renderSettings();
    updateMenuStats();
  }
  function updateHUD(force=false){
    const now=performance.now();if(!force&&now-game.lastHud<75)return;game.lastHud=now;
    $("#distance").innerHTML=`${Math.floor(game.distance).toLocaleString()}<span>m</span>`;
    $("#score").textContent=Math.floor(game.score).toLocaleString();
    $("#runShells").textContent=game.shells;
    updateHealth();
    const labels={shield:"SHIELD",magnet:"MAGNET",double:"×2 SCORE",freeze:"SLOW WATER"};
    $("#powerups").innerHTML=Object.entries(game.powers).filter(([,n])=>n>0).map(([k,n])=>`<span class="power-chip">${labels[k]} · ${Math.ceil(n)}s</span>`).join("");
  }
  function collectShell(){
    game.shells++;game.score+=25*(game.powers.double>0?2:1);profile.shells++;profile.stats.shells++;
    missionProgress("shells",1);tone(680+(game.shells%4)*65,.06,"sine");saveProfile();
  }
  function activatePower(type){
    if(type==="wrench"){
      if(game.damage.left)game.damage.left=false;
      if(game.damage.right)game.damage.right=false;
      toast("Board repaired");tone(540,.15,"triangle");updateHealth();return;
    }
    game.powers[type]=15;
    const labels={shield:"Shield active",magnet:"Shell magnet active",double:"Double score active",freeze:"Current slowed"};
    toast(labels[type]+" · 15 seconds");tone(610,.12,"triangle");
  }
  function launchAir(seconds=1.05,source="jump"){
    game.jumpDuration=seconds;game.jumpTime=seconds;game.jumpHeight=0;
    if(source==="turtle"){profile.stats.turtles++;toast("Turtle boost!");}
    else if(source==="bubble")toast("Bubble lift!");
    else toast("Nice jump!");
    tone(470,.12,"sine");
  }
  function collideHazard(item,dx){
    if(game.powers.shield>0){game.powers.shield=0;toast("Shield absorbed the hit");tone(300,.12,"triangle");return;}
    if(Math.abs(dx)<1.2){endRun("direct");return;}
    const side=dx<0?"left":"right";
    if(game.damage[side]){endRun("broken");return;}
    game.damage[side]=true;toast((side==="left"?"Left":"Right")+" side damaged · find a wrench");tone(130,.18,"sawtooth");updateHealth();
  }
  function processCollisions(){
    for(const item of hazards){
      if(item.checked)continue;
      const z=item.group.position.z;
      if(z<BOARD_Z-1.35||z>BOARD_Z+1.35)continue;
      const dx=item.lane-game.playerX;
      if(item.type==="shell"){
        const range=game.powers.magnet>0?4.1:1.65;
        if(Math.abs(dx)<range){item.checked=true;collectShell();}
        continue;
      }
      if(item.type==="power"){
        if(Math.abs(dx)<1.7){item.checked=true;activatePower(item.extra.power);}
        continue;
      }
      if(item.type==="turtle"||item.type==="bubble"){
        if(Math.abs(dx)<1.9&&game.jumpHeight<2.5){item.checked=true;launchAir(item.type==="turtle"?1.5:1.8,item.type);}
        continue;
      }
      if(Math.abs(dx)<2.15){
        item.checked=true;
        if(game.jumpHeight>2.2)continue;
        collideHazard(item,dx);
        if(game.state!=="play")return;
      }
    }
    const kept=[];
    for(const item of hazards){
      if(item.checked||item.group.position.z>16){scene.remove(item.group);disposeGroup(item.group);}
      else kept.push(item);
    }
    hazards=kept;
  }
  function disposeGroup(group){
    group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
  }
  function updateRun(dt){
    if(game.state!=="play")return;
    const ride=currentRide();
    const base=game.runMode==="hard"?34:26;
    const target=Math.min(game.runMode==="hard"?71:62,base+game.distance*.0065)*(1+(ride.speed-3)*.032);
    const slowdown=game.powers.freeze>0 ? .75 : 1;
    game.speed+=(target*slowdown-game.speed)*Math.min(1,dt*.65);
    const steer=(input.right?1:0)-(input.left?1:0);
    game.velocityX+=(steer*(4.9+ride.handling*.55)-game.velocityX*3.4)*dt;
    game.playerX=clamp(game.playerX+game.velocityX*dt,-9.4,9.4);
    const travelled=game.speed*dt;
    game.distance+=travelled;game.score+=travelled*11*(game.powers.double>0?2:1);
    profile.stats.totalDistance+=travelled;missionProgress("distance",travelled);
    Object.keys(game.powers).forEach(key=>{if(game.powers[key]>0)game.powers[key]=Math.max(0,game.powers[key]-dt);});
    if(game.jumpTime>0){
      game.jumpTime=Math.max(0,game.jumpTime-dt);
      const t=1-game.jumpTime/game.jumpDuration;
      game.jumpHeight=Math.sin(t*Math.PI)*7.5;
      profile.stats.air+=dt;missionProgress("air",dt);
    }else game.jumpHeight=0;
    hazards.forEach(item=>{
      item.group.position.z+=travelled;
      if(item.type==="shell"||item.type==="power"||item.type==="bubble")item.group.rotation.y+=dt*1.7;
      if(item.type==="turtle")item.group.rotation.y=Math.sin(performance.now()*.001)*.08;
    });
    if(game.spawnDistance>-game.distance-190){spawnPattern(game.spawnDistance);game.spawnDistance-=rand(45,63);}
    processCollisions();
    if(game.distance>0&&Math.floor(game.distance/1200)>Math.floor((game.distance-travelled)/1200)){
      const areas=["Palm Cove","The Green Gorge","Falling Waters","The Open Reach","Hidden Lagoon"];
      toast("Entering "+areas[Math.floor(game.distance/1200-1)%areas.length]);
    }
    updateBoardVisual();updateHUD();
  }
  function cleanRunWorld(){hazards.forEach(i=>{scene.remove(i.group);disposeGroup(i.group);});hazards=[];}
  function startRun(){
    checkMissions();cleanRunWorld();
    game.state="play";game.active=true;game.distance=0;game.score=0;game.shells=0;
    game.speed=profile.mode==="hard"?34:26;game.playerX=0;game.velocityX=0;
    game.jumpTime=0;game.jumpDuration=0;game.jumpHeight=0;game.damage={left:false,right:false};
    game.powers={shield:0,magnet:0,double:0,freeze:0};game.spawnDistance=-35;game.runMode=profile.mode;
    setRideModel(profile.selected);updateBoardVisual();
    homeScreen.hidden=true;subScreen.hidden=true;pauseScreen.hidden=true;endScreen.hidden=true;gameHud.hidden=false;
    touchPad.hidden=!window.matchMedia("(pointer:coarse)").matches;
    spawnAhead();updateHUD(true);lastTime=performance.now();tone(340,.13,"triangle");
  }
  function pauseRun(){
    if(game.state!=="play")return;
    game.state="paused";pauseScreen.hidden=false;touchPad.hidden=true;
    input.left=input.right=input.jump=false;
  }
  function resumeRun(){
    if(game.state!=="paused")return;
    game.state="play";pauseScreen.hidden=true;touchPad.hidden=!window.matchMedia("(pointer:coarse)").matches;lastTime=performance.now();
  }
  function endRun(reason){
    if(game.state!=="play")return;
    game.state="end";game.active=false;gameHud.hidden=true;touchPad.hidden=true;pauseScreen.hidden=true;
    const distance=Math.floor(game.distance),score=Math.floor(game.score),newBest=distance>profile.best;
    profile.best=Math.max(profile.best,distance);profile.stats.best=Math.max(profile.stats.best,distance);profile.stats.runs++;
    profile.runs.push({date:new Date().toISOString(),distance,score,mode:game.runMode,ride:currentRide().name});profile.runs=profile.runs.slice(-100);
    checkAchievements();saveProfile();
    $("#endEyebrow").textContent=newBest?"NEW PERSONAL BEST":"RIDE COMPLETE";
    $("#endTitle").textContent=reason==="direct"?"WIPEOUT":reason==="broken"?"BOARD BROKE":"RUN OVER";
    $("#endMessage").textContent=reason==="direct"?"A direct hit ended the run. Watch the river ahead and choose your line.":reason==="broken"?"The same side took another hit. Find a wrench before that happens.":"Good ride. The next one could go even farther.";
    $("#endDistance").textContent=distance.toLocaleString()+"m";$("#endScore").textContent=score.toLocaleString();$("#endShells").textContent=game.shells;
    $("#recordNotice").hidden=!newBest;endScreen.hidden=false;updateMenuStats();tone(120,.28,"triangle");
  }

  function resizeRenderer(){
    if(!renderer||!camera)return;
    const quality=profile.quality==="low"?1:Math.min(window.devicePixelRatio||1,1.45);
    renderer.setPixelRatio(quality);renderer.setSize(window.innerWidth,window.innerHeight,false);
    camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();
  }
  function frame(time){
    const dt=Math.min(.045,Math.max(0,(time-lastTime)/1000||0));lastTime=time;
    if(game.state==="play")updateRun(dt);
    else updateBoardVisual();
    updateScenery(dt);
    if(renderer&&scene&&camera)renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  function exportSave(){
    const blob=new Blob([JSON.stringify({version:2,profile},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="wave-rider-2-save.json";a.click();URL.revokeObjectURL(url);toast("Save backup exported");
  }
  function importSave(){
    const picker=document.createElement("input");picker.type="file";picker.accept=".json,application/json";
    picker.addEventListener("change",()=>{
      const file=picker.files&&picker.files[0];if(!file)return;
      const reader=new FileReader();reader.onload=()=>{
        try{
          const data=JSON.parse(String(reader.result));const raw=data.profile||data;
          if(!raw||!Array.isArray(raw.unlocked)||typeof raw.shells!=="number"||!Array.isArray(raw.runs))throw new Error("Invalid save");
          localStorage.setItem(SAVE_KEY,JSON.stringify(raw));profile=loadProfile();checkMissions();setRideModel(profile.selected);updateMenuStats();renderSubScreen("settings");toast("Save restored");
        }catch(e){toast("That save file could not be read");}
      };reader.readAsText(file);
    });picker.click();
  }
  function resetSave(){
    if(!window.confirm("Reset Wave Rider 2 progress on this browser? This cannot be undone."))return;
    localStorage.removeItem(SAVE_KEY);profile=defaultProfile();checkMissions();setRideModel(profile.selected);updateMenuStats();renderSubScreen("settings");toast("Local progress reset");
  }

  $("#startButton").addEventListener("click",startRun);
  $("#backButton").addEventListener("click",()=>switchScreen("home"));
  $$("[data-screen]").forEach(b=>b.addEventListener("click",()=>switchScreen(b.dataset.screen)));
  $("#soundToggle").addEventListener("click",()=>{
    profile.sound=!profile.sound;saveProfile();updateMenuStats();
    if(profile.sound)tone(610,.08);
  });
  $$("[data-mode]").forEach(b=>b.addEventListener("click",()=>{
    profile.mode=b.dataset.mode;saveProfile();updateMenuStats();
  }));
  $("#pauseButton").addEventListener("click",pauseRun);
  $("#resumeButton").addEventListener("click",resumeRun);
  $("#restartButton").addEventListener("click",startRun);
  $("#quitButton").addEventListener("click",()=>{game.state="menu";pauseScreen.hidden=true;gameHud.hidden=true;switchScreen("home");});
  $("#againButton").addEventListener("click",startRun);
  $("#endMenu").addEventListener("click",()=>{game.state="menu";endScreen.hidden=true;switchScreen("home");});
  $("#endGarage").addEventListener("click",()=>{game.state="menu";endScreen.hidden=true;switchScreen("garage");});

  subContent.addEventListener("click",event=>{
    const rideButton=event.target.closest("[data-ride]");
    if(rideButton){
      const ride=rides.find(r=>r.id===rideButton.dataset.ride);if(!ride)return;
      if(profile.unlocked.includes(ride.id)){profile.selected=ride.id;}
      else if(profile.shells>=ride.cost){profile.shells-=ride.cost;profile.unlocked.push(ride.id);profile.selected=ride.id;toast(ride.name+" unlocked");checkAchievements();}
      saveProfile();setRideModel(profile.selected);renderSubScreen("garage");updateMenuStats();tone(520,.1);return;
    }
    const period=event.target.closest("[data-period]");
    if(period){recordPeriod=period.dataset.period;renderSubScreen("records");return;}
    const setting=event.target.closest("[data-setting='sound']");
    if(setting){profile.sound=!profile.sound;saveProfile();renderSubScreen("settings");updateMenuStats();return;}
    const save=event.target.closest("[data-save]");
    if(save){
      if(save.dataset.save==="export")exportSave();
      if(save.dataset.save==="import")importSave();
      if(save.dataset.save==="reset")resetSave();
    }
  });
  subContent.addEventListener("change",event=>{
    const key=event.target.dataset.setting;
    if(key==="quality"){
      profile.quality=event.target.value;saveProfile();resizeRenderer();toast("Visual quality updated");
    }
    if(key==="mode"){
      profile.mode=event.target.value;saveProfile();updateMenuStats();
    }
  });

  function keyDown(event){
    const key=event.key.toLowerCase();
    if(["arrowleft","arrowright","arrowup"," "].includes(key))event.preventDefault();
    if(key==="escape"){
      if(game.state==="play")pauseRun();
      else if(game.state==="paused")resumeRun();
      else if(!subScreen.hidden)switchScreen("home");
      return;
    }
    if(game.state!=="play")return;
    if(key==="a"||key==="arrowleft")input.left=true;
    if(key==="d"||key==="arrowright")input.right=true;
    if((key==="w"||key==="arrowup"||key===" ")&&!input.jump){
      input.jump=true;launchAir(.85,"jump");
    }
  }
  function keyUp(event){
    const key=event.key.toLowerCase();
    if(key==="a"||key==="arrowleft")input.left=false;
    if(key==="d"||key==="arrowright")input.right=false;
    if(key==="w"||key==="arrowup"||key===" ")input.jump=false;
  }
  window.addEventListener("keydown",keyDown);
  window.addEventListener("keyup",keyUp);
  window.addEventListener("blur",()=>{input.left=input.right=input.jump=false;if(game.state==="play")pauseRun();});
  $$("[data-touch]").forEach(button=>{
    const key=button.dataset.touch;
    const down=event=>{
      event.preventDefault();
      if(key==="left")input.left=true;
      if(key==="right")input.right=true;
      if(key==="jump"&&!input.jump){input.jump=true;launchAir(.85,"jump");}
    };
    const up=event=>{
      event.preventDefault();
      if(key==="left")input.left=false;
      if(key==="right")input.right=false;
      if(key==="jump")input.jump=false;
    };
    button.addEventListener("pointerdown",down);
    button.addEventListener("pointerup",up);
    button.addEventListener("pointercancel",up);
    button.addEventListener("pointerleave",up);
  });

  checkMissions();
  updateMenuStats();
  init3D();
})();