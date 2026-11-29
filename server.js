const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');

const port = Number(process.env.PORT || 3000);
const root = path.join(__dirname, 'dist');
const rooms = new Map();

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end('Bad request');
  }
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500);
      return res.end(err.code === 'ENOENT' ? 'Not found' : 'Server error');
    }
    const ext = path.extname(file);
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
    res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
    res.end(data);
  });
});

const wss = new WebSocketServer({server});
wss.on('connection',(ws)=>{
  ws.room=null; ws.id='p'+Math.random().toString(36).slice(2,8);
  ws.on('message',(buf)=>{
    let msg; try{msg=JSON.parse(buf)}catch{return}
    if(msg.type==='join'){
      ws.room=String(msg.room||'BLACK').toUpperCase();
      if(!rooms.has(ws.room)) rooms.set(ws.room,new Set());
      rooms.get(ws.room).add(ws);
      ws.send(JSON.stringify({type:'welcome',id:ws.id,room:ws.room,players:[...rooms.get(ws.room)].filter(p=>p.ready).length}));
      return;
    }
    if(!ws.room||!rooms.has(ws.room)) return;
    const packet=JSON.stringify({...msg,id:msg.id||ws.id});
    for(const peer of rooms.get(ws.room)){if(peer!==ws&&peer.readyState===WebSocket.OPEN) peer.send(packet)}
  });
  ws.on('close',()=>{if(ws.room&&rooms.has(ws.room)){rooms.get(ws.room).delete(ws);if(!rooms.get(ws.room).size)rooms.delete(ws.room)}});
});
server.listen(port,'0.0.0.0',()=>console.log(`BLACKWOOD running at http://0.0.0.0:${port}`));
