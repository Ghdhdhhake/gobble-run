// The one script the page loads: it picks which game this visit is playing. Gobble Farm
// has two games on one farm — the Farm Roundup (top-down, the default) and the Turkey
// Escape (the side-scrolling runner, at ?mode=escape). The escape keeps its own boot and
// loop in main.js, screenshot scenes included: ?mode=escape&shot=play&seed=1 reaches it
// exactly as before, because routing looks at the mode and nothing else.
const params = new URLSearchParams(window.location.search);
const escapeMode = params.get('mode') === 'escape';

document.body.className = escapeMode ? 'escape' : 'hunt';

// Runtime failures are written to the page's live region, where a screen reader (or a
// person looking for what went wrong) can find them.
window.addEventListener('error', (event) => {
  const status = document.getElementById(escapeMode ? 'status' : 'hunt-status');
  if (status) status.textContent = `Game runtime error: ${event.message}`;
});
window.addEventListener('unhandledrejection', (event) => {
  const status = document.getElementById(escapeMode ? 'status' : 'hunt-status');
  if (status) status.textContent = `Game load error: ${event.reason?.message ?? event.reason}`;
});

if (escapeMode) {
  document.title = 'Gobble Run · Turkey Escape';
  document.getElementById('hunt-app').hidden = true;
  await import('./main.js');
} else {
  document.getElementById('game').hidden = true;
  document.getElementById('status').hidden = true;
  await import('./hunt-main.js');
}
