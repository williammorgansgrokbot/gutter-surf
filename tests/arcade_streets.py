import sys; sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run
OUT='/workspace/gutter-surf/screenshots-review/arcade/'
def s(pg,tag):
    out=[]
    for i,n in [(1,'downpour-ave'),(2,'lamplight-row')]:
        pg.evaluate(f"__gs.selectStreet({i})"); pg.wait_for_timeout(1500); pg.screenshot(path=OUT+f'm_20_title_{n}.png')
        pg.evaluate("__gs.startRun()"); pg.wait_for_function("G.mode==='play'",timeout=30000); pg.evaluate("__gs.p.invuln=999")
        pg.keyboard.down('ArrowLeft'); pg.wait_for_function("__gs.p.lean<-0.6"); pg.keyboard.up('ArrowLeft'); pg.wait_for_timeout(1500)
        pg.screenshot(path=OUT+f'm_21_play_{n}.png'); out.append(pg.evaluate("G.mode")); pg.evaluate("__gs.toTitle()")
    return out
print(run(844,390,True,'s',s))
