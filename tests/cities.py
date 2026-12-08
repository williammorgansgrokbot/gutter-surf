# Gutter Surf cities: title picker + one gameplay shot per city + an air shot for parallax (844x390 touch)
import sys, os, json
sys.path.insert(0, '/workspace/gutter-surf/tests')
from shot import run
OUT = os.environ.get('GS_OUT', '/workspace/gutter-surf/screenshots-review/cities/')
IDS = ['honolulu', 'sydney', 'la', 'rio', 'tokyo']
def gt(pg, sec):
    t0 = pg.evaluate("__gs.p.t"); pg.wait_for_function(f"__gs.p.t>{t0 + sec}", timeout=60000)
def s(pg, tag):
    R = {}
    pg.wait_for_function("G.mode==='title'", timeout=60000)
    only = os.environ.get('GS_ONLY')
    R['chips'] = pg.evaluate("[...document.querySelectorAll('#chips .chip')].map(c=>c.textContent)")
    R['info'] = pg.evaluate("(()=>{const i=__gs.renderer?__gs.renderer.info:null;return null})()")
    pg.evaluate("__gs.selectStreet(0)"); pg.wait_for_timeout(2500); pg.screenshot(path=OUT + 'm_title_city_picker.png')
    R['picker_box'] = pg.evaluate("(()=>{const b=document.getElementById('streetsel').getBoundingClientRect();return [Math.round(b.left),Math.round(b.right),innerWidth]})()")
    R['cities'] = {}
    for i, n in enumerate(IDS):
        if only and n != only: continue
        pg.evaluate(f"__gs.selectStreet({i})"); pg.wait_for_timeout(800)
        pg.evaluate("__gs.startRun()"); pg.wait_for_function("G.mode==='play' && __gs.p.state==='ride'", timeout=60000)
        pg.evaluate("(()=>{const p=__gs.p;p.invuln=99;p.x=__gs.World.curlX+5;p.v=0.55;p.th=0.1;p.time=99;})()"); gt(pg, 0.8)
        pg.screenshot(path=OUT + f'm_city_{n}.png')
        st = pg.evaluate("({mode:G.mode,street:document.body.dataset.street,name:document.getElementById('streetName').textContent,layers:__gs.World.layers.map(l=>l.name+':'+l.userData.k),calls:__gs.renderer.info.render.calls,tris:__gs.renderer.info.render.triangles})")
        R['cities'][n] = st
        if n == 'honolulu':   # air shot: launch high off the lip and grab two frames to show the layers sliding at different speeds
            pg.evaluate("(()=>{const p=__gs.p;p.state='ride';p.x=__gs.World.curlX+6;p.v=0.66;p.th=1.0;p.thT=1.0;p.sp=13.5;p.invuln=0;p.hitT=0;})()")
            pg.keyboard.down('ArrowUp'); pg.wait_for_function("__gs.p.state==='air'", timeout=60000); pg.keyboard.up('ArrowUp')
            pg.wait_for_function("__gs.p.state!=='air' || __gs.p.vy<1", timeout=60000)
            lx = pg.evaluate("__gs.World.layers.map(l=>+l.position.x.toFixed(1))"); pg.screenshot(path=OUT + 'm_air_parallax.png')
            R['air'] = {'state': pg.evaluate("__gs.p.state"), 'layer_x': lx, 'cam_x': pg.evaluate("+__gs.camera.position.x.toFixed(1)")}
            pg.wait_for_function("__gs.p.state!=='air'", timeout=60000)
        pg.evaluate("__gs.toTitle()"); pg.wait_for_timeout(300)
    return R
errs, R = run(844, 390, True, 'c', s)
print(json.dumps(R, indent=1)); print('ERRORS', errs)
