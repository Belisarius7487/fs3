// Turn probe (F210, Silvio 16.12.2026: circling the pointer round the ring moved
// his ship sideways): the pointer runs CIRC circles (default 2) in 6 s just
// inside, just outside and well outside the hold ring; prints how far the
// ship moved sideways and along her nose.  CIRC=8 node tools/drehprobe.js <logic.html>
const fs=require('fs'),path=require('path'),os=require('os');const {chromium}=require('playwright');
const [logic]=process.argv.slice(2);const R=path.join(__dirname,'..');
let html=fs.readFileSync(logic,'utf8');const rd=f=>JSON.stringify(JSON.parse(fs.readFileSync(path.join(R,f),'utf8')));
html=html.replace(/<script([^>]*)>/,'<script$1>\nconst MOUNTS='+rd('hlp_mounts_final.json')+';\n');html=html.replace(/<script([^>]*)>/,'<script$1>\nconst OUTLINES='+rd('hlp_outlines.json')+';\n');
const tmp=path.join(os.tmpdir(),'turn_'+process.pid+'.html');fs.writeFileSync(tmp,html);
const fsrc=fs.readFileSync(path.join(R,'fieldsim.js'),'utf8');const HELPERS=fsrc.slice(fsrc.indexOf('const HELPERS = `')+17,fsrc.indexOf('};`;',fsrc.indexOf('const HELPERS'))+2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('file://'+tmp+'?m=1');await p.waitForTimeout(300);await p.evaluate(HELPERS+'\nFS.fakeImages(); launchGame();');await p.waitForTimeout(200);
const r=await p.evaluate((CIRC)=>{let out0='';enemies.length=0;for(let i=0;i<4000 && (inJump()||arriveT>0);i++){ if(typeof briefOpen!=='undefined'&&briefOpen) briefClose(); paused=false; update(); }out0=[GS,player.x,player.y,player.holdR,typeof arriveT!=='undefined'?arriveT:'-',inJump()].join(' ');
 MOUSE.scr=false;const out=[];
 for(const rf of [0.95,1.05,1.3]){ let lat=0,fwd=0;
  for(let i=0;i<600;i++){const a=i/600*Math.PI*2*CIRC;const R=(player.holdR||40)*rf;MOUSE.x=player.x+Math.cos(a)*R;MOUSE.y=player.y+Math.sin(a)*R;
   const x0=player.x,y0=player.y,h=player.head;paused=false;update();const dx=player.x-x0,dy=player.y-y0;lat+=Math.abs(-Math.sin(h)*dx+Math.cos(h)*dy);fwd+=Math.abs(Math.cos(h)*dx+Math.sin(h)*dy);}
  out.push('ring x'+rf+': sideways '+Math.round(lat)+' units, along the nose '+Math.round(fwd)+' units (holdR '+Math.round(player.holdR)+')');}
 out.unshift(out0);return out;},+(process.env.CIRC||2));console.log(r.join('\n'));await b.close();fs.unlinkSync(tmp);})();
