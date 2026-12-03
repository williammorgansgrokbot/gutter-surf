import sys, json
sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run
OUT='/workspace/gutter-surf/screenshots-review/arcade/'
def center(pg,sel):
    b=pg.locator(sel).bounding_box(); return b['x']+b['width']/2, b['y']+b['height']/2
def wf(pg,expr,t=30000): pg.wait_for_function(expr,timeout=t)
def gt(pg,sec):  # wait game seconds
    t0=pg.evaluate("__gs.p.t"); wf(pg,f"__gs.p.t>{t0+sec}")
def s(pg,tag):
    R={}
    try: return s2(pg,tag,R)
    except Exception as e:
        R['EXC']=str(e)[:400]; pg.screenshot(path=OUT+tag+'_zz_fail.png'); return R
def tapOrClick(pg,touch,x,y):
    (pg.touchscreen.tap if touch else pg.mouse.click)(x,y)
def hold(pg,touch,sel,expr):
    x,y=center(pg,sel); pg.mouse.move(x,y); pg.mouse.down(); wf(pg,expr); return lambda: pg.mouse.up()
def s2(pg,tag,R):
    touch=tag=='m'; W,H=pg.viewport_size['width'],pg.viewport_size['height']
    pg.evaluate("localStorage.removeItem('gs_hi')")
    pg.wait_for_timeout(1500); pg.screenshot(path=OUT+tag+'_01_title_attract.png')
    pg.evaluate("G.attractT=10"); pg.wait_for_timeout(900); pg.screenshot(path=OUT+tag+'_02_title_hiscores.png')
    R['attractB']=pg.evaluate("document.body.classList.contains('attractB')")
    if touch: tapOrClick(pg,True,W/2,H*0.45)
    else: pg.keyboard.press('Enter')
    wf(pg,"G.mode==='intro'"); pg.wait_for_timeout(1200); pg.screenshot(path=OUT+tag+'_03_stage_intro.png')
    wf(pg,"!!document.querySelector('#ready span') && /GO/.test(document.getElementById('ready').textContent)"); pg.screenshot(path=OUT+tag+'_04_ready_go.png')
    wf(pg,"G.mode==='play'"); R['play']=True
    pg.evaluate("__gs.p.invuln=999")  # keep him alive for staged shots
    # carve chain
    for i in range(7):
        side=-1 if i%2 else 1
        if touch:
            up=hold(pg,True,'#bL' if side<0 else '#bR',f"__gs.p.lean*{side}>0.62"); up()
        else:
            k='ArrowLeft' if side<0 else 'ArrowRight'; pg.keyboard.down(k); wf(pg,f"__gs.p.lean*{side}>0.62"); pg.keyboard.up(k)
        if i==4: pg.screenshot(path=OUT+tag+'_05_carve_callout_splash.png'); R['callout']=pg.evaluate("document.getElementById('callout').textContent")
    R['chain']=pg.evaluate("({chain:__gs.p.chain,max:__gs.p.maxChain,trick:__gs.p.trick})")
    pg.screenshot(path=OUT+tag+'_05b_carve_chain.png'); R['callout2']=pg.evaluate("document.getElementById('callout').textContent")
    # curb grab
    if touch:
        up=hold(pg,True,'#bR',"__gs.p.x>2.0"); up()
        up=hold(pg,True,'#bG',"__gs.p.gripping && __gs.p.grabT>0.6")
    else:
        pg.keyboard.down('ArrowRight'); wf(pg,"__gs.p.x>2.0"); pg.keyboard.up('ArrowRight')
        pg.keyboard.down('Space'); wf(pg,"__gs.p.gripping && __gs.p.grabT>0.6"); up=lambda: pg.keyboard.up('Space')
    pg.screenshot(path=OUT+tag+'_06_curb_grab.png'); R['grab']=pg.evaluate("({g:__gs.p.gripping,x:__gs.p.x})")
    wf(pg,"__gs.p.grabT>1.5"); up(); gt(pg,0.3)
    pg.wait_for_timeout(200); R['grabcall']=pg.evaluate("document.getElementById('callout').textContent")
    # checkpoint
    pg.evaluate("(()=>{const p=__gs.p;p.z=__gs.World.checks[0].z+5;})()"); wf(pg,"__gs.p.checks>=1"); gt(pg,0.25)
    R['checkpoint']=pg.evaluate("({checks:__gs.p.checks,time:__gs.p.time,call:document.getElementById('callout').textContent})"); pg.screenshot(path=OUT+tag+'_07_checkpoint_extend.png')
    # drain swirl (approach)
    pg.evaluate("(()=>{const p=__gs.p;const it=__gs.World.items.find(i=>i.drain&&i.z<p.z-12);p.x=it.x0>-0.5?it.x0-1.0:it.x1+1.0;p.vx=0;p.z=it.z+5.5;p.gripping=false;window.__dr=it;})()")
    gt(pg,0.1); pg.screenshot(path=OUT+tag+'_08_drain_swirl.png')
    pg.evaluate("__gs.p.x=(__dr.x0+__dr.x1)/2;__gs.p.vx=0;__gs.p.z=__dr.z+2.2")
    pg.evaluate("__gs.p.invuln=0"); wf(pg,"__gs.p.state==='fall'"); gt(pg,0.4); pg.screenshot(path=OUT+tag+'_09_down_the_drain.png')
    wf(pg,"G.mode==='results'"); pg.wait_for_timeout(900); pg.screenshot(path=OUT+tag+'_10_results_tally.png')
    wf(pg,"G.res.phase!=='tally'",60000); R['res1']=pg.evaluate("({ph:G.res.phase,final:G.res.final,t:document.getElementById('resTitle').textContent})")
    pg.screenshot(path=OUT+tag+'_11_initials_entry.png')
    if R['res1']['ph']=='initials':
        if touch:
            # use the on-screen arrows + OK button
            sl=pg.locator('#slots .slot').nth(0).locator('button').nth(0); sl.tap(); sl=pg.locator('#slots .slot').nth(0).locator('button').nth(0); sl.tap()
            R['ini_after_up']=pg.evaluate("G.res.ini.join('')")
            pg.locator('#btnOK').tap()
        else:
            for k in 'BIL': pg.keyboard.press('Key'+k)
            R['ini_typed']=pg.evaluate("G.res.ini.join('')"); pg.keyboard.press('Enter')
        pg.wait_for_timeout(700)
    R['table']=pg.evaluate("({ph:G.res.phase,top:__gs.hiscores[G.street].map(r=>r.n+':'+r.s).join(' '),saved:JSON.parse(localStorage.gs_hi||'null')?.[G.street]?.[0], ini:localStorage.gs_ini})")
    pg.screenshot(path=OUT+tag+'_12_highscore_table.png')
    # Again
    if touch: pg.locator('#btnAgain').tap()
    else: pg.keyboard.press('Enter')
    wf(pg,"G.mode==='intro'"); wf(pg,"G.mode==='play'"); R['again']=True
    # wipeout: 1 life into debris
    pg.evaluate("(()=>{const p=__gs.p;const it=__gs.World.items.find(i=>i.debris&&i.alive&&i.z<p.z-10);p.lives=1;p.invuln=0;p.vx=0;p.x=it.x;p.z=it.z+2.5;})()")
    wf(pg,"__gs.p.state==='fall'"); gt(pg,0.35); pg.screenshot(path=OUT+tag+'_13_wipeout_flail.png')
    wf(pg,"G.mode==='results'"); R['wipe']=pg.evaluate("document.getElementById('resTitle').textContent")
    pg.keyboard.press('Enter'); pg.wait_for_timeout(300); R['skip']=pg.evaluate("G.res.phase")
    if R['skip']=='initials': pg.keyboard.press('Enter');pg.keyboard.press('Enter');pg.keyboard.press('Enter'); pg.wait_for_timeout(600)
    pg.wait_for_timeout(500); pg.keyboard.press('Escape'); pg.wait_for_timeout(400); R['back_to_title']=pg.evaluate("G.mode")
    # pause
    pg.keyboard.press('Enter'); wf(pg,"G.mode==='play'"); pg.keyboard.press('KeyP'); pg.wait_for_timeout(300); R['pause']=pg.evaluate("G.mode"); pg.screenshot(path=OUT+tag+'_14_pause.png'); pg.keyboard.press('KeyP'); pg.wait_for_timeout(200); R['resume']=pg.evaluate("G.mode")
    return R
if __name__=='__main__':
    m=len(sys.argv)<2 or sys.argv[1]=='m'
    w,h,touch,tag=(844,390,True,'m') if m else (1280,720,False,'d')
    errs,res=run(w,h,touch,tag,s); print(json.dumps(res,indent=1)); print('ERRORS',errs)
