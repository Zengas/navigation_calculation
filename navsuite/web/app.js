/* Navigation Suite interface: calculators, chart, routes, paste, input checks.
   1 Place and drag points on the map, 2 Saved and recent routes, 4 Paste coordinates, 6 Input checks.
   The maths is live (ellipsoidal rhumb line, Vincenty great circle) so every number on screen is real. */
(function(){
const D=Math.PI/180,A=6378137,F=1/298.257223563,B=A*(1-F),E2=F*(2-F),E=Math.sqrt(E2),NMm=1852;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const wrap=x=>((x%360)+540)%360-180,norm360=x=>((x%360)+360)%360;

/* ---------- geodesy ---------- */
const psi=p=>Math.log(Math.tan(Math.PI/4+p/2))-E*Math.atanh(E*Math.sin(p));
const merR=p=>A*(1-E2)/Math.pow(1-E2*Math.sin(p)**2,1.5);
function merArc(p){const n=200,h=p/n;let s=0;for(let i=0;i<=n;i++){const w=i===0||i===n?1:(i%2?4:2);s+=w*merR(i*h)}return s*h/3}
function rhumbInv(la1,lo1,la2,lo2){
  const p1=la1*D,p2=la2*D,dl=wrap(lo2-lo1)*D,dps=psi(p2)-psi(p1);
  if(Math.abs(dps)<1e-10){const p=(p1+p2)/2,N=A/Math.sqrt(1-E2*Math.sin(p)**2);return{dist:Math.abs(dl)*N*Math.cos(p)/NMm,az:dl>=0?90:270}}
  const az=Math.atan2(dl,dps);
  return{dist:Math.abs(merArc(p2)-merArc(p1))/Math.abs(Math.cos(az))/NMm,az:norm360(az/D)};
}
function rhumbDir(la1,lo1,dNM,azd){
  const p1=la1*D,az=azd*D,s=dNM*NMm,ca=Math.cos(az),sa=Math.sin(az);
  if(Math.abs(ca)<1e-9){const N=A/Math.sqrt(1-E2*Math.sin(p1)**2);return{lat:la1,lon:wrap(lo1+s*sa/(N*Math.cos(p1))/D)}}
  const target=merArc(p1)+s*ca;let p=p1+s*ca/A;
  for(let i=0;i<10;i++){p-=(merArc(p)-target)/merR(p)}
  p=Math.max(-1.5707,Math.min(1.5707,p));
  return{lat:p/D,lon:wrap(lo1+Math.tan(az)*(psi(p)-psi(p1))/D)};
}
const kk=u2=>[1+u2/16384*(4096+u2*(-768+u2*(320-175*u2))),u2/1024*(256+u2*(-128+u2*(74-47*u2)))];
function vInv(la1,lo1,la2,lo2){
  const L=wrap(lo2-lo1)*D,U1=Math.atan((1-F)*Math.tan(la1*D)),U2=Math.atan((1-F)*Math.tan(la2*D));
  const sU1=Math.sin(U1),cU1=Math.cos(U1),sU2=Math.sin(U2),cU2=Math.cos(U2);
  let lam=L,lamP,it=0,sinS,cosS,sig,sinA,cos2A,c2;
  do{const sl=Math.sin(lam),cl=Math.cos(lam);
    sinS=Math.hypot(cU2*sl,cU1*sU2-sU1*cU2*cl);if(sinS===0)return{dist:0,az1:0,az2:0};
    cosS=sU1*sU2+cU1*cU2*cl;sig=Math.atan2(sinS,cosS);sinA=cU1*cU2*sl/sinS;cos2A=1-sinA*sinA;
    c2=cos2A?cosS-2*sU1*sU2/cos2A:0;const C=F/16*cos2A*(4+F*(4-3*cos2A));lamP=lam;
    lam=L+(1-C)*F*sinA*(sig+C*sinS*(c2+C*cosS*(-1+2*c2*c2)));
  }while(Math.abs(lam-lamP)>1e-12&&++it<200);
  const[Ak,Bk]=kk(cos2A*(A*A-B*B)/(B*B));
  const ds=Bk*sinS*(c2+Bk/4*(cosS*(-1+2*c2*c2)-Bk/6*c2*(-3+4*sinS*sinS)*(-3+4*c2*c2)));
  const sl=Math.sin(lam),cl=Math.cos(lam);
  return{dist:B*Ak*(sig-ds)/NMm,az1:norm360(Math.atan2(cU2*sl,cU1*sU2-sU1*cU2*cl)/D),az2:norm360(Math.atan2(cU1*sl,-sU1*cU2+cU1*sU2*cl)/D)};
}
function vDir(la1,lo1,az1d,sNM){
  const s=sNM*NMm,a1=az1d*D,sa1=Math.sin(a1),ca1=Math.cos(a1),tU1=(1-F)*Math.tan(la1*D),cU1=1/Math.sqrt(1+tU1*tU1),sU1=tU1*cU1;
  const sig1=Math.atan2(tU1,ca1),sinA=cU1*sa1,cos2A=1-sinA*sinA,[Ak,Bk]=kk(cos2A*(A*A-B*B)/(B*B));
  let sig=s/(B*Ak),sigP,it=0,c2,sS,cS;
  do{c2=Math.cos(2*sig1+sig);sS=Math.sin(sig);cS=Math.cos(sig);
    const ds=Bk*sS*(c2+Bk/4*(cS*(-1+2*c2*c2)-Bk/6*c2*(-3+4*sS*sS)*(-3+4*c2*c2)));sigP=sig;sig=s/(B*Ak)+ds;
  }while(Math.abs(sig-sigP)>1e-12&&++it<200);
  const tmp=sU1*sS-cU1*cS*ca1,lat2=Math.atan2(sU1*cS+cU1*sS*ca1,(1-F)*Math.hypot(sinA,tmp));
  const lam=Math.atan2(sS*sa1,cU1*cS-sU1*sS*ca1),C=F/16*cos2A*(4+F*(4-3*cos2A));
  const L=lam-(1-C)*F*sinA*(sig+C*sS*(c2+C*cS*(-1+2*c2*c2)));
  return{lat:lat2/D,lon:wrap(lo1+L/D),az:norm360(Math.atan2(sinA,-tmp)/D)};
}

/* ---------- formatting ---------- */
const split=v=>{const t=Math.round(Math.abs(v)*600);return{d:Math.floor(t/600),m:(t%600)/10}};
const fLat=v=>{const q=split(v);return String(q.d).padStart(2,'0')+'°'+q.m.toFixed(1).padStart(4,'0')+'′ '+(v<0?'S':'N')};
const fLon=v=>{const q=split(v);return String(q.d).padStart(3,'0')+'°'+q.m.toFixed(1).padStart(4,'0')+'′ '+(v<0?'W':'E')};
const f1=v=>v.toFixed(1),deg3=v=>{const x=norm360(v);return(x>=359.95?0:x).toFixed(1).padStart(5,'0')};
const dur=h=>{let m=Math.round(h*60);const hh=Math.floor(m/60);m%=60;return hh?`${hh} h ${m} min`:`${m} min`};
const rd=(v,u,k,m)=>`<div class="read ${m?'mag':''}"><div class="v">${v}<small>${u}</small></div><div class="k">${k}</div></div>`;

/* ---------- state ---------- */
const state={dep:{lat:40+38.4/60,lon:-(8+39/60)},arr:{lat:39+27.3/60,lon:-(31+11.1/60)},dist:1000,az:270,speed:6,legs:12,depName:'Aveiro',arrName:'Santa Cruz das Flores'};
let dv={};                       // derived numbers
const curMode=()=>($('[data-pick].on')||{dataset:{pick:'course'}}).dataset.pick;
const same=(a,b)=>Math.abs(a.lat-b.lat)<1e-7&&Math.abs(a.lon-b.lon)<1e-7;

function derive(){
  const m=curMode(),s=state;
  if(m==='arrive'){const r=rhumbDir(s.dep.lat,s.dep.lon,s.dist,s.az);s.arr={lat:Math.round(r.lat*600)/600,lon:Math.round(r.lon*600)/600}}
  else{const r=rhumbInv(s.dep.lat,s.dep.lon,s.arr.lat,s.arr.lon);s.dist=+r.dist.toFixed(1);s.az=+r.az.toFixed(1)}
  const rh=rhumbInv(s.dep.lat,s.dep.lon,s.arr.lat,s.arr.lon),gc=vInv(s.dep.lat,s.dep.lon,s.arr.lat,s.arr.lon);
  const rows=[];for(let i=0;i<=s.legs;i++){const d=gc.dist*i/s.legs,p=i===0?{lat:s.dep.lat,lon:s.dep.lon,az:gc.az1}:(i===s.legs?{lat:s.arr.lat,lon:s.arr.lon,az:gc.az2}:vDir(s.dep.lat,s.dep.lon,gc.az1,d));rows.push({i,lat:p.lat,lon:p.lon,run:d,az:i===0?gc.az1:p.az})}
  const path=[];for(let i=0;i<=64;i++){const p=vDir(s.dep.lat,s.dep.lon,gc.az1,gc.dist*i/64);path.push(p)}
  path[64]={lat:s.arr.lat,lon:s.arr.lon};
  dv={rh,gc,rows,path};
}

/* ---------- results ---------- */
function render(){
  const s=state,{rh,gc,rows}=dv,sv=rh.dist-gc.dist;
  const note=sv<0.05?'The great circle and the rhumb line are the same length.':`The great circle is ${f1(sv)} NM shorter. ${rh.dist>1000?'On a long passage that saving is worth taking.':'For a passage this length the rhumb line is fine.'}`;
  $('[data-result=course]').innerHTML=`<div style="display:grid;gap:18px"><div class="pairs">${rd(f1(s.az),'°','Course to steer (rhumb line)',1)}<div class="side">${rd(deg3(s.az+180),'°','Reciprocal course')}</div>${rd(f1(rh.dist),'NM','Distance by rhumb line')}<div class="side">${rd(dur(rh.dist/s.speed),'','Passage time at '+f1(s.speed)+' knots')}</div></div><div class="subs">${rd(f1(gc.dist),'NM','Great circle distance')}${rd(f1(gc.az1),'°','Great circle initial course')}</div><div class="note">${note}</div></div>`;
  const ad=split(s.arr.lat),dec=(v,h)=>Math.abs(v).toFixed(4)+'°';
  $('[data-result=arrive]').innerHTML=`<div style="display:grid;gap:18px"><div class="pairs arr">${rd(fLat(s.arr.lat),'','Arrival latitude',1)}<div class="side">${rd(dec(s.arr.lat),'','Decimal degrees')}</div>${rd(fLon(s.arr.lon),'','Arrival longitude',1)}<div class="side">${rd(dec(s.arr.lon),'','Decimal degrees')}</div></div><div class="subs">${rd(deg3(s.az+180),'°','Reciprocal course')}${rd(dur(s.dist/s.speed),'','Passage time at '+f1(s.speed)+' knots')}</div><div class="note">Rhumb line on the WGS84 ellipsoid. The position is rounded to 0.1 minute.</div></div>`;
  $('[data-result=gc]').innerHTML=`<div class="gcres"><div style="display:flex;gap:28px;flex-wrap:wrap">${rd(f1(gc.dist),'NM','Great circle distance')}${rd(f1(gc.az1)+'°','','Initial course',1)}${rd(f1(gc.az2)+'°','','Final course')}</div></div>`;
  $('[data-wp]').innerHTML=`<div class="scroll bottom" tabindex="0" aria-label="Waypoint table, scrollable"><table class="wp"><thead><tr><th>Leg</th><th>Latitude</th><th>Longitude</th><th>Run (NM)</th><th>Course</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.i}</td><td>${fLat(r.lat)}</td><td>${fLon(r.lon)}</td><td>${f1(r.run)}</td><td>${f1(r.az)}°</td></tr>`).join('')}</tbody></table></div>`;
  const m=curMode();setNeedle(m==='gc'?gc.az1:s.az);
  const sn=$('#scopenote');if(sn)sn.textContent=`Rings every ${scopeStep()} NM. The rhumb line leaves at ${f1(rh.az)}°, the great circle at ${f1(gc.az1)}°.`;
}
function setNeedle(b){$$('[data-rose]').forEach(e=>{const g=$('.needle-g',e);if(!g)return;g.style.transform=`rotate(${b}deg)`;$('.rose-cap b',e).textContent=b.toFixed(1)+'°'})}

/* ---------- map overlay (chart + 3D plane) ---------- */
const merS=l=>Math.log(Math.tan(Math.PI/4+l*D/2));
const proj=(w,h)=>{const k=w/(22*D),mc=merS(36.6);return{X:lon=>(lon+24.2)*w/22,Y:lat=>h/2-(merS(lat)-mc)*k,inv:(x,y)=>({lat:(2*Math.atan(Math.exp(mc+(h/2-y)/k))-Math.PI/2)/D,lon:x*22/w-24.2})}};
/* A route may cross the 180° meridian. The chart repeats sideways, so every longitude of the route is
   shifted by whole turns to sit next to the departure (which sits on the copy nearest the view centre).
   The route then draws as one continuous line, the short way round. */
const nearLon=(lon,ref)=>ref+wrap(lon-ref);
function unwrapRoute(ref){
  const d=nearLon(state.dep.lon,ref);let prev=d;const walk=lon=>(prev=nearLon(lon,prev));
  const path=dv.path?dv.path.map(p=>walk(p.lon)):[];
  prev=d;const rows=dv.rows?dv.rows.map(r=>walk(r.lon)):[];
  return{dep:d,arr:nearLon(state.arr.lon,d),path,rows};
}
function drawOverlay(svg,w,h,pins,PP,prefix){
  const P=PP||proj(w,h),s=state,{gc,path}=dv,R=unwrapRoute(P.cx!=null?P.cx:s.dep.lon);
  const a=[P.X(R.dep),P.Y(s.dep.lat)],b=[P.X(R.arr),P.Y(s.arr.lat)],inView=q=>q[0]>-40&&q[0]<w+40&&q[1]>-40&&q[1]<h+40;
  let o=`<path class="gc" d="M${path.map((p,i)=>[P.X(R.path[i]),P.Y(p.lat)].map(v=>v.toFixed(1)).join(' ')).join(' L')}"/><line class="rh" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  if(pins){
    if(curMode()==='gc')dv.rows.slice(1,-1).forEach((r,i)=>{const q=[P.X(R.rows[i+1]),P.Y(r.lat)];o+=`<circle class="wpt" cx="${q[0]}" cy="${q[1]}" r="4"/>`});
    const ds=b[0]>=a[0]?-1:1,lab=(q,t,side)=>{if(q[0]+side*100<20||q[0]+side*100>w-20)side=-side;return `<text class="place" x="${q[0]+side*14}" y="${Math.min(h-8,Math.max(18,q[1]+5))}" text-anchor="${side<0?'end':'start'}">${t}</text>`};
    o+=lab(a,s.depName||'Departure',ds)+lab(b,s.arrName||'Arrival',-ds);
    o+=`<g data-pin="dep"><circle class="hit" cx="${a[0]}" cy="${a[1]}" r="20"/><circle class="pinc dep" cx="${a[0]}" cy="${a[1]}" r="8"/></g><g data-pin="arr"><circle class="hit" cx="${b[0]}" cy="${b[1]}" r="20"/><circle class="pinc arr" cx="${b[0]}" cy="${b[1]}" r="8"/></g>`;
  }
  svg.innerHTML=(prefix||'')+o;
}

/* ---------- zoomable chart ---------- */
const mm=lat=>merS(Math.max(-85,Math.min(85,lat)))/D;
const DEF={cx:-13.2,cy:mm(36.6),k:1000/22},KMIN=2.8,KMAX=3200,FW=1000,FH=520;
let view={...DEF},noFit=false;
const mkP=(vw,W,H)=>({X:lon=>(lon-vw.cx)*vw.k+W/2,Y:lat=>H/2-(mm(lat)-vw.cy)*vw.k,inv:(x,y)=>({lat:(2*Math.atan(Math.exp((vw.cy+(H/2-y)/vw.k)*D))-Math.PI/2)/D,lon:vw.cx+(x-W/2)/vw.k}),k:vw.k,cx:vw.cx});
const vp=()=>mkP(view,FW,FH);
let planeView={...DEF};
const clampView=()=>{view.k=Math.max(KMIN,Math.min(KMAX,view.k));view.cy=Math.max(-175,Math.min(175,view.cy));view.cx=wrap(view.cx)};      // the world repeats sideways, so the centre wraps instead of stopping at 180°
function zoomAt(f,sx,sy){const P=vp(),q=P.inv(sx,sy),m=mm(q.lat);view.k*=f;clampView();view.cx=q.lon-(sx-FW/2)/view.k;view.cy=m+(sy-FH/2)/view.k;clampView();drawMaps()}
/* Map controls (compass, zoom buttons, placement chips) sit on top of the chart. Fitting a route
   keeps both pins and their name labels out from under them. Sizes are in chart units (1000 x 520). */
const labelW=name=>(name||'').length*8.6+18;           // rough width of a pin label
const pinNames=()=>({dep:state.depName||'Departure',arr:state.arrName||'Arrival'});
function controlRects(){
  const r=ovF&&ovF.getBoundingClientRect();if(!r||!r.width)return[];
  const u=FW/r.width;
  return['.rosecard','.zoomctl','.mapbar'].map(s=>$(s)).filter(e=>e&&e.offsetParent).map(e=>{const b=e.getBoundingClientRect();
    return{x0:(b.left-r.left)*u,y0:(b.top-r.top)*u,x1:(b.right-r.left)*u,y1:(b.bottom-r.top)*u}});
}
function mapInsets(){
  const rs=controlRects(),side=rs.filter(c=>c.x0>FW/2),bar=rs.filter(c=>c.x0<=FW/2);
  return{l:24,t:bar.length?Math.max(...bar.map(c=>c.y1))+12:24,r:side.length?FW-Math.min(...side.map(c=>c.x0))+16:24,b:56};
}
function fitFor(W,H,ins){
  const R=unwrapRoute(state.dep.lon),mid=R.path.length>32?[R.path[32]]:[];   // longitudes unwrapped, so a route over 180° is one span
  const lons=[R.dep,R.arr,...mid],ms=[state.dep.lat,state.arr.lat,...(mid.length?[dv.path[32].lat]:[])].map(mm);
  const sx=Math.max(Math.max(...lons)-Math.min(...lons),0.3),sy=Math.max(Math.max(...ms)-Math.min(...ms),0.3);
  const cx=(Math.max(...lons)+Math.min(...lons))/2,cy=(Math.max(...ms)+Math.min(...ms))/2;
  if(ins){
    const n=pinNames(),eastward=R.arr>=R.dep;      // labels sit on the side away from the route
    const l=14+labelW(eastward?n.dep:n.arr),r=ins.r+14+labelW(eastward?n.arr:n.dep)-16,t=ins.t,b=ins.b;   // east pin's label sits between it and the controls
    const wu=W-l-r,hu=H-t-b;
    if(wu>60&&hu>60){
      const k=Math.max(KMIN,Math.min(KMAX,Math.min(wu/(sx/0.92),hu/(sy/0.92))));
      return{k,cx:cx-((l+wu/2)-W/2)/k,cy:cy+((t+hu/2)-H/2)/k};
    }
  }
  return{k:Math.max(KMIN,Math.min(KMAX,Math.min(W/(sx*1.5),H/(sy*1.5)))),cx,cy};
}
function fitRoute(){view=fitFor(FW,FH,mapInsets());clampView()}
function autoFit(){if(noFit)return;const P=vp(),cr=controlRects(),pad=14,n=pinNames();
  const hidden=(x0,y0,x1,y1)=>x0<pad||x1>FW-pad||y0<pad||y1>FH-pad||cr.some(c=>x0<c.x1+4&&x1>c.x0-4&&y0<c.y1+4&&y1>c.y0-4);
  const R=unwrapRoute(view.cx),eastward=R.arr>=R.dep;
  const bad=(lon,lat,name,side)=>{const x=P.X(lon),y=P.Y(lat),w=labelW(name);
    return hidden(x-10,y-10,x+10,y+10)||hidden(side<0?x-14-w:x+14,y-12,side<0?x-14:x+14+w,y+12)};
  if(bad(R.dep,state.dep.lat,n.dep,eastward?-1:1)||bad(R.arr,state.arr.lat,n.arr,eastward?1:-1))fitRoute()}
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{autoFit();drawMaps()},150)});
const lonName=v=>v<0?'W':'E',latName=v=>v<0?'S':'N';
function gratLabel(v,step,hem){const a=Math.abs(v);if(step>=1)return `${Math.round(a)}°${hem}`;const t=Math.round(a*600)/10,d=Math.floor(t/60+1e-9),m=Math.round((t-d*60)*10)/10;return `${d}°${String(m%1?m.toFixed(1):m).padStart(2,'0')}′${hem}`}
const STEPS=[1/60,2/60,5/60,10/60,0.5,1,2,5,10,20,30];
const bbox=new WeakMap();
const rb=r=>{let b=bbox.get(r);if(!b){let a=1e9,c=-1e9,d=1e9,e=-1e9;r.forEach(p=>{a=Math.min(a,p[0]);c=Math.max(c,p[0]);d=Math.min(d,p[1]);e=Math.max(e,p[1])});b=[a,c,d,e];bbox.set(r,b)}return b};
const DET=[-34,26,12,52];
function drawMap(svg,FW,FH,view,pins,full){
  const P=mkP(view,FW,FH),{k}=P,tl=P.inv(0,0),br=P.inv(FW,FH);
  const lonA=tl.lon,lonB=br.lon,latA=br.lat,latB=tl.lat;
  const step=STEPS.find(x=>x>=90/k)||30;
  let g='';
  for(let lon=Math.ceil(lonA/step)*step;lon<=lonB;lon+=step){const x=P.X(lon);const lw=wrap(lon);g+=`<line class="grat" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="0" y2="${FH}"/><text class="lab" x="${(x+4).toFixed(1)}" y="${FH-8}">${gratLabel(lw,step,Math.abs(lw)===180?'':lonName(lw))}</text>`}
  for(let lat=Math.ceil(latA/step)*step;lat<=latB;lat+=step){const y=P.Y(lat);g+=`<line class="grat" x1="0" x2="${FW}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>${y<FH-70&&y>14?`<text class="lab" x="8" y="${(y-4).toFixed(1)}">${gratLabel(lat,step,latName(lat))}</text>`:''}`}
  const path=(rs,off=0)=>rs.filter(r=>{const b=rb(r);return b[1]+off>=lonA&&b[0]+off<=lonB&&b[3]>=latA&&b[2]<=latB})
    .map(r=>'M'+r.map(c=>P.X(c[0]+off).toFixed(1)+' '+P.Y(c[1]).toFixed(1)).join(' L')+'Z').join(' ');
  const world=[-360,0,360].map(o=>path(window.WORLD,o)).join(' ');       // the world repeats sideways
  const detail=k>=22;let land='';
  if(detail){
    const x0=P.X(DET[0]),x1=P.X(DET[2]),y0=P.Y(DET[3]),y1=P.Y(DET[1]);
    land+=`<defs><clipPath id="outside" clip-rule="evenodd"><path clip-rule="evenodd" d="M-5000 -5000H6000V6000H-5000Z M${x0} ${y0}H${x1}V${y1}H${x0}Z"/></clipPath></defs><path class="land" clip-path="url(#outside)" d="${world}"/><path class="land" d="${path(window.COAST)}"/>`;
  }else land+=`<path class="land" d="${world}"/>`;
  if(full&&k>=25&&k<=70){const q=[P.X(-14.6),P.Y(34.4)];g+=`<text class="ocean" x="${q[0]}" y="${q[1]}">ATLANTIC OCEAN</text>`}
  // scale bar
  const nmpx=60*Math.cos(Math.max(-80,Math.min(80,mmInv(view.cy)))*D)/k;
  const want=110*nmpx,nice=[0.1,0.2,0.5,1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(v=>v<=want).pop()||0.1,len=nice/nmpx;
  const sb=`<g class="sbar"><line x1="20" x2="${20+len}" y1="${FH-34}" y2="${FH-34}"/><line x1="20" x2="20" y1="${FH-39}" y2="${FH-29}"/><line x1="${20+len}" x2="${20+len}" y1="${FH-39}" y2="${FH-29}"/><text x="${20+len+8}" y="${FH-30}">${nice} NM</text></g>`;
  drawOverlay(svg,FW,FH,pins,P,g+land);if(full)svg.insertAdjacentHTML('beforeend',sb);
}
function drawFlat(){
  drawMap(ovF,FW,FH,view,true,true);
  const zi=$('[data-zoom=in]'),zo=$('[data-zoom=out]');if(zi){zi.disabled=view.k>=KMAX-1;zo.disabled=view.k<=KMIN+.01}
}
const mmInv=y=>(2*Math.atan(Math.exp(y*D))-Math.PI/2)/D;
let ovF,ovP;
function drawMaps(){drawFlat();planeView=fitFor(900,560);drawMap(ovP,900,560,planeView,false,false);draw3D();drawScope()}

function draw3D(){
  const plane=$('#plane');$$('.pin',plane).forEach(p=>p.remove());
  const P=mkP(planeView,900,560),R=unwrapRoute(planeView.cx),pos=(p,lon)=>[P.X(lon)/900*100,P.Y(p.lat)/560*100];
  const pin=(p,lon,h,tag,gcOnly)=>{const[x,y]=pos(p,lon);return `<div class="pin" ${gcOnly?'data-for="gc"':''} style="left:${x}%;top:${y}%;--h:${h}px"><i class="beam"></i><i class="tip"></i>${tag?`<div class="tag">${tag}</div>`:''}</div>`};
  let h='';dv.rows.slice(1,-1).forEach((r,i)=>h+=pin(r,R.rows[i+1],34,'',true));
  h+=pin(state.dep,R.dep,120,`${state.depName||'Departure'}<small>Departure</small>`)+pin(state.arr,R.arr,120,`${state.arrName||'Arrival'}<small>Arrival</small>`);
  plane.insertAdjacentHTML('beforeend',h);
  $$('.pin[data-for]',plane).forEach(e=>e.toggleAttribute('hidden',e.dataset.for!==curMode()));
}
const scopeStep=()=>{const d=Math.max(dv.gc?dv.gc.dist:0,dv.rh?dv.rh.dist:0);return d<=600?100:d<=1300?200:d<=3000?500:1000};
function drawScope(){
  const C=300,R=272,step=scopeStep(),dist=Math.max(dv.gc.dist,dv.rh.dist),N=Math.max(3,Math.ceil(dist*1.12/step)),RANGE=N*step,NMr=3440.065;
  const P1=state.dep.lat*D,L1=state.dep.lon*D;
  const polar=(lat,lon)=>{const p=lat*D,dl=wrap(lon-state.dep.lon)*D,a=Math.sin((p-P1)/2)**2+Math.cos(P1)*Math.cos(p)*Math.sin(dl/2)**2;
    return{r:2*Math.asin(Math.min(1,Math.sqrt(a)))*NMr,az:Math.atan2(Math.sin(dl)*Math.cos(p),Math.cos(P1)*Math.sin(p)-Math.sin(P1)*Math.cos(p)*Math.cos(dl))}};
  const xy=(r,az)=>[C+r/RANGE*R*Math.sin(az),C-r/RANGE*R*Math.cos(az)],pp=(lat,lon)=>{const q=polar(lat,lon);return xy(q.r,q.az)};
  let s='<defs><radialGradient id="sw" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(300 300) scale(272)"><stop offset="0" stop-color="var(--magenta)" stop-opacity="0"/><stop offset="1" stop-color="var(--magenta)" stop-opacity=".22"/></radialGradient><clipPath id="clip"><circle cx="300" cy="300" r="272"/></clipPath></defs>';
  s+='<circle class="rim" cx="300" cy="300" r="286"/><circle cx="300" cy="300" r="272" fill="var(--scopebg)"/>';
  const land=(RANGE<=300?window.COAST:window.WORLD).map(r=>'M'+r.map(c=>pp(c[1],c[0]).map(v=>v.toFixed(1)).join(' ')).join(' L')+' Z').join(' ');
  s+=`<g clip-path="url(#clip)"><path class="land" d="${land}"/>`;
  for(let n=1;n<=N;n++)s+=`<circle class="ring" cx="300" cy="300" r="${n*R/N}"/>`;
  s+='<line class="ring" x1="300" y1="28" x2="300" y2="572"/><line class="ring" x1="28" y1="300" x2="572" y2="300"/>';
  const end=pp(state.arr.lat,state.arr.lon),AZ=dv.gc.az1*D;let rh=[];
  const p2=state.arr.lat*D,dl=wrap(state.arr.lon-state.dep.lon)*D,den=psi(p2)-psi(P1);
  for(let i=0;i<=40;i++){const t=i/40,p=P1+t*(p2-P1),l=Math.abs(den)<1e-9?state.dep.lon+t*wrap(state.arr.lon-state.dep.lon):state.dep.lon+(psi(p)-psi(P1))/den*dl/D;rh.push(pp(p/D,l))}
  s+=`<line class="gcl" x1="300" y1="300" x2="${end[0]}" y2="${end[1]}"/><path class="rhl" d="M${rh.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join(' L')}"/><g data-for="gc">`;
  dv.rows.slice(1,-1).forEach(r=>{const q=pp(r.lat,r.lon);s+=`<circle class="wp" cx="${q[0]}" cy="${q[1]}" r="4"/>`});
  s+=`</g><g class="sweep"><path d="M300 300 L300 28 A272 272 0 0 0 ${xy(RANGE,-38*D).join(' ')} Z" fill="url(#sw)"/></g></g>`;
  for(let n=1;n<=N;n++)s+=`<text class="rl" x="304" y="${300-n*R/N+12}">${n*step}</text>`;
  for(let a=0;a<360;a+=5){const big=a%30===0,r1=286,r2=big?272:278,rr=a*D;
    s+=`<line class="tick" x1="${C+r1*Math.sin(rr)}" y1="${C-r1*Math.cos(rr)}" x2="${C+r2*Math.sin(rr)}" y2="${C-r2*Math.cos(rr)}"/>`;
    if(big)s+=`<text class="lbl" x="${C+301*Math.sin(rr)}" y="${C-301*Math.cos(rr)+4}">${String(a).padStart(3,'0')}</text>`}
  const m=xy(290,AZ),m2=xy(272,AZ);s+=`<line stroke="var(--gc)" stroke-width="4" x1="${m[0]}" y1="${m[1]}" x2="${m2[0]}" y2="${m2[1]}"/>`;
  s+=`<circle class="pt" cx="300" cy="300" r="7"/><circle class="pt" cx="${end[0]}" cy="${end[1]}" r="7" style="stroke:var(--gc)"/>`;
  const right=end[0]>470;
  s+=`<text class="name" x="312" y="284">${state.depName||'Departure'}</text><text class="name" x="${end[0]+(right?-12:12)}" y="${end[1]+36}" text-anchor="${right?'end':'start'}">${state.arrName||'Arrival'}</text>`;
  $('#scope').innerHTML=s;
  $$('#scope [data-for]').forEach(e=>e.toggleAttribute('hidden',e.dataset.for!==curMode()));
}

/* ---------- fields: read, check, write ---------- */
const num=el=>{const t=el.value.trim().replace(',','.');return t===''||!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)?NaN:+t};
const label=fs=>$('legend',fs).firstChild.textContent.trim();
function readCoord(fs,errs){
  const name=label(fs),[ld,lm,od,om]=$$('input',fs).filter(i=>!i.closest('.pastebox')),seg=$$('.seg',fs);
  const out={};let ok=true;
  const part=(dEl,mEl,axis,max,hemis,sgn)=>{
    const d=num(dEl),m=num(mEl);let good=true;
    if(isNaN(d)){errs.push({el:dEl,msg:`${name} ${axis} degrees: enter a number.`});good=false}
    else if(d<0||d>max){errs.push({el:dEl,msg:`${name} ${axis} must be 0 to ${max} degrees.`});good=false}
    if(isNaN(m)){errs.push({el:mEl,msg:`${name} ${axis} minutes: enter a number.`});good=false}
    else if(m<0||m>=60){errs.push({el:mEl,msg:`${name} ${axis} minutes must be 0 up to 60.`});good=false}
    if(good&&d===max&&m>0){errs.push({el:mEl,msg:`${name} ${axis} cannot be more than ${max}°.`});good=false}
    if(!good){ok=false;return}
    const on=$('.on',hemis).textContent.trim();out[axis]=(d+m/60)*('SW'.includes(on)?-1:1);
  };
  part(ld,lm,'latitude',90,seg[0]);part(od,om,'longitude',180,seg[1]);
  return ok?{lat:out.latitude,lon:out.longitude}:null;
}
function readForm(mode){
  const root=$(`[data-form=${mode}]`),errs=[],v={};
  $$('.bad',root).forEach(e=>e.classList.remove('bad'));
  $$('fieldset.coord',root).forEach(fs=>{const c=readCoord(fs,errs);const k=label(fs)==='Departure'?'dep':'arr';if(c)v[k]=c});
  $$('.field',root).forEach(f=>{
    const n=$('label',f).textContent.trim(),el=$('input',f),x=num(el);
    const bad=m=>errs.push({el,msg:m});
    if(n==='Distance'){isNaN(x)?bad('Distance: enter a number.'):(x<=0||x>20000)?bad('Distance must be more than 0 and at most 20 000 NM.'):v.dist=x}
    if(n==='Azimuth'){isNaN(x)?bad('Azimuth: enter a number.'):(x<0||x>360)?bad('Azimuth must be 0 to 360 degrees.'):v.az=x%360}
    if(n==='Speed'){isNaN(x)?bad('Speed: enter a number.'):(x<=0||x>100)?bad('Speed must be more than 0 and at most 100 knots.'):v.speed=x}
    if(n==='Legs'){isNaN(x)?bad('Legs: enter a number.'):(!Number.isInteger(x)||x<1||x>100)?bad('Legs must be a whole number from 1 to 100.'):v.legs=x}
  });
  if(!errs.length&&mode!=='arrive'&&same(v.dep,v.arr)){const fs=$$('fieldset.coord',root)[1];errs.push({el:$$('input',fs).filter(i=>!i.closest('.pastebox'))[0],msg:'Departure and arrival are the same point.'})}
  return{errs,v};
}
function showErrors(mode,errs){
  const root=$(`[data-form=${mode}]`);let line=$('.errline',root);
  errs.forEach(e=>{e.el.classList.add('bad');e.el.setAttribute('aria-invalid','true')});
  $$('input',root).forEach(i=>{if(!errs.some(e=>e.el===i))i.removeAttribute('aria-invalid')});
  if(!errs.length){if(line)line.remove()}
  else{if(!line){line=document.createElement('div');line.className='errline';line.setAttribute('role','alert');$('.go',root).before(line)}
    line.textContent=errs[0].msg+(errs.length>1?`  (${errs.length-1} more to fix)`:'')}
  $('.go',root).disabled=errs.length>0;
  $('.card.res').classList.toggle('stale',errs.length>0);
}
function setCoord(fs,p){
  const [ld,lm,od,om]=$$('input',fs).filter(i=>!i.closest('.pastebox')),seg=$$('.seg',fs),a=split(p.lat),b=split(p.lon);
  const put=(el,v)=>{if(el!==document.activeElement)el.value=v};
  put(ld,String(a.d));put(lm,a.m.toFixed(1));put(od,String(b.d).padStart(3,'0'));put(om,b.m.toFixed(1));
  const hem=(s,t)=>$$('button',s).forEach(x=>x.classList.toggle('on',x.textContent.trim()===t));
  hem(seg[0],p.lat<0?'S':'N');hem(seg[1],p.lon<0?'W':'E');
}
function syncFields(){
  $$('[data-form]').forEach(root=>{
    $$('fieldset.coord',root).forEach(fs=>setCoord(fs,label(fs)==='Departure'?state.dep:state.arr));
    $$('.field',root).forEach(f=>{const n=$('label',f).textContent.trim(),el=$('input',f);if(el===document.activeElement)return;
      if(n==='Distance')el.value=f1(state.dist);if(n==='Azimuth')el.value=f1(state.az);if(n==='Speed')el.value=f1(state.speed);if(n==='Legs')el.value=state.legs});
  });
}
function refresh(){derive();render();syncFields();autoFit();drawMaps();showErrors(curMode(),[]);syncPython();}

/* ---------- Python bridge (inside the app window) ----------
   The instant JavaScript numbers above are a preview while you type or drag.
   When the app window is present, Python's exact result replaces them. */
let syncSeq=0;
const bridge=()=>window.pywebview&&window.pywebview.api;
const calcRequest=()=>{const s=state;return{mode:curMode(),dep:{lat:s.dep.lat,lon:s.dep.lon},arr:{lat:s.arr.lat,lon:s.arr.lon},course:s.az,distance_nm:s.dist,legs:s.legs}};
async function syncPython(){
  const b=bridge();if(!b)return;const my=++syncSeq;
  let out;try{out=await b.compute(calcRequest())}catch(_){return}
  if(my!==syncSeq||!out||!out.ok)return;
  const r=out.result,s=state;
  if(curMode()==='arrive')s.arr={lat:r.arr.lat,lon:r.arr.lon};else{s.dist=+r.rhumb.distance_nm.toFixed(1);s.az=+r.rhumb.course.toFixed(1)}
  dv={rh:{dist:r.rhumb.distance_nm,az:r.rhumb.course},gc:{dist:r.gc.distance_nm,az1:r.gc.initial_course,az2:r.gc.final_course},
    rows:r.waypoints.map(w=>({i:w.index,lat:w.lat,lon:w.lon,run:w.run_nm,az:w.course})),path:r.path};
  render();syncFields();drawMaps();
}
window.addEventListener('pywebviewready',()=>syncPython());

/* ---------- editing ---------- */
function onEdit(){
  const m=curMode(),{errs,v}=readForm(m);showErrors(m,errs);if(errs.length)return;
  const s=state,mv=(a,b)=>!same(a,b);
  if(v.dep){if(mv(v.dep,s.dep))s.depName='';s.dep=v.dep}
  if(v.arr){if(mv(v.arr,s.arr))s.arrName='';s.arr=v.arr}
  if(v.dist!=null)s.dist=v.dist;if(v.az!=null)s.az=v.az;if(v.speed!=null)s.speed=v.speed;if(v.legs!=null)s.legs=v.legs;
  derive();render();syncFields();autoFit();drawMaps();queueRecent();syncPython();
}
document.addEventListener('input',e=>{if(e.target.closest('[data-form]')&&e.target.tagName==='INPUT'&&!e.target.closest('.pastebox'))onEdit()});
document.addEventListener('click',e=>{if(e.target.closest('.coord .seg button'))setTimeout(onEdit,0)});
document.addEventListener('focusout',e=>{if(e.target.closest&&e.target.closest('[data-form]'))setTimeout(()=>{const m=curMode();if(!readForm(m).errs.length)syncFields()},0)});

/* ---------- map: place, drag, cursor ---------- */
let target='dep',drag=null,skipClick=false;
const round=p=>({lat:Math.round(p.lat*600)/600,lon:Math.round(p.lon*600)/600});
function toLL(e,svg,w,h){const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*w,y=(e.clientY-r.top)/r.height*h;const p=round((svg===ovF?vp():proj(w,h)).inv(x,y));return{lat:p.lat,lon:wrap(p.lon)}}   // the chart repeats sideways: keep longitude within ±180°
const svgXY=(e,svg)=>{const r=svg.getBoundingClientRect();return[(e.clientX-r.left)/r.width*FW,(e.clientY-r.top)/r.height*FH]};
function applyPoint(which,p){
  const s=state;
  if(which==='arr'&&curMode()!=='arrive'&&same(s.dep,p))return;
  if(which==='dep'){s.dep=p;s.depName=''}
  else if(curMode()==='arrive'){const r=rhumbInv(s.dep.lat,s.dep.lon,p.lat,p.lon);s.dist=+Math.min(r.dist,20000).toFixed(1);s.az=+r.az.toFixed(1);s.arrName=''}
  else{s.arr=p;s.arrName=''}
  noFit=true;refresh();noFit=false;queueRecent();
}
function initMap(){
  ovF=document.createElementNS('http://www.w3.org/2000/svg','svg');ovF.setAttribute('class','ovl');ovF.setAttribute('viewBox','0 0 1000 520');ovF.setAttribute('aria-label','Chart overlay: click to place a point, drag a pin to move it');
  $('.flat [data-chart]').appendChild(ovF);
  ovP=document.createElementNS('http://www.w3.org/2000/svg','svg');ovP.setAttribute('class','ovl3');ovP.setAttribute('viewBox','0 0 900 560');
  $('#plane [data-chart]').appendChild(ovP);
  const cur=$('#curpos');
  let pan=null;
  ovF.setAttribute('tabindex','0');
  ovF.addEventListener('pointerdown',e=>{skipClick=false;const t=e.target.closest('[data-pin]');try{ovF.setPointerCapture(e.pointerId)}catch(_){}
    if(t){drag=t.dataset.pin}else{const[x,y]=svgXY(e,ovF);pan={x,y,cx:view.cx,cy:view.cy,moved:false}}
    e.preventDefault()});
  ovF.addEventListener('pointermove',e=>{const p=toLL(e,ovF,1000,520);cur.textContent=`${fLat(p.lat)}   ${fLon(p.lon)}`;cur.classList.add('on');
    if(drag)applyPoint(drag,p);
    else if(pan){const[x,y]=svgXY(e,ovF);if(!pan.moved&&Math.hypot(x-pan.x,y-pan.y)<5)return;pan.moved=true;ovF.classList.add('panning');
      view.cx=pan.cx-(x-pan.x)/view.k;view.cy=pan.cy+(y-pan.y)/view.k;clampView();drawMaps()}});
  ovF.addEventListener('pointerleave',()=>cur.classList.remove('on'));
  ovF.addEventListener('pointerup',()=>{if(drag){drag=null;skipClick=true}if(pan){if(pan.moved)skipClick=true;pan=null;ovF.classList.remove('panning')}});
  ovF.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=svgXY(e,ovF);zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0016)),x,y)},{passive:false});
  ovF.addEventListener('dblclick',e=>{const[x,y]=svgXY(e,ovF);if(!e.target.closest('[data-pin]'))zoomAt(2,x,y)});
  ovF.addEventListener('keydown',e=>{const st=60/view.k;let h=true;
    if(e.key==='+'||e.key==='=')zoomAt(1.5,FW/2,FH/2);else if(e.key==='-')zoomAt(1/1.5,FW/2,FH/2);else if(e.key==='0'){fitRoute();drawMaps()}
    else if(e.key==='ArrowLeft'){view.cx-=st;clampView();drawMaps()}else if(e.key==='ArrowRight'){view.cx+=st;clampView();drawMaps()}
    else if(e.key==='ArrowUp'){view.cy+=st;clampView();drawMaps()}else if(e.key==='ArrowDown'){view.cy-=st;clampView();drawMaps()}else h=false;
    if(h)e.preventDefault()});
  ovF.addEventListener('click',e=>{if(skipClick){skipClick=false;return}if(e.target.closest('[data-pin]'))return;
    const p=toLL(e,ovF,1000,520),t=curMode()==='arrive'?'dep':target;applyPoint(t,p);
    if(curMode()!=='arrive'){target=t==='dep'?'arr':'dep';setChip()}});
  $$('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{const z=b.dataset.zoom;if(z==='in')zoomAt(1.6,FW/2,FH/2);else if(z==='out')zoomAt(1/1.6,FW/2,FH/2);else{fitRoute();drawMaps()}}));
  $$('.chip').forEach(c=>c.addEventListener('click',()=>{target=c.dataset.target;setChip()}));
}
function setChip(){$$('.chip').forEach(c=>{const on=c.dataset.target===target;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)})}

/* ---------- paste coordinates ---------- */
function parsePair(str){
  const bad='Could not read that. Try 40°38.4′ N 008°39.0′ W, or 40.64, -8.65.';
  let t=str.trim().toUpperCase().replace(/[°º˚]/g,' ').replace(/[′’´'`]/g,' ').replace(/[″”"]/g,' ').replace(/[;]/g,',').replace(/,/g,' , ');
  const tok=t.match(/[NSEW]|[+-]?\d+(?:\.\d+)?|,/g);if(!tok||tok.filter(x=>x!==',').length<2)throw new Error(bad);
  if(t.replace(/[NSEW,\s]|[+-]?\d+(?:\.\d+)?/g,''))throw new Error(bad);
  const toVal=(nums,neg)=>{if(!nums.length||nums.length>3)throw new Error(bad);const [d,m=0,s=0]=nums.map(Number).map(Math.abs);if(m>=60||s>=60)throw new Error('Minutes and seconds must be below 60.');return(d+m/60+s/3600)*(neg?-1:1)};
  let groups=[];
  if(tok.some(x=>/^[NSEW]$/.test(x))){
    const prefix=/^[NSEW]$/.test(tok[0]);let cur=[],hem=null;
    tok.filter(x=>x!==',').forEach(x=>{
      if(/^[NSEW]$/.test(x)){if(prefix){if(hem)groups.push({hem,nums:cur});hem=x;cur=[]}else{groups.push({hem:x,nums:cur});cur=[]}}
      else cur.push(x)});
    if(prefix&&hem)groups.push({hem,nums:cur});
    if(groups.length!==2)throw new Error(bad);
    const lat=groups.find(g=>'NS'.includes(g.hem)),lon=groups.find(g=>'EW'.includes(g.hem));if(!lat||!lon)throw new Error(bad);
    return fin(toVal(lat.nums,lat.hem==='S'),toVal(lon.nums,lon.hem==='W'));
  }
  const parts=t.split(',').map(x=>x.trim()).filter(Boolean);let a,b;
  if(parts.length===2){a=parts[0].match(/[+-]?\d+(?:\.\d+)?/g);b=parts[1].match(/[+-]?\d+(?:\.\d+)?/g)}
  else{const n=t.match(/[+-]?\d+(?:\.\d+)?/g);if(![2,4,6].includes(n.length))throw new Error(bad);a=n.slice(0,n.length/2);b=n.slice(n.length/2)}
  return fin(toVal(a,a[0].startsWith('-')),toVal(b,b[0].startsWith('-')));
  function fin(lat,lon){if(Math.abs(lat)>90)throw new Error('Latitude must be between 0 and 90 degrees.');if(Math.abs(lon)>180)throw new Error('Longitude must be between 0 and 180 degrees.');return round({lat,lon})}
}
function applyPaste(fs,text,box){
  try{const p=parsePair(text);const k=label(fs)==='Departure'?'dep':'arr',m=curMode();
    if(k==='dep'){state.dep=p;state.depName=''}else{state.arr=p;state.arrName=''}
    autoFit();refresh();queueRecent();if(box){box.hidden=true;$('input',box).value='';$('.pmsg',box).textContent=''}toast(`${label(fs)} set to ${fLat(p.lat)}, ${fLon(p.lon)}`);
  }catch(err){if(box){$('.pmsg',box).textContent=err.message;box.classList.add('badbox')}}
}
function initPaste(){
  $$('fieldset.coord').forEach(fs=>{
    $$('.row',fs)[1].insertAdjacentHTML('beforeend','<button type="button" class="pastebtn" aria-expanded="false">Paste</button>');
    $('legend',fs).insertAdjacentHTML('afterend','<div class="pastebox" hidden><input type="text" placeholder="40°38.4′ N 008°39.0′ W    or    40.64, -8.65" aria-label="Paste coordinates"><button type="button" class="applybtn">Apply</button><div class="pmsg" role="alert"></div></div>');
    const btn=$('.pastebtn',fs),box=$('.pastebox',fs),inp=$('input',box);
    btn.addEventListener('click',()=>{box.hidden=!box.hidden;btn.setAttribute('aria-expanded',!box.hidden);box.classList.remove('badbox');$('.pmsg',box).textContent='';if(!box.hidden)inp.focus()});
    $('.applybtn',box).addEventListener('click',()=>applyPaste(fs,inp.value,box));
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')applyPaste(fs,inp.value,box);if(e.key==='Escape'){box.hidden=true}});
    inp.addEventListener('input',()=>{box.classList.remove('badbox');$('.pmsg',box).textContent=''});
    $$('input',fs).filter(i=>!i.closest('.pastebox')).forEach(i=>i.addEventListener('paste',e=>{
      const txt=(e.clipboardData||window.clipboardData).getData('text');
      try{parsePair(txt)}catch(_){return}
      e.preventDefault();applyPaste(fs,txt,null)}));
  });
}

/* ---------- routes: saved and recent ---------- */
const KS='navsuite-saved',KR='navsuite-recent';
const load=k=>{try{return JSON.parse(localStorage.getItem(k))||null}catch(_){return null}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const mk=(n,d,a,dn,an)=>({name:n,dep:d,arr:a,depName:dn,arrName:an});
const ll=(a,b,c,d,e,f,g,h)=>({lat:(a+b/60)*(c==='S'?-1:1),lon:(d+e/60)*(f==='W'?-1:1)});
let saved=load(KS)||[mk('Aveiro to Santa Cruz das Flores',ll(40,38.4,'N',8,39,'W'),ll(39,27.3,'N',31,11.1,'W'),'Aveiro','Santa Cruz das Flores')];
let recent=load(KR)||[];
const sub=r=>{const x=rhumbInv(r.dep.lat,r.dep.lon,r.arr.lat,r.arr.lon);return `${f1(x.dist)} NM · ${f1(x.az)}°`};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function renderRoutes(){
  $('#savedlist').innerHTML=saved.length?saved.map((r,i)=>`<li><div class="rname">${esc(r.name)}<small>${sub(r)}</small></div><button type="button" class="mini" data-load="s${i}">Load</button><button type="button" class="mini x" data-del="${i}" aria-label="Delete ${esc(r.name)}">×</button></li>`).join(''):'<li class="empty">No saved routes yet. Name the current route and press Save.</li>';
  $('#recentlist').innerHTML=recent.length?recent.map((r,i)=>`<li><div class="rname">${esc(r.depName||fLat(r.dep.lat)+' '+fLon(r.dep.lon))} to ${esc(r.arrName||fLat(r.arr.lat)+' '+fLon(r.arr.lon))}<small>${sub(r)}</small></div><button type="button" class="mini" data-load="r${i}">Load</button></li>`).join(''):'<li class="empty">Routes you calculate appear here.</li>';
}
function loadRoute(r){state.dep={...r.dep};state.arr={...r.arr};state.depName=r.depName||'';state.arrName=r.arrName||'';derive();fitRoute();refresh();$('.rpanel').hidden=true;$('.routesbtn').setAttribute('aria-expanded','false');toast(`Loaded ${r.name||'route'}`)}
let rt;function queueRecent(){clearTimeout(rt);rt=setTimeout(()=>{
  const r=mk('',{...state.dep},{...state.arr},state.depName,state.arrName);
  recent=recent.filter(x=>!(same(x.dep,r.dep)&&same(x.arr,r.arr)));recent.unshift(r);recent=recent.slice(0,6);store(KR,recent);renderRoutes()},1500)}
function initExport(){
  $$('[data-export]').forEach(b=>b.addEventListener('click',async()=>{
    const br=bridge();if(!br){toast('Export works in the Navigation Suite app.');return}
    const out=await br.export(b.dataset.export,calcRequest(),state.depName,state.arrName);
    toast(out.ok?(out.cancelled?'Export cancelled':`Saved ${out.path}`):out.error);
  }));
}
function initRoutes(){
  const btn=$('.routesbtn'),pan=$('.rpanel');
  btn.addEventListener('click',e=>{e.stopPropagation();pan.hidden=!pan.hidden;btn.setAttribute('aria-expanded',!pan.hidden);if(!pan.hidden){$('#rname').value=`${state.depName||'Departure'} to ${state.arrName||'Arrival'}`;renderRoutes()}});
  document.addEventListener('click',e=>{if(!pan.hidden&&!e.target.closest('.routes')){pan.hidden=true;btn.setAttribute('aria-expanded','false')}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pan.hidden){pan.hidden=true;btn.focus()}});
  $('#saveroute').addEventListener('click',()=>{const n=$('#rname').value.trim();if(!n){$('#rname').focus();return}
    saved=saved.filter(r=>r.name!==n);saved.unshift(mk(n,{...state.dep},{...state.arr},state.depName,state.arrName));store(KS,saved);renderRoutes();toast(`Saved “${n}”`)});
  pan.addEventListener('click',e=>{const l=e.target.closest('[data-load]'),d=e.target.closest('[data-del]');
    if(l){const k=l.dataset.load;loadRoute(k[0]==='s'?saved[+k.slice(1)]:recent[+k.slice(1)])}
    if(d){const r=saved.splice(+d.dataset.del,1)[0];store(KS,saved);renderRoutes();toast(`Deleted “${r.name}”`)}});
}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400)}

/* ---------- view switch and boot ---------- */
function setView(v){$$('[data-v]').forEach(e=>e.toggleAttribute('hidden',!e.dataset.v.split(' ').includes(v)));
  $$('[data-view]').forEach(b=>{const on=b.dataset.view===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
document.addEventListener('DOMContentLoaded',()=>{
  $$('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));setView('chart');
  $$('.card.res').forEach(c=>{c.insertAdjacentHTML('beforeend','<div class="stalemsg" role="status">Results are paused until the highlighted field is fixed.</div>')});
  initMap();initPaste();initRoutes();initExport();setChip();
  const NK='navsuite-night',nb=$('button.theme');
  try{if(localStorage.getItem(NK)==='1')nb.click()}catch(_){}
  nb.addEventListener('click',()=>{try{localStorage.setItem(NK,document.documentElement.classList.contains('night')?'1':'0')}catch(_){}});
  $$('[data-pick]').forEach(b=>b.addEventListener('click',()=>{document.body.dataset.mode=b.dataset.pick;refresh()}));
  document.body.dataset.mode=curMode();
  refresh();
  $$('.go').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;clearTimeout(rt);const r=mk('',{...state.dep},{...state.arr},state.depName,state.arrName);recent=recent.filter(x=>!(same(x.dep,r.dep)&&same(x.arr,r.arr)));recent.unshift(r);recent=recent.slice(0,6);store(KR,recent);renderRoutes();toast('Calculated')}));
});
})();
