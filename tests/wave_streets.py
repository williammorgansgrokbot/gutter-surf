import sys; sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run
OUT='/workspace/gutter-surf/screenshots-review/wave/'
def s(pg,tag):
    out=[]
    for i,n in [(1,'downpour-ave'),(2,'lamplight-row')]:
        pg.evaluate(f"__gs.selectStreet({i})"); pg.wait_for_timeout(2500); pg.screenshot(path=OUT+f'm_20_title_{n}.png')
        pg.evaluate("__gs.startRun()"); pg.wait_for_function("G.mode==='play' && __gs.p.state==='ride'",timeout=60000)
        pg.evaluate("(()=>{const p=__gs.p;p.invuln=99;p.x=__gs.World.curlX+3.5;p.v=0.45;p.th=0.05;})()"); t0=pg.evaluate("__gs.p.t"); pg.wait_for_function(f"__gs.p.t>{t0+0.7}",timeout=60000)
        pg.screenshot(path=OUT+f'm_21_play_{n}.png'); out.append(pg.evaluate("G.mode")); pg.evaluate("__gs.toTitle()")
    return out
print(run(844,390,True,'s',s))
