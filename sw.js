self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||u.origin!==location.origin||u.pathname!=='/')return;
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isabelle&#39;s voice</title><main style="margin:15vh auto;padding:24px;max-width:460px;font-family:system-ui;color:#263d67"><h1>Isabelle&#39;s voice</h1><p>인터넷 연결을 확인해 주세요. 건의와 투표는 온라인에서 이용할 수 있어요.</p><a href="">다시 시도</a></main></html>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})));
});
