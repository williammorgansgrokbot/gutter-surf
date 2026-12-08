import json,re
b='/workspace/gutter-surf/'
three=open('/workspace/gutter-surf/vendor/three-r160.min.js').read()
three=re.sub(r"^console\.warn\([^\n]*?\),\n","void 0,\n",three)
A=json.load(open(b+'art-src/assets.json'))
fonts={k:A.pop(k) for k in list(A) if k.startswith('font_')}
assets=json.dumps(A)
ff=''.join('@font-face{font-family:"%s";src:url(%s) format("woff");font-display:block}'%(n,fonts['font_'+k]) for n,k in [('GSTitan','titan'),('GSBungee','bungee'),('GSPixel','pixel')])
game=''.join(open(b+'src/'+f).read()+'\n' for f in ['part1_core.js','part2_hero.js','part2_city.js','part2_wave.js','part3_wave.js'])
t=open(b+'src/template.html').read().replace('/*FONTS*/',ff)
t=t.replace('<script>/*THREE*/</script>','<script>'+three.replace('</script>','<\\/script>')+'</script>')
t=t.replace('<script>/*ASSETS*/</script>','<script>const ASSETS='+assets+';</script>')
t=t.replace('<script>/*GAME*/</script>','<script>\n'+game+'</script>')
open(b+'index.html','w').write(t); print(len(t))
