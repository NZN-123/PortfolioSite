// Local export only. Requires Poppler and sharp. Pass a PDF path to regenerate one project.
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.join(__dirname, '../public/portfolios');
async function render(pdf) {
  const name = path.basename(pdf,'.pdf');
  const dir = path.join(root,'pages',name);
  fs.mkdirSync(dir,{recursive:true});
  const count = Number(execFileSync('pdfinfo',[pdf],{encoding:'utf8'}).match(/^Pages:\s+(\d+)/m)[1]);
  const pages = [];
  for(let n=1;n<=count;n++){
    const range = ['-f',String(n),'-l',String(n)];
    const png = execFileSync('pdftoppm',[...range,'-singlefile','-scale-to-x','2400','-scale-to-y','-1','-png',pdf],{maxBuffer:100000000});
    const source = sharp(png);
    const {width,height} = await source.metadata();
    const text = execFileSync('pdftotext',[...range,pdf,'-'],{encoding:'utf8'}).trim().replace(/\s+/g,' ');
    await Promise.all([[2400,90],[1080,87],[216,72]].map(([w,q])=>source.clone().resize(w).webp({quality:q,smartSubsample:true}).toFile(path.join(dir,n+'-'+w+'.webp'))));
    pages.push({pageNumber:n,width,height,text});
    console.log(name,n,width,height);
  }
  fs.writeFileSync(path.join(dir,'index.json'), JSON.stringify(pages));
}
(async()=>{for(const file of process.argv.slice(2)) await render(file)})().catch(e=>{console.error(e);process.exitCode=1});
