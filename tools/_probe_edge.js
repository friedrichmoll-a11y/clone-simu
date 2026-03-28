const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = process.cwd();
const mime = {'.html':'text/html','.json':'application/json','.js':'text/javascript','.css':'text/css','.csv':'text/csv','.png':'image/png'};
function serveFile(req,res){
  const u = new URL(req.url,'http://127.0.0.1');
  let p = decodeURIComponent(u.pathname);
  if(p === '/') p='/simulation_analyse.html';
  const fp = path.join(root,p);
  if(!fp.startsWith(root)){res.writeHead(403);res.end('forbidden');return;}
  fs.readFile(fp,(err,data)=>{ if(err){res.writeHead(404);res.end('not found');return;} res.writeHead(200,{'Content-Type':mime[path.extname(fp)]||'text/plain'});res.end(data); });
}
(async()=>{
 const server = http.createServer(serveFile);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const port = server.address().port;
 const browser = await chromium.launch({headless:true, executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const page = await browser.newPage();
 page.on('console', msg => console.log('BROWSER', msg.type(), msg.text()));
 await page.goto(`http://127.0.0.1:${port}/simulation_analyse.html`, {waitUntil:'load'});
 await page.waitForTimeout(1500);
 const probe = await page.evaluate(() => ({
   hasState: typeof state !== 'undefined',
   running: typeof state !== 'undefined' ? state.running : null,
   rpm: typeof rpmValue !== 'undefined' ? rpmValue() : null,
   top: document.getElementById('topMotorCalcOut')?.textContent,
   canCall: typeof syncStateFromInputs === 'function' && typeof motorMoment === 'function'
 }));
 console.log(JSON.stringify(probe,null,2));
 await browser.close();
 server.close();
})();
