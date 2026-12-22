const fs=require('node:fs'),dir="dist/";
const read=name=>fs.readFileSync(dir+name,'utf8')
const url=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(dir+file).toString('base64')
let css=read('style.css'),head=''
for(let name of ['inter','dm-sans']){css=css.replace('fonts/'+name+'.woff2',url('fonts/'+name+'.woff2','font/woff2'));head+='<!-- '+read('fonts/'+name+'-license.txt')+' -->\n'}
const source=['atlas','cities','icons','landmarks','skyline','taxes','metrics','conclusions','map','app']
let js=source.map(key=>{
 let src=read(key+'.js').replace(/^import .+?$/gm,'')
 let vars=[...src.matchAll(/^export (?:function|const) (\w+)/gm)].map(m=>m[1])
 return (vars.length?'const {'+vars.join(',')+'}=':';')+'(()=>{\n'+src.replace(/^export /gm,'')+'\nreturn {'+vars.join(',')+'}\n})();'
}).join('\n')
const content=read('index.html').replace(/<link rel="preload"[^>]+>/,'').replaceAll('mark.svg',url('mark.svg','image/svg+xml')).replace('<link rel="stylesheet" href="style.css">',()=>head+'<style>'+css+'</style>').replace('<script type="module" src="app.js"></script>','').replace('href="./"','href=""').replace('</body>',()=>'<script>\n"use strict";\n'+js+'\n</script>\n</body>')
new Function(js)
fs.writeFileSync('offline/Real-US-Wages.html',content)
Promise.all([import('../dist/cities.js'),import('../dist/metrics.js')]).then(([{cities},{exportCSV}])=>{
 fs.writeFileSync('offline/Real-US-Wages.csv',exportCSV(cities))
})
