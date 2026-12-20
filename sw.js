self.addEventListener("install", (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    e.request.mode !== "navigate" ||
    u.origin !== location.origin ||
    u.pathname !== "/"
  )
    return;
  e.respondWith(
    fetch(e.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isabelle&#39;s voice</title><main style="margin:15vh auto;padding:24px;max-width:460px;font-family:system-ui;color:#263d67"><h1>Isabelle&#39;s voice</h1><p>인터넷 연결을 확인해 주세요. 건의와 투표는 온라인에서 이용할 수 있어요.</p><a href="">다시 시도</a></main></html>',
          {
            status: 503,
            headers: {
              "Content-Type": "text/html;charset=utf-8",
              "Cache-Control": "no-store",
            },
          },
        ),
    ),
  );
});

self.addEventListener("push", (e) =>
  e.waitUntil(
    Promise.all([self.registration.showNotification("Isabelle's Voice", {
      body: "새 알림이 도착했어요. 알림 센터에서 확인해 주세요.",
      icon: "./iv-book-v11-192.png",
      badge: "./iv-badge.png",
      tag: "iv-notices",
      renotify: true,
    }),self.clients.matchAll({type:'window'}).then(list=>list.forEach(c=>c.postMessage("iv-arrived")))]),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    (async () => {
      const url = new URL("./?notices=1", self.registration.scope);
      const windows=await self.clients.matchAll({type:'window'});
      for(const client of windows.sort((a,b)=>Number(b.focused)-Number(a.focused))){
        if (new URL(client.url).pathname === url.pathname) {
          client.postMessage("iv-notices");
          return client.focus();
        }
      }
      return self.clients.openWindow(url.href);
    })(),
  );
});
