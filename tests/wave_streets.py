# all 5 cities: title + a short ride in each (barrel position), zero console errors
import sys; sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run
OUT='/workspace/gutter-surf/screenshots-review/wave/'
IDS=['honolulu','sydney','la','rio','tokyo']
def s(pg,tag):
    out=[]
    pg.wait_for_function("G.mode==='title'",timeout=60000)
    for i,n in enumerate(IDS):
        pg.evaluate(f"__gs.selectStreet({i})"); pg.wait_for_timeout(1500); pg.screenshot(path=OUT+f'm_20_title_{n}.png')
        pg.evaluate("__gs.startRun()"); pg.wait_for_function("G.mode==='play' && __gs.p.state==='ride'",timeout=60000)
        pg.evaluate("(()=>{const p=__gs.p;p.invuln=99;p.x=__gs.World.curlX+3.5;p.v=0.45;p.th=0.05;})()"); t0=pg.evaluate("__gs.p.t"); pg.wait_for_function(f"__gs.p.t>{t0+0.7}",timeout=60000)
        pg.screenshot(path=OUT+f'm_21_play_{n}.png'); out.append((n,pg.evaluate("G.mode"),pg.evaluate("document.body.dataset.street"))); pg.evaluate("__gs.toTitle()")
    return out
print(run(844,390,True,'s',s))
