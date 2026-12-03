import json,re
b='/workspace/gutter-surf/'
three=open('/tmp/t160/package/build/three.min.js').read()
three=re.sub(r"^console\.warn\([^\n]*?\),\n","void 0,\n",three)
assets=open(b+'art-src/assets.json').read()
game=''.join(open(b+'src/'+f).read()+'\n' for f in ['part1_core.js','part2_world.js','part3_game.js'])
t=open(b+'src/template.html').read()
t=t.replace('<script>/*THREE*/</script>','<script>'+three.replace('</script>','<\\/script>')+'</script>')
t=t.replace('<script>/*ASSETS*/</script>','<script>const ASSETS='+assets+';</script>')
t=t.replace('<script>/*GAME*/</script>','<script>\n'+game+'</script>')
open(b+'index.html','w').write(t); print(len(t))
