'use strict';
// Local, single-station mode. The records folder is never part of the static file set.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {DatabaseSync} = require('node:sqlite');
const {validate} = require('./core.js');
const host='127.0.0.1';
const limit=16*1024*1024;
const types={'.html':'text/html; charset=utf-8','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css','.js':'text/javascript'};
const assets=['index.html','icons.js','qr.js','app.js','core.js','style.css',...fs.readdirSync(path.join(__dirname,'assets')).map(name=>'assets/'+name)];
function createServer(directory=path.join(__dirname,'data')){
  fs.mkdirSync(directory,{recursive:true});
  const db=new DatabaseSync(path.join(directory,'nabd.sqlite'));
  db.exec("PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS records (name TEXT PRIMARY KEY, version INTEGER NOT NULL, body TEXT NOT NULL)");
  const read=db.prepare('SELECT version,body FROM records WHERE name=?');
  const insert=db.prepare('INSERT OR IGNORE INTO records(name,version,body) VALUES(?,1,?)');
  const update=db.prepare('UPDATE records SET body=?,version=version+1 WHERE name=? AND version=?');
  const server=http.createServer(async(req,res)=>{
    const send=(code,body='',type='application/json; charset=utf-8')=>res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    }).end(body);
    const address=host+':'+server.address().port;
    if(req.headers.host!==address || (req.headers.origin && req.headers.origin!=='http://'+address))return send(403);
    const route=req.url.split('?')[0];
    const api=/^\/records\/(demo|live)$/.exec(route);
    try{
      if(api){
        const name=api[1];
        if(req.method==='GET'){
          const row=read.get(name);
          return send(200,JSON.stringify(row?{version:row.version,data:JSON.parse(row.body)}:{version:0,data:null}));
        }
        if(req.method!=='PUT'||req.headers.origin!=='http://'+address||req.headers['content-type']!=='application/json')return send(403);
        let size=0,chunks=[];
        for await(const chunk of req){
          size+=chunk.length;
          if(size>limit)return send(413);
          chunks.push(chunk);
        }
        const {version,data}=JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if(!Number.isSafeInteger(version)||version<0)return send(400);
        const body=JSON.stringify(validate(data));
        const result=version===0?insert.run(name,body):update.run(body,name,version);
        if(!result.changes)return send(409);
        return send(200,JSON.stringify({version:version+1}));
      }
      const file=route==='/'?'index.html':route.slice(1);
      const mime=types[path.extname(file)];
      if(req.method!=='GET'||!assets.includes(file)||!mime)return send(404);
      let body=fs.readFileSync(path.join(__dirname,file));
      if(file==='index.html')body=body.toString().replace('<html ','<html data-storage="sqlite" ');
      return send(200,body,mime);
    }catch(err){return send(err.code?.startsWith('ERR_SQLITE')?500:400)}
  });
  server.once('close',()=>db.close());
  return server;
}
if(require.main===module){
  const port=Number(process.env.PORT||4391);
  createServer().listen(port,host,()=>console.log('Nabd: http://'+host+':'+port+'/'));
}
module.exports={createServer};
