// Wird synchron im <head> geladen, damit die gewählte Schriftgröße ohne Flackern greift.
try {
  var fs = localStorage.getItem('bh-fontsize');
  if (fs === '1' || fs === '2') document.documentElement.setAttribute('data-fs', fs);
} catch (e) { /* localStorage evtl. deaktiviert – Standardgröße */ }
