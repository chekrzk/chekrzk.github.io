(() => {
  const rows = [...document.querySelectorAll('#checks tr')];
  const button = document.getElementById('refresh-status');
  const summary = document.getElementById('status-summary');
  const banner = document.querySelector('.status-banner');
  const timestamp = document.getElementById('status-timestamp');
  let running = false;
  async function check(row) {
    const state = row.querySelector('.check-state');
    const code = row.querySelector('.check-code');
    const time = row.querySelector('.check-time');
    state.textContent = 'Проверка…'; state.dataset.state = 'pending';
    code.textContent = time.textContent = '—';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const start = performance.now();
    try {
      const response = await fetch(row.dataset.path, {method: 'HEAD', cache: 'no-store', signal: controller.signal, credentials: 'omit'});
      const elapsed = Math.round(performance.now() - start);
      const kind = response.headers.get('content-type') || '';
      const ok = response.ok && kind.includes(row.dataset.type);
      state.textContent = ok ? 'Доступен' : 'Ошибка ответа';
      state.dataset.state = ok ? 'ok' : 'bad';
      code.textContent = String(response.status);
      time.textContent = elapsed + ' мс';
      return ok;
    } catch {
      state.textContent = 'Нет ответа';
      state.dataset.state = 'bad';
      return false;
    } finally { clearTimeout(timeout); }
  }
  async function run() {
    if (running) return;
    running = true; button.disabled = true;
    summary.textContent = 'Проверяю компоненты…';
    banner.dataset.state = 'pending';
    const values = await Promise.all(rows.map(check));
    const passed = values.filter(Boolean).length;
    banner.dataset.state = passed === rows.length ? 'ok' : 'bad';
    summary.textContent = passed === rows.length ? 'Все компоненты доступны' : 'Доступно ' + passed + ' из ' + rows.length;
    timestamp.textContent = 'Последняя проверка: ' + new Date().toLocaleString('ru-RU');
    button.disabled = false; running = false;
  }
  button.addEventListener('click', run);
  run();
})();
