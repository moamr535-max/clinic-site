/* عارض ثلاثي الأبعاد: ضرس وزرعة أسنان (نماذج مبنية برمجيًا بـ three.js) */
(function(){
const box=document.getElementById('viewer'); if(!box) return;
const cv=document.getElementById('cv');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let started=false;
function load(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function start(){
 if(started) return; started=true;
 load('vendor/three.min.js').then(init).catch(()=>document.documentElement.classList.add('no3d'));
}
addEventListener('load',()=>setTimeout(start,500));
new IntersectionObserver((es,o)=>{if(es.some(e=>e.isIntersecting)){start();o.disconnect()}},{rootMargin:'200px'}).observe(box);

function init(){box.dataset.init='1';
 const T=window.THREE; let renderer;
 try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){document.documentElement.classList.add('no3d');return}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 renderer.outputEncoding=T.sRGBEncoding;
 const scene=new T.Scene(), cam=new T.PerspectiveCamera(30,1,.1,50); cam.position.set(0,0,8.6);
 scene.add(new T.HemisphereLight(0xdff3f5,0x1a3f55,.55));
 const k=new T.DirectionalLight(0xffffff,1.05);k.position.set(3,4,5);scene.add(k);
 const r=new T.DirectionalLight(0x9fe0da,.7);r.position.set(-4,1,-3);scene.add(r);

 const enamel=new T.MeshPhysicalMaterial({color:0xf1efe8,roughness:.3,clearcoat:1,clearcoatRoughness:.12,sheen:.3});
 const dentin=new T.MeshStandardMaterial({color:0xd9bf8f,roughness:.6});
 const metal=new T.MeshStandardMaterial({color:0xaab6bf,roughness:.28,metalness:.55});
 const gum=new T.MeshStandardMaterial({color:0xe58f98,roughness:.6});

 function lathe(pts,seg,mat){const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg||48);return new T.Mesh(g,mat)}
 function crown(mat,s){
  const prof=[[0,-.55],[.40,-.55],[.56,-.36],[.70,-.05],[.78,.30],[.74,.58],[.55,.76],[.3,.82],[0,.82]];
  const curve=new T.SplineCurve(prof.map(p=>new T.Vector2(p[0],p[1])));
  const pts=curve.getPoints(40).map(v=>[Math.max(0,v.x),v.y]);
  const m=lathe(pts,64,mat), pos=m.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i); const rr=Math.hypot(x,z), th=Math.atan2(z,x);
   if(y>.3){const w=Math.min(1,(y-.3)/.4); y+=w*(.1*Math.cos(2*th+.4)+.05*Math.cos(4*th)); if(rr<.5) y-=w*.14*(1-rr/.5)}
   pos.setXYZ(i,x*1.06,y,z*.88);
  }
  m.geometry.computeVertexNormals(); m.scale.setScalar(s||1); return m;
 }
 function root(x,tilt){const m=lathe([[0,0],[.27,0],[.23,-.5],[.13,-.95],[.04,-1.25],[0,-1.32]],32,dentin);m.position.set(x,-.5,0);m.rotation.z=tilt;m.scale.z=.85;return m}
 const tooth=new T.Group(); tooth.add(crown(enamel));
 tooth.add(root(-.3,.1),root(.3,-.1)); tooth.position.y=.15;

 const implant=new T.Group();
 const pts=[[0,-1.55],[.1,-1.52],[.2,-1.35]];
 for(let i=0;i<9;i++){const y=-1.3+i*.15;pts.push([.3,y],[.2,y+.075])}
 pts.push([.3,.05],[.3,.12],[0,.12]);
 const screw=lathe(pts,40,metal); screw.position.y=-.3; implant.add(screw);
 const ab=lathe([[0,.0],[.24,0],[.2,.28],[.17,.34],[0,.34]],32,metal); ab.position.y=-.18+.0; implant.add(ab);
 const cr=crown(enamel,.78); cr.position.y=.62; implant.add(cr);
 const g=lathe([[.9,-.1],[.62,-.1],[.5,.1],[.52,.34],[.9,.34]],48,gum); g.position.y=-.15; g.material.side=T.DoubleSide; 
 implant.position.y=.0; implant.scale.setScalar(.92);

 const models={tooth,implant}; let cur='tooth'; scene.add(tooth);
 const stage=new T.Group(); scene.add(stage);
 let ry=-.5,rx=.08,vy=reduce?0:.006,drag=false,lx=0,ly=0,vis=true,raf=0;
 function setSize(){const w=box.clientWidth,h=box.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();draw()}
 function draw(){const m=models[cur];m.rotation.y=ry;m.rotation.x=rx;renderer.render(scene,cam)}
 function loop(){raf=0;if(!vis||document.hidden)return;if(!drag){ry+=vy; if(reduce) vy*=.9; else vy+=(.006-vy)*.02}draw();if(!reduce||drag||Math.abs(vy)>.0005)raf=requestAnimationFrame(loop)}
 function kick(){if(!raf&&vis)raf=requestAnimationFrame(loop)}
 new ResizeObserver(setSize).observe(box); setSize();
 new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis)kick()}).observe(box);
 document.addEventListener('visibilitychange',kick);
 cv.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(e.pointerId);kick()});
 cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;ry+=dx*.012;rx=Math.max(-.7,Math.min(.7,rx+dy*.008));vy=dx*.012;kick()});
 const up=()=>{drag=false;kick()};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{
  scene.remove(models[cur]);cur=b.dataset.m;scene.add(models[cur]);
  box.querySelectorAll('[data-m]').forEach(x=>x.classList.toggle('on',x===b));kick();draw()});
 document.documentElement.classList.add('has3d'); box.dataset.ready='1'; kick();
}
})();
