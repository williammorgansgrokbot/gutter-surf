# gamepad sim: A starts, stick rides the face, A in the air = trick, Start pauses
import sys, json
sys.path.insert(0, '/workspace/gutter-surf/tests')
from shot import run
def s(pg, tag):
    r = {}
    pg.evaluate("""(()=>{window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.__pad];})()""")
    pg.evaluate("__pad.buttons[0].pressed=true"); pg.wait_for_timeout(500); pg.evaluate("__pad.buttons[0].pressed=false")
    r['afterA'] = pg.evaluate("G.mode"); pg.wait_for_function("G.mode==='play' && __gs.p.state==='ride'", timeout=60000)
    pg.evaluate("__pad.axes[1]=-1"); pg.wait_for_function("__gs.p.th>0.8", timeout=30000); r['stick_up_th'] = pg.evaluate("+__gs.p.th.toFixed(2)")
    pg.evaluate("(()=>{const p=__gs.p;p.x=__gs.World.curlX+6;p.v=0.7;p.th=1.0;p.sp=13.5;})()")
    pg.wait_for_function("__gs.p.state==='air'", timeout=30000)
    pg.evaluate("__pad.axes[1]=0; __pad.buttons[0].pressed=true"); pg.wait_for_function("__gs.p.grabT>0.2 || __gs.p.state!=='air'", timeout=30000)
    r['grabT'] = pg.evaluate("+__gs.p.grabT.toFixed(2)"); pg.evaluate("__pad.buttons[0].pressed=false")
    pg.wait_for_function("__gs.p.state!=='air'", timeout=30000); r['landed'] = pg.evaluate("__gs.p.state"); r['calls'] = pg.evaluate("G.callLog.slice(-3)")
    pg.evaluate("__pad.buttons[9].pressed=true"); pg.wait_for_timeout(500); pg.evaluate("__pad.buttons[9].pressed=false"); pg.wait_for_timeout(400); r["start_pause"] = pg.evaluate("G.mode")
    pg.evaluate("__pad.buttons[9].pressed=true"); pg.wait_for_timeout(500); pg.evaluate("__pad.buttons[9].pressed=false"); r['start_resume'] = pg.evaluate("G.mode")
    return r
if __name__ == '__main__':
    e, r = run(1280, 720, False, 'gp', s); print(json.dumps(r)); print('ERRORS', e)
