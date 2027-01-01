(() => {
  const nodes = [...document.querySelectorAll('[data-counter]')];
  const message = document.getElementById('stats-message');
  const base = 'https://saturnita.goatcounter.com/counter/';
  async function load(node) {
    const path = node.dataset.counter;
    try {
      const res = await fetch(base + encodeURIComponent(path) + '.json', {credentials:'omit'});
      if (!res.ok) return false;
      const data = await res.json();
      if (typeof data.count !== 'string' || !/^[0-9][0-9,.\s]*$/.test(data.count)) return false;
      node.textContent = data.count;
      return true;
    } catch { return false; }
  }
  Promise.all(nodes.map(load)).then(results => {
    message.textContent = results.some(Boolean)
      ? 'Агрегированные данные GoatCounter. Прочерк — данные пока отсутствуют.'
      : 'Публичный счётчик недоступен. Полная статистика доступна владельцу в кабинете GoatCounter.';
  });
})();
