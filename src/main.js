// Loads the app. If a file does not arrive, the page says so instead of spinning.

import('./view/app.js').then(({ start }) => start()).catch((error) => {
  console.error(error);
  const wait = document.getElementById('wait');
  wait.hidden = false;
  wait.classList.add('broken');
  wait.querySelector('span').textContent = 'The Brain Did Not Load. Check Your Connection And Reload.';
});
