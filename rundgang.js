// 3D-Ausstellung als stilisiertes Architekturmodell (Grundriss aus plan.png, 865 × 504 px)
import * as T from "./three.module.min.js";
import {RoundedBoxGeometry} from "./addons/geometries/RoundedBoxGeometry.js";
import {mergeGeometries} from "./addons/utils/BufferGeometryUtils.js";
import {RoomEnvironment} from "./addons/environments/RoomEnvironment.js";
import {EffectComposer} from "./addons/postprocessing/EffectComposer.js";
import {RenderPass} from "./addons/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "./addons/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "./addons/postprocessing/OutputPass.js";

const PW=865, PH=504, S=0.1;                 // 1 Plan-Pixel = 0,1 Einheiten
const R=[[33,9,31,31],[65,9,63,31],[129,9,31,31],[161,9,63,31],[225,9,31,31],[257,9,63,31],[321,9,31,31],[353,9,31,31],[385,9,31,31],[417,9,31,31],[449,9,63,31],[513,9,31,31],[545,9,63,31],[609,9,31,31],[641,9,31,31],[673,9,31,31],[705,9,31,31],[737,9,31,31],[769,9,31,31],[801,9,31,31],[33,41,31,55],[65,41,31,31],[97,41,31,31],[129,41,31,54],[161,41,31,31],[193,41,31,31],[225,41,31,55],[257,41,63,55],[321,41,31,55],[353,41,63,55],[417,41,31,55],[449,41,31,31],[481,41,31,31],[513,41,31,31],[545,41,31,31],[577,41,31,31],[609,41,31,31],[641,41,63,55],[705,41,31,31],[737,41,31,31],[769,41,31,31],[801,41,31,31],[65,73,31,23],[97,73,31,23],[161,73,31,23],[193,73,31,23],[449,73,63,23],[513,73,63,23],[577,73,63,23],[705,73,63,55],[769,73,31,23],[801,73,31,23],[33,97,31,31],[65,97,62,31],[161,97,63,31],[225,97,31,31],[257,97,63,31],[321,97,31,31],[353,97,159,31],[513,97,63,31],[577,97,127,31],[769,97,63,31],[33,129,31,58],[65,129,31,34],[97,129,31,34],[129,129,31,58],[161,129,31,34],[193,129,31,34],[225,129,31,58],[257,129,63,58],[321,129,31,58],[353,129,31,58],[385,129,31,34],[417,129,63,34],[481,129,31,34],[513,129,63,34],[577,129,31,34],[609,129,31,34],[641,129,63,23],[705,129,63,34],[769,129,63,58],[641,153,63,10],[65,164,31,23],[97,164,31,23],[161,164,31,23],[193,164,31,23],[385,164,31,55],[417,164,63,55],[481,164,31,55],[513,164,63,55],[577,164,31,55],[609,164,63,55],[673,164,31,55],[705,164,63,55],[33,188,31,31],[65,188,63,31],[129,188,31,55],[161,188,31,55],[257,188,63,54],[65,220,63,23],[385,220,31,23],[417,220,63,23],[481,220,31,23],[577,220,31,23],[609,220,63,23],[673,220,31,23],[705,220,63,23],[536,224,23,32],[769,228,63,47],[33,244,31,47],[65,244,31,47],[97,244,31,47],[129,244,63,47],[193,244,62,47],[321,244,63,47],[385,244,31,47],[417,244,63,47],[609,244,63,47],[673,244,31,47],[705,244,63,47],[561,258,35,23],[497,259,35,23],[769,276,63,55],[535,283,23,35],[65,292,63,31],[129,292,31,55],[161,292,31,31],[257,292,63,55],[385,292,31,31],[417,292,63,31],[481,292,31,31],[577,292,31,31],[609,292,63,31],[673,292,31,31],[705,292,63,31],[33,324,31,23],[65,324,63,47],[161,324,31,23],[385,324,31,47],[417,324,63,47],[481,324,31,47],[513,324,63,47],[577,324,31,47],[609,324,63,47],[673,324,31,98],[705,324,63,47],[33,348,31,23],[129,348,31,23],[161,348,63,23],[225,348,31,23],[257,348,63,47],[321,348,31,47],[353,348,31,74],[769,364,63,47],[33,372,31,23],[65,372,63,50],[129,372,31,50],[161,372,63,50],[225,372,31,50],[385,372,31,50],[417,372,63,23],[609,372,63,23],[705,372,63,23],[481,380,127,15],[33,396,31,26],[257,396,63,26],[321,396,31,26],[417,396,63,26],[481,396,127,34],[609,396,63,26],[705,396,63,50],[833,411,31,59],[769,412,31,58],[801,412,31,58],[33,423,31,23],[65,423,63,47],[129,423,95,47],[225,423,31,23],[257,423,63,47],[321,423,63,47],[385,423,31,47],[417,423,63,47],[609,423,63,47],[673,423,31,47],[481,431,127,23],[33,447,31,23],[225,447,31,23],[705,447,63,23],[481,455,127,48],[129,471,95,32]];                          // Flächen [x,y,b,h] in Plan-Pixeln
const ZH=[769,228,63,47];                     // Fläche 52: Zaunhaus (eigenes Gebäude statt Podest)
const wx=px=>(px-PW/2)*S, wz=py=>(py-PH/2)*S;
const O="#F26522",LIME="#78BE20";
export const LOOKS={
  nacht:{bg:"#08241a",floor:"#0b2c21",hall:"#10382a",grid:"#1f5c44",gridOp:.45,stand:"#e9eeeb",plinth:"#061f16",hi:"#ffffff",dim:"#2a4a3e",
    hemi:.35,sun:1.7,env:.3,bloom:.45,glass:.07,exp:1,dark:true},
  hell:{bg:"#dfe7e3",floor:"#c4d0ca",hall:"#d3ddd8",grid:"#bccac3",gridOp:.7,stand:"#ffffff",plinth:"#8fa39a",hi:"#114232",dim:"#c9d3ce",
    hemi:.15,sun:2.6,env:.3,bloom:0,glass:.14,exp:.85,dark:false},
  ton:{bg:"#cbbfae",floor:"#b9ab97",hall:"#c9bca9",grid:"#c9bca9",gridOp:0,stand:"#f1ebe1",plinth:"#9c8d78",hi:"#c4733f",dim:"#c2b5a2",
    hemi:.15,sun:3,env:.25,bloom:0,glass:.1,exp:.85,dark:false},
};

export function start({canvas,markers,onSelect,reduced,look="nacht"}){
  const coarse=matchMedia("(pointer: coarse)").matches;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;         // Szene ist statisch: Schatten nur bei Bedarf neu berechnen
  const scene=new T.Scene();scene.fog=new T.Fog("#000",150,340);
  const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
  const cam=new T.PerspectiveCamera(30,1,.5,600);

  const hemi=new T.HemisphereLight("#ffffff","#000",.4);scene.add(hemi);
  const sun=new T.DirectionalLight("#fff4e6",2);sun.position.set(-50,48,30);sun.castShadow=true;
  sun.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048);Object.assign(sun.shadow.camera,{left:-55,right:55,top:40,bottom:-40,near:1,far:200});
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=5;scene.add(sun);

  const plane=(w,d,y,rough)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({roughness:rough,metalness:0}));
    m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;scene.add(m);return m};
  const floor=plane(800,800,-.05,.9),hall=plane(PW*S+2,PH*S+2,0,.5);
  const gp=[];for(let x=-42.5;x<=42.5;x+=2.5)gp.push(x,.01,wz(0),x,.01,wz(PH));for(let z=-25;z<=25;z+=2.5)gp.push(wx(0),.01,z,wx(PW),.01,z);
  const grid=new T.LineSegments(new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(gp,3)),new T.LineBasicMaterial({transparent:true}));
  scene.add(grid);

  // Stände: flache Podeste auf zurückgesetztem Sockel (wirkt schwebend wie Ausstellungsmöbel)
  const standM=new T.MeshStandardMaterial({roughness:.45});
  const plinthM=new T.MeshStandardMaterial({roughness:.8});
  const edgeM=new T.LineBasicMaterial({color:new T.Color(LIME).multiplyScalar(2)});
  const at=m=>R.findIndex(([x,y,w,h])=>m.x>=x&&m.x<=x+w&&m.y>=y&&m.y<=y+h);
  const hi=new Map();markers.forEach((m,i)=>{const r=at(m);if(r>=0)hi.set(r,i)});
  const standTop=new Map(),hiStands=[];
  const PL=.14;                                 // Sockelhöhe
  const plainG=[],plinthG=[];
  R.forEach(([x,y,w,h],i)=>{
    if([x,y,w,h].join()===ZH.join()){const zh=zaunhaus();zh.position.set(wx(x+w/2),0,wz(y+h/2));zh.rotation.y=-Math.PI/2;scene.add(zh);
      if(hi.has(i)){const k=hi.get(i);zh.traverse(o=>o.userData.pin=k);standTop.set(k,{y:3.55,w:0,d:0,x:zh.position.x,z:zh.position.z,zh:true})}return}
    const isHi=hi.has(i),H=isHi?.75:.28+((i*37)%3)*.07,bw=Math.max(.4,w*S-.6),bd=Math.max(.4,h*S-.6);
    const cx=wx(x+w/2),cz=wz(y+h/2),geo=new RoundedBoxGeometry(bw,H,bd,2,Math.min(.14,bw/4,bd/4));
    plinthG.push(new T.BoxGeometry(bw-.35,PL,bd-.35).translate(cx,PL/2,cz));
    if(!isHi){plainG.push(geo.translate(cx,PL+H/2,cz));return}
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({roughness:.35}));m.position.set(cx,PL+H/2,cz);m.castShadow=m.receiveShadow=true;scene.add(m);
    {const e=new T.LineSegments(new T.EdgesGeometry(new RoundedBoxGeometry(bw+.04,H+.04,bd+.04,1,.01)),edgeM);e.position.copy(m.position);scene.add(e);
      const k=hi.get(i);m.userData.pin=k;hiStands.push({m,e,k});standTop.set(k,{y:PL+H,w:bw,d:bd,x:m.position.x,z:m.position.z})}
  });
  const merged=(gs,mat)=>{const m=new T.Mesh(mergeGeometries(gs),mat);gs.forEach(g=>g.dispose());m.castShadow=m.receiveShadow=true;scene.add(m)};
  merged(plainG,standM);merged(plinthG,plinthM);

  // Glaswände und Eingangstor
  const glass=new T.MeshStandardMaterial({color:LIME,transparent:true,roughness:.1,depthWrite:false,side:T.DoubleSide});
  const glow=new T.MeshBasicMaterial({color:new T.Color(LIME).multiplyScalar(1.6)});
  const wall=(x0,z0,x1,z1)=>{const w=Math.abs(x1-x0)||.15,d=Math.abs(z1-z0)||.15,cx=(x0+x1)/2,cz=(z0+z1)/2;
    const g=new T.Mesh(new T.BoxGeometry(w,2.2,d),glass);g.position.set(cx,1.1,cz);scene.add(g);
    const t=new T.Mesh(new T.BoxGeometry(w+.1,.1,d+.1),glow);t.position.set(cx,2.2,cz);scene.add(t)};
  const L=wx(0),Rt=wx(PW),Tp=wz(0),Bt=wz(PH),e0=wz(242),e1=wz(292);
  wall(L,Tp,Rt,Tp);wall(L,Bt,Rt,Bt);wall(Rt,Tp,Rt,Bt);wall(L,Tp,L,e0);wall(L,e1,L,Bt);
  const post=z=>{const p=new T.Mesh(new T.BoxGeometry(.5,4,.5),glow);p.position.set(L,2,z);scene.add(p)};post(e0);post(e1);
  const lin=new T.Mesh(new T.BoxGeometry(.5,.5,e1-e0+.5),glow);lin.position.set(L,4,(e0+e1)/2);scene.add(lin);
  const ent=label("EINGANG",LIME,"#0E3B2C");ent.position.set(L,5.4,(e0+e1)/2);ent.scale.set(1.5*ent.userData.a,1.5,1);scene.add(ent);

  // Artikel-Flächen: Lichtsäule, Ring, Miniatur, Schild
  const beamTex=gradTex();
  const pins=markers.map((mk,i)=>{
    const top=standTop.get(i)||{y:0,w:3,d:3,x:wx(mk.x),z:wz(mk.y)};
    const g=new T.Group();g.position.set(top.x,0,top.z);
    const beam=new T.Mesh(new T.CylinderGeometry(1.3,1.3,20,32,1,true),new T.MeshBasicMaterial({alphaMap:beamTex,transparent:true,depthWrite:false,side:T.DoubleSide}));
    beam.position.y=top.y+10;g.add(beam);
    const ring=new T.Mesh(top.zh?new T.RingGeometry(3.4,3.55,64):new T.RingGeometry(1.15,1.35,48),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=top.zh?.03:top.y+.03;g.add(ring);
    const mini=top.zh?new T.Group():model(mk.bereich,Math.min(top.w,top.d)*.9);mini.position.y=top.y;g.add(mini);
    const sp=label(mk.label,O,"#ffffff");sp.position.y=top.y+5.2;sp.scale.set(1.8*sp.userData.a,1.8,1);g.add(sp);
    g.userData={ring,mini,beam,phase:i*1.3,rk:top.zh?.25:1.2};g.traverse(o=>o.userData.pin??=i);scene.add(g);return g;
  });

  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));
  const bloom=new UnrealBloomPass(new T.Vector2(256,256),.4,.35,1);composer.addPass(bloom);composer.addPass(new OutputPass());

  let LK,filt=null;
  const paint=()=>{const c=(a,b)=>new T.Color(a).lerp(new T.Color(b),filt?.6:0);
    standM.color=c(LK.stand,LK.dim);plinthM.color.set(LK.plinth);
    hiStands.forEach(({m,e,k})=>{const on=!filt||(markers[k].bereiche||[markers[k].bereich]).includes(filt);m.material.color.set(on?LK.hi:LK.dim);e.visible=on;pins[k].visible=on})};
  const setLook=n=>{LK=LOOKS[n]||LOOKS.nacht;scene.background=new T.Color(LK.bg);scene.fog.color.set(LK.bg);floor.material.color.set(LK.floor);
    hall.material.color.set(LK.hall);grid.material.color.set(LK.grid);grid.material.opacity=LK.gridOp;grid.visible=LK.gridOp>0;
    hemi.intensity=LK.hemi;hemi.groundColor.set(LK.bg);sun.intensity=LK.sun;scene.environmentIntensity=LK.env;bloom.enabled=LK.bloom>0&&!lowQ;bloom.strength=LK.bloom;
    glass.opacity=LK.glass;renderer.shadowMap.needsUpdate=true;renderer.toneMappingExposure=LK.exp;
    // auf hellem Grund wirkt additives Licht nicht: dort normal gemischt und kräftiger
    pins.forEach(p=>{const {beam,ring}=p.userData;beam.material.blending=ring.material.blending=LK.dark?T.AdditiveBlending:T.NormalBlending;
      beam.material.color=new T.Color(O).multiplyScalar(LK.dark?1.6:1);beam.material.opacity=LK.dark?.3:.22;
      ring.material.color=new T.Color(O).multiplyScalar(LK.dark?2.5:1);beam.material.needsUpdate=ring.material.needsUpdate=true});
    paint();draw()};

  // Kamera
  const def=()=>canvas.clientWidth<canvas.clientHeight?{th:-1.45,ph:.9,r:130}:{th:-.45,ph:.95,r:108};
  const tgt=new T.Vector3(),st=def();let goal={...def(),t:new T.Vector3()};
  if(!reduced){st.r=230;st.ph=.3;st.th-=.9}
  const ptrs=new Map();let mode=null,last=null,moved=0,pinch0=0,idle=performance.now();
  const place=()=>{cam.position.set(tgt.x+st.r*Math.sin(st.ph)*Math.sin(st.th),tgt.y+st.r*Math.cos(st.ph),tgt.z+st.r*Math.sin(st.ph)*Math.cos(st.th));cam.lookAt(tgt)};
  const clamp=()=>{goal.ph=Math.min(1.3,Math.max(.05,goal.ph));goal.r=Math.min(230,Math.max(16,goal.r));
    goal.t.x=Math.min(45,Math.max(-45,goal.t.x));goal.t.z=Math.min(28,Math.max(-28,goal.t.z))};
  const pan=(dx,dy)=>{const k=goal.r*.0012,s=Math.sin(st.th),c=Math.cos(st.th);goal.t.x-=(dx*c+dy*s)*k;goal.t.z-=(-dx*s+dy*c)*k};
  const down=e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;idle=performance.now();
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);mode="two";last={x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
    else{mode=e.button===2||e.ctrlKey||e.shiftKey?"pan":"rot";last={x:e.clientX,y:e.clientY}}};
  const move=e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});idle=performance.now();
    if(mode==="two"&&ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      goal.r*=pinch0/d;pinch0=d;pan(m.x-last.x,m.y-last.y);last=m;moved+=10}
    else if(last){const dx=e.clientX-last.x,dy=e.clientY-last.y;moved+=Math.abs(dx)+Math.abs(dy);last={x:e.clientX,y:e.clientY};
      if(mode==="pan")pan(dx,dy);else{goal.th-=dx*.006;goal.ph-=dy*.005}}
    clamp();draw()};
  const up=e=>{ptrs.delete(e.pointerId);idle=performance.now();if(ptrs.size===0){if(moved<6&&mode!=="two")pick(e);mode=null;last=null}else{const p=[...ptrs.values()][0];mode="rot";last={...p}}};
  const wheel=e=>{e.preventDefault();idle=performance.now();goal.r*=Math.exp(e.deltaY*.0012);clamp();draw()};
  canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",move);
  canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);
  canvas.addEventListener("wheel",wheel,{passive:false});canvas.addEventListener("contextmenu",e=>e.preventDefault());

  const ray=new T.Raycaster(),nd=new T.Vector2();
  const pick=e=>{const r=canvas.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(nd,cam);const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.userData.pin!=null&&pins[h.object.userData.pin].visible);
    const i=hit?hit.object.userData.pin:null;onSelect(i==null?null:markers[i]);
    if(i!=null){const tp=standTop.get(i);goal.t.set(tp?tp.x:wx(markers[i].x),0,tp?tp.z:wz(markers[i].y));goal.r=Math.min(goal.r,55);clamp()}draw()};

  let raf=0,alive=true,lowQ=false,fN=0,fT=0;const clock=new T.Clock();
  const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);composer.setSize(w,h);
    bloom.resolution.set(w/2,h/2);cam.aspect=w/h;cam.updateProjectionMatrix();draw()};
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  function frame(){raf=0;if(!alive)return;
    const t=clock.getElapsedTime(),k=reduced?1:.08;
    if(!reduced&&!ptrs.size&&performance.now()-idle>5000)goal.th+=.0012;
    st.th+=(goal.th-st.th)*k;st.ph+=(goal.ph-st.ph)*k;st.r+=(goal.r-st.r)*k;tgt.lerp(goal.t,k);
    if(!reduced)pins.forEach(p=>{const u=p.userData,f=(t*.8+u.phase)%1,s=1+f*u.rk;u.ring.scale.set(s,s,1);
      u.ring.material.opacity=1-f;u.mini.rotation.y=Math.sin(t*.6+u.phase)*.25});
    place();if(bloom.enabled)composer.render();else renderer.render(scene,cam);
    if(!lowQ&&++fN===30)fT=performance.now();       // nach Anlauf 60 Bilder messen; unter ~40 fps: einfachere Darstellung
    if(!lowQ&&fN===90&&(performance.now()-fT)/60>25){lowQ=true;bloom.enabled=false;renderer.setPixelRatio(1);resize()}
    if(!reduced||Math.abs(goal.th-st.th)+Math.abs(goal.ph-st.ph)+Math.abs(goal.r-st.r)+tgt.distanceTo(goal.t)>.001)draw()}
  function draw(){if(!raf&&alive)raf=requestAnimationFrame(frame)}
  setLook(look);resize();place();draw();

  return{
    top(){goal.ph=.05;goal.th=0;goal.r=canvas.clientWidth<canvas.clientHeight?150:98;goal.t.set(0,0,0);idle=performance.now()+6e4;draw()},
    reset(){goal={...def(),t:new T.Vector3()};idle=performance.now();draw()},
    where(i){const v=new T.Vector3();pins[i].getWorldPosition(v);v.y=(standTop.get(i)?.y||0)+.6;v.project(cam);const r=canvas.getBoundingClientRect();return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}},
    // Bereich hervorheben (null = alle); Kamera rahmt die passenden Stände
    filter(b){filt=b||null;paint();const ks=markers.map((m,k)=>k).filter(k=>!filt||(markers[k].bereiche||[markers[k].bereich]).includes(filt));
      if(filt&&ks.length){const c=new T.Vector3();ks.forEach(k=>{const tp=standTop.get(k);c.x+=tp?tp.x:wx(markers[k].x);c.z+=tp?tp.z:wz(markers[k].y)});
        goal.t.set(c.x/ks.length,0,c.z/ks.length);goal.r=Math.max(45,Math.min(goal.r,ks.length>1?90:55));clamp()}
      else goal={...def(),t:new T.Vector3()};idle=performance.now();draw()},
    look:setLook,
    stop(){alive=false;cancelAnimationFrame(raf);ro.disconnect();composer.dispose?.();pmrem.dispose();scene.environment?.dispose();
      scene.traverse(o=>{o.geometry?.dispose();[].concat(o.material||[]).forEach(m=>{m.map?.dispose();m.alphaMap?.dispose();m.dispose()})});renderer.dispose()}
  };
}

// Mini-Modelle je Bereich (s = verfügbare Kantenlänge)
function model(bereich,s){
  const g=new T.Group(),k=Math.max(1.8,Math.min(s,4.2)),mat=c=>new T.MeshStandardMaterial({color:c,roughness:.6});
  const box=(w,h,d,c,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m};
  if(bereich==="Zäune"){for(let i=0;i<6;i++)box(k*.1,k*.55,k*.06,"#9aa19d",-k*.4+i*k*.16,k*.3,0);
    box(k*.95,k*.06,k*.08,"#6f7672",0,k*.18,0);box(k*.95,k*.06,k*.08,"#6f7672",0,k*.42,0)}
  else if(bereich==="Dach"){const sh=new T.Shape([new T.Vector2(-k*.45,0),new T.Vector2(k*.45,0),new T.Vector2(0,k*.45)]);
    const m=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:k*.7,bevelEnabled:false}),mat("#b0472d"));m.position.z=-k*.35;m.castShadow=true;g.add(m)}
  else if(bereich==="Fliesen"){for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(k*.28,k*.05,k*.28,(i+j)%2?"#8c918e":"#efe9df",(i-1)*k*.3,k*.03,(j-1)*k*.3)}
  else if(bereich==="Garten & Landschaft"){[[-.25,-.15,1],[.25,.1,.8],[0,.3,.65]].forEach(([x,z,f])=>{box(k*.06,k*.2*f,k*.06,"#6b4a2f",x*k,k*.1*f,z*k);
    const c=new T.Mesh(new T.ConeGeometry(k*.18*f,k*.5*f,12),mat("#4f9a2e"));c.position.set(x*k,k*(.2+.25)*f,z*k);c.castShadow=true;g.add(c)})}
  else if(bereich==="Verblender"||bereich==="Klinker"){for(let r=0;r<5;r++)for(let i=0;i<4;i++)box(k*.2,k*.09,k*.12,r%2?"#a4532e":"#b8653c",(i-1.5)*k*.22+(r%2)*k*.11,k*.05+r*k*.1,0)}
  else box(k*.5,k*.5,k*.5,O,0,k*.25,0);
  return g;
}

// Zaunhaus nach Fotos: zwei Schuppen, offener Durchgang mit Schiebe-Elementen, Satteldach (links dunkel, rechts rot), Giebelschild
function zaunhaus(){
  const g=new T.Group(),mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.6,...o});
  const box=(w,h,d,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);return b};
  const zink=mat("#b9bfc3",{metalness:.6,roughness:.4}),holz=mat("#8a5a35",{roughness:.8});
  const W=2.8,D=1.9,EH=2.35,RH=3.5;              // halbe Breite/Tiefe, Traufe, First
  box(1.5,EH,D*2,mat("#4b5257"),-2.05,EH/2,0);box(1.5,EH,D*2,mat("#aab1b6"),2.05,EH/2,0);
  for(const x of [-1.3,1.3])for(const z of [-D,D])box(.12,EH,.12,zink,x,EH/2,z);
  box(2.6,.12,D*2,zink,0,EH-.06,0);               // Laufschienen oben
  for(const s of [-1,1])for(let i=0;i<5;i++){const x=s*(.5+i*.18);
    box(.05,2.05,D*2-.3,holz,x,1.1,0);box(.07,2.15,.07,zink,x,1.1,D-.15);box(.07,2.15,.07,zink,x,1.1,-D+.15)}
  const run=W+.25,len=Math.hypot(run,RH-EH)+.05,a=Math.atan2(RH-EH,run);
  [[-1,"#2f3336"],[1,"#8e3b2a"]].forEach(([s,c])=>{const b=box(len,.1,D*2+.5,mat(c),s*run/2,(EH+RH)/2+.05,0);b.rotation.z=-s*a});
  const tri=new T.ShapeGeometry(new T.Shape([new T.Vector2(-W,0),new T.Vector2(W,0),new T.Vector2(0,RH-EH)]));
  const uv=tri.attributes.uv,pos=tri.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+W)/(2*W),pos.getY(i)/(RH-EH));
  const c=document.createElement("canvas");c.width=512;c.height=128;const x=c.getContext("2d"),gr=x.createLinearGradient(0,0,0,128);
  gr.addColorStop(0,"#9cc25a");gr.addColorStop(1,"#4f8a2e");x.fillStyle=gr;x.fillRect(0,0,512,128);
  x.fillStyle="#fff";x.font="800 46px Inter,Arial,sans-serif";x.textAlign="center";x.fillText("Zaunhaus",256,112);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  for(const z of [-D-.01,D+.01]){const m=new T.Mesh(tri,new T.MeshStandardMaterial({map:tx,roughness:.7,side:T.DoubleSide}));m.position.set(0,EH,z);if(z<0)m.rotation.y=Math.PI;g.add(m)}
  return g;
}

function label(text,bg,fg){
  const c=document.createElement("canvas"),x=c.getContext("2d"),f=64,font=`800 ${f}px "Barlow Condensed",Impact,sans-serif`;
  x.font=font;const w=Math.ceil(x.measureText(text).width)+f;c.width=w;c.height=f*1.6;x.font=font;
  x.fillStyle=bg;x.beginPath();x.roundRect(0,0,w,c.height,f*.35);x.fill();
  x.fillStyle=fg;x.textAlign="center";x.textBaseline="middle";x.fillText(text,w/2,c.height/2+4);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const sp=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,toneMapped:false}));sp.userData.a=w/c.height;sp.renderOrder=10;return sp;
}

function gradTex(){const c=document.createElement("canvas");c.width=4;c.height=128;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,128);
  g.addColorStop(0,"#000");g.addColorStop(.6,"#444");g.addColorStop(1,"#fff");x.fillStyle=g;x.fillRect(0,0,4,128);return new T.CanvasTexture(c)}
