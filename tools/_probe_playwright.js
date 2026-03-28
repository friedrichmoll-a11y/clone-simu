const { chromium } = require('playwright');
(async()=>{
  const browser = await chromium.launch({headless:true});
  const page = await browser.newPage();
  page.on('console', msg => console.log('BROWSER:', msg.type(), msg.text()));
  await page.goto('file:///' + process.cwd().replace(/\\/g,'/') + '/simulation_analyse.html', {waitUntil:'load'}).catch(async()=>{});
  await page.waitForTimeout(2000);
  const info = await page.evaluate(() => ({
    runBtn: document.getElementById('runBtn')?.textContent,
    hasState: typeof state !== 'undefined',
    running: typeof state !== 'undefined' ? state.running : null,
    rpm: typeof rpmValue !== 'undefined' ? rpmValue() : null,
    motorNm: typeof motorMoment !== 'undefined' ? motorMoment() : null,
    brakeNm: typeof brakeMoment !== 'undefined' ? brakeMoment() : null,
    top: document.getElementById('topMotorCalcOut')?.textContent
  }));
  console.log(JSON.stringify(info,null,2));
  await browser.close();
})();
