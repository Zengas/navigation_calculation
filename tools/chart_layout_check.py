"""Run: python tools/chart_layout_check.py   (needs Google Chrome; prints PROBLEMS: 0 when fine).
Headless Chrome check over saved routes at several window widths, including routes over the 180 degree meridian: pins and labels must be inside the chart and clear of the map controls."""
import json, os, re, subprocess, sys, tempfile
from pathlib import Path
WEB = (Path(__file__).resolve().parent.parent / "navsuite" / "web").as_posix() + "/"
CH = next(p for p in ["C:/Program Files/Google/Chrome/Application/chrome.exe",
                      "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"] if __import__("os").path.exists(p))
SP = Path(tempfile.mkdtemp(prefix="navsuite-check-")).as_posix() + "/"
R = lambda n, a, b, c, d: {"name": n, "dep": {"lat": a, "lon": b}, "arr": {"lat": c, "lon": d}, "depName": n.split(" to ")[0], "arrName": n.split(" to ")[1]}
ROUTES = [
    R("Aveiro to Santa Cruz das Flores", 40.64, -8.65, 39.455, -31.185),
    R("Aveiro to Funchal", 40.64, -8.65, 32.6333, -16.9083),
    R("Funchal to Porto Santo", 32.6333, -16.9083, 33.058, -16.317),
    R("Cascais to Lisboa", 38.69, -9.42, 38.70, -9.18),
    R("Aveiro to Lisboa", 40.64, -8.65, 38.72, -9.14),
    R("Lisboa to New York", 38.72, -9.14, 40.70, -74.0),
    R("Sydney to Auckland", -33.87, 151.2, -36.85, 174.76),
    R("Tokyo to San Francisco", 35.7, 139.7, 37.8, -122.4),
    R("Cape Town to Rio", -33.9, 18.4, -22.9, -43.2),
    R("San Francisco to Tokyo", 37.8, -122.4, 35.7, 139.7),
    R("Suva to Apia", -18.14, 178.44, -13.83, -171.75),
]
PROBE = r"""
const rect=e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom}};
const hit=(a,b,pad)=>a.l<b.r+pad&&a.r>b.l-pad&&a.t<b.b+pad&&a.b>b.t-pad;
const out=[];const routes=JSON.parse(localStorage.getItem('navsuite-saved'));
document.querySelector('.routesbtn').click();
routes.forEach((r,i)=>{
  document.querySelector('[data-load="s'+i+'"]').click();
  const chart=rect(document.querySelector('.ovl')),obs=['.rosecard','.zoomctl','.mapbar'].map(s=>[s,rect(document.querySelector(s))]);
  const items=[...document.querySelectorAll('.ovl .pinc')].map(e=>['pin',rect(e)]).concat([...document.querySelectorAll('.ovl text.place')].map(e=>['label '+e.textContent,rect(e)]));
  const bad=[];
  items.forEach(([n,b])=>{
    if(b.l<chart.l||b.r>chart.r||b.t<chart.t||b.b>chart.b)bad.push(n+' outside chart');
    obs.forEach(([s,o])=>{if(hit(b,o,2))bad.push(n+' under '+s)});
  });
  const cen=e=>{const q=rect(e);return[(q.l+q.r)/2,(q.t+q.b)/2]};
  const dep=cen(document.querySelector('.ovl .pinc.dep')),arr=cen(document.querySelector('.ovl .pinc.arr'));
  const dlon=((r.arr.lon-r.dep.lon+540)%360)-180;
  if(Math.abs(dlon)>1&&Math.sign(arr[0]-dep[0])!==Math.sign(dlon))bad.push('pins in the wrong east-west order (route goes '+(dlon>0?'east':'west')+')');
  const d=document.querySelector('.ovl path.gc').getAttribute('d').match(/-?[\d.]+ -?[\d.]+/g).map(p=>p.split(' ').map(Number));
  const cw=chart.r-chart.l,sc=cw/1000;let jump=0;for(let i=1;i<d.length;i++)jump=Math.max(jump,Math.abs(d[i][0]-d[i-1][0])*sc);
  if(jump>cw*0.3)bad.push('great circle jumps '+Math.round(jump)+'px between two neighbouring points');
  const rh=document.querySelector('.ovl line.rh'),rl=Math.abs(rh.x2.baseVal.value-rh.x1.baseVal.value)*sc;
  if(Math.abs(rl-Math.abs(arr[0]-dep[0]))>2)bad.push('rhumb line does not join the two pins');
  const spanX=Math.abs(arr[0]-dep[0])/cw,spanY=Math.abs(arr[1]-dep[1])/(chart.b-chart.t);
  if(Math.max(spanX,spanY)<0.25)bad.push('route is zoomed out: it fills only '+Math.round(Math.max(spanX,spanY)*100)+'% of the chart');
  out.push({route:r.name,bad});
  document.querySelector('.routesbtn').click();
});
document.title=JSON.stringify(out);
"""
def run(width):
    h = open(WEB + "index.html", encoding="utf-8").read()
    seed = "localStorage.clear();localStorage.setItem('navsuite-saved'," + json.dumps(json.dumps(ROUTES)) + ");"
    page = h.replace("<head>", f'<head><base href="file:///{WEB}">', 1)
    # seed storage before app.js runs, probe after it has booted
    page = page.replace('<script src="coast.js">', f"<script>{seed}</script><script src=\"coast.js\">", 1)
    page = page.replace("</body>", f"<script>window.addEventListener('load',()=>setTimeout(()=>{{{PROBE}}},400))</script></body>")
    f = SP + f"fit-{width}.html"; open(f, "w", encoding="utf-8").write(page)
    dom = subprocess.run([CH, "--headless", "--disable-gpu", f"--window-size={width},1100", "--virtual-time-budget=6000", "--dump-dom", "file:///" + f],
                         capture_output=True, text=True, encoding="utf-8").stdout
    m = re.search(r"<title>(.*?)</title>", dom, re.S)
    return json.loads(m.group(1).replace("&quot;", '"').replace("&amp;", "&")) if m and m.group(1).startswith("[") else None
fails = 0
for w in (1000, 1100, 1264, 1500):
    res = run(w)
    if res is None: print(w, "PROBE FAILED"); fails += 1; continue
    for r in res:
        if r["bad"]: fails += 1; print(f"{w}px  {r['route']}: " + "; ".join(r["bad"]))
print("PROBLEMS:", fails)
sys.exit(1 if fails else 0)
