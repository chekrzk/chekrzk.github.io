(() => {
  const target = document.querySelector('link[rel="canonical"]')?.href;
  if (!target) return;
  const path = location.pathname.endsWith('/') ? location.pathname : location.pathname + '/';
  if (!navigator.webdriver && document.visibilityState !== 'prerender' && !document.prerendering) {
    try {
      const storage = localStorage.getItem('skipgc');
      if (!storage) {
        const url = new URL('https://saturnita.goatcounter.com/count');
        url.searchParams.set('p', path);
        url.searchParams.set('t', document.title);
        url.searchParams.set('rnd', String(Math.random()));
        fetch(url, {method: 'GET', mode: 'no-cors', keepalive: true, credentials: 'omit'}).catch(() => {});
      }
    } catch { /* Analytics must never block a redirect. */ }
  }
  location.replace(target);
})();
