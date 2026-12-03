import sys, json, time
from playwright.sync_api import sync_playwright
OUT='/workspace/gutter-surf/screenshots-review/'
def run(w,h,touch,tag,script):
    errs=[]
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"])
        ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if touch else 1,has_touch=touch,is_mobile=touch,user_agent=('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' if touch else None))
        pg=ctx.new_page()
        pg.on('console',lambda m: errs.append(('console.'+m.type,m.text)) if m.type in('error','warning') else None)
        pg.on('pageerror',lambda e: errs.append(('pageerror',str(e))))
        pg.goto('file:///workspace/gutter-surf/index.html'); pg.wait_for_timeout(2500)
        res=script(pg,tag)
        b.close()
    return errs,res
if __name__=='__main__':
    def s(pg,tag):
        pg.screenshot(path=OUT+tag+'_title.png'); return pg.evaluate("document.title")
    print(run(844,390,True,'t0',s))
