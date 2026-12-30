// F247 (v650): the loading page must stop painting once the game has taken
// its place. Browsers keep requestAnimationFrame() callbacks through
// document.open(), so its sky went on being painted, unseen, beside the
// game. In Firefox that cost several milliseconds in every single frame.
// Runs the real loader.html with an empty game in its place.
//   node loadersim.js [loader.html]
const fs = require('fs'), http = require('http'), path = require('path');
const {chromium} = require('playwright');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const GAME = '<!DOCTYPE html><html><body><script>window.GAME=0;(function f(){GAME++;requestAnimationFrame(f)})()</script></body></html>';
// counts the callbacks of the loading page alone: those named "frame"
const SPY = '<script>window.SKYN=0;(function(){var r=window.requestAnimationFrame.bind(window);' +
  'window.requestAnimationFrame=function(f){return r(function(t){if(f.name==="frame")window.SKYN++;f(t)})}})();</script>';
const page = fs.readFileSync(process.argv[2] || path.join(__dirname, 'loader.html'), 'utf8')
  .replace('<head>', '<head>' + SPY).replace('@@GAME_FILE@@', 'game.html').replace('@@GAME_BYTES@@', String(GAME.length))
  .replace('@@STAMP@@', '1').replace('@@MODELS@@', '[]')
  .replace('@@PLANETS@@', '[{"key":"p","kind":"planet","file":"p.png","cx":0.5,"cy":0.5,"r":0.49}]');
(async () => {
  const srv = http.createServer((q, a) => {
    const u = q.url.split('?')[0];
    if(u === '/'){ a.setHeader('content-type', 'text/html'); a.end(page); }
    else if(u === '/game.html') a.end(GAME);
    else { a.setHeader('content-type', 'image/png'); a.end(PNG); }
  }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch(); let bad = 0;
  const ok = (n, v, note) => { console.log((v ? '  ok   ' : '  FAIL ') + n + '  ' + note); if(!v) bad++; };
  try{
    const p = await b.newPage();
    await p.goto('http://127.0.0.1:' + srv.address().port + '/');
    await p.waitForTimeout(600);
    const before = await p.evaluate(() => window.SKYN);
    // F264: the first key leads from the banners to the seizure warning, a
    // second one at once does nothing, a later one goes on to the game
    const seen = () => p.evaluate(() => { const w = document.getElementById('iwarn');
      return !!w && +getComputedStyle(w).opacity > 0.9 && /photosensitive epilepsy/.test(w.textContent); });
    ok('no warning over the banners', !(await seen()), '');
    await p.keyboard.press('Space'); await p.keyboard.press('Space');
    await p.waitForTimeout(1200);
    ok('a key leads to the warning, not past it', await seen(), '');
    if(process.env.SHOT) await p.screenshot({path: process.env.SHOT});
    await p.keyboard.press('Space');               // skips the warning
    await p.waitForFunction(() => window.GAME > 5, null, {timeout: 15000});
    const a = await p.evaluate(() => [window.SKYN, window.GAME]);
    await p.waitForTimeout(1000);
    const z = await p.evaluate(() => [window.SKYN, window.GAME, !!(window.FS3_SKY && window.FS3_SKY.stars.length === 3)]);
    ok('the sky is painted while loading', before > 5, before + ' pictures');
    ok('the game is running', z[1] - a[1] > 10, (z[1] - a[1]) + ' pictures in a second');
    ok('the sky is handed over', z[2], '');
    ok('the loading page paints no more', z[0] === a[0], (z[0] - a[0]) + ' pictures in the same second');
    // left alone, the sequence shows the warning by itself and then starts
    const q = await b.newPage();
    await q.goto('http://127.0.0.1:' + srv.address().port + '/');
    await q.waitForTimeout(13500);
    ok('the warning comes after the banners by itself', await q.evaluate(() => {
      const w = document.getElementById('iwarn'); return !!w && +getComputedStyle(w).opacity > 0.9; }), '');
    // v668 (Silvio: too short to read it all): it stands for a good while
    await q.waitForTimeout(11500);
    ok('the warning still stands 13 s later', await q.evaluate(() => {
      const w = document.getElementById('iwarn'); return !!w && +getComputedStyle(w).opacity > 0.9; }), '');
    await q.waitForFunction(() => window.GAME > 5, null, {timeout: 15000});
    ok('the game follows by itself', true, '');
  } finally { await b.close(); srv.close(); }
  console.log('loadersim: ' + bad + ' failed');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('  FAIL ' + e.message); process.exit(1); });
