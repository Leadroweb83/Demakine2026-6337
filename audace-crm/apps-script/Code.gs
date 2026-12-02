/**
 * Audace CRM | API da planilha (Google Apps Script)
 *
 * A planilha do Google é o banco de dados. Este script publica uma URL (App da Web)
 * que o painel do CRM (crm.audacegalvanica.com.br) e o formulário da landing page usam.
 *
 * Abas criadas pelo setup():
 *   Leads      um lead por linha
 *   Historico  notas, ligações, mudanças de etapa (linha do tempo de cada lead)
 *   Usuarios   equipe com acesso ao CRM (senha guardada só como hash)
 *
 * Instalação: veja o README.md da pasta audace-crm.
 */

var VERSAO = '1.0.0';

var ETAPAS = ['Novo', 'Em contato', 'Orçamento enviado', 'Negociação', 'Fechado', 'Perdido'];
var ETAPAS_FINAIS = ['Fechado', 'Perdido'];
var CANAIS = ['Landing page', 'WhatsApp', 'Instagram', 'Indicação', 'Telefone', 'Google', 'Feira / evento', 'Outro'];
var TIPOS_NOTA = ['Nota', 'Ligação', 'WhatsApp', 'E-mail', 'Reunião', 'Visita'];

var COLS = {
  Leads: ['id', 'criado_em', 'atualizado_em', 'nome', 'whatsapp', 'email', 'empresa', 'cidade',
    'momento', 'volume', 'necessidade', 'canal', 'origem', 'utm_source', 'utm_medium', 'utm_campaign',
    'etapa', 'responsavel', 'valor_estimado', 'proxima_acao', 'proxima_data', 'motivo_perda',
    'fechado_em', 'observacoes'],
  Historico: ['id', 'lead_id', 'data', 'usuario', 'tipo', 'texto'],
  Usuarios: ['email', 'nome', 'perfil', 'ativo', 'senha_hash', 'salt', 'criado_em']
};

/* Campos que a equipe pode editar pelo painel */
var EDITAVEIS = ['nome', 'whatsapp', 'email', 'empresa', 'cidade', 'momento', 'volume', 'necessidade',
  'canal', 'responsavel', 'valor_estimado', 'proxima_acao', 'proxima_data', 'observacoes'];

var SESSAO_DIAS = 30;
var HASH_VOLTAS = 500;

/* ==================== Entrada HTTP ==================== */

function doGet() {
  return json_({ ok: true, app: 'Audace CRM', versao: VERSAO });
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, erro: 'Requisição inválida.' });
  }
  try {
    return json_(rotear_(body));
  } catch (err) {
    var msg = err && err.publico ? err.message : 'Erro interno. Tente de novo em instantes.';
    if (!(err && err.publico)) console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, erro: msg, codigo: err && err.codigo });
  }
}

function rotear_(b) {
  var acao = String(b.acao || '');
  if (acao === 'lead_site') return leadSite_(b);
  if (acao === 'login') return login_(b);

  var user = autenticar_(b.token);
  switch (acao) {
    case 'iniciar':        return iniciar_(user);
    case 'leads':          return { ok: true, leads: listarLeads_(), agora: new Date().toISOString() };
    case 'historico':      return { ok: true, itens: historico_(b.lead_id) };
    case 'salvar_lead':    return salvarLead_(user, b.lead || {});
    case 'mover_lead':     return moverLead_(user, b.id, b.etapa, b.motivo);
    case 'nota':           return adicionarNota_(user, b.lead_id, b.tipo, b.texto);
    case 'excluir_lead':   return excluirLead_(user, b.id);
    case 'salvar_usuario': return salvarUsuario_(user, b.usuario || {});
    case 'trocar_senha':   return trocarSenha_(user, b.atual, b.nova);
    default: throw erro_('Ação desconhecida.');
  }
}

/* ==================== Lead vindo da landing page (público) ==================== */

function leadSite_(b) {
  if (b._honey) return { ok: true };                       // robô: finge sucesso
  var d = b.dados || {};
  var nome = limpar_(d.nome, 120);
  var zap = formatarFone_(d.whatsapp);
  if (!nome || soDigitos_(zap).length < 10) throw erro_('Nome e WhatsApp são obrigatórios.');

  // Limite simples contra repetição: o mesmo WhatsApp a cada 60 s
  var cache = CacheService.getScriptCache();
  var chave = 'site_' + soDigitos_(zap);
  if (cache.get(chave)) return { ok: true, repetido: true };
  cache.put(chave, '1', 60);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Leads');
    var agora = new Date();
    var campos = {
      nome: nome,
      whatsapp: zap,
      email: limpar_(d.email, 160),
      empresa: limpar_(d.empresa, 120),
      cidade: limpar_(d.cidade, 80),
      momento: limpar_(d.momento, 80),
      volume: limpar_(d.volume, 40),
      necessidade: limpar_(d.necessidade, 160),
      origem: limpar_(d.origem, 400),
      utm_source: limpar_(d.utm_source, 80),
      utm_medium: limpar_(d.utm_medium, 80),
      utm_campaign: limpar_(d.utm_campaign, 120)
    };

    // Já existe um lead em aberto com esse WhatsApp? Atualiza em vez de duplicar.
    var existente = null;
    t.linhas.forEach(function (r) {
      if (soDigitos_(r.obj.whatsapp) === soDigitos_(zap) && ETAPAS_FINAIS.indexOf(r.obj.etapa) < 0) existente = r;
    });

    if (existente) {
      var o = existente.obj;
      Object.keys(campos).forEach(function (k) { if (campos[k]) o[k] = campos[k]; });
      o.atualizado_em = agora;
      t.gravar(existente.linha, o);
      registrar_(o.id, 'Site', 'Novo pedido', 'Pediu consultoria de novo pela landing page. ' + resumoSite_(campos));
      return { ok: true };
    }

    var lead = vazio_('Leads');
    Object.keys(campos).forEach(function (k) { lead[k] = campos[k]; });
    lead.id = novoId_();
    lead.criado_em = agora;
    lead.atualizado_em = agora;
    lead.etapa = 'Novo';
    lead.canal = 'Landing page';
    t.inserir(lead);
    registrar_(lead.id, 'Site', 'Entrada', 'Lead criado pelo formulário da landing page. ' + resumoSite_(campos));
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function resumoSite_(c) {
  return [c.momento, c.volume && ('Volume: ' + c.volume), c.necessidade].filter(Boolean).join(' | ');
}

/* ==================== Login e sessão ==================== */

function login_(b) {
  var email = String(b.email || '').trim().toLowerCase();
  var senha = String(b.senha || '');
  if (!email || !senha) throw erro_('Informe e-mail e senha.');

  var cache = CacheService.getScriptCache();
  var chave = 'tent_' + email;
  var tentativas = Number(cache.get(chave) || 0);
  if (tentativas >= 5) throw erro_('Muitas tentativas. Aguarde 10 minutos e tente de novo.');

  var u = acharUsuario_(email);
  if (!u || !ativo_(u.obj) || hash_(senha, u.obj.salt) !== u.obj.senha_hash) {
    cache.put(chave, String(tentativas + 1), 600);
    throw erro_('E-mail ou senha incorretos.');
  }
  cache.remove(chave);
  return { ok: true, token: emitirToken_(email), usuario: publicoUsuario_(u.obj) };
}

function autenticar_(token) {
  var partes = String(token || '').split('.');
  if (partes.length !== 2 || assinar_(partes[0]) !== partes[1]) throw erroSessao_();
  var dados;
  try { dados = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[0])).getDataAsString()); }
  catch (err) { throw erroSessao_(); }
  if (!dados.x || dados.x < Date.now()) throw erroSessao_();
  var u = acharUsuario_(dados.e);
  if (!u || !ativo_(u.obj)) throw erroSessao_();
  // Senha trocada depois do login derruba sessões antigas
  if (dados.v !== versaoSenha_(u.obj)) throw erroSessao_();
  return u.obj;
}

function emitirToken_(email) {
  var u = acharUsuario_(email).obj;
  var payload = JSON.stringify({ e: email, x: Date.now() + SESSAO_DIAS * 864e5, v: versaoSenha_(u) });
  var p = Utilities.base64EncodeWebSafe(payload);
  return p + '.' + assinar_(p);
}

function versaoSenha_(u) { return String(u.senha_hash || '').slice(0, 8); }

function assinar_(texto) {
  var sig = Utilities.computeHmacSha256Signature(texto, segredo_());
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '');
}

function segredo_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('SEGREDO');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('SEGREDO', s);
  }
  return s;
}

function erroSessao_() {
  var e = erro_('Sua sessão expirou. Entre de novo.');
  e.codigo = 'SESSAO';
  return e;
}

/* ==================== Leitura ==================== */

function iniciar_(user) {
  return {
    ok: true,
    usuario: publicoUsuario_(user),
    equipe: tabela_('Usuarios').linhas.map(function (r) { return publicoUsuario_(r.obj); }),
    leads: listarLeads_(),
    etapas: ETAPAS,
    canais: CANAIS,
    tipos_nota: TIPOS_NOTA,
    planilha: SpreadsheetApp.getActive().getUrl(),
    agora: new Date().toISOString(),
    versao: VERSAO
  };
}

function listarLeads_() {
  return tabela_('Leads').linhas
    .filter(function (r) { return r.obj.id; })
    .map(function (r) { return saidaLead_(r.obj); });
}

function historico_(leadId) {
  if (!leadId) throw erro_('Lead não informado.');
  return tabela_('Historico').linhas
    .filter(function (r) { return r.obj.lead_id === leadId; })
    .map(function (r) {
      var o = r.obj;
      return { id: o.id, data: iso_(o.data), usuario: o.usuario, tipo: o.tipo, texto: o.texto };
    })
    .sort(function (a, b) { return a.data < b.data ? 1 : -1; });
}

/* ==================== Escrita ==================== */

function salvarLead_(user, entrada) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Leads');
    var agora = new Date();
    var r = entrada.id ? t.acharPor('id', entrada.id) : null;
    if (entrada.id && !r) throw erro_('Esse lead não existe mais. Atualize a página.');

    var o = r ? r.obj : vazio_('Leads');
    var antes = r ? copia_(o) : null;
    EDITAVEIS.forEach(function (k) {
      if (!(k in entrada)) return;
      o[k] = normalizarCampo_(k, entrada[k]);
    });
    if (!o.nome) throw erro_('O nome é obrigatório.');
    if (o.canal && CANAIS.indexOf(o.canal) < 0) o.canal = 'Outro';
    o.atualizado_em = agora;

    if (r) {
      t.gravar(r.linha, o);
      var mudou = EDITAVEIS.filter(function (k) { return String(valorTexto_(antes[k])) !== String(valorTexto_(o[k])); });
      if (mudou.indexOf('responsavel') >= 0) {
        registrar_(o.id, user.nome, 'Responsável', 'Responsável: ' + (nomeDe_(o.responsavel) || 'ninguém'));
      }
      if (mudou.indexOf('proxima_data') >= 0 || mudou.indexOf('proxima_acao') >= 0) {
        if (o.proxima_acao || o.proxima_data) {
          registrar_(o.id, user.nome, 'Agenda', 'Próximo passo: ' + (o.proxima_acao || 'retornar') +
            (o.proxima_data ? ' em ' + dataBr_(o.proxima_data) : ''));
        }
      }
    } else {
      o.id = novoId_();
      o.criado_em = agora;
      o.etapa = ETAPAS.indexOf(entrada.etapa) >= 0 ? entrada.etapa : 'Novo';
      if (!o.canal) o.canal = 'Outro';
      if (!o.responsavel) o.responsavel = user.email;
      t.inserir(o);
      registrar_(o.id, user.nome, 'Entrada', 'Lead cadastrado por ' + user.nome + ' (canal: ' + o.canal + ').');
    }
    return { ok: true, lead: saidaLead_(o) };
  } finally {
    lock.releaseLock();
  }
}

function moverLead_(user, id, etapa, motivo) {
  if (ETAPAS.indexOf(etapa) < 0) throw erro_('Etapa inválida.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Leads');
    var r = t.acharPor('id', id);
    if (!r) throw erro_('Esse lead não existe mais. Atualize a página.');
    var o = r.obj;
    var de = o.etapa;
    if (de === etapa) return { ok: true, lead: saidaLead_(o) };
    o.etapa = etapa;
    o.atualizado_em = new Date();
    if (etapa === 'Perdido') o.motivo_perda = limpar_(motivo, 200) || 'Não informado';
    if (ETAPAS_FINAIS.indexOf(etapa) >= 0) {
      o.fechado_em = new Date();
      o.proxima_acao = '';
      o.proxima_data = '';
    } else {
      o.fechado_em = '';
      o.motivo_perda = '';
    }
    if (!o.responsavel) o.responsavel = user.email;
    t.gravar(r.linha, o);
    registrar_(o.id, user.nome, 'Etapa', de + ' → ' + etapa + (etapa === 'Perdido' ? ' (motivo: ' + o.motivo_perda + ')' : ''));
    return { ok: true, lead: saidaLead_(o) };
  } finally {
    lock.releaseLock();
  }
}

function adicionarNota_(user, leadId, tipo, texto) {
  texto = limpar_(texto, 2000);
  if (!texto) throw erro_('Escreva a anotação.');
  if (TIPOS_NOTA.indexOf(tipo) < 0) tipo = 'Nota';
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Leads');
    var r = t.acharPor('id', leadId);
    if (!r) throw erro_('Esse lead não existe mais. Atualize a página.');
    r.obj.atualizado_em = new Date();
    t.gravar(r.linha, r.obj);
    var item = registrar_(leadId, user.nome, tipo, texto);
    return { ok: true, item: item, lead: saidaLead_(r.obj) };
  } finally {
    lock.releaseLock();
  }
}

function excluirLead_(user, id) {
  exigirAdmin_(user);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Leads');
    var r = t.acharPor('id', id);
    if (!r) return { ok: true };
    t.aba.deleteRow(r.linha);
    // Histórico apagado de baixo para cima, para as linhas não mudarem de lugar
    var h = tabela_('Historico');
    h.linhas.filter(function (x) { return x.obj.lead_id === id; })
      .map(function (x) { return x.linha; })
      .sort(function (a, b) { return b - a; })
      .forEach(function (linha) { h.aba.deleteRow(linha); });
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ==================== Equipe ==================== */

function salvarUsuario_(user, u) {
  exigirAdmin_(user);
  var email = String(u.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw erro_('E-mail inválido.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Usuarios');
    var r = t.acharPor('email', email);
    var o = r ? r.obj : vazio_('Usuarios');
    o.email = email;
    o.nome = limpar_(u.nome, 80) || o.nome || email.split('@')[0];
    o.perfil = u.perfil === 'Administrador' ? 'Administrador' : 'Vendedor';
    o.ativo = u.ativo === false ? 'Não' : 'Sim';

    // Não deixa o CRM ficar sem nenhum administrador ativo
    if (r && (o.perfil !== 'Administrador' || o.ativo !== 'Sim')) {
      var outros = t.linhas.filter(function (x) {
        return x.obj.email !== email && x.obj.perfil === 'Administrador' && ativo_(x.obj);
      });
      if (!outros.length) throw erro_('O CRM precisa de pelo menos um administrador ativo.');
    }

    var senhaTemp = '';
    if (!r || u.nova_senha) {
      senhaTemp = senhaAleatoria_();
      o.salt = Utilities.getUuid();
      o.senha_hash = hash_(senhaTemp, o.salt);
    }
    if (r) {
      t.gravar(r.linha, o);
    } else {
      o.criado_em = new Date();
      t.inserir(o);
    }
    return { ok: true, usuario: publicoUsuario_(o), senha_temporaria: senhaTemp };
  } finally {
    lock.releaseLock();
  }
}

function trocarSenha_(user, atual, nova) {
  nova = String(nova || '');
  if (hash_(String(atual || ''), user.salt) !== user.senha_hash) throw erro_('A senha atual está incorreta.');
  if (nova.length < 8) throw erro_('A nova senha precisa ter pelo menos 8 caracteres.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Usuarios');
    var r = t.acharPor('email', user.email);
    r.obj.salt = Utilities.getUuid();
    r.obj.senha_hash = hash_(nova, r.obj.salt);
    t.gravar(r.linha, r.obj);
    return { ok: true, token: emitirToken_(user.email) };
  } finally {
    lock.releaseLock();
  }
}

function exigirAdmin_(user) {
  if (user.perfil !== 'Administrador') throw erro_('Só administradores podem fazer isso.');
}

function publicoUsuario_(u) {
  return { email: u.email, nome: u.nome, perfil: u.perfil, ativo: ativo_(u) };
}

function ativo_(u) { return String(u.ativo).toLowerCase() !== 'não' && String(u.ativo).toLowerCase() !== 'nao' && u.ativo !== false; }

function acharUsuario_(email) {
  return tabela_('Usuarios').acharPor('email', String(email || '').trim().toLowerCase());
}

function nomeDe_(email) {
  var u = email && acharUsuario_(email);
  return u ? u.obj.nome : email;
}

function hash_(senha, salt) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + senha, Utilities.Charset.UTF_8);
  for (var i = 1; i < HASH_VOLTAS; i++) {
    bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes.concat(Utilities.newBlob(salt).getBytes()));
  }
  return Utilities.base64Encode(bytes);
}

function senhaAleatoria_() {
  var letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now());
  var s = '';
  for (var i = 0; i < 10; i++) s += letras.charAt((bytes[i] + 128) % letras.length);
  return s;
}

/* ==================== Planilha como tabela ==================== */

function tabela_(nome) {
  var aba = SpreadsheetApp.getActive().getSheetByName(nome);
  if (!aba) throw erro_('A aba "' + nome + '" não existe. Rode a função setup no Apps Script.');
  var valores = aba.getDataRange().getValues();
  var cab = (valores[0] || []).map(function (h) { return String(h).trim(); });
  var linhas = [];
  for (var i = 1; i < valores.length; i++) {
    var obj = {};
    var vazia = true;
    cab.forEach(function (h, c) {
      if (!h) return;
      obj[h] = valores[i][c];
      if (valores[i][c] !== '' && valores[i][c] !== null) vazia = false;
    });
    if (!vazia) linhas.push({ linha: i + 1, obj: obj });
  }
  return {
    aba: aba,
    linhas: linhas,
    acharPor: function (campo, valor) {
      for (var j = 0; j < linhas.length; j++) if (String(linhas[j].obj[campo]) === String(valor)) return linhas[j];
      return null;
    },
    gravar: function (linha, obj) {
      aba.getRange(linha, 1, 1, cab.length).setValues([cab.map(function (h) { return celula_(obj[h]); })]);
    },
    inserir: function (obj) {
      aba.appendRow(cab.map(function (h) { return celula_(obj[h]); }));
    }
  };
}

function registrar_(leadId, usuario, tipo, texto) {
  var item = { id: novoId_(), lead_id: leadId, data: new Date(), usuario: usuario, tipo: tipo, texto: limpar_(texto, 2000) };
  tabela_('Historico').inserir(item);
  return { id: item.id, data: item.data.toISOString(), usuario: usuario, tipo: tipo, texto: item.texto };
}

function vazio_(aba) {
  var o = {};
  COLS[aba].forEach(function (k) { o[k] = ''; });
  return o;
}

/* ==================== Conversões ==================== */

function saidaLead_(o) {
  var s = {};
  COLS.Leads.forEach(function (k) { s[k] = valorTexto_(o[k]); });
  s.criado_em = iso_(o.criado_em);
  s.atualizado_em = iso_(o.atualizado_em);
  s.fechado_em = iso_(o.fechado_em);
  s.proxima_data = dataIso_(o.proxima_data);
  s.valor_estimado = Number(o.valor_estimado) || 0;
  return s;
}

function normalizarCampo_(k, v) {
  if (k === 'whatsapp') return formatarFone_(v);
  if (k === 'email' || k === 'responsavel') return String(v || '').trim().toLowerCase().slice(0, 160);
  if (k === 'valor_estimado') {
    var n = Number(String(v).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : '';
  }
  if (k === 'proxima_data') {
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12) : '';
  }
  return limpar_(v, k === 'observacoes' ? 4000 : 200);
}

/* Texto limpo e seguro para a planilha: sem fórmulas injetadas (=, +, -, @) */
function limpar_(v, max) {
  var s = String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (max) s = s.slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function celula_(v) {
  if (v instanceof Date) return v;
  if (typeof v === 'number') return v;
  return v === null || v === undefined ? '' : String(v);
}

function valorTexto_(v) {
  if (v instanceof Date) return v.toISOString();
  var s = v === null || v === undefined ? '' : String(v);
  return s.charAt(0) === "'" ? s.slice(1) : s;
}

function iso_(v) {
  if (v instanceof Date) return v.toISOString();
  if (!v) return '';
  var d = new Date(v);
  return isNaN(d) ? '' : d.toISOString();
}

function dataIso_(v) {
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[0];
  var br = String(v).match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return br ? br[3] + '-' + br[2] + '-' + br[1] : '';
}

function dataBr_(v) {
  var s = dataIso_(v);
  return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
}

function soDigitos_(v) { return String(v || '').replace(/\D/g, ''); }

function formatarFone_(v) {
  var d = soDigitos_(v);
  if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
  if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
  return limpar_(v, 30);
}

function copia_(o) { var c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; }); return c; }

function novoId_() { return 'L' + Utilities.getUuid().replace(/-/g, '').slice(0, 12); }

function erro_(msg) { var e = new Error(msg); e.publico = true; return e; }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ==================== Instalação (rodar uma vez no editor) ==================== */

/**
 * Cria as abas com cabeçalhos e o primeiro administrador (você, o dono da planilha).
 * A senha temporária aparece no "Registro de execução". Troque-a no primeiro acesso.
 * Pode rodar de novo sem perder dados: só cria o que estiver faltando.
 */
function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(COLS).forEach(function (nome) {
    var aba = ss.getSheetByName(nome) || ss.insertSheet(nome);
    var cab = COLS[nome];
    var atual = aba.getLastColumn() ? aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0] : [];
    if (!String(atual[0] || '')) {
      aba.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
      aba.setFrozenRows(1);
    } else {
      // Acrescenta colunas novas no fim, se a versão do CRM tiver ganhado campos
      var faltando = cab.filter(function (h) { return atual.indexOf(h) < 0; });
      if (faltando.length) aba.getRange(1, atual.length + 1, 1, faltando.length).setValues([faltando]).setFontWeight('bold');
    }
  });
  // WhatsApp e ids como texto, para a planilha não transformar em número
  var leads = ss.getSheetByName('Leads');
  [1, COLS.Leads.indexOf('whatsapp') + 1].forEach(function (c) { leads.getRange(2, c, leads.getMaxRows() - 1, 1).setNumberFormat('@'); });
  segredo_();

  var t = tabela_('Usuarios');
  var temAdmin = t.linhas.some(function (r) { return r.obj.perfil === 'Administrador' && ativo_(r.obj); });
  if (!temAdmin) {
    var email = (Session.getEffectiveUser().getEmail() || '').toLowerCase();
    if (!email) throw new Error('Não consegui ler seu e-mail. Use criarAdmin("seu@email.com").');
    criarAdmin(email);
  } else {
    console.log('Tudo pronto. Já existe administrador ativo.');
  }
}

/** Cria (ou reativa) um administrador e mostra uma senha temporária no registro. */
function criarAdmin(email) {
  email = String(email || '').trim().toLowerCase();
  var t = tabela_('Usuarios');
  var r = t.acharPor('email', email);
  var o = r ? r.obj : vazio_('Usuarios');
  var senha = senhaAleatoria_();
  o.email = email;
  var base = email.split('@')[0];
  o.nome = o.nome || base.charAt(0).toUpperCase() + base.slice(1);
  o.perfil = 'Administrador';
  o.ativo = 'Sim';
  o.salt = Utilities.getUuid();
  o.senha_hash = hash_(senha, o.salt);
  if (r) t.gravar(r.linha, o); else { o.criado_em = new Date(); t.inserir(o); }
  console.log('Administrador: ' + email + ' | Senha temporária: ' + senha + ' (troque no primeiro acesso)');
}

/** Esqueceu a senha de administrador? Rode esta função no editor: gera uma senha nova para a sua conta Google. */
function redefinirMinhaSenha() {
  criarAdmin(Session.getEffectiveUser().getEmail());
}
