import sys, json
sys.path.insert(0,'/workspace/gutter-surf/tests')
from shot import run, OUT
FAKEPAD="""
window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),id:'fake',index:0,mapping:'standard'};
navigator.getGamepads=()=>[window.__pad];
"""
def d(pg,tag):
    R={}
    pg.screenshot(path=OUT+tag+'_title_desktop.png')
    # gamepad: A to start
    pg.evaluate(FAKEPAD)
    pg.evaluate("__pad.buttons[0].pressed=true"); pg.wait_for_timeout(200); pg.evaluate("__pad.buttons[0].pressed=false"); pg.wait_for_timeout(500)
    R['pad_start']=pg.evaluate("G.mode")
    pg.evaluate("__pad.axes[0]=1"); pg.wait_for_timeout(700); R['pad_steer_x']=pg.evaluate("__gs.p.x"); pg.evaluate("__pad.axes[0]=0")
    pg.evaluate("__pad.axes[0]=1"); pg.wait_for_timeout(600); pg.evaluate("__pad.buttons[5].pressed=true"); pg.wait_for_timeout(400); R['pad_grab']=pg.evaluate("({g:__gs.p.gripping,x:__gs.p.x})")
    pg.screenshot(path=OUT+tag+'_gameplay_desktop.png')
    pg.evaluate("__pad.buttons[5].pressed=false;__pad.axes[0]=0")
    pg.evaluate("__pad.buttons[9].pressed=true"); pg.wait_for_timeout(150); pg.evaluate("__pad.buttons[9].pressed=false"); pg.wait_for_timeout(200); R['pad_pause']=pg.evaluate("G.mode")
    pg.evaluate("__pad.buttons[9].pressed=true"); pg.wait_for_timeout(150); pg.evaluate("__pad.buttons[9].pressed=false"); pg.wait_for_timeout(200); R['pad_resume']=pg.evaluate("G.mode")
    # keyboard carve scoring
    pg.keyboard.down('ArrowLeft'); pg.wait_for_timeout(450); pg.keyboard.up('ArrowLeft'); pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(600); pg.keyboard.up('ArrowRight')
    pg.keyboard.down('ArrowLeft'); pg.wait_for_timeout(600); pg.keyboard.up('ArrowLeft')
    R['chain']=pg.evaluate("({chain:__gs.p.chain,maxChain:__gs.p.maxChain,style:__gs.p.style})")
    pg.keyboard.press('KeyM'); R['muted']=pg.evaluate("AU.muted"); pg.keyboard.press('KeyM')
    R['audio']=pg.evaluate("AU.ctx?AU.ctx.state:'none'")
    return R
def portrait(pg,tag):
    pg.screenshot(path=OUT+tag+'_portrait.png'); return pg.evaluate("document.getElementById('rotate').classList.contains('on')")
e,r=run(1280,720,False,'t5',d); print(json.dumps(r)); print('ERR',e)
e,r=run(390,844,True,'t6',portrait); print('rotate overlay shown:',r,'ERR',e)
