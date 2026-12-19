/* Shared mockup behaviour: sample data renderers, mode switching, night mode.
   Sample route: Aveiro to Funchal. Values computed with GeographicLib
   (great circle) and an ellipsoidal rhumb calculation. */
(function(){
const seg=(a,b,on)=>`<span class="seg"><button type="button" class="${on===a?'on':''}">${a}</button><button type="button" class="${on===b?'on':''}">${b}</button></span>`;

function coord(spec){
  const [label,ld,lm,lh,od,om,oh]=spec.split('|');
  return `<fieldset class="coord"><legend>${label}</legend>
  <div class="row"><span class="axis">Latitude</span><input value="${ld}" aria-label="${label} latitude degrees"><span class="unit">°</span><input class="min" value="${lm}" aria-label="${label} latitude minutes"><span class="unit">′</span>${seg('N','S',lh)}</div>
  <div class="row"><span class="axis">Longitude</span><input value="${od}" aria-label="${label} longitude degrees"><span class="unit">°</span><input class="min" value="${om}" aria-label="${label} longitude minutes"><span class="unit">′</span>${seg('E','W',oh)}</div></fieldset>`;
}
const DEP='Departure|40|38.4|N|008|39.0|W', ARR='Arrival|32|38.0|N|016|54.5|W';
const forms={
  course:()=>coord(DEP)+coord(ARR)+`<div class="field"><label>Speed</label><input value="6.0"><span class="unit">knots</span></div><button class="go" type="button">Calculate course</button>`,
  arrive:()=>coord(DEP)+`<div class="field"><label>Distance</label><input class="w" value="623.4"><span class="unit">NM</span></div><div class="field"><label>Azimuth</label><input class="w" id="az" value="219.7"><span class="unit">°</span></div><div class="field"><label>Speed</label><input class="w" value="6.0"><span class="unit">knots</span></div><button class="go" type="button">Find arrival point</button>`,
  gc:()=>coord(DEP)+coord(ARR)+`<div class="field"><label>Legs</label><input value="12"><span class="unit">legs, 100 at most</span></div><button class="go" type="button">Plan great circle</button>`
};
const rd=(v,u,k,m)=>`<div class="read ${m?'mag':''}"><div class="v">${v}<small>${u}</small></div><div class="k">${k}</div></div>`;
const results={
  course:()=>`<div style="display:grid;gap:18px"><div class="pairs">${rd('219.7','°','Course to steer (rhumb line)',1)}<div class="side">${rd('039.7','°','Reciprocal course')}</div>${rd('623.4','NM','Distance by rhumb line')}<div class="side">${rd('103 h 54 min','','Passage time at 6.0 knots')}</div></div><div class="subs">${rd('623.2','NM','Great circle distance')}${rd('222.3','°','Great circle initial course')}</div><div class="note">The great circle is 0.2 NM shorter. For a passage this length the rhumb line is fine.</div></div>`,
  arrive:()=>`<div style="display:grid;gap:18px"><div class="pairs arr">${rd('32°38.0′ N','','Arrival latitude',1)}<div class="side">${rd('32.6333°','','Decimal degrees')}</div>${rd('016°54.5′ W','','Arrival longitude',1)}<div class="side">${rd('16.9083°','','Decimal degrees')}</div></div><div class="subs">${rd('039.7','°','Reciprocal course')}${rd('103 h 54 min','','Passage time at 6.0 knots')}</div><div class="note">Rhumb line on the WGS84 ellipsoid. The position is rounded to 0.1 minute.</div></div>`,
  gc:()=>`<div class="gcres"><div style="display:flex;gap:28px;flex-wrap:wrap">${rd('623.2','NM','Great circle distance')}${rd('222.3°','','Initial course',1)}${rd('217.3°','','Final course')}</div>
  <div class="note">12 legs, 13 positions. Scroll the table for the rest.</div><div class="scroll bottom" tabindex="0" aria-label="Waypoint table, scrollable"><table class="wp"><thead><tr><th>Leg</th><th>Latitude</th><th>Longitude</th><th>Run (NM)</th><th>Course</th></tr></thead><tbody>
  ${[["0", "40°38.4′ N", "008°39.0′ W", "0.0", "222.3°"], ["1", "39°59.8′ N", "009°24.5′ W", "51.9", "221.8°"], ["2", "39°20.9′ N", "010°09.1′ W", "103.9", "221.3°"], ["3", "38°41.7′ N", "010°52.9′ W", "155.8", "220.9°"], ["4", "38°02.3′ N", "011°35.9′ W", "207.7", "220.4°"], ["5", "37°22.5′ N", "012°18.1′ W", "259.7", "220.0°"], ["6", "36°42.6′ N", "012°59.6′ W", "311.6", "219.6°"], ["7", "36°02.4′ N", "013°40.4′ W", "363.6", "219.2°"], ["8", "35°21.9′ N", "014°20.5′ W", "415.5", "218.8°"], ["9", "34°41.2′ N", "014°59.9′ W", "467.4", "218.4°"], ["10", "34°00.4′ N", "015°38.7′ W", "519.4", "218.0°"], ["11", "33°19.3′ N", "016°16.9′ W", "571.3", "217.7°"], ["12", "32°38.0′ N", "016°54.5′ W", "623.2", "217.3°"]].map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')}
  </tbody></table></div></div>`
};

function chart(w,h,opts){
  /* Mercator-style projection so the map keeps true proportions (not stretched):
     one degree of longitude is the same width as one degree of latitude is tall at this latitude. */
  const D=Math.PI/180, mer=la=>Math.log(Math.tan(Math.PI/4+la*D/2));
  const LON0=-24.2, LONSPAN=22, k=w/(LONSPAN*D), mc=mer(36.6);
  const X=lon=>(lon-LON0)*D*k, Y=lat=>h/2-(mer(lat)-mc)*k;
  let g='';
  for(let lon=-24;lon<=-2;lon+=2) g+=`<line class="grat" x1="${X(lon)}" x2="${X(lon)}" y1="0" y2="${h}"/><text class="lab" x="${X(lon)+4}" y="${h-6}">${Math.abs(lon)}°W</text>`;
  for(let lat=34;lat<=40;lat+=2) g+=`<line class="grat" x1="0" x2="${w}" y1="${Y(lat)}" y2="${Y(lat)}"/><text class="lab" x="6" y="${Y(lat)-4}">${lat}°N</text>`;
  const c=[X(-8.65),Y(40.64)], f=[X(-16.91),Y(32.63)];
  const mid=[(c[0]+f[0])/2-6,(c[1]+f[1])/2-14];
  const rings=(window.COAST||[]).map(r=>'M'+r.map(p=>X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' L')+' Z').join(' ');
  const land=`<path class="land" d="${rings}"/>`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Chart: Aveiro to Funchal, rhumb line and great circle"><defs><pattern id="h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--land)"/><line x1="0" y1="0" x2="0" y2="7" stroke="var(--rule)" stroke-width="1.4"/></pattern></defs>${g}${land}
  <path class="gc" d="M${c[0]} ${c[1]} Q${mid[0]} ${mid[1]} ${f[0]} ${f[1]}"/>
  <line class="rh" x1="${c[0]}" y1="${c[1]}" x2="${f[0]}" y2="${f[1]}"/>
  <circle class="pt" cx="${c[0]}" cy="${c[1]}" r="6"/><circle class="pt" cx="${f[0]}" cy="${f[1]}" r="6"/>
  <text class="place" x="${c[0]-14}" y="${c[1]-12}" text-anchor="end">Aveiro</text><text class="place" x="${f[0]+14}" y="${f[1]+22}">Funchal</text>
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
const COURSE={course:219.7,gc:222.3};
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
