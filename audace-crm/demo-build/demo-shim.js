/* Demonstração: roda o Code.gs real no navegador, com uma planilha em memória e dados de exemplo */
(function () {
  'use strict';
  var GAS_SRC = window.__GAS_SRC__;
  var logs = [];
  function bytesOf(str) { return Array.from(new TextEncoder().encode(str)).map(function (b) { return b > 127 ? b - 256 : b; }); }
  function unsigned(a) { return a.map(function (x) { return x < 0 ? x + 256 : x; }); }
  // Hash simples (não criptográfico) só para a demonstração
  function fakeHash(input) {
    var s = Array.isArray(input) ? unsigned(input).join(',') : String(input);
    var out = [], h = 2166136261;
    for (var r = 0; r < 32; r++) {
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + r; h = Math.imul(h, 16777619) >>> 0; }
      out.push((h & 255) > 127 ? (h & 255) - 256 : (h & 255));
    }
    return out;
  }
  function b64(bytes) { return btoa(String.fromCharCode.apply(null, unsigned(bytes))); }
  function makeSheet() {
    var s = { data: [] };
    function width() { return s.data.reduce(function (m, r) { return Math.max(m, r.length); }, 0); }
    function ensure(r, c) { while (s.data.length < r) s.data.push([]); s.data.forEach(function (row) { while (row.length < c) row.push(''); }); }
    function range(r, c, nr, nc) {
      return {
        getValues: function () { ensure(r + nr - 1, c + nc - 1); return s.data.slice(r - 1, r - 1 + nr).map(function (row) { return row.slice(c - 1, c - 1 + nc); }); },
        setValues: function (v) { ensure(r + nr - 1, c + nc - 1); v.forEach(function (row, i) { row.forEach(function (x, j) { s.data[r - 1 + i][c - 1 + j] = x; }); }); return this; },
        setFontWeight: function () { return this; }, setNumberFormat: function () { return this; }
      };
    }
    s.getDataRange = function () { var w = width(); return s.data.length && w ? range(1, 1, s.data.length, w) : { getValues: function () { return [['']]; } }; };
    s.getLastColumn = width; s.getMaxRows = function () { return 1000; };
    s.getRange = function (r, c, nr, nc) { return range(r, c, nr || 1, nc || 1); };
    s.appendRow = function (row) { var w = Math.max(width(), row.length), n = row.slice(); while (n.length < w) n.push(''); s.data.push(n); };
    s.deleteRow = function (r) { s.data.splice(r - 1, 1); };
    s.setFrozenRows = function () {};
    return s;
  }
  var sheets = {}, props = {}, cache = {};
  var ss = { getSheetByName: function (n) { return sheets[n] || null; }, insertSheet: function (n) { return (sheets[n] = makeSheet()); }, getUrl: function () { return ''; } };
  var env = {
    SpreadsheetApp: { getActive: function () { return ss; } },
    Utilities: {
      getUuid: function () { return (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now().toString(16)); },
      DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
      computeDigest: function (a, v) { return fakeHash(v); },
      computeHmacSha256Signature: function (v, k) { return fakeHash(k + '|' + v); },
      base64Encode: b64,
      base64EncodeWebSafe: function (v) { return b64(Array.isArray(v) ? v : bytesOf(String(v))).replace(/\+/g, '-').replace(/\//g, '_'); },
      base64DecodeWebSafe: function (s) { var bin = atob(s.replace(/-/g, '+').replace(/_/g, '/')); var a = []; for (var i = 0; i < bin.length; i++) { var c = bin.charCodeAt(i); a.push(c > 127 ? c - 256 : c); } return a; },
      newBlob: function (v) { return { getDataAsString: function () { return new TextDecoder().decode(new Uint8Array(unsigned(Array.isArray(v) ? v : bytesOf(v)))); }, getBytes: function () { return bytesOf(String(v)); } }; },
      formatDate: function (d, tz) { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
    },
    CacheService: { getScriptCache: function () { return { get: function (k) { return cache[k] || null; }, put: function (k, v) { cache[k] = v; }, remove: function (k) { delete cache[k]; } }; } },
    LockService: { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
    PropertiesService: { getScriptProperties: function () { return { getProperty: function (k) { return props[k] || null; }, setProperty: function (k, v) { props[k] = v; } }; } },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: function (c) { return { content: c, setMimeType: function () { return this; } }; } },
    Session: { getScriptTimeZone: function () { return 'America/Sao_Paulo'; }, getEffectiveUser: function () { return { getEmail: function () { return 'daniel@audacegalvanica.com.br'; } }; } },
    console: { log: function (m) { logs.push(String(m)); }, error: function () {} }
  };
  var names = Object.keys(env);
  var gas = new Function(names.join(','), GAS_SRC + '\nreturn { doPost: doPost, setup: setup };').apply(null, names.map(function (k) { return env[k]; }));
  function call(body) { return JSON.parse(gas.doPost({ postData: { contents: JSON.stringify(body) } }).content); }

  // ---------- Dados de exemplo ----------
  gas.setup();
  var temp = (logs.join('\n').match(/Senha temporária: (\S+)/) || [])[1];
  var tk = call({ acao: 'login', email: 'daniel@audacegalvanica.com.br', senha: temp }).token;
  tk = call({ acao: 'trocar_senha', token: tk, atual: temp, nova: 'demo1234' }).token;
  call({ acao: 'salvar_usuario', token: tk, usuario: { email: 'daniel@audacegalvanica.com.br', nome: 'Daniel', perfil: 'Administrador', ativo: true } });
  call({ acao: 'salvar_usuario', token: tk, usuario: { nome: 'Carla Martins', email: 'carla@audacegalvanica.com.br', perfil: 'Vendedor' } });
  call({ acao: 'salvar_usuario', token: tk, usuario: { nome: 'Rafael Souza', email: 'rafael@audacegalvanica.com.br', perfil: 'Vendedor' } });
  var D = 'daniel@audacegalvanica.com.br', C = 'carla@audacegalvanica.com.br', R = 'rafael@audacegalvanica.com.br';
  function dia(n) { var d = new Date(Date.now() + n * 864e5); return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d); }
  // [nome, whatsapp, empresa, cidade, volume, momento, necessidade, canal, campanha, etapa, resp, valor, proxima_acao, proxima_dia, motivo, criado_ha_dias, nota]
  var seed = [
    ['Mariana Lopes', '11991112222', 'Joias Mari', 'São Paulo - SP', 'De 5 kg a 20 kg', 'Já trabalho com semijoias', 'Avaliar ou trocar de fornecedor de banho', 'Landing page', 'consultoria-dez', 'Negociação', D, 18500, 'Fechar condições do banho de ouro 1 mícron', 0, '', 12, 'Testou 1 kg de amostra e aprovou o acabamento. Quer prazo de 7 dias.'],
    ['Patrícia Reis', '19992223333', 'Reis Acessórios', 'Limeira - SP', 'Até 500 g', 'Estou começando', 'Definir o banho ideal para minha marca', 'Landing page', '', 'Novo', '', 0, '', null, '', 0.1, ''],
    ['Fernanda Alves', '41993334444', 'Alves Semijoias', 'Curitiba - PR', 'De 1 kg a 5 kg', 'Já trabalho com semijoias', 'Aumentar a durabilidade das peças', 'Landing page', 'consultoria-dez', 'Novo', '', 0, '', null, '', 0.8, ''],
    ['Juliana Costa', '31994445555', 'Brilha Mais', 'Belo Horizonte - MG', 'Acima de 20 kg', 'Estou estruturando minha marca', 'Lançar ou reposicionar uma coleção', 'Instagram', '', 'Orçamento enviado', C, 42000, 'Ligar para saber se recebeu o orçamento', -1, '', 9, 'Enviado orçamento de ródio negro e ouro 18k para coleção de verão.'],
    ['Beatriz Nogueira', '19995556666', 'Bia Bijoux', 'Piracicaba - SP', 'De 1 kg a 5 kg', 'Já trabalho com semijoias', 'Melhorar o custo-benefício dos banhos', 'Indicação', '', 'Em contato', R, 6200, 'Enviar tabela de preços por camada', 0, '', 4, 'Indicada pela Mariana. Hoje banha em Limeira com outro fornecedor.'],
    ['Camila Ferreira', '21996667777', 'Ferreira Joias', 'Rio de Janeiro - RJ', 'De 5 kg a 20 kg', 'Já trabalho com semijoias', 'Avaliar ou trocar de fornecedor de banho', 'Google', 'pesquisa-banho', 'Orçamento enviado', D, 15800, 'Retornar sobre amostra de prata', 2, '', 6, 'Pediu amostra de banho de prata com verniz.'],
    ['Larissa Mendes', '19997778888', 'LM Acessórios', 'Americana - SP', 'Até 500 g', 'Estou começando', 'Definir o banho ideal para minha marca', 'WhatsApp', '', 'Em contato', C, 1800, '', null, '', 3, 'Primeira coleção, ainda escolhendo fornecedor de peças brutas.'],
    ['Renata Oliveira', '11998889999', 'Oliveira Prata', 'Campinas - SP', 'De 5 kg a 20 kg', 'Já trabalho com semijoias', 'Aumentar a durabilidade das peças', 'Landing page', 'consultoria-dez', 'Fechado', D, 22400, '', null, '', 20, 'Fechou banho de ouro 10 milésimos para 12 kg mensais.'],
    ['Aline Duarte', '19991234567', 'Duarte Semijoias', 'Limeira - SP', 'De 1 kg a 5 kg', 'Já trabalho com semijoias', 'Melhorar o custo-benefício dos banhos', 'Feira / evento', '', 'Fechado', R, 7300, '', null, '', 15, 'Conheceu a Audace na feira de Limeira.'],
    ['Sabrina Lima', '51992345678', 'Lima Acessórios', 'Porto Alegre - RS', 'Até 500 g', 'Estou começando', 'Definir o banho ideal para minha marca', 'Instagram', '', 'Perdido', C, 0, '', null, 'Volume muito baixo', 11, ''],
    ['Tatiane Rocha', '62993456789', 'Rocha Joias', 'Goiânia - GO', 'De 1 kg a 5 kg', 'Já trabalho com semijoias', 'Avaliar ou trocar de fornecedor de banho', 'Google', 'pesquisa-banho', 'Perdido', D, 0, '', null, 'Preço: achou o frete caro', 18, ''],
    ['Gabriela Pinto', '19994567890', 'Gabi Semijoias', 'Rio Claro - SP', 'De 1 kg a 5 kg', 'Estou estruturando minha marca', 'Lançar ou reposicionar uma coleção', 'Landing page', 'consultoria-dez', 'Negociação', R, 9600, 'Enviar contrato para assinatura', 1, '', 7, 'Quer exclusividade de cor no ouro rosé.'],
    ['Vanessa Freitas', '11995678901', 'Freitas Bijoux', 'Guarulhos - SP', 'Acima de 20 kg', 'Já trabalho com semijoias', 'Melhorar o custo-benefício dos banhos', 'Telefone', '', 'Em contato', D, 54000, '', null, '', 2, 'Ligou pedindo visita técnica.']
  ];
  seed.forEach(function (s) {
    var r = call({ acao: 'salvar_lead', token: tk, lead: { nome: s[0], whatsapp: s[1], empresa: s[2], cidade: s[3], volume: s[4], momento: s[5], necessidade: s[6], canal: s[7], responsavel: s[10], valor_estimado: s[11] || '', proxima_acao: s[12], proxima_data: s[13] === null ? '' : dia(s[13]) } });
    var id = r.lead.id;
    if (s[16]) call({ acao: 'nota', token: tk, lead_id: id, tipo: s[7] === 'Telefone' ? 'Ligação' : 'WhatsApp', texto: s[16] });
    if (s[9] !== 'Novo') call({ acao: 'mover_lead', token: tk, id: id, etapa: s[9], motivo: s[14] });
    // Ajusta datas e origem direto na planilha de exemplo
    var L = sheets.Leads, cab = L.data[0];
    var row = L.data.filter(function (x) { return x[0] === id; })[0];
    var criado = new Date(Date.now() - s[15] * 864e5);
    row[cab.indexOf('criado_em')] = criado;
    row[cab.indexOf('atualizado_em')] = new Date(Date.now() - Math.min(s[15], 2) * 864e5);
    if (s[9] === 'Fechado' || s[9] === 'Perdido') row[cab.indexOf('fechado_em')] = new Date(criado.getTime() + Math.max(1, s[15] * 0.5) * 864e5);
    if (s[9] === 'Fechado' || s[9] === 'Perdido') row[cab.indexOf('responsavel')] = s[10];
    if (s[7] === 'Landing page' || s[8]) {
      row[cab.indexOf('origem')] = 'Landing page Audace Galvânica (audacegalvanica.com.br)' + (s[8] ? ' | utm_campaign=' + s[8] : '');
      row[cab.indexOf('utm_campaign')] = s[8];
      row[cab.indexOf('utm_source')] = s[8] ? (s[7] === 'Google' ? 'google' : 'instagram') : '';
    }
    if (s[7] === 'Landing page') {
      row[cab.indexOf('responsavel')] = s[10];
      row[cab.indexOf('momento')] = s[5];
    }
    var H = sheets.Historico;
    H.data.forEach(function (h, i) { if (i && h[1] === id) h[2] = new Date(criado.getTime() + i * 6e4); });
  });

  try { localStorage.setItem('acrm_token', tk); if (!localStorage.getItem('acrm_periodo')) localStorage.setItem('acrm_periodo', '30'); } catch (e) { /* sem armazenamento: o login aparece com os dados da demo */ }
  window.AUDACE_CRM = { api: 'demo:api' };
  window.confirm = function () { return true; };   // o visualizador não mostra confirm()

  var realFetch = window.fetch;
  window.fetch = function (url, opts) {
    if (url !== 'demo:api') return realFetch.apply(this, arguments);
    return new Promise(function (resolve) {
      var out = gas.doPost({ postData: { contents: (opts && opts.body) || '{}' } }).content;
      setTimeout(function () { resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(out)); } }); }, 140);
    });
  };
})();
