const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = process.cwd();
const mime = {'.html':'text/html','.json':'application/json','.js':'text/javascript','.css':'text/css','.csv':'text/csv','.png':'image/png'};
function serveFile(req,res){ const u=new URL(req.url,'http://127.0.0.1'); let p=decodeURIComponent(u.pathname); if(p==='/') p='/simulation_analyse.html'; const fp=path.join(root,p); if(!fp.startsWith(root)){res.writeHead(403);res.end('forbidden');return;} fs.readFile(fp,(err,data)=>{ if(err){res.writeHead(404);res.end('not found');return;} res.writeHead(200,{'Content-Type':mime[path.extname(fp)]||'text/plain'}); res.end(data);}); }
(async()=>{
 const server=http.createServer(serveFile); await new Promise(r=>server.listen(0,'127.0.0.1',r)); const port=server.address().port;
 const browser=await chromium.launch({headless:true, executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'}); const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${port}/simulation_analyse.html`,{waitUntil:'load'}); await page.waitForTimeout(1200);
 const result = await page.evaluate(() => {
   ui.logEnabled.checked = true;
   setInputPair('throttlePct', 100);
   setInputPair('manualPwmPct', 0);
   ui.controlMode.value = 'off';
   syncStateFromInputs();
   resetState();
   for (let i=0;i<6000;i++) step(0.02);
   const free = {rpm:rpmValue(), motorNm:motorMoment(), motorW:motorShaftPowerW(), pEl:motorElectricPowerW(), brake:brakeMoment(), force:loadCellForce(), logs:logRows.length};
   setInputPair('manualPwmPct', 60);
   ui.controlMode.value = 'off';
   syncStateFromInputs();
   resetState();
   for (let i=0;i<6000;i++) step(0.02);
   const brake = {rpm:rpmValue(), motorNm:motorMoment(), motorW:motorShaftPowerW(), pEl:motorElectricPowerW(), brake:brakeMoment(), force:loadCellForce(), logs:logRows.length};
   return {free, brake};
 });
 console.log(JSON.stringify(result,null,2));
 await browser.close(); server.close();
})();
