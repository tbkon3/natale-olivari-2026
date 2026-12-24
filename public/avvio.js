// Questo file deve poter partire anche su un browser TV molto vecchio.
(function () {
  if (!/^\/tv\/?$/.test(location.pathname)) return;
  setTimeout(function () {
    if (!window.showReady) location.replace('/tv-base');
  }, 6000);
})();
