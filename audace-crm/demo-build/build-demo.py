"""Gera a demonstração (audace-crm-demo/index.html): o painel real + Code.gs rodando no navegador com dados de exemplo.
Uso: python3 audace-crm/demo-build/build-demo.py"""
import base64, json, re, sys
R='/home/user/Demakine2026-6337/audace-crm'
import os
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,'..','..','audace-crm-demo')
css=open(R+'/styles.css').read()
# tema: respeitar data-theme do visualizador
m=re.search(r'@media \(prefers-color-scheme: dark\) \{\n  :root \{(.*?)\n  \}\n\}', css, re.S)
dark=m.group(1)
css=css.replace(m.group(0), '@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {'+dark+'\n  }\n}\n:root[data-theme="dark"] {'+dark+'\n}')
# fontes do Google Fonts no lugar dos arquivos locais
css=re.sub(r'@font-face \{.*?\}\n', '', css, flags=re.S)
logo='data:image/png;base64,'+base64.b64encode(open(R+'/img/audace_logo_negative_240w.png','rb').read()).decode()
app=open(R+'/app.js').read().replace('img/audace_logo_negative_240w.png', logo)
gas=open(R+'/apps-script/Code.gs').read()
shim=open(HERE+'/demo-shim.js').read()
banner_css='''
.demo-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 14px;padding:8px max(16px, env(safe-area-inset-right, 0px)) 8px max(16px, env(safe-area-inset-left, 0px));background:var(--gold);color:#0A0A0A;font-size:13px;font-weight:600;text-align:center}
.demo-bar b{font-weight:800}
@media (min-width:901px){.side{height:calc(100vh - 36px);height:calc(100dvh - 36px)}}
.demo-bar code{font:700 12px ui-monospace,Menlo,monospace;background:rgba(10,10,10,.08);padding:1px 6px;border-radius:4px;user-select:all}
'''
html=f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Audace CRM | Demonstração</title>
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
<meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Baskerville&family=Manrope:wght@400;500;600;700;800&display=swap">
<style>
{css}
{banner_css}
</style>
</head>
<body>
<div class="demo-bar" role="note"><span><b>Demonstração</b> com dados de exemplo. Pode mexer à vontade: tudo volta ao início ao recarregar.</span><span>Login: <code>daniel@audacegalvanica.com.br</code> senha <code>demo1234</code></span></div>
<div id="app" aria-live="polite"></div>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script>window.__GAS_SRC__ = {json.dumps(gas)};</script>
<script>
{shim}
</script>
<script>
{app}
</script>
</body>
</html>
'''
html=html.replace('</script>\n<script>\n(function', '</script>\n<script>\n(function')
open(os.path.join(OUT,'index.html'),'w').write(html)
print(len(html))
