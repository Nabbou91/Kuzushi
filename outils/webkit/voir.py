"""voir.py : Tako dans WebKit, le moteur de Safari. Les essais tournent dans Chromium, l'utilisateur est sur un iPhone.
   Vu ici et pas là-bas (4.3) : un carré noir au coin de la page, peint par l'ombre (« filter ») d'une image hors de l'écran.

     apt-get install -y --no-install-recommends libwebkit2gtk-4.1-0 gir1.2-webkit2-4.1 gir1.2-gtk-3.0 python3-gi python3-gi-cairo xvfb libgl1-mesa-dri
     xvfb-run -a -s "-screen 0 1600x1000x24" /usr/bin/python3.12 outils/webkit/voir.py [page…]     (le Python du système, celui de python3-gi)

   Une page : « jour », « ecole/video:c-a », ou « nom=du JavaScript » (avec « return » pour lire une réponse, sinon la page est redessinée).
   Sans rien : les six pages, un cours, une fiche, la fin d'une séance. Une photo par page : tests/shots/webkit-<nom>.png (deux pixels par point).
     TH=sombre|clair   W=390 H=844   GPU=1 (l'accélération graphique)   MS=1200 (l'attente avant la photo)   TAG=<début du nom>
     ANIME=../kuzushi-fiches/anime (les vrais héros)   ETAT=<une sauvegarde .json>   INTRO=1 (avec l'ouverture)
   Ce n'est pas un iPhone : pas d'encoche, pas de barre de Safari, ni ses gestes. C'est le même moteur pour lire les styles et les dessiner. """
import os, re, sys, json, time, threading, functools, http.server
E = os.environ; E.setdefault('WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS', '1'); E.setdefault('GDK_SCALE', '2'); E.setdefault('LIBGL_ALWAYS_SOFTWARE', '1'); E.setdefault('NO_AT_BRIDGE', '1')  # le bac à sable de WebKit ne marche pas en conteneur ; la page servie est la nôtre
import gi; gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1')
from gi.repository import Gtk, GLib, WebKit2
R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); OUT = R + '/tests/shots/'; os.makedirs(OUT, exist_ok=True)
W, H, PK = int(E.get('W', 390)), int(E.get('H', 844)), E.get('ANIME') and os.path.abspath(E['ANIME']) + '/'


def cours(i, n, a, k): return {'id': i, 'n': n, 'a': a, 'yt': 'yt_' + i.replace('-', ''), 'dur': k * 60, 'disc': 'no-gi', 'lang': 'fr', 'ch': [{'n': f'Geste {j + 1}', 't': j * 60, 'e': j * 60 + 50, 'pos': 'Stack', 'idee': 'Passer', 'det': [['Prends la cheville', j * 60 + 5], ['Avance la hanche', j * 60 + 20]]} for j in range(k)]}


JOUR = time.strftime('%Y-%m-%d'); ETAT = open(E['ETAT'], encoding='utf8').read() if E.get('ETAT') else json.dumps({'v': 1, 'logs': {}, 'prof': {'name': 'Léa', 'age': 24, 'height': 173, 'startW': 71.4, 'weights': {JOUR: 71.2}, 'courses': [cours('c-a', 'Le passage', 'Dorian Olivarez', 6), cours('c-b', 'La lutte debout, des prises aux amenées au sol', 'Sergueï Beloglazov', 8), cours('c-c', 'La garde', 'Lachlan Giles', 9)]}, 'meta': {'onboarded': True, 'hideInstall': True, 'neuf': '9'}})
PAGES = ['jour', 'seances', 'jeu', 'ecole', 'nutrition', 'progres', 'profil', "cours=go('ecole', 'video:' + VIDEOS[0].id)", "fiche=go('ecole', 'fiche:' + VIDEOS[0].id + ':0')", "fin=go('jour'); render(); finShow({name:'Tout le corps · puissance', type:'salle'}, [[42, 'min'], [6.5, 'tonnes']], () => {}); return ''"]


class Site(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p): p = p.split('?')[0]; return PK + os.path.basename(p) if PK and p.startswith('/__anime/') else super().translate_path(p)
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Site, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
# rien ne sort d'ici : GitHub est remplacé par le dossier des héros, tout le reste du réseau est coupé
AVANT = """window.__err = []; addEventListener('error', e => __err.push(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', e => __err.push('promesse : ' + (e.reason?.message || e.reason)));
window.ANIMS = 50; Object.defineProperty(navigator, 'standalone', {get:() => true}); if (navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => {});
{ const f = window.fetch; window.fetch = (u, o) => { const s = String(u?.url || u), m = /contents\\/anime\\/([a-z0-9]+\\.(?:webp|json))/.exec(s); return m ? f('/__anime/' + m[1]) : /^https:/.test(s) ? Promise.reject(new TypeError('Load failed')) : f(u, o); }; }
sessionStorage.setItem('kz-neuf', '1');""" + ('' if E.get('INTRO') else "sessionStorage.setItem('kz-intro', '1');") + "localStorage.setItem('kuzushi.theme', %s); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', %s);" % (json.dumps(E.get('TH', 'sombre')), json.dumps(ETAT)) + ("localStorage.setItem('kuzushi.ghclaude', '{\"repo\":\"x/y\",\"token\":\"t\"}');" if PK else '')
ucm = WebKit2.UserContentManager(); ucm.add_script(WebKit2.UserScript.new(AVANT, WebKit2.UserContentInjectedFrames.TOP_FRAME, WebKit2.UserScriptInjectionTime.START, None, None))
ctx = WebKit2.WebContext.new_ephemeral(); ctx.get_website_data_manager().set_network_proxy_settings(WebKit2.NetworkProxyMode.CUSTOM, WebKit2.NetworkProxySettings.new('http://127.0.0.1:9', ['localhost', '127.0.0.1']))  # un relais qui n'existe pas : seul ce dossier répond
v = WebKit2.WebView(web_context=ctx, user_content_manager=ucm); v.get_settings().set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS if E.get('GPU') else WebKit2.HardwareAccelerationPolicy.NEVER)
win = Gtk.Window(type=Gtk.WindowType.POPUP); v.set_size_request(W, H); win.add(v); win.show_all(); win.resize(W, H)


def attend(ms):
    fini = []; GLib.timeout_add(ms, lambda: fini.append(1) and False)
    while not fini: Gtk.main_iteration()
def jusqua(r, to=15):
    t = time.time()
    while not r and time.time() - t < to: Gtk.main_iteration_do(False) or time.sleep(.004)
    return r[0] if r else None
def js(c):
    r = []
    def cb(o, x):
        try: r.append(v.call_async_javascript_function_finish(x).to_string())
        except Exception as e: r.append('ERREUR ' + str(e)[:300])
    v.call_async_javascript_function(c, -1, None, None, None, None, cb); return jusqua(r)
def photo(n):
    r = []
    v.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, lambda o, x: r.append(v.get_snapshot_finish(x))); s = jusqua(r); f = f"{OUT}webkit-{E.get('TAG', '')}{n}.png"
    if s: s.write_to_png(f)
    return f


v.load_uri(f'http://localhost:{srv.server_port}/'); t = time.time(); pret = False
while not pret and time.time() - t < 25: attend(200); pret = js("return typeof ANI !== 'undefined' && document.querySelector('.tabbar') && (ANI.m || %s) ? 'oui' : ''" % ('false' if PK else 'true')) == 'oui'
print('WebKit %d.%d.%d' % (WebKit2.get_major_version(), WebKit2.get_minor_version(), WebKit2.get_micro_version()), 'prêt' if pret else 'PAS PRÊT'); js("await document.fonts.ready; document.getElementById('toast')?.remove(); return ''")
for p in sys.argv[1:] or PAGES:
    n, c = p.split('=', 1) if re.match(r'^[\w-]+=', p) else (re.sub(r'\W+', '-', p), 'go(%s)' % ', '.join(json.dumps(x) for x in p.split('/', 1)))
    r = js(c if re.search(r'\breturn\b', c) else c + "; render(); return ''"); attend(int(E.get('MS', 1200))); print(os.path.relpath(photo(n), R), r or '')
err = json.loads(js('return JSON.stringify(__err)') or '[]'); print('\n'.join('ERREUR ' + e for e in err) or 'aucune erreur'); srv.shutdown(); sys.exit(1 if err or not pret else 0)
