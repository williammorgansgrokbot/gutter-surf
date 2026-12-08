# Gutter Surf wave-face build: full-flow headless test (844x390 touch w/ two-finger pad, 1280x720 keyboard)
import sys, json
sys.path.insert(0, '/workspace/gutter-surf/tests')
from shot import run
import os
OUT = os.environ.get('GS_OUT', '/workspace/gutter-surf/screenshots-review/wave/')
def wf(pg, expr, t=60000): pg.wait_for_function(expr, timeout=t)
def gt(pg, sec):
    t0 = pg.evaluate("__gs.p.t"); wf(pg, f"__gs.p.t>{t0 + sec}")
def center(pg, sel):
    b = pg.locator(sel).bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, b
ST = "(()=>{const p=__gs.p,w=__gs.waveAt(p.x);return {st:p.state,v:+p.v.toFixed(2),th:+p.th.toFixed(2),sp:+p.sp.toFixed(1),dx:+w.dx.toFixed(1),trick:p.trick,lives:p.lives,chain:p.chain}})()"
def s(pg, tag):
    R = {}
    try: return s2(pg, tag, R)
    except Exception as e:
        R['EXC'] = str(e)[:500]; pg.screenshot(path=OUT + tag + '_zz_fail.png'); return R
def touches(cdp, typ, pts):
    cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in pts]})
def s2(pg, tag, R):
    touch = tag == 'm'; W, H = pg.viewport_size['width'], pg.viewport_size['height']
    cdp = pg.context.new_cdp_session(pg) if touch else None
    pg.evaluate("localStorage.removeItem('gs_hic')")
    pg.wait_for_timeout(2500); pg.screenshot(path=OUT + tag + '_01_title.png')
    pg.evaluate("G.attractT=10"); pg.wait_for_timeout(900); pg.screenshot(path=OUT + tag + '_02_title_hiscores.png')
    R['attractB'] = pg.evaluate("document.body.classList.contains('attractB')")
    if touch: pg.touchscreen.tap(W / 2, H * 0.45)
    else: pg.keyboard.press('Enter')
    wf(pg, "G.mode==='intro'"); pg.wait_for_timeout(1200); pg.screenshot(path=OUT + tag + '_03_stage_intro.png')
    wf(pg, "G.mode==='play'"); wf(pg, "__gs.p.state==='ride'"); gt(pg, 0.15)
    pg.screenshot(path=OUT + tag + '_04_drop_in.png'); R['drop'] = pg.evaluate("document.getElementById('callout').textContent")
    # --- ride the face: two-finger tilt on the pad (touch) or arrows (keyboard)
    log = []
    if touch:
        cx, cy, b = center(pg, '#pad')
        tail, nose = (cx - 70, cy), (cx + 70, cy)
        touches(cdp, 'touchStart', [(1, tail), (2, nose)]); gt(pg, 0.1)
        R['pad_two'] = pg.evaluate("({two:__gs.PAD.two, ang:+__gs.PAD.ang.toFixed(2), n:__gs.PAD.pts.size})")
        for i in range(6):   # rock the board: nose up / nose down
            up = i % 2 == 0
            touches(cdp, 'touchMove', [(1, (cx - 60, cy + (22 if up else -22))), (2, (cx + 60, cy + (-22 if up else 22)))])
            gt(pg, 0.38); log.append(pg.evaluate(ST))
            if i == 0: R['pad_up_ang'] = pg.evaluate("+__gs.PAD.ang.toFixed(2)")
        pg.screenshot(path=OUT + tag + '_05_riding_the_face_twofinger.png')
        touches(cdp, 'touchEnd', [])
        # one-finger fallback: push toward the top of the pad
        touches(cdp, 'touchStart', [(3, (cx + 20, cy - 40))]); gt(pg, 0.1)
        R['pad_one'] = pg.evaluate("({two:__gs.PAD.two, ang:+__gs.PAD.ang.toFixed(2), defl:__gs.PAD.defl, thT:+__gs.p.thT.toFixed(2)})")
        touches(cdp, 'touchEnd', [])
    else:
        for i in range(6):
            k = 'ArrowUp' if i % 2 == 0 else 'ArrowDown'
            pg.keyboard.down(k); gt(pg, 0.38); pg.keyboard.up(k); log.append(pg.evaluate(ST))
        pg.screenshot(path=OUT + tag + '_05_riding_the_face.png')
    R['ride_log'] = log
    R['turn_tricks'] = pg.evaluate("__gs.p.trick")
    # --- air trick: line up a fast climb to the lip, hold TRICK + tilt = spin
    pg.evaluate("(()=>{const p=__gs.p;p.state='ride';p.x=__gs.World.curlX+6;p.v=0.66;p.th=1.0;p.thT=1.0;p.sp=13.5;p.invuln=0;p.hitT=0;})()")
    if touch:
        cx, cy, b = center(pg, '#pad'); tx, ty, _ = center(pg, '#bT')
        touches(cdp, 'touchStart', [(1, (cx - 50, cy + 40)), (2, (cx + 50, cy - 40))])     # steep tilt: climb the face
    else:
        pg.keyboard.down('ArrowUp')
    wf(pg, "__gs.p.state==='air'")
    if touch:   # in the air: ease to a slight tilt and hold TRICK (separate touch) = spin
        touches(cdp, 'touchMove', [(1, (cx - 60, cy + 24)), (2, (cx + 60, cy - 24))])
        touches(cdp, 'touchStart', [(1, (cx - 60, cy + 24)), (2, (cx + 60, cy - 24)), (5, (tx, ty))])
    else:
        pg.keyboard.up('ArrowUp'); pg.keyboard.down('ArrowRight'); pg.keyboard.down('Space')
    wf(pg, "Math.abs(__gs.p.spin)>2.8 || __gs.p.state!=='air'")
    if touch: touches(cdp, 'touchEnd', [])
    else: pg.keyboard.up('Space'); pg.keyboard.up('ArrowRight')
    R['air_name'] = pg.evaluate("document.getElementById('trickName').textContent"); pg.screenshot(path=OUT + tag + '_06_air_trick.png')
    wf(pg, "__gs.p.state!=='air'"); gt(pg, 0.12)
    pg.screenshot(path=OUT + tag + '_07_air_landed_callout.png')
    R['air_land'] = pg.evaluate("({info:__gs.p.landInfo,st:__gs.p.state,call:document.getElementById('callout').textContent,trick:__gs.p.trick})")
    # --- tube: tuck in under the curl and stall with TRICK
    if R['air_land']['st'] != 'ride': wf(pg, "__gs.p.state==='ride'")
    pg.evaluate("(()=>{const p=__gs.p;p.x=__gs.World.curlX+3.2;p.v=0.42;p.th=0.03;p.thT=0;p.sp=__gs.World.waveV;p.invuln=0.3;p.hitT=0;})()")
    wf(pg, "__gs.p.tubeT>0.85 || __gs.p.state!=='ride'"); gt(pg, 0.12)
    pg.screenshot(path=OUT + tag + '_08_tube_barrel.png')
    R['tube'] = pg.evaluate("({tubeT:+__gs.p.tubeT.toFixed(2),st:__gs.p.state,call:document.getElementById('callout').textContent,dx:+__gs.waveAt(__gs.p.x).dx.toFixed(1)})")
    R['calls'] = pg.evaluate("G.callLog.slice(-12)")
    # --- wipeout in the whitewater
    pg.evaluate("(()=>{const p=__gs.p;p.lives=2;p.x=__gs.World.curlX-0.7;p.v=0.4;p.th=0;p.invuln=0;})()")
    wf(pg, "__gs.p.state==='wipe'"); gt(pg, 0.35)
    pg.screenshot(path=OUT + tag + '_09_wipeout_whitewater.png'); R['wipe'] = pg.evaluate("document.getElementById('callout').textContent")
    wf(pg, "__gs.p.state==='drop'"); R['respawn_lives'] = pg.evaluate("__gs.p.lives")
    wf(pg, "__gs.p.state==='ride'"); gt(pg, 0.6)
    # --- storm drain: drag him low past a drain -> down the drain (last board)
    pg.evaluate("(()=>{const p=__gs.p;const d=__gs.World.drains.find(d=>d.x>p.x+5);p.x=d.x-3;__gs.World.curlX=p.x-6;p.v=0.05;p.th=-0.3;p.thT=-0.3;p.invuln=0;p.lives=1;})()")
    wf(pg, "__gs.p.state==='drain' || __gs.p.state==='wipe'"); gt(pg, 0.5)
    pg.screenshot(path=OUT + tag + '_10_storm_drain.png'); R['drain'] = pg.evaluate("({st:__gs.p.state,call:document.getElementById('callout').textContent})")
    wf(pg, "G.mode==='results'"); pg.wait_for_timeout(900); pg.screenshot(path=OUT + tag + '_11_results_tally.png')
    wf(pg, "G.res.phase!=='tally'", 90000)
    R['res'] = pg.evaluate("({ph:G.res.phase,final:G.res.final,title:document.getElementById('resTitle').textContent,rows:G.res.rows.map(r=>r[0]+'='+r[2]).join(' ')})")
    pg.screenshot(path=OUT + tag + '_12_initials_entry.png')
    if R['res']['ph'] == 'initials':
        if touch:
            for _ in range(2): pg.locator('#slots .slot').nth(0).locator('button').nth(0).tap()
            R['ini'] = pg.evaluate("G.res.ini.join('')"); pg.locator('#btnOK').tap()
        else:
            for k in 'BIL': pg.keyboard.press('Key' + k)
            R['ini'] = pg.evaluate("G.res.ini.join('')"); pg.keyboard.press('Enter')
        pg.wait_for_timeout(700)
    R['table'] = pg.evaluate("({ph:G.res.phase,top:__gs.hiscores[G.street].map(r=>r.n+':'+r.s).join(' '),saved:!!localStorage.gs_hic})")
    pg.screenshot(path=OUT + tag + '_13_highscore_table.png')
    if touch: pg.locator('#btnAgain').tap()
    else: pg.keyboard.press('Enter')
    wf(pg, "G.mode==='intro'"); wf(pg, "G.mode==='play'"); R['again'] = True
    pg.keyboard.press('KeyP'); pg.wait_for_timeout(300); R['pause'] = pg.evaluate("G.mode"); pg.screenshot(path=OUT + tag + '_14_pause.png')
    pg.keyboard.press('KeyP'); pg.wait_for_timeout(200); R['resume'] = pg.evaluate("G.mode")
    pg.keyboard.press('KeyP'); pg.wait_for_timeout(200); pg.keyboard.press('Escape'); pg.wait_for_timeout(400); R['quit_to_title'] = pg.evaluate("G.mode")
    return R
if __name__ == '__main__':
    m = len(sys.argv) < 2 or sys.argv[1] == 'm'
    w, h, touch, tag = (844, 390, True, 'm') if m else (1280, 720, False, 'd')
    errs, res = run(w, h, touch, tag, s); print(json.dumps(res, indent=1)); print('ERRORS', errs)
