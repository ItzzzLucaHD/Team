// 3D-Schnitthaus für die Dämmung: jeder Dämmbereich ist anklickbar (Vorderseite aufgeschnitten)
import * as T from "./three.module.min.js";
import {RoomEnvironment} from "./addons/environments/RoomEnvironment.js";

// pin: Markerpunkt, cam: Kameraziel [th,ph,r,zielY] beim Antippen
export const ZONEN=[
  {id:"dach",name:"Dach",info:"Zwischen-, Unter- oder Aufsparrendämmung",farbe:"#e8b84a",pin:[-2.6,7.6,1.3],cam:[.45,1.0,24,6.4]},
  {id:"decke",name:"Oberste Geschossdecke",info:"Dämmung auf der Decke zum kalten Dachboden",farbe:"#e9cf6a",pin:[2.8,6.35,2.6],cam:[.2,1.02,20,5.6]},
  {id:"aussenwand",name:"Außenwand",info:"Wärmedämmverbundsystem (WDVS) oder Kerndämmung",farbe:"#f09a92",pin:[5.45,3.4,3.6],cam:[.85,1.25,24,3]},
  {id:"innenwand",name:"Innenwand",info:"Schall- und Wärmedämmung in Trennwänden",farbe:"#a9d27a",pin:[.6,4.4,3.6],cam:[.15,1.28,20,3]},
  {id:"kellerdecke",name:"Kellerdecke",info:"Dämmplatten unter der Decke zum unbeheizten Keller",farbe:"#8fc0e6",pin:[-2.4,-.2,3.6],cam:[.2,1.38,19,0]},
  {id:"perimeter",name:"Perimeter & Bodenplatte",info:"Druckfeste Dämmung an Kellerwänden und unter der Bodenplatte",farbe:"#6fae9c",pin:[5.45,-1.4,3.6],cam:[.8,1.3,24,-1.2]},
];

// Leinwand-Textur, wiederholbar
const tx=(w,h,f)=>{const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
const rausch=(x,w,h,n,a)=>{for(let i=0;i<n;i++){x.fillStyle=`rgba(${Math.random()<.5?"0,0,0":"255,255,255"},${Math.random()*a})`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}};
// UVs in Metern statt 0..1 je Fläche, damit Muster auf allen Bauteilen gleich groß sind
const uvMeter=(g,s)=>{const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    uv.setXY(i,(ax>ay&&ax>az?z:x)*s,(ay>ax&&ay>az?z:y)*s)}return g};

export function start({canvas,onPick=()=>{},reduced=false,leicht=false}){
  reduced||=leicht;
  // Ohne Grafikkarte (Citrix/Remote-Desktop rechnet per Software): keine Kantenglättung, Schatten, Umgebungslicht
  // und einfachere Materialien; Kamera springt statt zu fahren, damit nur wenige Bilder gerechnet und übertragen werden
  const r=new T.WebGLRenderer({canvas,antialias:!leicht});r.setPixelRatio(leicht?1:Math.min(devicePixelRatio,1.5));
  r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.shadowMap.enabled=!leicht;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;
  const scene=new T.Scene();scene.background=new T.Color("#eef2f0");
  if(!leicht){const pm=new T.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.45;pm.dispose()}
  const cam=new T.PerspectiveCamera(35,1,.1,300);
  scene.add(new T.HemisphereLight("#ffffff","#9a9a86",leicht?1.9:1.1));
  const sun=new T.DirectionalLight("#fff1dc",2.6);sun.position.set(14,22,18);sun.castShadow=!leicht;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:80});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;scene.add(sun);

  // Oberflächen
  const M=o=>{if(!leicht)return new T.MeshStandardMaterial({roughness:.9,...o});const{roughness,metalness,...l}=o;return new T.MeshLambertMaterial(l)};
  const putz=M({map:tx(256,256,(x,w,h)=>{x.fillStyle="#f3efe6";x.fillRect(0,0,w,h);rausch(x,w,h,5000,.06)})});
  const mauer=M({map:tx(256,256,(x,w,h)=>{x.fillStyle="#e7e0d2";x.fillRect(0,0,w,h);x.strokeStyle="#cfc5b3";x.lineWidth=3;
    for(let j=0;j<4;j++){x.beginPath();x.moveTo(0,j*64);x.lineTo(w,j*64);x.stroke();for(let i=0;i<2;i++){const X=i*128+(j%2)*64;x.beginPath();x.moveTo(X,j*64);x.lineTo(X,j*64+64);x.stroke()}}rausch(x,w,h,2500,.05)})});
  const beton=M({map:tx(256,256,(x,w,h)=>{x.fillStyle="#bdbcb7";x.fillRect(0,0,w,h);rausch(x,w,h,6000,.1)})});
  const ziegel=M({roughness:.7,map:tx(256,256,(x,w,h)=>{x.fillStyle="#9c3f2b";x.fillRect(0,0,w,h);
    for(let j=0;j<8;j++)for(let i=0;i<5;i++){const X=i*52+(j%2)*26,Y=j*32;x.fillStyle=`hsl(${8+Math.random()*6},${48+Math.random()*10}%,${34+Math.random()*7}%)`;x.beginPath();x.roundRect(X+2,Y+2,48,28,[2,2,12,12]);x.fill()}})});
  const holz=M({roughness:.6,map:tx(256,256,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=`hsl(32,${38+Math.random()*10}%,${58+Math.random()*8}%)`;x.fillRect(0,i*32,w,32);x.fillStyle="#0001";x.fillRect(0,i*32,w,2)}rausch(x,w,h,3000,.05)})});
  const gras=M({map:tx(256,256,(x,w,h)=>{x.fillStyle="#7ea45a";x.fillRect(0,0,w,h);for(let i=0;i<5000;i++){x.fillStyle=`hsl(${85+Math.random()*25},40%,${30+Math.random()*25}%)`;x.fillRect(Math.random()*w,Math.random()*h,1.5,4)}})});
  const erde=M({map:tx(256,256,(x,w,h)=>{x.fillStyle="#7a5a3e";x.fillRect(0,0,w,h);for(let i=0;i<700;i++){x.fillStyle=`hsl(30,${15+Math.random()*20}%,${25+Math.random()*30}%)`;x.beginPath();x.arc(Math.random()*w,Math.random()*h,1+Math.random()*3,0,7);x.fill()}})});
  const glas=M({color:"#9ec3dc",roughness:.08,metalness:.2}),weiss=M({color:"#f7f7f5",roughness:.5}),grau=M({color:"#55595c",roughness:.5,metalness:.4});
  // Dämmung: Zonenfarbe mit Wellenlinie (übliches Dämmsymbol)
  const daemm=c=>M({roughness:1,map:tx(128,128,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);x.strokeStyle="#ffffffb0";x.lineWidth=5;
    for(const y0 of [32,96]){x.beginPath();for(let X=0;X<=w;X+=2)x.lineTo(X,y0+Math.sin(X/w*Math.PI*4)*18);x.stroke()}rausch(x,w,h,800,.08)})});
  const zm=new Map(ZONEN.map(z=>[z.id,{mats:new Set(),meshes:[]}]));const ZM={};ZONEN.forEach(z=>{ZM[z.id]=daemm(z.farbe)});

  const box=(w,h,d,mat,x,y,z,zone,p=scene,sk=.9)=>{const m=new T.Mesh(uvMeter(new T.BoxGeometry(w,h,d),sk),mat);
    m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);if(zone){m.userData.zone=zone;zm.get(zone).meshes.push(m);zm.get(zone).mats.add(mat)}return m};
  const W=5,D=4,G=2.8,K=-2.5,t=.3,ins=.22,pu=.03;   // halbe Breite/Tiefe, Geschosshöhe, Kellerunterkante, Wand, Dämmung, Putz
  const putzZ=putz.clone();   // eigener Putz für die Fassade, damit er mit der Außenwand aufleuchtet

  // Gelände ringsum, vorne als Schnitt offen
  const erdreich=[];
  for(const [w,d,x,z] of [[40,16,0,-D-.4-8],[14,D*2+.4,-W-.6-7,0],[14,D*2+.4,W+.6+7,0]])erdreich.push(box(w,3,d,erde,x,-1.53,z,null,scene,.5),box(w,.06,d,gras,x,.0,z,null,scene,.35));
  box(40,.2,30,gras,0,-3.2,-2,null,scene,.35).receiveShadow=true;   // Boden unter dem Schnitt
  // Keller: Bodenplatte, Wände, Perimeterdämmung
  box(W*2+1.2,.4,D*2+.4,beton,0,K-.2,0);box(W*2+1.2,.18,D*2+.4,ZM.perimeter,0,K-.49,0,"perimeter");
  box(W*2,-K,t,beton,0,K/2,-D);box(W*2+2*ins,-K,ins,ZM.perimeter,0,K/2,-D-t/2-ins/2,"perimeter");
  for(const s of [-1,1]){box(t,-K,D*2,beton,s*W,K/2,0);box(ins,-K,D*2+ins,ZM.perimeter,s*(W+t/2+ins/2),K/2,-ins/2,"perimeter")}
  box(W*2-t,.05,D*2-t/2,beton,0,K+.02,0);
  // Kellerdecke mit Dämmung unterseitig
  box(W*2,.22,D*2,beton,0,.11,0);box(W*2-t,ins,D*2-t/2,ZM.kellerdecke,0,-ins/2,t/4,"kellerdecke");
  // Sockel (Spritzwasserbereich) außen
  box(W*2+2*(t/2+ins+pu),.45,pu,grau,0,.2,-D-t/2-ins-pu/2);for(const s of [-1,1])box(pu,.45,D*2+ins,grau,s*(W+t/2+ins+pu/2),.2,-ins/2);
  // Zwei Geschosse
  for(let f=0;f<2;f++){const y0=.22+f*G,h=G-.22,yc=y0+h/2;
    box(W*2,h,t,mauer,0,yc,-D);box(W*2+2*(t/2+ins),h,ins,ZM.aussenwand,0,yc,-D-t/2-ins/2,"aussenwand");
    box(W*2+2*(t/2+ins+pu),h,pu,putzZ,0,yc,-D-t/2-ins-pu/2,"aussenwand");
    for(const s of [-1,1]){box(t,h,D*2,mauer,s*W,yc,0);box(ins,h,D*2+ins,ZM.aussenwand,s*(W+t/2+ins/2),yc,-ins/2,"aussenwand");
      box(pu,h,D*2+ins,putzZ,s*(W+t/2+ins+pu/2),yc,-ins/2,"aussenwand")}
    box(.12,h,D*2-t,mauer,.6,yc,0);box(.06,h,D*2-t,ZM.innenwand,.6,yc,0,"innenwand");   // Ständerwand mit Dämmkern
    box(W*2-t,.04,D*2-t/2,holz,0,y0+.02,t/4);
    if(f)box(W*2,.22,D*2,beton,0,y0-.11,0);
    // Fenster: Rückwand und Seiten, mit Rahmen und Fensterbank
    // Fenster außen auf der Fassade (Glas, Rahmen, Sprosse, Fensterbank)
    const fen=(w,x,z,dreh)=>{const g=new T.Group();g.position.set(x,y0+1.45,z);g.rotation.y=dreh;scene.add(g);
      box(w,1.25,.03,glas,0,0,0,null,g);box(w+.16,.09,.08,weiss,0,.67,0,null,g);box(w+.16,.09,.08,weiss,0,-.67,0,null,g);
      for(const s of [-1,1])box(.09,1.43,.08,weiss,s*(w/2+.035),0,0,null,g);box(.06,1.25,.07,weiss,0,0,0,null,g);box(w+.3,.05,.2,grau,0,-.74,.1,null,g)};
    const aus=t/2+ins+pu+.02;for(const x of [-2.8,2.6])fen(1.3,x,-D-aus,Math.PI);for(const s of [-1,1])fen(1.1,s*(W+aus),-1.2,s*Math.PI/2)}
  // Oberste Geschossdecke mit Dämmung obenauf
  const yd=.22+2*G;box(W*2,.22,D*2,beton,0,yd+.11,0);box(W*2-t,.2,D*2-t,ZM.decke,0,yd+.32,0,"decke");
  // Satteldach: Sparren-Dämmung unter Ziegeln, Dachüberstand, Giebel
  const rh=2.8,run=D+.75,len=Math.hypot(run,rh),a=Math.atan2(rh,run);
  for(const s of [-1,1]){const g=new T.Group();g.position.set(0,yd+.22+rh/2,s*run/2);g.rotation.x=s*a;scene.add(g);
    const b=s>0?.5:1,ox=s>0?-(W*2+1.4)/4:0;   // vorne nur die linke Hälfte: Blick auf Dachboden und Decke
    box((W*2+.7)*b,.24,len,ZM.dach,ox,-.04,0,"dach",g);box((W*2+1.3)*b,.06,len+.05,weiss,ox,.11,0,null,g);box((W*2+1.4)*b,.1,len+.25,ziegel,ox,.19,.06*s,"dach",g,.6);
    const rinne=new T.Mesh(new T.CylinderGeometry(.1,.1,(W*2+1.4)*b,12),grau);rinne.rotation.z=Math.PI/2;rinne.position.set(ox,.05,s*(len/2+.16));rinne.castShadow=true;g.add(rinne)}
  box(.2,.18,W*2+1.4,ziegel,0,yd+.22+rh+.06,0).rotation.y=Math.PI/2;   // First
  const gie=new T.Shape([new T.Vector2(-run+.4,0),new T.Vector2(run-.4,0),new T.Vector2(0,rh-.25)]);
  for(const s of [-1,1]){const m=new T.Mesh(new T.ExtrudeGeometry(gie,{depth:t+ins+pu,bevelEnabled:false}),putz);m.rotation.y=Math.PI/2;
    m.position.set(s>0?W-t/2:-W-t/2-ins-pu,yd+.22,0);m.castShadow=m.receiveShadow=true;scene.add(m)}
  box(.7,1.6,.7,mauer,-2.4,yd+rh+.3,-1.4);box(.82,.1,.82,grau,-2.4,yd+rh+1.12,-1.4);   // Schornstein
  sun.shadow.needsUpdate=true;r.shadowMap.needsUpdate=true;

  // Nummern-Marker (HTML über der Szene)
  const lay=document.createElement("div");lay.className="hpins";canvas.after(lay);
  const pins=ZONEN.map((z,i)=>{const b=document.createElement("button");b.className="hpin";b.textContent=i+1;b.style.setProperty("--c",z.farbe);
    b.setAttribute("aria-label",z.name);b.onclick=()=>pick(z.id);lay.append(b);return[b,new T.Vector3(...z.pin)]});
  const pinsSetzen=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;
    pins.forEach(([b,v])=>{const p=v.clone().project(cam);b.style.transform=`translate(${(p.x+1)/2*w}px,${(1-p.y)/2*h}px) translate(-50%,-50%)`})};

  // Kamera: Ziehen dreht, Rad/zwei Finger zoomen; Antippen fährt zum Bereich
  const hoch=()=>canvas.clientWidth<canvas.clientHeight,R0=()=>hoch()?62:30;
  const st={th:.55,ph:1.15,r:30,y:2.2},goal={...st},tgt=new T.Vector3();
  // Platz für die Liste: am PC rechts, am Handy unten (Haus dann kleiner und weiter oben)
  const dx=()=>canvas.clientWidth>800?3.2:0,dy=()=>hoch()?-6.7:0;
  const place=()=>{tgt.set(dx(),st.y+dy(),0);cam.position.set(tgt.x+st.r*Math.sin(st.ph)*Math.sin(st.th),tgt.y+st.r*Math.cos(st.ph),tgt.z+st.r*Math.sin(st.ph)*Math.cos(st.th));cam.lookAt(tgt)};
  const clamp=()=>{goal.th=Math.max(-1.3,Math.min(1.3,goal.th));goal.ph=Math.max(.5,Math.min(1.55,goal.ph));goal.r=Math.max(10,Math.min(75,goal.r))};
  let sel=null,hov=null,raf=0,alive=true,first=true;
  const grau2=new T.Color("#c9cbc7");
  const paint=()=>zm.forEach(({mats},id)=>mats.forEach(m=>{m.userData.c??=m.color.clone();
    m.color.copy(m.userData.c);if(sel&&id!==sel&&m!==putzZ)m.color.lerp(grau2,.75);
    m.emissive.copy(m.userData.c).multiplyScalar(id===sel?.3:id===hov?.18:0)}));   // in der eigenen Farbe aufhellen, Orange würde sie verfälschen
  // Perimeterdämmung liegt im Erdreich: dafür Erde ausblenden
  const erdeZeigen=()=>{const v=sel!=="perimeter";if(erdreich[0].visible!==v){erdreich.forEach(m=>m.visible=v);r.shadowMap.needsUpdate=true}};
  let last=0;
  const frame=()=>{raf=0;if(!alive)return;if(leicht&&performance.now()-last<66){raf=requestAnimationFrame(frame);return}last=performance.now();const k=reduced?1:.12;let moving=false;
    for(const p of ["th","ph","r","y"]){const d=goal[p]-st[p];if(Math.abs(d)>1e-4){st[p]+=d*k;moving=true}}
    if(leicht){const lo=performance.now()-tIn<300,pr=lo?.4:1;if(r.getPixelRatio()!==pr)r.setPixelRatio(pr);if(lo){clearTimeout(scharf);scharf=setTimeout(draw,350)}}
    place();r.render(scene,cam);pinsSetzen();if(moving)draw()};
  const draw=()=>{if(!raf&&alive)raf=requestAnimationFrame(frame)};
  const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(first){st.r=goal.r=R0();first=false}
    r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();draw()};
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  const ray=new T.Raycaster(),hit=e=>{const b=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),cam);
    return ray.intersectObjects(scene.children,true).find(h=>h.object.userData.zone)?.object.userData.zone??null};
  const ptrs=new Map();let moved=0,pinch=0;
  canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved=0});
  // Einfache Grafik: beim Ziehen/Zoomen grob zeichnen (Auflösung kostet am meisten), danach ein scharfes Bild
  let tIn=0,scharf=0;const anfassen=()=>{tIn=performance.now()};canvas.addEventListener("pointermove",()=>{if(ptrs.size)anfassen()});canvas.addEventListener("wheel",anfassen);
  canvas.addEventListener("pointermove",e=>{const p=ptrs.get(e.pointerId);
    if(!p){const z=hit(e);if(z!==hov){hov=z;canvas.style.cursor=z?"pointer":"";paint();draw()}return}
    const mx=e.clientX-p[0],my=e.clientY-p[1];ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(mx)+Math.abs(my);
    if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)goal.r*=pinch/d;pinch=d}
    else{goal.th-=mx*.006;goal.ph-=my*.006}clamp();draw()});
  const up=e=>{ptrs.delete(e.pointerId);pinch=0};
  canvas.addEventListener("pointerup",e=>{up(e);if(moved<6)pick(hit(e))});canvas.addEventListener("pointercancel",up);
  canvas.addEventListener("wheel",e=>{e.preventDefault();goal.r*=e.deltaY>0?1.1:.9;clamp();draw()},{passive:false});
  const fahren=z=>{const c=ZONEN.find(x=>x.id===z)?.cam;if(c)Object.assign(goal,{th:c[0],ph:c[1],r:hoch()?c[2]*1.9:c[2],y:c[3]})};
  const pick=z=>{sel=z;fahren(z);paint();erdeZeigen();draw();onPick(z)};
  resize();place();draw();
  return{pick(z){sel=z;fahren(z);paint();erdeZeigen();draw()},reset(){Object.assign(goal,{th:.55,ph:1.15,r:R0(),y:2.2});draw()},
    stop(){alive=false;ro.disconnect();lay.remove();r.dispose()}};
}
