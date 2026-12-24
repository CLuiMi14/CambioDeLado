const PREFIX='cambiodelado-',VERSION=PREFIX+'v11';
const FILES=['./','index.html','styles.css','app.js','guardar.js','mantenimiento.js','actualizacion.js','luilab-firma.js','mant-config.js','manifest.webmanifest','icon-192.png?v=7','icon-512.png?v=7'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
// Solo borra cachés propios y antiguos (otras apps del mismo sitio no se tocan).
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Muestra lo guardado al tiro y actualiza en segundo plano.
const _alBuscar = e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(caches.open(VERSION).then(c=>c.match(r).then(hit=>{
  const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit||(r.mode==='navigate'?c.match('index.html'):Response.error()));
  return hit||net})))};
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate') e.waitUntil(ensure().catch(() => {})); _alBuscar(e); });

// Autorreparación: si el navegador borró archivos guardados, se bajan de nuevo al abrir la app con internet.
async function ensure(){const c=await caches.open(VERSION);const falta=[];for(const u of FILES)if(!(await c.match(u)))falta.push(u);await Promise.allSettled(falta.map(u=>c.add(new Request(u,{cache:'reload'}))))}
// Aviso de actualización: permite activar de inmediato una versión nueva que esté esperando.
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
