/* Audace CRM | ponte do webhook do WhatsApp (Vercel)
   A Meta chama este endereço a cada mensagem recebida. Ele só repassa o corpo original e a
   assinatura (X-Hub-Signature-256) para o Apps Script, que confere a assinatura com o segredo
   do app e cria ou atualiza o lead. Variável de ambiente: CRM_API_URL (endereço /exec). */
module.exports = async function (req, res) {
  var api = process.env.CRM_API_URL;
  res.setHeader('Cache-Control', 'no-store');
  if (!api) { res.statusCode = 503; return res.end('CRM_API_URL não configurada'); }

  var url = new URL(req.url, 'https://crm.local');
  if (req.method === 'GET') {
    // Verificação do webhook: o Apps Script compara o token e devolve o desafio
    if (url.searchParams.get('hub.mode') !== 'subscribe') { res.statusCode = 200; return res.end('ok'); }
    var desafio = url.searchParams.get('hub.challenge') || '';
    try {
      var r = await fetch(api + '?' + url.searchParams.toString(), { redirect: 'follow' });
      var txt = (await r.text()).trim();
      if (desafio && txt === desafio) { res.statusCode = 200; res.setHeader('Content-Type', 'text/plain'); return res.end(desafio); }
    } catch (e) { /* cai no 403 */ }
    res.statusCode = 403; return res.end('token inválido');
  }

  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  var partes = [], tamanho = 0;
  for await (var parte of req) {
    tamanho += parte.length;
    if (tamanho > 1048576) { res.statusCode = 413; return res.end(); }
    partes.push(parte);
  }
  var corpo = Buffer.concat(partes).toString('utf8');
  try {
    var resp = await fetch(api, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ acao: 'whatsapp_webhook', corpo: corpo, assinatura: req.headers['x-hub-signature-256'] || '' })
    });
    var out = await resp.json().catch(function () { return {}; });
    if (!out.ok && /Assinatura|não configurado/.test(out.erro || '')) { res.statusCode = 401; return res.end('não autorizado'); }
    res.statusCode = out.ok ? 200 : 500;      // 500 faz a Meta tentar de novo mais tarde
    return res.end(out.ok ? 'ok' : 'erro');
  } catch (e) {
    res.statusCode = 502; return res.end('erro');
  }
};
