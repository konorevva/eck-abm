// This script is included only in the standalone build on its own origin.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .catch(error => console.warn('ЕЦК доступен только с сетью', error));
  }, { once: true });
}
