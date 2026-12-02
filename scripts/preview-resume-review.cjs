/* eslint-disable @typescript-eslint/no-require-imports -- Local preview helper. */
// Local UI replay only. Never forwards API requests, cookies or authorization.
const http=require('node:http');
const sample='I cleaned hotel rooms and changed linens. I earned my GED.';
const spanish='Limpié habitaciones de hotel y cambié las sábanas. Obtuve mi GED.';
const json=(res,status,data)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data));};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost:3124');
 if(url.pathname==='/api/discover-skills'){
  if(req.method==='GET')return json(res,200,{available:true});
  if(req.method!=='POST')return json(res,405,{error:'Local preview only'});
  let raw='';req.on('data',chunk=>{raw+=chunk;if(raw.length>16000)req.destroy();});req.on('end',()=>{
   try{const body=JSON.parse(raw);if(body.task!=='resume_draft'||body.selectedFacts?.length!==1||![sample,spanish].includes(body.selectedFacts[0].text))return json(res,422,{error:'Use the synthetic example shown in the preview banner.'});
    const es=body.language==='es',w=text=>({text,sourceFactIds:[body.selectedFacts[0].factId]});
    json(res,200,{summary:w(es?'Persona confiable con experiencia en limpieza de habitaciones.':'Reliable worker with housekeeping experience.'),skills:[{...w(es?'Limpieza de habitaciones':'Room cleaning'),category:'work',explanation:es?'Describiste la limpieza de habitaciones.':'You described cleaning rooms.'},{...w(es?'Atención al detalle':'Attention to detail'),category:'power',explanation:es?'Describiste un trabajo cuidadoso con habitaciones y sábanas.':'You described careful room and linen work.'}],experiences:[{bullets:[w(es?'Limpié habitaciones de hotel y cambié las sábanas.':'Cleaned hotel rooms and changed linens.')]}],education:[w(es?'Obtuve mi GED.':'Earned a GED.')],training:[],unresolvedIssues:[es?"Vista previa local con un ejemplo ficticio. No se llamó a la IA.":"Local preview with a fixed synthetic example. No AI calls were made."]});
   }catch{json(res,400,{error:'Invalid local preview request'});}
  });return;
 }
 if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/admin')||!['GET','HEAD'].includes(req.method))return json(res,403,{error:'External services and admin access are disabled in this local replay.'});
 if(url.pathname==='/' ){res.writeHead(302,{location:'/resume/experience'});res.end();return;}
 const headers={...req.headers,host:'localhost:3119','accept-encoding':'identity'};delete headers.cookie;delete headers.authorization;
 const upstream=http.request({hostname:'localhost',port:3119,path:req.url,method:req.method,headers},reply=>{
  const outgoing={...reply.headers};delete outgoing['set-cookie'];delete outgoing['content-length'];
  res.writeHead(reply.statusCode,{...outgoing,'x-pondroot-preview':'synthetic-local-only'});reply.pipe(res);
 });upstream.on('error',()=>json(res,503,{error:'Start the local Pondroot app on port 3119 first.'}));upstream.end();
});
// Next development waits for its local HMR handshake before hydrating.
server.on('upgrade',(req,socket,head)=>{
 if(!req.url.startsWith('/_next/')){socket.destroy();return;}
 const headers={...req.headers,host:'localhost:3119',origin:'http://localhost:3119'};delete headers.cookie;delete headers.authorization;
 const upstream=http.request({hostname:'localhost',port:3119,path:req.url,headers});
 upstream.on('upgrade',(reply,peer,buffer)=>{socket.write('HTTP/1.1 101 Switching Protocols\r\n'+Object.entries(reply.headers).map(([key,value])=>`${key}: ${value}`).join('\r\n')+'\r\n\r\n');if(buffer.length)socket.write(buffer);if(head.length)peer.write(head);socket.on('error',()=>peer.destroy());peer.on('error',()=>socket.destroy());socket.pipe(peer).pipe(socket);});upstream.on('error',()=>socket.destroy());upstream.on('response',()=>socket.destroy());upstream.end();
});
server.listen(3124,'localhost',()=>console.log('Synthetic review preview: http://localhost:3124/resume/experience — no paid services.'));
