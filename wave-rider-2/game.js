import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const SAVE_KEY = "wave-rider-2-profile-v2";
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const rand = (a,b) => a + Math.random()*(b-a);
  const choice = list => list[Math.floor(Math.random()*list.length)];
  const nowDay = () => {const d=new Date();return \`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}\`;};

  const rides = [
    {id:"wooden",name:"Wooden Surfer",type:"SURFBOARD",cost:0,color:0xb8a17b,speed:2,handling:3,durability:3,description:"The simple board that started it all."},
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
      camera.position.set(0,4.6,12);
      camera.lookAt(0,0,-35);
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
    boardGroup.position.set(-.2,-1.16,-3.15);
    setRideModel(profile.selected);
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
