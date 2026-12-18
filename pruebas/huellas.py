#!/usr/bin/env python3
"""Recalcula las huellas SHA-256 (atributo integrity) de los scripts y estilos de index.html.
Ejecútalo después de cada cambio de código:  python3 pruebas/huellas.py
Si una huella no coincide con su archivo, el navegador no lo carga y la app se queda en blanco."""
import base64, hashlib, re, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
def huella(f): return 'sha256-' + base64.b64encode(hashlib.sha256((RAIZ / f).read_bytes()).digest()).decode()
def actualiza(html):
    def pon(m):
        etiqueta, f = m[0], m[2]
        etiqueta = re.sub(r'\s+integrity="[^"]*"', '', etiqueta)
        return etiqueta[:-1].rstrip('/') + f' integrity="{huella(f)}">'
    return re.sub(r'<(script|link rel="stylesheet")[^>]*?(?:src|href)="([^":]+\.(?:js|css))"[^>]*>', pon, html)
if __name__ == '__main__':
    p = RAIZ / 'index.html'; viejo = p.read_text(); nuevo = actualiza(viejo)
    if '--comprobar' in sys.argv:
        sys.exit(0 if nuevo == viejo else 1)
    p.write_text(nuevo); print('Huellas al día' + (' (sin cambios)' if nuevo == viejo else ' (actualizadas)'))
