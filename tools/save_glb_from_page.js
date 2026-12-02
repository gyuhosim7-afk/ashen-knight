const {chromium} = require('playwright'); const fs = require('fs');
(async () => {
  const [, , url, out] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type()==='error') console.log('C', m.text().slice(0,300)); });
  await p.goto(url); await p.waitForFunction('window.DONE', null, {timeout: 600000});
  fs.writeFileSync(out, Buffer.from(await p.evaluate('window.GLB'), 'base64'));
  console.log(JSON.stringify(await p.evaluate('window.INFO')));
  await b.close();
})();
