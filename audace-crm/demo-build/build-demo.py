"""Gera a demonstração pública (audace-crm-demo/index.html): o painel real + o Code.gs real
rodando no navegador, com uma planilha em memória e dados de exemplo.
Uso: python3 audace-crm/demo-build/build-demo.py"""
import base64, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, '..')
OUT = os.path.join(R, '..', 'audace-crm-demo')

def ler(p):
    return open(os.path.join(R, p), encoding='utf-8').read()

css = ler('styles.css')
css = re.sub(r'@font-face \{.*?\}\n', '', css, flags=re.S)       # fontes vêm do Google Fonts na demo
logo = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(R, 'img/audace_logo_negative_240w.png'), 'rb').read()).decode()
app = ler('app.js').replace('img/audace_logo_negative_240w.png', logo)
gas = ler('apps-script/Code.gs')
fake = ler('demo-build/fake-gas.js')
seed = ler('demo-build/seed.js')
shim = ler('demo-build/demo-shim.js')

banner_css = '''
.demo-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 14px;padding:8px max(16px, env(safe-area-inset-right, 0px)) 8px max(16px, env(safe-area-inset-left, 0px));background:var(--gold);color:#0A0A0A;font-size:13px;font-weight:600;text-align:center}
.demo-bar b{font-weight:800}
.demo-bar code{font:700 12px ui-monospace,Menlo,monospace;background:rgba(10,10,10,.08);padding:1px 6px;border-radius:4px;user-select:all}
@media (min-width:901px){.side{height:calc(100vh - 68px);height:calc(100dvh - 68px)}}
'''

def script(src):
    return '<script>\n' + src.replace('</script', '<\\/script') + '\n</script>\n'

html = ('<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<title>Audace CRM | Demonstração</title>\n'
        '<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">\n'
        '<meta name="robots" content="noindex">\n<meta name="theme-color" content="#193D89">\n'
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Baskerville&family=Manrope:wght@400;500;600;700;800&display=swap">\n'
        '<style>\n' + css + banner_css + '</style>\n</head>\n<body>\n'
        '<div class="demo-bar" role="note"><span><b>Demonstração</b> com dados de exemplo. Pode mexer à vontade: tudo volta ao início ao recarregar.</span>'
        '<span>Login: <code>daniel@audacegalvanica.com.br</code> senha <code>demo1234</code></span></div>\n'
        '<div id="app" aria-live="polite"></div>\n<div id="toast" class="toast" role="status" aria-live="polite"></div>\n'
        + script('window.__GAS_SRC__ = ' + json.dumps(gas) + ';')
        + script(fake) + script(seed) + script(shim) + script(app)
        + '</body>\n</html>\n')

os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
print(len(html))
