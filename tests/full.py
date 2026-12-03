import sys, json
sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run, OUT
def center(pg,sel):
    b=pg.locator(sel).bounding_box(); return b['x']+b['width']/2, b['y']+b['height']/2
def s(pg,tag):
    R={}
    fps=pg.evaluate("new Promise(r=>{let n=0,t0=performance.now();function f(){n++; if(performance.now()-t0>2000) r(n/2); else requestAnimationFrame(f)}requestAnimationFrame(f)})")
    R['title_fps_headless_swiftshader']=fps
    pg.touchscreen.tap(*center(pg,'#btnPlay')); pg.wait_for_timeout(1800)
    R['start']=pg.evaluate("({m:G.mode})")
    x,y=center(pg,'#bR'); pg.mouse.move(x,y); pg.mouse.down(); pg.wait_for_timeout(600)
    R['touchR']=pg.evaluate("({R:TOUCH.R,x:__gs.p.x,vx:__gs.p.vx})")
    pg.wait_for_timeout(300)
    gx,gy=center(pg,'#bG'); 
    pg.mouse.up(); pg.wait_for_timeout(100)
    pg.mouse.move(gx,gy); pg.mouse.down(); pg.wait_for_timeout(500)
    R['touchG']=pg.evaluate("({G:TOUCH.G,grip:__gs.p.gripping,x:__gs.p.x})")
    pg.screenshot(path=OUT+tag+'_gameplay_grab.png')
    pg.mouse.up(); pg.wait_for_timeout(200)
    pg.evaluate("__gs.p.lives=3;__gs.p.invuln=0")
    # teleport in front of first debris, aligned -> hit until wipeout
    pg.evaluate("""(()=>{const it=__gs.World.items.find(i=>i.debris&&i.alive);const p=__gs.p;p.x=it.x;p.z=it.z+3.2;p.lives=1;p.invuln=0;p.vx=0;p.gripping=false;})()""")
    pg.wait_for_timeout(500); pg.screenshot(path=OUT+tag+'_wipeout_air.png')
    pg.wait_for_timeout(2300)
    R['after_wipe']=pg.evaluate("({m:G.mode,ov:document.getElementById('ovTitle').textContent,score:document.getElementById('ovScore').textContent,best:JSON.parse(localStorage.gs_bests)})")
    pg.screenshot(path=OUT+tag+'_wipeout_score.png')
    pg.wait_for_timeout(300); pg.keyboard.press('Enter'); pg.wait_for_timeout(600)
    R['restart']=pg.evaluate("({m:G.mode,z:__gs.p.z,lives:__gs.p.lives,score:document.getElementById('score').textContent})")
    # drain test
    pg.evaluate("""(()=>{const it=__gs.World.items.find(i=>i.drain);const p=__gs.p;p.x=(it.x0+it.x1)/2;p.z=it.z+3;p.gripping=false;p.invuln=0;})()""")
    pg.wait_for_timeout(1000); R['drain_state']=pg.evaluate("__gs.p.state"); pg.screenshot(path=OUT+tag+'_drain.png'); pg.wait_for_timeout(1500)
    R['after_drain']=pg.evaluate("({m:G.mode,ov:document.getElementById('ovTitle').textContent})")
    pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
    # finish test
    pg.evaluate("(()=>{const p=__gs.p;p.z=__gs.World.finishZ+5;p.x=0;})()"); pg.wait_for_timeout(6000)
    R['after_finish']=pg.evaluate("({m:G.mode,ov:document.getElementById('ovTitle').textContent,score:document.getElementById('ovScore').textContent})")
    pg.screenshot(path=OUT+tag+'_finish.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    R['back_title']=pg.evaluate("G.mode")
    # pause
    pg.keyboard.press('Enter'); pg.wait_for_timeout(800); pg.keyboard.press('KeyP'); pg.wait_for_timeout(300); R['paused']=pg.evaluate("G.mode"); pg.screenshot(path=OUT+tag+'_pause.png'); pg.keyboard.press('KeyP'); pg.wait_for_timeout(200); R['resumed']=pg.evaluate("G.mode")
    return R
if __name__=='__main__':
    errs,res=run(844,390,True,'t3',s); print(json.dumps(res,indent=1)); print('ERRORS',errs)
