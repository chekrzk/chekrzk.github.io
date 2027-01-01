document.addEventListener('click', async event => {
  const link = event.target.closest('a.copy-link');
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const output = document.getElementById('copy-result');
  try {
    await navigator.clipboard.writeText(link.dataset.url);
    output.textContent = 'Скопировано: ' + link.dataset.url;
  } catch {
    output.textContent = 'Скопируйте ссылку: ' + link.dataset.url;
  }
});
