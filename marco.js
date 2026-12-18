// Si otra web mete el almanaque dentro de un marco (para engañarte con clics), la página no se muestra.
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location = window.self.location.href; } catch { /* el navegador puede impedirlo: la página sigue oculta */ }
  throw new Error('El almanaque no funciona dentro de otra página');
}
