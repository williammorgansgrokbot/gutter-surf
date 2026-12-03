import sys
sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run, OUT
def s(pg,tag):
    out={}
    for i,name in enumerate(['sun','rain','night']):
        pg.evaluate(f"__gs.selectStreet({i})"); pg.wait_for_timeout(600)
        pg.screenshot(path=OUT+f'{tag}_title_{name}.png')
        pg.evaluate("__gs.startRun()"); pg.wait_for_timeout(300)
        pg.evaluate("__gs.p.z=-100; __gs.p.invuln=99; __gs.p.lives=9"); pg.wait_for_timeout(1500)
        pg.screenshot(path=OUT+f'{tag}_play_{name}.png')
        out[name]=pg.evaluate("({z:__gs.p.z,m:__gs.G.mode})")
        pg.evaluate("__gs.toTitle()"); pg.wait_for_timeout(200)
    return out
print(run(844,390,True,'t2',s))
