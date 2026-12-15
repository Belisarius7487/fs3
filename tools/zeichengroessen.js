// Dumps the drawn width of every hull key exactly as the game computes it
// (hullWidth, 40_world.js), so the data sheets state "Zeichengroesse wie
// heute im Spiel" from the game itself and not from a second calculation.
// Usage: node tools/zeichengroessen.js <logic.html> <out.json>
const fs=require('fs'),path=require('path'),os=require('os');
const {execSync}=require('child_process');
const {chromium}=require(path.join(execSync('npm root -g').toString().trim(),'playwright'));
const R=path.join(__dirname,'..')+'/';
let html=fs.readFileSync(process.argv[2],'utf8');
html=html.replace(/<script([^>]*)>/,'<script$1>\nconst MOUNTS='+fs.readFileSync(R+'hlp_mounts_final.json','utf8')+';\n');
html=html.replace(/<script([^>]*)>/,'<script$1>\nconst OUTLINES='+fs.readFileSync(R+'hlp_outlines.json','utf8')+';\n');
const tmp=path.join(os.tmpdir(),'zg_'+process.pid+'.html');fs.writeFileSync(tmp,html);
(async()=>{const b=await chromium.launch();const p=await b.newPage();
p.on('pageerror',e=>console.error('ERR',e.message));
await p.goto('file://'+tmp+'?m=90');await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const o={SIZE_UPM:SIZE_UPM,MW:MW,keys:{}};
 for(const k of Object.keys(HULL_LEN)){try{o.keys[k]={draw:hullWidth(k),len:HULL_LEN[k],inMounts:!!MOUNTS[k]}}catch(e){o.keys[k]={err:String(e)}}}
 return o});
fs.writeFileSync(process.argv[3],JSON.stringify(r,null,1));console.log(Object.keys(r.keys).length,'hulls, SIZE_UPM',r.SIZE_UPM,'MW',r.MW);await b.close()})();
