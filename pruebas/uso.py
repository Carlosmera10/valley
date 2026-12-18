#!/usr/bin/env python3
"""Prueba de uso normal del Almanaque de la granja (lo que hace Carlos cada día).

Uso:  python3 pruebas/uso.py   (necesita: pip install playwright && python -m playwright install chromium)
Abre la app en su dirección real con los archivos de esta carpeta y un GitHub simulado, sin internet.
"""
import json, sys, tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
URL = 'https://carlosmera10.github.io/valley/'
TOKEN = 'github_pat_' + 'C' * 82
MAL = []


def ok(n, c, d=''):
    print(('  OK   ' if c else '  MAL  ') + n + ('' if c or not d else f'  ->  {d}'))
    if not c:
        MAL.append(n)


def local(ruta):
    u = ruta.request.url.split('#')[0].split('?')[0]
    f = RAIZ / (u[len(URL):] or 'index.html')
    if not u.startswith(URL) or not f.is_file() or 'pruebas' in f.parts:
        return ruta.fulfill(status=404, body='no')
    t = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2'}
    ruta.fulfill(status=200, body=f.read_bytes(), content_type=t.get(f.suffix, 'application/octet-stream'))


G = {}


def github(ruta):
    q = ruta.request
    h = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
    if q.method == 'OPTIONS':
        return ruta.fulfill(status=204, headers=h)
    J = lambda o: ruta.fulfill(status=200, headers=h, content_type='application/json', body=json.dumps(o))
    if '/gists?' in q.url:
        return J([G] if G else [])
    if q.method in ('POST', 'PATCH'):
        G.update(id='g1', created_at='2026', files=json.loads(q.post_data)['files'])
    return J(G)


def main():
    from playwright.sync_api import sync_playwright
    er = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()

        def nuevo():
            c = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, accept_downloads=True, service_workers='block')
            c.route('**/*', lambda r: r.abort())
            c.route('https://carlosmera10.github.io/**', local)
            c.route('https://api.github.com/**', github)
            g = c.new_page()
            g.on('pageerror', lambda e: er.append(str(e)[:150]))
            g.goto(URL + '?nosw'); g.wait_for_timeout(400)
            return c, g

        clic = lambda g, sel: g.evaluate(f"document.querySelector({json.dumps(sel)}).click()")
        c, g = nuevo()
        ok('Abre en Hoy', g.evaluate('tab') == 'hoy' and g.locator('.task').count() > 0)
        for t in ('gu', 'ob', 've', 'cu', 'pe', 'cc', 'mi', 'do', 'aj'):
            g.evaluate(f"go('{t}')")
        ok('Todas las secciones se abren', not er, er)

        # Lotes: lo marcado sigue al dormir y al volver a abrir
        g.evaluate("go('cc')"); clic(g, '[data-mk="b13.0"]'); clic(g, '[data-mk="b0.1"]')
        g.evaluate("go('hoy')"); g.click('#next'); g.wait_for_timeout(100); g.reload(); g.wait_for_timeout(300)
        ok('Lo marcado en Lotes sigue tras dormir y reabrir', g.evaluate("mark('b13.0')&&mark('b0.1')"))

        # «Entrega en el centro cívico» desde Hoy: queda apuntado en Lotes (antes solo se tachaba ese día)
        g.evaluate("S.cal={s:0,d:5,y:1,w:'s',m:''};MAN().inv={'18':1,'22':1,'24':3};save()")
        ok('Hoy propone entregar lo que ya tienes', g.locator('[data-done=cc]').count() == 1)
        clic(g, '.ent input')
        n = g.evaluate("Object.keys(S.ov).filter(k=>S.ov[k]).length")
        clic(g, '[data-done=cc]'); g.wait_for_timeout(100)
        ok('Marcar la tarea entrega todo lo de la lista', g.evaluate("ENT.length===0||ENT.every(k=>mark(k))") and 'Lotes' in g.inner_text('#avt'))
        g.click('#next'); g.wait_for_timeout(100); g.reload(); g.wait_for_timeout(300)
        ok('Al día siguiente lo entregado sigue en Lotes y la tarea no vuelve', g.evaluate("['b13.1','b13.3','b0.0'].every(k=>mark(k))") and g.locator('[data-done=cc]').count() == 0)
        g.evaluate("S.cal.d=9;MAN().inv['20']=1;MAN().inv['190']=1;MAN().inv['192']=1;save()")
        antes = g.evaluate("Object.values(S.ov).filter(Boolean).length")
        clic(g, '[data-done=cc]'); g.wait_for_timeout(100); g.click('#avb')
        ok('«Deshacer» quita lo apuntado', g.evaluate("Object.values(S.ov).filter(Boolean).length") == antes)

        # Metas
        g.evaluate("go('mi')"); g.fill('#gq', 'coop'); g.click('#ga')
        ok('Añadir una meta', 'e:Coop' in g.evaluate('S.goals'))

        # Copia de seguridad
        g.evaluate("go('aj')")
        with g.expect_download() as d:
            g.click('[data-aj=exp]')
        f = Path(tempfile.mkdtemp()) / 'copia.json'; d.value.save_as(f)
        g.evaluate("S=NUEVA();save()"); g.set_input_files('#copia', str(f)); g.wait_for_selector('#ask[open]'); g.click('[data-ask=si]'); g.wait_for_timeout(200)
        ok('Guardar y recuperar la copia', g.evaluate("mark('b13.0')&&S.goals.includes('e:Coop')"))

        # Sincronización entre dos dispositivos
        g.evaluate("go('aj')"); g.fill('#sk', TOKEN); g.fill('#s1', 'contrasena-1'); g.fill('#s2', 'contrasena-1'); g.click('[data-aj=on]'); g.wait_for_timeout(2500)
        ok('Activar la sincronización', 'Activa' in g.inner_text('#syst'), g.inner_text('#syst'))
        c2, h = nuevo(); h.evaluate("go('aj')")
        h.fill('#sk', TOKEN); h.fill('#s1', 'contrasena-1'); h.fill('#s2', 'contrasena-1'); h.click('[data-aj=on]'); h.wait_for_timeout(2500)
        ok('El otro dispositivo recibe los lotes', h.evaluate("mark('b13.0')&&mark('b0.1')"))
        ok('Sin errores en ningún momento', not er, er)
        b.close()


if __name__ == '__main__':
    main()
    print('\nResultado:', 'TODO BIEN' if not MAL else f'{len(MAL)} FALLOS: ' + '; '.join(MAL))
    sys.exit(1 if MAL else 0)
