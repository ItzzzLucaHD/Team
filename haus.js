// 3D-Schnitthaus für die Dämmung: jeder Dämmbereich ist anklickbar (Vorderseite aufgeschnitten)
import * as T from "./three.module.min.js";

export const ZONEN=[
  {id:"dach",name:"Dach",info:"Zwischen-, Unter- oder Aufsparrendämmung",farbe:"#e8b84a"},
  {id:"decke",name:"Oberste Geschossdecke",info:"Dämmung auf der Decke zum kalten Dachboden",farbe:"#f1d27a"},
  {id:"aussenwand",name:"Außenwand",info:"Wärmedämmverbundsystem (WDVS) oder Kerndämmung",farbe:"#f4a6a0"},
  {id:"innenwand",name:"Innenwand",info:"Schall- und Wärmedämmung in Trennwänden",farbe:"#b9d98a"},
  {id:"kellerdecke",name:"Kellerdecke",info:"Dämmplatten unter der Decke zum unbeheizten Keller",farbe:"#9cc8e8"},
  {id:"perimeter",name:"Perimeter & Bodenplatte",info:"Druckfeste Dämmung an Kellerwänden und unter der Bodenplatte",farbe:"#7fb0a0"},
];

export function start({canvas,onPick=()=>{},reduced=false}){
  const r=new T.WebGLRenderer({canvas,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const scene=new T.Scene();scene.background=new T.Color("#F5F7F6");
  const cam=new T.PerspectiveCamera(35,1,.1,300);
  scene.add(new T.HemisphereLight("#ffffff","#8a8f7a",2.2));const sun=new T.DirectionalLight("#fff4e6",2.2);sun.position.set(12,20,16);scene.add(sun);
  const zm=new Map(ZONEN.map(z=>[z.id,[]]));
  const box=(w,h,d,c,x,y,z,zone)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.85}));
    m.position.set(x,y,z);scene.add(m);if(zone){m.userData.zone=zone;m.userData.c=c;zm.get(zone).push(m)}return m};
  const W=5,D=4,G=2.8,K=-2.5,t=.3,ins=.22;        // halbe Breite/Tiefe, Geschosshöhe, Kellerunterkante, Wand, Dämmstärke
  const Z=id=>ZONEN.find(z=>z.id===id).farbe,mauer="#d9d2c5",beton="#b8b8b4";
  // Erdreich ringsum, vorne offen (Schnitt)
  for(const [w,d,x,z] of [[34,14,0,-D-7.4],[12,D*2+.4,-W-6.4,0],[12,D*2+.4,W+6.4,0]]){box(w,3,d,"#8a6a4a",x,-1.5,z);box(w,.06,d,"#7fa65a",x,.03,z)}
  box(W*2+1.2,.4,D*2+.4,beton,0,K-.2,0);box(W*2+1.2,.16,D*2+.4,Z("perimeter"),0,K-.48,0,"perimeter");   // Bodenplatte + Dämmung darunter
  // Kellerwände (hinten, seitlich) mit Perimeterdämmung außen
  box(W*2,-K,t,beton,0,K/2,-D);box(W*2+2*ins,-K,ins,Z("perimeter"),0,K/2,-D-t/2-ins/2,"perimeter");
  for(const s of [-1,1]){box(t,-K,D*2,beton,s*W,K/2,0);box(ins,-K,D*2,Z("perimeter"),s*(W+t/2+ins/2),K/2,0,"perimeter")}
  // Kellerdecke mit Dämmung unterseitig
  box(W*2,.22,D*2,beton,0,.11,0);box(W*2-t,ins,D*2-t/2,Z("kellerdecke"),0,-ins/2,0,"kellerdecke");
  // Zwei Geschosse: Außenwände mit WDVS, Zwischendecke, Innenwand
  for(let f=0;f<2;f++){const y0=.22+f*G,h=G-.22,yc=y0+h/2;
    box(W*2,h,t,mauer,0,yc,-D);box(W*2+2*(t/2+ins),h,ins,Z("aussenwand"),0,yc,-D-t/2-ins/2,"aussenwand");
    for(const s of [-1,1]){box(t,h,D*2,mauer,s*W,yc,0);box(ins,h,D*2+ins,Z("aussenwand"),s*(W+t/2+ins/2),yc,-ins/2,"aussenwand")}
    box(.18,h,D*2-t,Z("innenwand"),.6,yc,0,"innenwand");
    if(f)box(W*2,.22,D*2,beton,0,y0-.11,0);
    // Fenster in der Rückwand
    for(const x of [-2.6,2.6])box(1.3,1.3,t+2*ins+.04,"#9fc3dc",x,y0+1.4,-D)}
  // Oberste Geschossdecke mit Dämmung obenauf
  const yd=.22+2*G;box(W*2,.22,D*2,beton,0,yd+.11,0);box(W*2-t,.2,D*2-t,Z("decke"),0,yd+.32,0,"decke");
  // Satteldach (First parallel zur Breite): Dämmung unter der Eindeckung
  const rh=2.6,run=D+.6,len=Math.hypot(run,rh),a=Math.atan2(rh,run);
  for(const s of [-1,1]){const g=new T.Group();g.position.set(0,yd+.22+rh/2,s*run/2);g.rotation.x=s*a;scene.add(g);
    const dz=box(W*2+.8,.22,len,Z("dach"),0,-.02,0,"dach");g.add(dz);const ziegel=box(W*2+1,.12,len+.1,"#a5452f",0,.17,0,"dach");g.add(ziegel)}
  const gie=new T.Shape([new T.Vector2(-run,0),new T.Vector2(run,0),new T.Vector2(0,rh)]);
  for(const s of [-1,1]){const m=new T.Mesh(new T.ShapeGeometry(gie),new T.MeshStandardMaterial({color:mauer,side:T.DoubleSide}));m.rotation.y=Math.PI/2;m.position.set(s*W,yd+.22,0);scene.add(m)}

  // Kamera: Ziehen dreht, Rad/zwei Finger zoomen
  const st={th:.55,ph:1.15,r:30},goal={...st},tgt=new T.Vector3(0,2.2,0);
  const hoch=()=>canvas.clientWidth<canvas.clientHeight,R0=()=>hoch()?62:30;
  // Platz für die Liste: am PC rechts, am Handy unten (Haus dann kleiner und weiter oben)
  const mitte=()=>{tgt.set(canvas.clientWidth>800?3.2:0,hoch()?-4.5:2.2,0);if(!st.ok){st.r=goal.r=R0();st.ok=1}};
  const place=()=>{cam.position.set(tgt.x+st.r*Math.sin(st.ph)*Math.sin(st.th),tgt.y+st.r*Math.cos(st.ph),tgt.z+st.r*Math.sin(st.ph)*Math.cos(st.th));cam.lookAt(tgt)};
  const clamp=()=>{goal.th=Math.max(-1.3,Math.min(1.3,goal.th));goal.ph=Math.max(.5,Math.min(1.62,goal.ph));goal.r=Math.max(12,Math.min(75,goal.r))};
  let sel=null,hov=null,raf=0,alive=true;
  const paint=()=>zm.forEach((ms,id)=>ms.forEach(m=>m.material.emissive.set(id===sel?"#F26522":id===hov?"#7a3a12":"#000").multiplyScalar(id===sel?.55:id===hov?.6:0)));
  const frame=()=>{raf=0;if(!alive)return;const k=reduced?1:.15;let moving=false;
    for(const p of ["th","ph","r"]){const d=goal[p]-st[p];if(Math.abs(d)>1e-4){st[p]+=d*k;moving=true}}
    place();r.render(scene,cam);if(moving)draw()};
  const draw=()=>{if(!raf&&alive)raf=requestAnimationFrame(frame)};
  const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;mitte();r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();draw()};
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  const ray=new T.Raycaster(),hit=e=>{const b=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),cam);
    return ray.intersectObjects(scene.children,true).find(h=>h.object.userData.zone)?.object.userData.zone??null};
  const ptrs=new Map();let moved=0,pinch=0;
  canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved=0});
  canvas.addEventListener("pointermove",e=>{const p=ptrs.get(e.pointerId);
    if(!p){const z=hit(e);if(z!==hov){hov=z;canvas.style.cursor=z?"pointer":"";paint();draw()}return}
    const dx=e.clientX-p[0],dy=e.clientY-p[1];ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
    if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)goal.r*=pinch/d;pinch=d}
    else{goal.th-=dx*.006;goal.ph-=dy*.006}clamp();draw()});
  const up=e=>{ptrs.delete(e.pointerId);pinch=0};
  canvas.addEventListener("pointerup",e=>{up(e);if(moved<6){pick(hit(e))}});canvas.addEventListener("pointercancel",up);
  canvas.addEventListener("wheel",e=>{e.preventDefault();goal.r*=e.deltaY>0?1.1:.9;clamp();draw()},{passive:false});
  const pick=z=>{sel=z;paint();draw();onPick(z)};
  resize();place();draw();
  return{pick(z){sel=z;paint();draw()},reset(){Object.assign(goal,{th:.55,ph:1.15,r:R0()});draw()},
    stop(){alive=false;ro.disconnect();r.dispose()}};
}
