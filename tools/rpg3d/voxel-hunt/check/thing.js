// node thing.js out.png "n=wall_a,post&angs=0,.6&px=120&w=1500&h=700"
const Q=new URLSearchParams(process.argv[3]),port=8300+process.pid%900,s=require('fs').readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',String(port)),f='/tmp/w/shot_t'+port+'.js';require('fs').writeFileSync(f,s);
require(f)('/w/thing.html?'+process.argv[3],async p=>{await p.waitForFunction('window.ok',null,{timeout:20000});await p.screenshot({path:'/tmp/w/'+process.argv[2]});require('fs').unlinkSync(f)},{width:+(Q.get('w')||1500),height:+(Q.get('h')||700)})
