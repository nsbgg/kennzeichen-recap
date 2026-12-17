const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {assets}=require('./release.cjs');
const types={'.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.wasm':'application/wasm'};

function createServer(){
  return http.createServer((req,res)=>{
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(req.headers.host||''))return res.writeHead(403).end();
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
    let file;
    try{file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html'}
    catch{return res.writeHead(400).end()}
    if(file==='mapping.json'){
      if(req.headers['x-recap-local']!=='1'||req.headers['sec-fetch-site']==='cross-site')return res.writeHead(403).end();
    }else if(!assets.includes(file))return res.writeHead(404).end();
    fs.readFile(path.join(__dirname,file),(error,data)=>{
      if(error)return res.writeHead(file==='mapping.json'&&error.code==='ENOENT'?204:404).end();
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'text/plain'}).end(data);
    });
  });
}
module.exports={createServer};
if(require.main===module)createServer().listen(5173,'127.0.0.1',()=>console.log('http://localhost:5173'));
