/* Shared mockup behaviour: sample data renderers, mode switching, night mode.
   Sample route: Cascais to Funchal. Values computed with GeographicLib
   (great circle) and an ellipsoidal rhumb calculation. */
(function(){
const seg=(a,b,on)=>`<span class="seg"><button type="button" class="${on===a?'on':''}">${a}</button><button type="button" class="${on===b?'on':''}">${b}</button></span>`;

function coord(spec){
  const [label,ld,lm,lh,od,om,oh]=spec.split('|');
  return `<fieldset class="coord"><legend>${label}</legend>
  <div class="row"><span class="axis">Latitude</span><input value="${ld}" aria-label="${label} latitude degrees"><span class="unit">°</span><input class="min" value="${lm}" aria-label="${label} latitude minutes"><span class="unit">′</span>${seg('N','S',lh)}</div>
  <div class="row"><span class="axis">Longitude</span><input value="${od}" aria-label="${label} longitude degrees"><span class="unit">°</span><input class="min" value="${om}" aria-label="${label} longitude minutes"><span class="unit">′</span>${seg('E','W',oh)}</div></fieldset>`;
}
const DEP='Departure|38|41.5|N|009|25.0|W', ARR='Arrival|32|38.0|N|016|54.5|W';
const forms={
  course:()=>coord(DEP)+coord(ARR)+`<button class="go" type="button">Calculate course</button>`,
  arrive:()=>coord(DEP)+`<div class="field"><label>Distance</label><input class="w" value="515.4"><span class="unit">NM</span></div><div class="field"><label>Azimuth</label><input class="w" id="az" value="225.2"><span class="unit">°</span></div><button class="go" type="button">Find arrival point</button>`,
  gc:()=>coord(DEP)+coord(ARR)+`<div class="field"><label>Legs</label><input value="12"><span class="unit">legs, 100 at most</span></div><button class="go" type="button">Plan great circle</button>`
};
const rd=(v,u,k,m)=>`<div class="read ${m?'mag':''}"><div class="v">${v}<small>${u}</small></div><div class="k">${k}</div></div>`;
const results={
  course:()=>`<div style="display:grid;gap:18px">${rd('225.2','°','Course to steer (rhumb line)',1)}${rd('515.4','NM','Distance by rhumb line')}<div class="note">The great circle is 515.3 NM, only 0.1 NM shorter. For a passage this length the rhumb line is fine.</div></div>`,
  arrive:()=>`<div style="display:grid;gap:18px">${rd('32°38.0′ N','','Arrival latitude',1)}${rd('016°54.5′ W','','Arrival longitude',1)}<div class="note">Rhumb line. Accuracy for distance drops beyond about 300 NM, so check long legs against the great circle.</div></div>`,
  gc:()=>`<div class="gcres"><div style="display:flex;gap:28px;flex-wrap:wrap">${rd('515.3','NM','Great circle distance')}${rd('227.5°','','Initial course',1)}${rd('223.1°','','Final course')}</div>
  <div class="note">12 legs, 13 positions. Scroll the table for the rest.</div><div class="scroll bottom" tabindex="0" aria-label="Waypoint table, scrollable"><table class="wp"><thead><tr><th>Leg</th><th>Latitude</th><th>Longitude</th><th>Run (NM)</th><th>Course</th></tr></thead><tbody>
  ${[["0", "38°41.5′ N", "009°25.0′ W", "0.0", "227.5°"], ["1", "38°12.3′ N", "010°05.2′ W", "42.9", "227.1°"], ["2", "37°43.0′ N", "010°44.8′ W", "85.9", "226.7°"], ["3", "37°13.4′ N", "011°23.9′ W", "128.8", "226.3°"], ["4", "36°43.5′ N", "012°02.5′ W", "171.8", "225.9°"], ["5", "36°13.5′ N", "012°40.6′ W", "214.7", "225.5°"], ["6", "35°43.3′ N", "013°18.3′ W", "257.6", "225.2°"], ["7", "35°12.9′ N", "013°55.4′ W", "300.6", "224.8°"], ["8", "34°42.2′ N", "014°32.1′ W", "343.5", "224.4°"], ["9", "34°11.5′ N", "015°08.4′ W", "386.5", "224.1°"], ["10", "33°40.5′ N", "015°44.2′ W", "429.4", "223.8°"], ["11", "33°09.3′ N", "016°19.5′ W", "472.3", "223.4°"], ["12", "32°38.0′ N", "016°54.5′ W", "515.3", "223.1°"]].map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')}
  </tbody></table></div></div>`
};

function chart(w,h,opts){
  /* Mercator-style projection so the map keeps true proportions (not stretched):
     one degree of longitude is the same width as one degree of latitude is tall at this latitude. */
  const D=Math.PI/180, mer=la=>Math.log(Math.tan(Math.PI/4+la*D/2));
  const LON0=-24.2, LONSPAN=22, k=w/(LONSPAN*D), mc=mer(35.66);
  const X=lon=>(lon-LON0)*D*k, Y=lat=>h/2-(mer(lat)-mc)*k;
  let g='';
  for(let lon=-24;lon<=-2;lon+=2) g+=`<line class="grat" x1="${X(lon)}" x2="${X(lon)}" y1="0" y2="${h}"/><text class="lab" x="${X(lon)+4}" y="${h-6}">${Math.abs(lon)}°W</text>`;
  for(let lat=32;lat<=40;lat+=2) g+=`<line class="grat" x1="0" x2="${w}" y1="${Y(lat)}" y2="${Y(lat)}"/><text class="lab" x="6" y="${Y(lat)-4}">${lat}°N</text>`;
  const c=[X(-9.42),Y(38.69)], f=[X(-16.91),Y(32.63)];
  const mid=[(c[0]+f[0])/2-6,(c[1]+f[1])/2-14];
  const coast=[[0,45],[-9.0,45],[-8.8,41.8],[-8.75,41.1],[-8.75,40.6],[-8.9,40.15],[-9.4,39.35],[-9.5,38.78],[-9.42,38.69],[-9.2,38.65],[-8.95,38.5],[-8.85,38.0],[-9.0,37.02],[-8.0,37.0],[-7.4,37.2],[-6.3,36.5],[-5.4,36.0],[-5.9,35.8],[-6.8,34.0],[-8.5,33.2],[-9.3,32.3],[-9.8,31.5],[-9.7,30.0],[0,30]].map(p=>X(p[0])+' '+Y(p[1])).join(' L');
  const isl=(lon,lat,rl,ra)=>`<ellipse class="land" cx="${X(lon)}" cy="${Y(lat)}" rx="${rl*D*k}" ry="${Math.abs(Y(lat+ra)-Y(lat))}"/>`;
  const land=`<path class="land" d="M${coast} Z"/>${isl(-16.95,32.76,.3,.13)}${isl(-16.35,33.07,.1,.05)}`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Chart: Cascais to Funchal, rhumb line and great circle"><defs><pattern id="h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--land)"/><line x1="0" y1="0" x2="0" y2="7" stroke="var(--rule)" stroke-width="1.4"/></pattern></defs>${g}${land}
  <path class="gc" d="M${c[0]} ${c[1]} Q${mid[0]} ${mid[1]} ${f[0]} ${f[1]}"/>
  <line class="rh" x1="${c[0]}" y1="${c[1]}" x2="${f[0]}" y2="${f[1]}"/>
  <circle class="pt" cx="${c[0]}" cy="${c[1]}" r="6"/><circle class="pt" cx="${f[0]}" cy="${f[1]}" r="6"/>
  <text class="place" x="${c[0]-14}" y="${c[1]-12}" text-anchor="end">Cascais</text><text class="place" x="${f[0]+14}" y="${f[1]+22}">Funchal</text>
  <text class="lab" x="${w*.46}" y="${h*.88}" style="font-size:15px;letter-spacing:.12em">ATLANTIC OCEAN</text></svg>`;
}
function rose(b){
  let t='';
  for(let a=0;a<360;a+=10){const r=a%90===0?0:(a%30===0?5:9),rad=(a-90)*Math.PI/180;
    t+=`<line class="tick" x1="${100+Math.cos(rad)*(84)}" y1="${100+Math.sin(rad)*84}" x2="${100+Math.cos(rad)*(94-r)}" y2="${100+Math.sin(rad)*(94-r)}"/>`}
  const L=(s,x,y)=>`<text class="card" x="${x}" y="${y}">${s}</text>`;
  return `<svg class="rose" viewBox="0 0 200 200" role="img" aria-label="Course ${b} degrees"><circle class="ring" cx="100" cy="100" r="96"/><circle class="ring" cx="100" cy="100" r="82"/>${t}
  ${L('N',100,24)}${L('E',176,105)}${L('S',100,184)}${L('W',24,105)}
  <g class="needle-g" style="transform:rotate(${b}deg);transform-origin:100px 100px;transition:transform .6s ease"><polygon class="needle" points="100,22 107,100 100,92 93,100"/><polygon class="tail" points="100,170 105,100 100,108 95,100"/></g><circle cx="100" cy="100" r="4" fill="var(--ink)"/></svg><div class="rose-cap num">Course <b></b></div>`;
}
const COURSE={course:225.2,gc:227.5};
function setRose(b){
  document.querySelectorAll('[data-rose]').forEach(e=>{
    const g=e.querySelector('.needle-g');if(!g||isNaN(b))return;
    g.style.transform=`rotate(${b}deg)`;e.querySelector('.rose-cap b').textContent=b.toFixed(1)+'°';
    e.querySelector('svg').setAttribute('aria-label','Course '+b.toFixed(1)+' degrees');
  });
}
function mode(k){
  document.querySelectorAll('[data-pick]').forEach(b=>{const on=b.dataset.pick===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  document.querySelectorAll('[data-for]').forEach(e=>{e.toggleAttribute('hidden',!e.dataset.for.split(' ').includes(k))});
  setRose(k==='arrive'?parseFloat((document.getElementById('az')||{}).value):COURSE[k]);
}
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('[data-form]').forEach(e=>e.innerHTML=forms[e.dataset.form]());
  document.querySelectorAll('[data-coord]').forEach(e=>e.innerHTML=coord(e.dataset.coord==='dep'?DEP:ARR));
  document.querySelectorAll('[data-result]').forEach(e=>e.innerHTML=results[e.dataset.result]());
  document.querySelectorAll('[data-wp]').forEach(e=>{const t=document.createElement('div');t.innerHTML=results.gc();e.innerHTML=t.querySelector('.scroll').outerHTML});
  document.querySelectorAll('[data-chart]').forEach(e=>{const [w,h]=(e.dataset.chart||'600x420').split('x');e.innerHTML=chart(+w,+h)});
  document.querySelectorAll('[data-rose]').forEach(e=>e.innerHTML=rose(+e.dataset.rose));
  document.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>mode(b.dataset.pick)));
  document.body.addEventListener('click',e=>{const b=e.target.closest('.seg button');if(b){b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))}});
  document.querySelectorAll('.theme').forEach(t=>t.addEventListener('click',()=>{const n=document.documentElement.classList.toggle('night');t.textContent=n?'Day chart':'Night mode'}));
  document.body.addEventListener('input',e=>{if(e.target.id==='az')setRose(parseFloat(e.target.value))});
  mode(document.body.dataset.start||'course');
});
})();
