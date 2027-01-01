document.addEventListener('click', async event => {
  const button = event.target.closest('.copy-link');
  if (!button) return;
  const output = document.getElementById('copy-result');
  try {
    await navigator.clipboard.writeText(button.dataset.url);
    output.textContent = 'Скопировано: ' + button.dataset.url;
  } catch {
    output.textContent = 'Ссылка: ' + button.dataset.url;
  }
});
