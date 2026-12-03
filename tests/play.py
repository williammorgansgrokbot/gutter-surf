import sys
sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run, OUT
def s(pg,tag):
    out={}
    pg.screenshot(path=OUT+tag+'_title.png')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(2500)
    pg.screenshot(path=OUT+tag+'_play1.png')
    out['p1']=pg.evaluate("({m:__gs.G.mode,x:__gs.p.x,z:__gs.p.z,sp:__gs.p.speed,score:document.getElementById('score').textContent})")
    pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(700); pg.screenshot(path=OUT+tag+'_play2.png')
    out['p2']=pg.evaluate("({x:__gs.p.x,lean:__gs.p.lean})")
    pg.keyboard.up('ArrowRight'); pg.keyboard.down('Space'); pg.wait_for_timeout(500)
    out['p3']=pg.evaluate("({g:__gs.p.gripping,x:__gs.p.x,grip:__gs.p.grip})")
    pg.screenshot(path=OUT+tag+'_grab.png'); pg.keyboard.up('Space')
    return out
if __name__=='__main__':
    print(run(844,390,True,'t1',s))
