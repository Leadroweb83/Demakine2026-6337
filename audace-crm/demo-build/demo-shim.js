/* Demonstração: roda o Code.gs real no navegador, com uma planilha em memória e dados de exemplo.
   Depende de fake-gas.js e seed.js carregados antes. */
(function () {
  'use strict';
  var gas = window.criarAmbiente({ codigo: window.__GAS_SRC__, dono: 'daniel@audacegalvanica.com.br' });
  var tk = window.semearDemo(gas, 'demo1234');

  try { localStorage.setItem('acrm_token', tk); } catch (e) { /* sem armazenamento: o login aparece com os dados da demo */ }
  window.AUDACE_CRM = { api: 'demo:api' };
  window.AUDACE_CRM_DEMO = true;
  window.__demoGas = gas;

  var realFetch = window.fetch;
  window.fetch = function (url, opts) {
    if (url !== 'demo:api') return realFetch.apply(this, arguments);
    return new Promise(function (resolve) {
      var corpo = (opts && opts.body) || '{}';
      var out;
      try { out = gas.doPost({ postData: { contents: corpo } }).content; }
      catch (err) { out = JSON.stringify({ ok: false, erro: 'Erro na demonstração.' }); }
      // Na demo os e-mails não saem de verdade
      var acao = '';
      try { acao = JSON.parse(corpo).acao; } catch (e) { /* ignora */ }
      if (/testar_email|enviar_relatorio/.test(acao)) {
        var r = JSON.parse(out);
        if (r.ok) { r.enviado_para = r.enviado_para + ' (na demonstração o e-mail não é enviado)'; out = JSON.stringify(r); }
      }
      setTimeout(function () { resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(out)); } }); }, 120);
    });
  };
})();
