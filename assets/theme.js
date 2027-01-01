(() => {
  const root = document.documentElement;
  let saved;
  try { saved = localStorage.getItem('saturnita-theme'); } catch (_) {}
  root.dataset.theme = saved === 'light' ? 'light' : 'dark';
  function render() {
    const button = document.querySelector('.theme');
    if (!button) return;
    const dark = root.dataset.theme === 'dark';
    button.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
    button.title = button.getAttribute('aria-label');
    button.querySelector('.sun').hidden = !dark;
    button.querySelector('.moon').hidden = dark;
  }
  document.addEventListener('DOMContentLoaded', () => {
    render();
    document.querySelector('.theme')?.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('saturnita-theme', root.dataset.theme); } catch (_) {}
      render();
    });
  });
})();
