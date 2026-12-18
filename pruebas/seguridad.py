#!/usr/bin/env python3
"""Prueba de seguridad del Almanaque de la granja.

Uso (desde la carpeta del repositorio):
    pip install playwright && python -m playwright install chromium
    python3 pruebas/seguridad.py

Hace dos cosas:
 1. Revisión del código sin abrirlo: secretos (también en el historial de git), política de seguridad (CSP),
    scripts de fuera, funciones peligrosas, claves de almacenamiento y lista de archivos sin conexión.
 2. Ataques reales en un Chrome sin ventana. La app se abre en su dirección de verdad
    (https://carlosmera10.github.io/valley/), pero los archivos salen de esta carpeta y GitHub es simulado:
    no se conecta a internet. Se intenta colar HTML y código por cada entrada (estado guardado, copia de
    seguridad, archivo de partida, GitHub, dirección, casillas de texto) y se comprueba que la app no lee
    datos de otras apps, no guarda la contraseña y no se conecta a sitios no permitidos.
Termina con código 0 si todo va bien y 1 si algo falla.
"""
import base64, json, os, re, subprocess, sys, tempfile
from pathlib import Path
from xml.sax.saxutils import escape as xesc

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = 'https://carlosmera10.github.io'
URL = ORIGEN + '/valley/'
HOSTS_OK = {'api.github.com', 'gist.githubusercontent.com'}
MAL = []


def ok(nombre, cond, detalle=''):
    print(('  OK   ' if cond else '  MAL  ') + nombre + ('' if cond or not detalle else f'  ->  {detalle}'))
    if not cond:
        MAL.append(nombre)


# ---------------------------------------------------------------- 1. revisión estática
def estatica():
    print('1. Revisión del código')
    secretos = re.compile(r'github_pat_[A-Za-z0-9_]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|xox[abp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}'
                          r'|-----BEGIN [A-Z ]*PRIVATE KEY|AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9]{32,}')
    archivos = [p for p in RAIZ.rglob('*') if p.is_file() and '.git' not in p.parts and p.suffix in
                ('.js', '.html', '.css', '.json', '.webmanifest', '.md', '.txt', '.py', '.yml')]
    hall = [str(p.relative_to(RAIZ)) for p in archivos if secretos.search(p.read_text(errors='ignore'))]
    ok('Sin tokens ni claves en los archivos', not hall, hall)
    if (RAIZ / '.git').exists():
        h = subprocess.run(['git', '-C', str(RAIZ), 'log', '-p', '--all'], capture_output=True, text=True, errors='ignore').stdout
        ok('Sin tokens ni claves en el historial de git', not secretos.search(h))

    html = (RAIZ / 'index.html').read_text()
    m = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', html)
    ok('index.html tiene política de seguridad (CSP)', bool(m))
    csp = {d.split()[0]: d.split()[1:] for d in (m[1] if m else '').split(';') if d.strip()}
    ok('CSP: por defecto, nada', csp.get('default-src') == ["'none'"])
    ok('CSP: scripts solo de la carpeta de la app', csp.get('script-src') == [URL], csp.get('script-src'))
    ok('CSP: hojas de estilo solo de la carpeta de la app', csp.get('style-src-elem') == [URL])
    ok('CSP: conexiones solo a GitHub', sorted(csp.get('connect-src', [])) == sorted('https://' + h for h in HOSTS_OK), csp.get('connect-src'))
    for d in ('font-src', 'manifest-src', 'worker-src'):
        ok(f'CSP: {d} solo de la carpeta de la app', csp.get(d) == [URL])
    ok('CSP: sin base ni formularios ni plugins', csp.get('base-uri') == ["'none'"] and csp.get('form-action') == ["'none'"] and csp.get('object-src') == ["'none'"])
    ok('CSP: sin marcos dentro de la app', csp.get('frame-src') == ["'none'"])
    ok('La CSP es lo primero de la cabecera, tras el charset', re.search(r'<head><meta charset="utf-8">\s*<meta http-equiv="Content-Security-Policy"', html) is not None)
    ok('La protección contra marcos es el primer script de la cabecera', re.search(r'Content-Security-Policy"[^>]*>\s*<script src="marco.js"', html) is not None)
    sys.path.insert(0, str(RAIZ / 'pruebas')); import huellas
    ok('Huellas SHA-256 al día en todos los scripts y estilos (python3 pruebas/huellas.py)', huellas.actualiza(html) == html)
    sin = [f for f in re.findall(r'<(?:script|link rel="stylesheet")[^>]*?(?:src|href)="([^"]+)"[^>]*>', html) if 'integrity="sha256-' not in re.search(r'<[^>]*"' + re.escape(f) + r'"[^>]*>', html)[0]]
    ok('Todos los scripts y estilos llevan huella', not sin, sin)
    ok('Sin scripts escritos dentro del HTML', not re.search(r'<script(?![^>]*\bsrc=)[^>]*>', html))
    ok('Sin atributos on...= en el HTML', not re.search(r'\son[a-z]+\s*=', html, re.I))
    srcs = re.findall(r'<(?:script|link)[^>]*?(?:src|href)="([^"]+)"', html)
    ok('Scripts, estilos e iconos son archivos propios', all(not re.match(r'[a-z]+:|//', s) for s in srcs), srcs)

    js = {p.name: p.read_text() for p in RAIZ.glob('*.js')}
    for f, s in js.items():
        malo = re.findall(r'\beval\(|new Function|document\.write|insertAdjacentHTML|outerHTML\s*=|set(?:Timeout|Interval)\(\s*[\'"`]|\.srcdoc|javascript:', s)
        ok(f'{f}: sin funciones que ejecutan texto', not malo, malo)
        urls = set(re.findall(r'https?://[^\s\'"`)]+', s)) - {'http://www.w3.org/2000/svg', 'https://api.github.com'}
        urls = {u for u in urls if not u.startswith('https://gist.githubusercontent.com/')}
        ok(f'{f}: sin direcciones de terceros', not urls, urls)
        # claves de almacenamiento: solo las propias (valley_...) o constantes que lo sean
        for k in re.findall(r'localStorage\.(?:getItem|setItem|removeItem)\(\s*([^,)]+)', s):
            k = k.strip()
            valor = k.strip('\'"') if k[0] in '\'"' else next((m[1] for t in js.values() for m in [re.search(r'\b' + re.escape(k) + r"='([^']+)'", t)] if m), None)
            ok(f'{f}: clave {k} es de esta app', bool(valor) and valor.startswith('valley_') or k == 'k' and 'clavesOtras' in s, valor)
        if 'localStorage.key(' in s:
            ok(f'{f}: solo clavesOtras() recorre claves ajenas', s.count('localStorage.key(') == 1 and re.search(r'clavesOtras=\(\)=>\{[^}]*localStorage\.key\(', s))
        if re.search(r'text/csv|\.csv\b|\.xlsx\b', s):
            ok(f'{f}: exporta CSV/Excel protegiendo = + - @', 'celdaSegura' in s)
    sw = js['sw.js']
    lista = re.findall(r'"([^"]+\.(?:js|css|woff2|png|html|webmanifest))"', sw)
    falta = [p.name for p in RAIZ.glob('*.js') if p.name != 'sw.js' and p.name not in lista] + ([] if 'estilos.css' in lista else ['estilos.css'])
    ok('sw.js guarda para usar sin conexión todos los archivos', not falta, falta)
    ok('sw.js solo borra cachés propias (valley-)', 'startsWith("valley-")' in sw and re.search(r'CACHE = "valley-v\d+"', sw))
    ok('sw.js solo sirve archivos de su propio origen', 'origin !== location.origin' in sw)


# ---------------------------------------------------------------- 2. ataques en el navegador
P = 'x"\'><pwn data-pwn=1></pwn><img src=x onerror="window.pwned=1"><style>body{display:none}</style>'
TOKEN_OTRA = 'github_pat_' + 'A' * 82
PASS_OTRA = 'contrasena-de-vacaciones'
HAB = 'SECRETO-HABITICA-123'
INIT = r'''(()=>{window.__lect=[];window.__csp=[];const g=Storage.prototype.getItem;
 Storage.prototype.getItem=function(k){window.__lect.push(String(k));return g.call(this,k)};
 document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI))})()'''


def mal_estado():
    return {'t': 9e15, 'cal': {'s': P, 'd': P, 'y': 1, 'w': P, 'm': P}, 'money': P, 'ov': {P: 1}, 'goals': [P, 'e:Coop'],
            'done': {'k': 1, 'l': [P]}, 'ui': {'oq': P, 'iq': P, 'vf': P, 'fav': [P, 'Abigail'], 'gt': P, 'pr': P, 'd': [P], P: P},
            'man': {'inv': {P: 1, '24': P}, 'plant': [{'id': '24', 'n': P, 'r': P}, {'id': P}], 'b': [P], 'tools': {'Axe': P}, 'lv': [P]},
            'gift': {'n': {P: 1}, 'w': P},
            'save': {'inv': {P: {'n': 1}, '24': {'n': P, 'q': {P: 1}, 'w': {P: P}}}, 'oth': [[P, P, P]], 'crops': {P + '|' + P + '|1': 1, '24|' + P + '|2': P},
                     'mach': {P: [P, P], '12': [P, 1]}, 'build': [P, 'Coop'], 'tools': {'Axe': P, P: 1}, 'ver': P, 'name': P, 'farm': P,
                     'cal': {'s': P, 'd': P, 'y': P, 'w': P, 'm': P}, 'luck': P, 'money': P, 'earned': P, 'xp': [P], 'prof': [P], 'mine': P, 'bag': P,
                     'house': P, 'cave': P, 'bun': {P: [P], '1': [P]}, 'arr': [P], 'bd': [[0, 1, P, P, [[P, P, P], ['24', P, P]], P]], 'fl': [P],
                     'fr': {P: [P, P, P], 'Abigail': [P, P, P]}, 'mus': P, 'fish': [P, '128'], 'ship': P, 'cook': P, 'craftN': P, 'when': P}}


def mal_partida():
    x = xesc(P, {'"': '&quot;'})
    return f'''<?xml version="1.0" encoding="utf-8"?><SaveGame xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<player><name>{x}</name><farmName>{x}</farmName><money>{x}</money><gameVersion>{x}</gameVersion>
<items><Item xsi:type="Object"><name>{x}</name><itemId>{x}</itemId><stack>2</stack></Item><Item xsi:type="Object"><name>Parsnip</name><itemId>24</itemId><stack>{x}</stack></Item><Item xsi:type="Axe"><upgradeLevel>{x}</upgradeLevel></Item></items>
<friendshipData><item><key><string>{x}</string></key><value><Friendship><Points>{x}</Points><Status>{x}</Status></Friendship></value></item><item><key><string>Abigail</string></key><value><Friendship><Points>500</Points><Status>{x}</Status></Friendship></value></item></friendshipData>
<fishCaught><item><key><string>{x}</string></key><value><int>1</int></value></item></fishCaught><mailReceived><string>{x}</string></mailReceived></player>
<locations><GameLocation><name>{x}</name><objects><item><key><Vector2><X>1</X></Vector2></key><value><Object xsi:type="Chest"><items><Item xsi:type="Object"><name>{x}</name><itemId>{x}</itemId></Item><Item xsi:type="Object"><itemId>24</itemId><stack>3</stack></Item></items></Object></value></item></objects>
<terrainFeatures><item><key><Vector2/></key><value><HoeDirt><crop><indexOfHarvest>24</indexOfHarvest><phaseDays><int>1</int><int>{x}</int></phaseDays><currentPhase>{x}</currentPhase></crop></HoeDirt></value></item></terrainFeatures>
<buildings><Building><buildingType>{x}</buildingType><indoors><name>{x}</name></indoors></Building></buildings></GameLocation></locations>
<bundleData><item><key><string>Crafts Room/0</string></key><value><string>{x}/x/{x} 1 0 24 1 0/{x}/2/{x}/{x}</string></value></item></bundleData>
<currentSeason>{x}</currentSeason><dayOfMonth>{x}</dayOfMonth><year>1</year><weatherForTomorrow>{x}</weatherForTomorrow></SaveGame>'''


class Gist:
    """GitHub simulado en memoria."""
    def __init__(s): s.g = {}; s.trampa = None

    def __call__(s, ruta):
        q = ruta.request
        h = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
        if q.method == 'OPTIONS':
            return ruta.fulfill(status=204, headers=h)
        if q.headers.get('authorization') != 'Bearer ' + TOKEN_OTRA:
            return ruta.fulfill(status=401, headers=h, body='{}')
        J = lambda o: ruta.fulfill(status=200, headers=h, content_type='application/json', body=json.dumps(o))
        if '/gists?' in q.url:
            return J([s.g] if s.g else [])
        if q.method in ('POST', 'PATCH'):
            d = json.loads(q.post_data)
            ok('La copia en GitHub es un Gist secreto', q.method == 'PATCH' or d.get('public') is False)
            s.g.update(id='g1', created_at='2026', files=d['files'])
            return J(s.g)
        if s.trampa:
            return J({'id': 'g1', 'files': {'valley-sync.json': {'truncated': True, 'content': '', 'raw_url': s.trampa}}})
        return J(s.g)


def navegador():
    from playwright.sync_api import sync_playwright
    print('2. Ataques en el navegador')
    tmp = Path(tempfile.mkdtemp())
    pedidas = []

    def local(ruta):
        u = ruta.request.url.split('#')[0].split('?')[0]
        f = RAIZ / (u[len(URL):] or 'index.html')
        if not u.startswith(URL) or not f.is_file() or 'pruebas' in f.parts or '.git' in f.parts:
            return ruta.fulfill(status=404, body='no')
        tipos = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'}
        ruta.fulfill(status=200, body=f.read_bytes(), content_type=tipos.get(f.suffix, 'application/octet-stream'))

    with sync_playwright() as pw:
        b = pw.chromium.launch()

        def contexto(gist=None, sin_csp=False, **k):
            c = b.new_context(bypass_csp=sin_csp, viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, accept_downloads=True, service_workers='block', **k)
            c.add_init_script(INIT)
            c.on('request', lambda r: pedidas.append(r.url))
            c.route('**/*', lambda r: r.abort())
            c.route(ORIGEN + '/**', local)
            c.route('https://api.github.com/**', gist or Gist())
            return c

        def pagina(c, url=URL + '?nosw', antes=None):
            g = c.new_page()
            g.errores = []
            g.on('pageerror', lambda e: g.errores.append(str(e)[:120]))
            if antes:
                g.goto(URL + 'icon-192.png')
                g.evaluate(antes)
            g.goto(url)
            g.wait_for_timeout(300)
            return g

        def recorre(g):
            """Pinta todas las secciones, pestañas de la guía, fichas y menús; devuelve lo colado."""
            return g.evaluate(r'''()=>{const v=[],mira=w=>{if(document.querySelector('pwn,[data-pwn]')||window.pwned||getComputedStyle(document.body).display==='none'){v.push(w);document.querySelectorAll('pwn,[data-pwn]').forEach(e=>e.remove())}};
              for(const t of Object.keys(HASH)){try{tab=t;draw()}catch(e){v.push('error '+t+': '+e.message)}mira(t)}
              for(const k of'admnpeirtc'){try{S.ui.gt=k;tab='gu';draw()}catch(e){v.push('error guia '+k)}mira('guia '+k)}
              for(const x of[...document.querySelectorAll('[data-it]')].slice(0,5).map(e=>['it',e.dataset.it]).concat([['vn','Abigail'],['it','24'],['do','fecha']])){try{pila=[x];ficha()}catch(e){v.push('error ficha '+x)}mira('ficha '+x)}
              try{abreMas()}catch(e){v.push('error mas')}mira('mas');document.querySelectorAll('dialog[open]').forEach(d=>d.close());tab='hoy';draw();return v}''')

        def limpio(g, nombre):
            v = recorre(g)
            ok(nombre + ': nada se pinta como HTML ni rompe la app', not v and not g.errores, v + g.errores)

        # Primero sin CSP (prueba la limpieza de datos por sí sola) y luego con ella
        for sc in (True, False):
            et = ' (sin CSP)' if sc else ''
            # A. estado guardado manipulado (como si otra app del dominio lo hubiera cambiado)
            c = contexto(sin_csp=sc)
            g = pagina(c, antes=f"localStorage.setItem('valley_v1',{json.dumps(json.dumps(mal_estado()))});localStorage.setItem('valley_tab',{json.dumps(json.dumps([P, 9e15]))})")
            limpio(g, f'A{et}. Estado guardado manipulado')
            ok(f'A{et}. El estado se limpia al abrir', '<' not in json.dumps(g.evaluate('S')))
            c.close()

            # B. copia de seguridad manipulada
            c = contexto(sin_csp=sc); g = pagina(c)
            f = tmp / 'copia.json'; f.write_text(json.dumps({'app': 'valley', 'v': 1, 'estado': mal_estado()}))
            g.set_input_files('#copia', str(f)); g.wait_for_selector('#ask[open]'); g.click('[data-ask=si]'); g.wait_for_timeout(200)
            limpio(g, f'B{et}. Copia de seguridad manipulada')
            ok(f'B{et}. Lo guardado tras recuperarla está limpio', '<' not in g.evaluate("localStorage.getItem('valley_v1')"))
            g.evaluate("$('#copia').dispatchEvent(new Event('change',{bubbles:true}))")
            f2 = tmp / 'grande.json'; f2.write_bytes(b' ' * 6_000_000)
            g.set_input_files('#copia', str(f2)); g.wait_for_timeout(200)
            ok(f'B{et}. Rechaza copias enormes', 'grande' in g.inner_text('#avt'))
            c.close()

            # C. archivo de partida manipulado
            c = contexto(sin_csp=sc); g = pagina(c)
            f = tmp / 'Granja_123'; f.write_text(mal_partida())
            g.evaluate("openLoad()"); g.set_input_files('#file', str(f)); g.wait_for_timeout(600)
            ok(f'C{et}. La partida manipulada se carga', g.evaluate('!!S.save'), g.inner_text('#err'))
            limpio(g, f'C{et}. Archivo de partida manipulado')
            ok(f'C{et}. La partida queda limpia', '<' not in json.dumps(g.evaluate('S.save')))
            c.close()

        # D. dirección manipulada y E. lo que se escribe en las casillas
        c = contexto()
        g = pagina(c, URL + '?nosw&abrir=' + P.replace('#', '%23') + '#' + P)
        ok('D. Dirección manipulada', not g.evaluate("!!document.querySelector('pwn,[data-pwn]')||!!window.pwned") and g.evaluate('tab') in ('hoy',) and not g.errores, g.errores)
        for t, sel in (('ob', '#oq'), ('mi', '#gq'), ('mi', '#iq')):
            if sel == '#iq':  # la búsqueda en cofres solo sale con una partida cargada
                g.evaluate("S.save=limpiaPartida({inv:{'24':{n:2,q:{},w:{Mochila:2}}},oth:[],cal:{},fl:[],tools:{},bd:[]})")
            g.evaluate(f"go('{t}');draw()"); g.fill(sel, P); g.wait_for_timeout(100)
            if sel == '#gq':
                g.click('#ga')
        g.evaluate("go('aj')"); g.fill('#sk', P); g.fill('#s1', P); g.fill('#s2', P); g.click('[data-aj=on]'); g.wait_for_timeout(300)
        limpio(g, 'E. Texto peligroso escrito en las casillas')
        ok('E. Un token raro no se envía a GitHub', not any('api.github.com' in u for u in pedidas))
        c.close()

        # F. sincronización: otras apps, contraseña, GitHub manipulado
        gh = Gist()
        otras = (f"localStorage.setItem('habitos_v1_hab',{json.dumps(HAB)});"
                 f"localStorage.setItem('vacaciones_v1_sync',{json.dumps(json.dumps({'token': TOKEN_OTRA, 'pass': PASS_OTRA}))})")
        c = contexto(gh); g = pagina(c, antes=otras); g.evaluate("go('aj')"); g.wait_for_timeout(200)
        ajenas = [k for k in g.evaluate('__lect') if not k.startswith('valley_')]
        ok('F. Al abrir no lee nada de otras apps', not ajenas, ajenas)
        g.click('[data-aj=usa]'); g.wait_for_timeout(100)
        ajenas = [k for k in g.evaluate('__lect') if not k.startswith('valley_')]
        ok('F. «Usar ese token» lee solo la configuración de sincronización de otra app', set(ajenas) == {'vacaciones_v1_sync'}, ajenas)
        ok('F. Nunca lee el token de Habitica', 'habitos_v1_hab' not in g.evaluate('__lect') and HAB not in g.content())
        ok('F. No copia la contraseña de la otra app', PASS_OTRA not in g.content() and g.input_value('#s1') == '')
        g.fill('#s1', 'clave-buena-1'); g.fill('#s2', 'clave-buena-1'); g.click('[data-aj=on]'); g.wait_for_timeout(2500)
        ok('F. La sincronización se activa', 'Activa' in g.inner_text('#syst'), g.inner_text('#syst'))
        todo = g.evaluate('JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith("valley_")))')
        ok('F. La contraseña no queda guardada en el navegador', 'clave-buena-1' not in todo and '"pass"' not in todo)
        ok('F. La llave guardada no se puede copiar', g.evaluate("idb('readonly',s=>s.get('sync')).then(x=>x.k instanceof CryptoKey&&x.k.extractable===false)"))
        ok('F. La copia en GitHub va cifrada', 'Granja' not in json.dumps(gh.g) and 'clave-buena-1' not in json.dumps(gh.g))
        with g.expect_download() as d:
            g.click('[data-aj=exp]')
        exp = Path(d.value.path()).read_text()
        ok('F. La copia de seguridad no lleva token ni contraseña', TOKEN_OTRA not in exp and 'clave-buena-1' not in exp and PASS_OTRA not in exp)
        # El otro dispositivo sube un estado malicioso cifrado con la contraseña buena
        g.evaluate(f"(async()=>{{const m={json.dumps(mal_estado())};m.t=Date.now()+1e6;await escribe(m)}})()"); g.wait_for_timeout(1500)
        c2 = contexto(gh); h = pagina(c2); h.evaluate("go('aj')")
        h.fill('#sk', TOKEN_OTRA); h.fill('#s1', 'clave-buena-1'); h.fill('#s2', 'clave-buena-1'); h.click('[data-aj=on]'); h.wait_for_timeout(2500)
        ok('F. Lo que llega de GitHub se adopta', h.evaluate('S.t') > 0, h.inner_text('#syst'))
        limpio(h, 'F. Datos manipulados llegados de GitHub')
        c4 = contexto(gh, sin_csp=True); h2 = pagina(c4); h2.evaluate("go('aj')")
        h2.fill('#sk', TOKEN_OTRA); h2.fill('#s1', 'clave-buena-1'); h2.fill('#s2', 'clave-buena-1'); h2.click('[data-aj=on]'); h2.wait_for_timeout(2500)
        limpio(h2, 'F (sin CSP). Datos manipulados llegados de GitHub'); c4.close()
        # GitHub responde con un enlace a otro sitio para descargar la copia
        gh.trampa = 'https://evil.example/robar'; h.evaluate("sincroniza({fuerza:true})"); h.wait_for_timeout(1000)
        ok('F. No sigue enlaces de GitHub a otros sitios', not any('evil.example' in u for u in pedidas))
        gh.trampa = None
        h.reload(); h.wait_for_timeout(300); h.evaluate("go('aj')"); h.click('[data-aj=sync]'); h.wait_for_timeout(1500)
        ok('F. Tras recargar sigue sincronizando sin la contraseña', 'Activa' in h.inner_text('#syst'), h.inner_text('#syst'))
        h.evaluate("desactiva()"); h.wait_for_timeout(200)
        ok('F. Desactivar borra token y llave', h.evaluate("idb('readonly',s=>s.get('sync')).then(x=>!x)") and not h.evaluate("localStorage.getItem('valley_v1_sync')"))
        # Configuración antigua (con la contraseña guardada): se convierte en llave y la contraseña se borra
        c3 = contexto(gh); k = pagina(c3, antes=f"localStorage.setItem('valley_v1_sync',{json.dumps(json.dumps({'token': TOKEN_OTRA, 'pass': 'clave-buena-1', 'gist': 'g1'}))})")
        k.wait_for_timeout(2500); k.evaluate("go('aj')")
        ok('F. Una configuración antigua deja de guardar la contraseña', 'clave-buena-1' not in k.evaluate("localStorage.getItem('valley_v1_sync')") and 'Activa' in k.inner_text('#syst'), k.inner_text('#syst'))
        c.close(); c2.close(); c3.close()

        # G. la política de seguridad bloquea código colado
        c = contexto(); g = pagina(c)
        g.evaluate("""()=>{document.body.insertAdjacentHTML('beforeend','<img src=x onerror="window.pwned=1"><style>body{display:none}</style>');
            const s=document.createElement('script');s.src='https://carlosmera10.github.io/habitos/app.js';document.head.append(s);
            const t=document.createElement('script');t.textContent='window.pwned=2';document.head.append(t);
            fetch('https://evil.example/x').catch(()=>{});fetch('https://carlosmera10.github.io/habitos/').catch(()=>{})}""")
        g.wait_for_timeout(400)
        v = g.evaluate('__csp')
        ok('G. La CSP bloquea código escrito dentro de la página', not g.evaluate('window.pwned') and any('script-src' in x for x in v), v)
        ok('G. La CSP bloquea scripts de otras apps del dominio', any('habitos/app.js' in x for x in v), v)
        ok('G. La CSP bloquea estilos colados', g.evaluate("getComputedStyle(document.body).display") != 'none')
        ok('G. La CSP bloquea conexiones a otros sitios', any('connect-src' in x and 'evil.example' in x for x in v) and any('connect-src' in x and 'habitos' in x for x in v), v)
        c.close()

        # H. dentro de un marco de otra web no se muestra
        c = contexto()
        c.route('https://evil.example/**', lambda r: r.fulfill(status=200, content_type='text/html', body=f'<iframe src="{URL}" width=400 height=600></iframe>'))
        g = c.new_page(); g.goto('https://evil.example/'); g.wait_for_timeout(800)
        fr = g.frames[1] if len(g.frames) > 1 else None
        ok('H. No funciona dentro de un marco de otra web', fr is not None and fr.evaluate("getComputedStyle(document.documentElement).display") == 'none' and not fr.evaluate("typeof draw==='function'&&!!document.querySelector('#view').children.length"))
        c.close()

        fuera = sorted({u.split('/')[2] for u in pedidas if not u.startswith(('data:', 'blob:'))} - {'carlosmera10.github.io'} - HOSTS_OK - {'evil.example'})
        ok('Ninguna conexión a otros sitios en todo el uso', not fuera, fuera)
        b.close()


if __name__ == '__main__':
    estatica()
    try:
        import playwright  # noqa
        navegador()
    except ImportError:
        print('  (sin Playwright: no se han hecho los ataques en el navegador)')
        MAL.append('faltan ataques en el navegador')
    print('\nResultado:', 'TODO BIEN' if not MAL else f'{len(MAL)} FALLOS: ' + '; '.join(MAL))
    sys.exit(1 if MAL else 0)
