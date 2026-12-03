import sys, json
sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run, OUT
BOT="""
window.__bot=setInterval(()=>{ if(G.mode!=='play')return; const p=__gs.p; if(p.state!=='ride')return;
  let best=null,bs=-1e9;
  for(let c=-2.5;c<=2.51;c+=0.25){ let s=-Math.abs(c-p.x)*0.25;
    for(const it of __gs.World.items){ if(!it.alive)continue; const dz=p.z-it.z; if(dz<-1||dz>11)continue;
      if(it.drain){ if(c>it.x0-0.5&&c<it.x1+0.5) s-=60; }
      else if(it.debris||it.leaf){ if(Math.abs(c-it.x)<it.rx+0.8) s-=(it.debris?40:12); }
      else if(it.pick){ if(Math.abs(c-it.x)<0.8) s+=3; } }
    if(s>bs){bs=s;best=c;} }
  const d=best-p.x; KEY.ArrowRight=d>0.3; KEY.ArrowLeft=d<-0.3; },40);
"""
def s(pg,tag):
    street=int(sys.argv[1]) if len(sys.argv)>1 else 0
    pg.evaluate(f"__gs.selectStreet({street})"); pg.wait_for_timeout(300)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(300); pg.evaluate(BOT)
    pg.wait_for_function("G.mode==='over'",timeout=240000,polling=500)
    pg.wait_for_timeout(300)
    r=pg.evaluate("({ov:document.getElementById('ovTitle').textContent,score:document.getElementById('ovScore').textContent,stats:document.getElementById('ovStats').innerText,lives:__gs.p.lives,z:__gs.p.z})")
    pg.screenshot(path=OUT+f'{tag}_bot_street{street}_end.png'); return r
errs,res=run(844,390,True,'t4',s); print(json.dumps(res)); print('ERRORS',errs)
