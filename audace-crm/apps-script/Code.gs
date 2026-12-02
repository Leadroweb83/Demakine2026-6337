/**
 * Audace CRM | API da planilha (Google Apps Script)
 *
 * A planilha do Google é o banco de dados. Este script publica uma URL (App da Web)
 * que o painel do CRM (crm.audacegalvanica.com.br) e o formulário da landing page usam,
 * e roda as automações (e-mails, alertas, relatório mensal).
 *
 * Abas criadas pelo setup():
 *   Leads      um lead por linha
 *   Historico  linha do tempo de cada lead (notas, ligações, etapas)
 *   Pedidos    pedidos de banho dos clientes
 *   Anexos     arquivos guardados no Google Drive
 *   Modelos    mensagens prontas de WhatsApp
 *   Usuarios   equipe com acesso (senha guardada só como hash)
 *   Config     ajustes do CRM (editáveis pela tela Configurações)
 *
 * Instalação: veja o README.md da pasta audace-crm.
 */

var VERSAO = '2.0.0';
var TZ = 'America/Sao_Paulo';

var ETAPAS = ['Novo', 'Em contato', 'Orçamento enviado', 'Negociação', 'Fechado', 'Perdido'];
var ETAPAS_FINAIS = ['Fechado', 'Perdido'];
var CANAIS = ['Landing page', 'WhatsApp', 'Anúncio Meta', 'Instagram', 'Indicação', 'Telefone', 'Google', 'Feira / evento', 'Importação', 'Outro'];
var TIPOS_NOTA = ['Nota', 'Ligação', 'WhatsApp', 'E-mail', 'Reunião', 'Visita'];
var TIPOS_CONTATO = ['Ligação', 'WhatsApp', 'E-mail', 'Reunião', 'Visita'];
var BANHOS = ['Ouro', 'Ouro rosé', 'Prata', 'Ródio branco', 'Ródio negro', 'Níquel', 'Verniz', 'Outro'];
var GATILHOS = ['primeiro_contato', 'orcamento', 'cobrar_orcamento', 'amostra', 'acompanhamento', 'pos_venda', 'reativacao', 'avaliacao', 'geral'];

var COLS = {
  Leads: ['id', 'criado_em', 'atualizado_em', 'nome', 'whatsapp', 'email', 'empresa', 'cidade',
    'momento', 'volume', 'necessidade', 'canal', 'origem', 'utm_source', 'utm_medium', 'utm_campaign',
    'etapa', 'responsavel', 'valor_estimado', 'proxima_acao', 'proxima_data', 'motivo_perda',
    'fechado_em', 'observacoes', 'etiquetas', 'primeiro_contato_em', 'alerta_enviado', 'avaliacao_pedida_em'],
  Historico: ['id', 'lead_id', 'data', 'usuario', 'tipo', 'texto'],
  Pedidos: ['id', 'lead_id', 'data', 'banho', 'camada', 'quilos', 'valor', 'observacao', 'usuario', 'criado_em'],
  Anexos: ['id', 'lead_id', 'nome', 'tipo', 'tamanho', 'arquivo_id', 'data', 'usuario'],
  Modelos: ['id', 'nome', 'gatilho', 'texto', 'ordem'],
  Usuarios: ['email', 'nome', 'perfil', 'ativo', 'senha_hash', 'salt', 'criado_em', 'recebe_leads', 'resumo_diario'],
  Config: ['chave', 'valor', 'descricao']
};

var CONFIG_PADRAO = {
  distribuicao: ['manual', 'Como os leads do site ganham responsável: manual ou rodizio'],
  aviso_email: ['Sim', 'Enviar e-mail na hora em que chega lead pelo site'],
  alerta_horas: ['2', 'Horas sem contato até avisar que um lead novo foi esquecido'],
  resumo_diario: ['Sim', 'Enviar o resumo do dia às 8h para quem marcou essa opção'],
  relatorio_mensal: ['Sim', 'Enviar o relatório do mês em PDF no dia 1'],
  recompra_dias: ['30', 'Intervalo padrão de recompra (dias) para clientes com um só pedido'],
  link_avaliacao: ['', 'Link do Google para o cliente deixar avaliação'],
  url_crm: ['https://crm.audacegalvanica.com.br', 'Endereço do CRM usado nos e-mails'],
  wa_api_ativo: ['Não', 'Enviar boas-vindas automáticas pela API oficial do WhatsApp'],
  wa_modelo_boas_vindas: ['', 'Nome do modelo aprovado na Meta para as boas-vindas'],
  wa_idioma: ['pt_BR', 'Idioma do modelo aprovado na Meta']
};

var MODELOS_PADRAO = [
  ['Primeiro contato (site)', 'primeiro_contato', 'Olá, {nome}! Tudo bem? Aqui é {vendedor}, da Audace Galvânica. Recebemos seu pedido de consultoria sobre banhos para semijoias{para_empresa}. Podemos conversar agora?'],
  ['Primeiro contato (geral)', 'geral', 'Olá, {nome}! Tudo bem? Aqui é {vendedor}, da Audace Galvânica, especialista em banhos para semijoias. Como posso te ajudar?'],
  ['Envio de orçamento', 'orcamento', '{nome}, segue o orçamento que combinamos{para_empresa}. Qualquer dúvida sobre camada, prazo ou acabamento, é só me chamar por aqui.'],
  ['Cobrar retorno do orçamento', 'cobrar_orcamento', 'Oi, {nome}! Conseguiu ver o orçamento que te enviei? Se quiser, ajusto quantidades ou camada para caber melhor no seu momento.'],
  ['Lembrete de amostra', 'amostra', 'Oi, {nome}! Como ficaram as peças de amostra? Quero saber o que você achou do acabamento e da cor.'],
  ['Acompanhamento', 'acompanhamento', 'Oi, {nome}, tudo bem? Passando para saber se ficou alguma dúvida sobre os banhos. Posso te ajudar em algo?'],
  ['Pós-venda', 'pos_venda', 'Oi, {nome}! As peças chegaram bem? Conta pra mim o que você achou do banho. Seu retorno é muito importante para nós.'],
  ['Reativação (recompra)', 'reativacao', 'Oi, {nome}, tudo bem? Já faz {dias_ultimo_pedido} dias do seu último banho com a gente. Tem coleção nova para banhar? Posso reservar sua produção desta semana.'],
  ['Pedido de avaliação no Google', 'avaliacao', '{nome}, que bom que você gostou do resultado! Pode deixar uma avaliação rapidinha no Google? Ajuda muito a Audace: {link_avaliacao}']
];

/* Campos que a equipe pode editar pelo painel */
var EDITAVEIS = ['nome', 'whatsapp', 'email', 'empresa', 'cidade', 'momento', 'volume', 'necessidade',
  'canal', 'responsavel', 'valor_estimado', 'proxima_acao', 'proxima_data', 'observacoes', 'etiquetas'];

var SESSAO_DIAS = 30;
var HASH_VOLTAS = 500;
var ANEXO_MAX_MB = 10;

/* ==================== Entrada HTTP ==================== */

function doGet(e) {
  var q = (e && e.parameter) || {};
  // Verificação do webhook do WhatsApp (Meta chama com hub.mode=subscribe)
  if (q['hub.mode'] === 'subscribe') {
    var tk = PropertiesService.getScriptProperties().getProperty('WA_VERIFY_TOKEN');
    var ok = tk && String(q['hub.verify_token'] || '') === tk;
    return ContentService.createTextOutput(ok ? String(q['hub.challenge'] || '') : 'token invalido');
  }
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
  if (acao === 'whatsapp_webhook') return whatsappWebhook_(b);

  var user = autenticar_(b.token);
  switch (acao) {
    case 'iniciar':            return iniciar_(user);
    case 'leads':              return { ok: true, leads: listarLeads_(), pedidos: listarPedidos_(), agora: new Date().toISOString() };
    case 'historico':          return { ok: true, itens: historico_(b.lead_id) };
    case 'salvar_lead':        return salvarLead_(user, b.lead || {});
    case 'mover_lead':         return moverLead_(user, b.id, b.etapa, b.motivo);
    case 'nota':               return adicionarNota_(user, b.lead_id, b.tipo, b.texto);
    case 'excluir_lead':       return excluirLead_(user, b.id);
    case 'pedir_avaliacao':    return pedirAvaliacao_(user, b.id);
    case 'salvar_pedido':      return salvarPedido_(user, b.pedido || {});
    case 'excluir_pedido':     return excluirPedido_(user, b.id);
    case 'anexos':             return { ok: true, itens: listarAnexos_(b.lead_id) };
    case 'anexar':             return anexar_(user, b);
    case 'baixar_anexo':       return baixarAnexo_(b.id);
    case 'excluir_anexo':      return excluirAnexo_(user, b.id);
    case 'salvar_modelo':      return salvarModelo_(user, b.modelo || {});
    case 'excluir_modelo':     return excluirModelo_(user, b.id);
    case 'salvar_config':      return salvarConfig_(user, b.config || {});
    case 'importar':           return importar_(user, b);
    case 'status_automacoes':  exigirAdmin_(user); return statusAutomacoes_();
    case 'instalar_automacoes': exigirAdmin_(user); instalarAutomacoes(); return statusAutomacoes_();
    case 'enviar_relatorio':   return enviarRelatorioAgora_(user, b.mes);
    case 'testar_email':       return testarEmail_(user);
    case 'salvar_usuario':     return salvarUsuario_(user, b.usuario || {});
    case 'salvar_preferencias': return salvarPreferencias_(user, b.preferencias || {});
    case 'trocar_senha':       return trocarSenha_(user, b.atual, b.nova);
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

  var novoLead = null, existente = null;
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
    var cfg = config_();
    if (cfg.distribuicao === 'rodizio') lead.responsavel = proximoDoRodizio_() || '';
    t.inserir(lead);
    registrar_(lead.id, 'Site', 'Entrada', 'Lead criado pelo formulário da landing page. ' + resumoSite_(campos) +
      (lead.responsavel ? ' Responsável pelo rodízio: ' + nomeDe_(lead.responsavel) + '.' : ''));
    novoLead = lead;
  } finally {
    lock.releaseLock();
  }

  // Avisos fora da trava, para não segurar outras gravações
  try { avisarNovoLead_(novoLead); } catch (err) { console.error('aviso e-mail: ' + err); }
  try { whatsappBoasVindas_(novoLead); } catch (err) { console.error('whatsapp api: ' + err); }
  return { ok: true };
}

function resumoSite_(c) {
  return [c.momento, c.volume && ('Volume: ' + c.volume), c.necessidade].filter(Boolean).join(' | ');
}

/* Rodízio entre quem está marcado para receber leads */
function proximoDoRodizio_() {
  var lista = tabela_('Usuarios').linhas.map(function (r) { return r.obj; })
    .filter(function (u) { return ativo_(u) && sim_(u.recebe_leads); })
    .map(function (u) { return u.email; }).sort();
  if (!lista.length) return '';
  var props = PropertiesService.getScriptProperties();
  var i = (Number(props.getProperty('RODIZIO_IDX')) || 0) % lista.length;
  props.setProperty('RODIZIO_IDX', String(i + 1));
  return lista[i];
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
  var cfg = config_();
  return {
    ok: true,
    usuario: publicoUsuario_(user),
    equipe: tabela_('Usuarios').linhas.map(function (r) { return publicoUsuario_(r.obj); }),
    leads: listarLeads_(),
    pedidos: listarPedidos_(),
    modelos: listarModelos_(),
    config: cfg,
    whatsapp_api: credenciaisWhatsapp_() ? true : false,
    etapas: ETAPAS,
    canais: CANAIS,
    tipos_nota: TIPOS_NOTA,
    banhos: BANHOS,
    gatilhos: GATILHOS,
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

function listarPedidos_() {
  return tabela_('Pedidos').linhas
    .filter(function (r) { return r.obj.id; })
    .map(function (r) { return saidaPedido_(r.obj); });
}

function listarModelos_() {
  return tabela_('Modelos').linhas
    .filter(function (r) { return r.obj.id; })
    .map(function (r) { var o = r.obj; return { id: o.id, nome: valorTexto_(o.nome), gatilho: o.gatilho, texto: valorTexto_(o.texto), ordem: Number(o.ordem) || 0 }; })
    .sort(function (a, b) { return a.ordem - b.ordem; });
}

function historico_(leadId) {
  if (!leadId) throw erro_('Lead não informado.');
  return tabela_('Historico').linhas
    .filter(function (r) { return r.obj.lead_id === leadId; })
    .map(function (r) {
      var o = r.obj;
      return { id: o.id, data: iso_(o.data), usuario: o.usuario, tipo: o.tipo, texto: valorTexto_(o.texto) };
    })
    .sort(function (a, b) { return a.data < b.data ? 1 : -1; });
}

/* ==================== Escrita de leads ==================== */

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
      if (mudou.indexOf('etiquetas') >= 0) {
        registrar_(o.id, user.nome, 'Etiquetas', o.etiquetas ? 'Etiquetas: ' + o.etiquetas : 'Etiquetas removidas');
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
    aplicarEtapa_(o, etapa, motivo);
    if (!o.responsavel) o.responsavel = user.email;
    t.gravar(r.linha, o);
    registrar_(o.id, user.nome, 'Etapa', de + ' → ' + etapa + (etapa === 'Perdido' ? ' (motivo: ' + o.motivo_perda + ')' : ''));
    return { ok: true, lead: saidaLead_(o) };
  } finally {
    lock.releaseLock();
  }
}

function aplicarEtapa_(o, etapa, motivo) {
  var de = o.etapa;
  o.etapa = etapa;
  o.atualizado_em = new Date();
  if (de === 'Novo' && !o.primeiro_contato_em) o.primeiro_contato_em = new Date();
  if (etapa === 'Perdido') o.motivo_perda = limpar_(motivo, 200) || 'Não informado';
  if (ETAPAS_FINAIS.indexOf(etapa) >= 0) {
    o.fechado_em = new Date();
    o.proxima_acao = '';
    o.proxima_data = '';
  } else {
    o.fechado_em = '';
    o.motivo_perda = '';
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
    if (TIPOS_CONTATO.indexOf(tipo) >= 0 && !r.obj.primeiro_contato_em) r.obj.primeiro_contato_em = new Date();
    t.gravar(r.linha, r.obj);
    var item = registrar_(leadId, user.nome, tipo, texto);
    return { ok: true, item: item, lead: saidaLead_(r.obj) };
  } finally {
    lock.releaseLock();
  }
}

function pedirAvaliacao_(user, id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Leads');
    var r = t.acharPor('id', id);
    if (!r) throw erro_('Esse lead não existe mais. Atualize a página.');
    r.obj.avaliacao_pedida_em = new Date();
    r.obj.atualizado_em = new Date();
    t.gravar(r.linha, r.obj);
    var item = registrar_(id, user.nome, 'WhatsApp', 'Pediu avaliação no Google.');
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
    ['Historico', 'Pedidos', 'Anexos'].forEach(function (nome) {
      var h = tabela_(nome);
      h.linhas.filter(function (x) { return x.obj.lead_id === id; })
        .map(function (x) { return x; })
        .sort(function (a, b) { return b.linha - a.linha; })   // de baixo para cima
        .forEach(function (x) {
          if (nome === 'Anexos') { try { DriveApp.getFileById(x.obj.arquivo_id).setTrashed(true); } catch (err) { /* já removido */ } }
          h.aba.deleteRow(x.linha);
        });
    });
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ==================== Pedidos ==================== */

function salvarPedido_(user, p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var leads = tabela_('Leads');
    var rl = leads.acharPor('id', p.lead_id);
    if (!rl) throw erro_('Esse lead não existe mais. Atualize a página.');
    var t = tabela_('Pedidos');
    var r = p.id ? t.acharPor('id', p.id) : null;
    if (p.id && !r) throw erro_('Esse pedido não existe mais.');
    var o = r ? r.obj : vazio_('Pedidos');
    o.lead_id = p.lead_id;
    o.data = normalizarCampo_('proxima_data', p.data) || new Date();
    o.banho = BANHOS.indexOf(p.banho) >= 0 ? p.banho : 'Outro';
    o.camada = limpar_(p.camada, 40);
    o.quilos = numero_(p.quilos);
    o.valor = numero_(p.valor);
    o.observacao = limpar_(p.observacao, 400);
    var lead = rl.obj;
    var texto = 'Pedido: ' + (o.quilos ? String(o.quilos).replace('.', ',') + ' kg de ' : '') + o.banho.toLowerCase() +
      (o.camada ? ' (' + o.camada + ')' : '') + (o.valor ? ', R$ ' + String(o.valor).replace('.', ',') : '') + ' em ' + dataBr_(o.data) + '.';
    if (r) {
      t.gravar(r.linha, o);
      registrar_(lead.id, user.nome, 'Pedido', 'Pedido alterado. ' + texto);
    } else {
      o.id = novoId_();
      o.usuario = user.nome;
      o.criado_em = new Date();
      t.inserir(o);
      registrar_(lead.id, user.nome, 'Pedido', texto);
      // Quem compra vira cliente: o lead vai para "Fechado"
      if (lead.etapa !== 'Fechado') {
        var de = lead.etapa;
        aplicarEtapa_(lead, 'Fechado');
        if (!lead.responsavel) lead.responsavel = user.email;
        registrar_(lead.id, user.nome, 'Etapa', de + ' → Fechado (pedido registrado)');
      }
    }
    lead.atualizado_em = new Date();
    leads.gravar(rl.linha, lead);
    return { ok: true, pedido: saidaPedido_(o), lead: saidaLead_(lead) };
  } finally {
    lock.releaseLock();
  }
}

function excluirPedido_(user, id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Pedidos');
    var r = t.acharPor('id', id);
    if (!r) return { ok: true };
    if (user.perfil !== 'Administrador' && r.obj.usuario !== user.nome) throw erro_('Só quem registrou o pedido ou um administrador pode excluir.');
    t.aba.deleteRow(r.linha);
    registrar_(r.obj.lead_id, user.nome, 'Pedido', 'Pedido de ' + dataBr_(r.obj.data) + ' excluído.');
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function saidaPedido_(o) {
  return {
    id: o.id, lead_id: o.lead_id, data: dataIso_(o.data), banho: o.banho, camada: valorTexto_(o.camada),
    quilos: Number(o.quilos) || 0, valor: Number(o.valor) || 0, observacao: valorTexto_(o.observacao), usuario: o.usuario
  };
}

/* ==================== Anexos (Google Drive) ==================== */

function pastaAnexos_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('PASTA_ANEXOS');
  if (id) { try { return DriveApp.getFolderById(id); } catch (err) { /* pasta apagada: cria outra */ } }
  var pasta = DriveApp.createFolder('Audace CRM - Arquivos dos leads');
  props.setProperty('PASTA_ANEXOS', pasta.getId());
  return pasta;
}

function listarAnexos_(leadId) {
  return tabela_('Anexos').linhas
    .filter(function (r) { return r.obj.lead_id === leadId; })
    .map(function (r) { var o = r.obj; return { id: o.id, nome: valorTexto_(o.nome), tipo: o.tipo, tamanho: Number(o.tamanho) || 0, data: iso_(o.data), usuario: o.usuario }; })
    .sort(function (a, b) { return a.data < b.data ? 1 : -1; });
}

function anexar_(user, b) {
  var leads = tabela_('Leads');
  var rl = leads.acharPor('id', b.lead_id);
  if (!rl) throw erro_('Esse lead não existe mais. Atualize a página.');
  var dados = String(b.dados || '');
  var tamanho = Math.floor(dados.length * 3 / 4);
  if (!dados) throw erro_('Arquivo vazio.');
  if (tamanho > ANEXO_MAX_MB * 1048576) throw erro_('Arquivo maior que ' + ANEXO_MAX_MB + ' MB.');
  var nome = limpar_(b.nome, 120).replace(/^'/, '') || 'arquivo';
  var tipo = /^[\w.+-]+\/[\w.+-]+$/.test(String(b.tipo || '')) ? b.tipo : 'application/octet-stream';
  var arquivo = pastaAnexos_().createFile(Utilities.newBlob(Utilities.base64Decode(dados), tipo, valorTexto_(rl.obj.nome) + ' - ' + nome));
  var o = { id: novoId_(), lead_id: b.lead_id, nome: nome, tipo: tipo, tamanho: tamanho, arquivo_id: arquivo.getId(), data: new Date(), usuario: user.nome };
  acrescentar_('Anexos', o);
  registrar_(b.lead_id, user.nome, 'Arquivo', 'Arquivo anexado: ' + nome);
  return { ok: true, anexo: { id: o.id, nome: nome, tipo: tipo, tamanho: tamanho, data: o.data.toISOString(), usuario: user.nome } };
}

function baixarAnexo_(id) {
  var r = tabela_('Anexos').acharPor('id', id);
  if (!r) throw erro_('Arquivo não encontrado.');
  var blob = DriveApp.getFileById(r.obj.arquivo_id).getBlob();
  return { ok: true, nome: valorTexto_(r.obj.nome), tipo: r.obj.tipo, dados: Utilities.base64Encode(blob.getBytes()) };
}

function excluirAnexo_(user, id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Anexos');
    var r = t.acharPor('id', id);
    if (!r) return { ok: true };
    if (user.perfil !== 'Administrador' && r.obj.usuario !== user.nome) throw erro_('Só quem enviou o arquivo ou um administrador pode excluir.');
    try { DriveApp.getFileById(r.obj.arquivo_id).setTrashed(true); } catch (err) { /* já removido do Drive */ }
    t.aba.deleteRow(r.linha);
    registrar_(r.obj.lead_id, user.nome, 'Arquivo', 'Arquivo excluído: ' + valorTexto_(r.obj.nome));
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ==================== Modelos de mensagem ==================== */

function salvarModelo_(user, m) {
  exigirAdmin_(user);
  var nome = limpar_(m.nome, 80), texto = limpar_(m.texto, 1500);
  if (!nome || !texto) throw erro_('Preencha o nome e o texto do modelo.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Modelos');
    var r = m.id ? t.acharPor('id', m.id) : null;
    var o = r ? r.obj : vazio_('Modelos');
    o.nome = nome;
    o.texto = texto;
    o.gatilho = GATILHOS.indexOf(m.gatilho) >= 0 ? m.gatilho : 'geral';
    if (r) t.gravar(r.linha, o);
    else { o.id = novoId_(); o.ordem = t.linhas.length + 1; t.inserir(o); }
    return { ok: true, modelos: listarModelos_() };
  } finally {
    lock.releaseLock();
  }
}

function excluirModelo_(user, id) {
  exigirAdmin_(user);
  var t = tabela_('Modelos');
  var r = t.acharPor('id', id);
  if (r) t.aba.deleteRow(r.linha);
  return { ok: true, modelos: listarModelos_() };
}

/* ==================== Configurações ==================== */

function config_() {
  var cfg = {};
  Object.keys(CONFIG_PADRAO).forEach(function (k) { cfg[k] = CONFIG_PADRAO[k][0]; });
  var aba = SpreadsheetApp.getActive().getSheetByName('Config');
  if (aba) tabela_('Config').linhas.forEach(function (r) { if (r.obj.chave in cfg) cfg[r.obj.chave] = valorTexto_(r.obj.valor); });
  return cfg;
}

function salvarConfig_(user, novo) {
  exigirAdmin_(user);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Config');
    Object.keys(novo).forEach(function (k) {
      if (!(k in CONFIG_PADRAO)) return;
      var v = limpar_(novo[k], 400);
      if (k === 'distribuicao') v = v === 'rodizio' ? 'rodizio' : 'manual';
      if (k === 'alerta_horas' || k === 'recompra_dias') v = String(Math.max(1, Math.min(365, Math.round(Number(v) || Number(CONFIG_PADRAO[k][0])))));
      if (['aviso_email', 'resumo_diario', 'relatorio_mensal', 'wa_api_ativo'].indexOf(k) >= 0) v = sim_(v) ? 'Sim' : 'Não';
      if ((k === 'link_avaliacao' || k === 'url_crm') && v && !/^https:\/\//.test(v)) throw erro_('Os links precisam começar com https://');
      var r = t.acharPor('chave', k);
      if (r) { r.obj.valor = v; t.gravar(r.linha, r.obj); }
      else t.inserir({ chave: k, valor: v, descricao: CONFIG_PADRAO[k][1] });
    });
    return { ok: true, config: config_() };
  } finally {
    lock.releaseLock();
  }
}

/* ==================== Importação ==================== */

function importar_(user, b) {
  exigirAdmin_(user);
  var lista = Array.isArray(b.leads) ? b.leads.slice(0, 500) : [];
  if (!lista.length) throw erro_('Nenhum contato para importar.');
  var canal = CANAIS.indexOf(b.canal) >= 0 ? b.canal : 'Importação';
  var resp = String(b.responsavel || '').toLowerCase();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var t = tabela_('Leads');
    var vistos = {};
    t.linhas.forEach(function (r) { var d = soDigitos_(r.obj.whatsapp); if (d) vistos[d.slice(-11)] = true; });
    var agora = new Date(), novos = [], hist = [], ignorados = 0, invalidos = 0;
    lista.forEach(function (e) {
      var nome = limpar_(e.nome, 120);
      if (!nome) { invalidos++; return; }
      var zap = formatarFone_(e.whatsapp);
      var dig = soDigitos_(zap).slice(-11);
      if (dig && vistos[dig]) { ignorados++; return; }
      if (dig) vistos[dig] = true;
      var o = vazio_('Leads');
      o.id = novoId_();
      o.criado_em = agora; o.atualizado_em = agora;
      o.nome = nome; o.whatsapp = zap;
      o.email = normalizarCampo_('email', e.email);
      o.empresa = limpar_(e.empresa, 120);
      o.cidade = limpar_(e.cidade, 80);
      o.observacoes = limpar_(e.observacoes, 4000);
      o.etiquetas = normalizarCampo_('etiquetas', e.etiquetas);
      o.valor_estimado = normalizarCampo_('valor_estimado', e.valor_estimado);
      o.etapa = ETAPAS.indexOf(e.etapa) >= 0 ? e.etapa : 'Novo';
      o.canal = CANAIS.indexOf(e.canal) >= 0 ? e.canal : canal;
      o.responsavel = resp;
      novos.push(o);
      hist.push({ id: novoId_(), lead_id: o.id, data: agora, usuario: user.nome, tipo: 'Entrada', texto: 'Contato importado por ' + user.nome + '.' });
    });
    t.inserirVarios(novos);
    if (hist.length) tabela_('Historico').inserirVarios(hist);
    return { ok: true, criados: novos.length, ignorados: ignorados, invalidos: invalidos };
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
    if ('recebe_leads' in u || !r) o.recebe_leads = u.recebe_leads === false ? 'Não' : 'Sim';
    if ('resumo_diario' in u || !r) o.resumo_diario = u.resumo_diario === false ? 'Não' : 'Sim';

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

/* Cada pessoa escolhe se recebe o resumo diário por e-mail */
function salvarPreferencias_(user, p) {
  var t = tabela_('Usuarios');
  var r = t.acharPor('email', user.email);
  if ('resumo_diario' in p) r.obj.resumo_diario = p.resumo_diario ? 'Sim' : 'Não';
  t.gravar(r.linha, r.obj);
  return { ok: true, usuario: publicoUsuario_(r.obj) };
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
  return {
    email: u.email, nome: valorTexto_(u.nome), perfil: u.perfil, ativo: ativo_(u),
    recebe_leads: sim_(u.recebe_leads), resumo_diario: u.resumo_diario === '' || u.resumo_diario === undefined ? true : sim_(u.resumo_diario)
  };
}

function ativo_(u) { var a = String(u.ativo).toLowerCase(); return a !== 'não' && a !== 'nao' && u.ativo !== false; }
function sim_(v) { return v === true || /^(sim|s|true|1|yes)$/i.test(String(v || '').trim()); }

function acharUsuario_(email) {
  return tabela_('Usuarios').acharPor('email', String(email || '').trim().toLowerCase());
}

function nomeDe_(email) {
  var u = email && acharUsuario_(email);
  return u ? valorTexto_(u.obj.nome) : email;
}

function admins_() {
  return tabela_('Usuarios').linhas.map(function (r) { return r.obj; })
    .filter(function (u) { return u.perfil === 'Administrador' && ativo_(u); });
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

/* ==================== E-mails e automações ==================== */

function enviarEmail_(para, assunto, html, anexos) {
  if (!para) return;
  var opcoes = { to: para, subject: assunto, htmlBody: html, name: 'Audace CRM' };
  if (anexos) opcoes.attachments = anexos;
  MailApp.sendEmail(opcoes);
}

function emailHtml_(titulo, corpo) {
  var cfg = config_();
  return '<div style="font-family:Arial,Helvetica,sans-serif;background:#F1F3F6;padding:24px">' +
    '<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #E3E6EB">' +
    '<div style="background:#0A0A0A;padding:18px 24px;color:#C3AA68;font-size:13px;letter-spacing:.12em;text-transform:uppercase">Audace Galvânica · CRM</div>' +
    '<div style="padding:24px;color:#17181A;font-size:15px;line-height:1.5"><h1 style="font-size:20px;margin:0 0 16px">' + esc_(titulo) + '</h1>' + corpo + '</div>' +
    '<div style="padding:14px 24px;background:#F8F9FB;color:#6B6F76;font-size:12px">Enviado pelo Audace CRM · <a href="' + esc_(cfg.url_crm) + '" style="color:#193D89">Abrir o CRM</a></div>' +
    '</div></div>';
}

function linkLead_(id) { return config_().url_crm.replace(/\/$/, '') + '/#lead-' + id; }

function linkZap_(fone, texto) {
  var d = soDigitos_(fone);
  if (!d) return '';
  if (d.length <= 11) d = '55' + d;
  return 'https://wa.me/' + d + (texto ? '?text=' + encodeURIComponent(texto) : '');
}

function botao_(href, texto, cor) {
  return '<a href="' + esc_(href) + '" style="display:inline-block;margin:4px 8px 4px 0;padding:10px 16px;border-radius:8px;background:' + (cor || '#193D89') +
    ';color:#fff;text-decoration:none;font-weight:bold;font-size:14px">' + esc_(texto) + '</a>';
}

function tabelaLeads_(lista, extra) {
  if (!lista.length) return '';
  return '<table style="width:100%;border-collapse:collapse;font-size:14px;margin:6px 0 18px">' + lista.map(function (l) {
    return '<tr><td style="padding:8px 0;border-top:1px solid #EEF0F3"><a href="' + esc_(linkLead_(l.id)) + '" style="color:#17181A;font-weight:bold;text-decoration:none">' + esc_(valorTexto_(l.nome)) + '</a>' +
      '<div style="color:#6B6F76;font-size:13px">' + esc_([valorTexto_(l.empresa), valorTexto_(l.cidade), extra ? extra(l) : valorTexto_(l.proxima_acao)].filter(Boolean).join(' · ')) + '</div></td>' +
      '<td style="padding:8px 0;border-top:1px solid #EEF0F3;text-align:right;white-space:nowrap">' +
      (l.whatsapp ? '<a href="' + esc_(linkZap_(l.whatsapp)) + '" style="color:#1F9D55;font-weight:bold;text-decoration:none">WhatsApp</a>' : '') + '</td></tr>';
  }).join('') + '</table>';
}

/* 1. Aviso de lead novo */
function avisarNovoLead_(lead) {
  if (!lead) return;
  var cfg = config_();
  if (!sim_(cfg.aviso_email)) return;
  var para = lead.responsavel ? [lead.responsavel] : admins_().map(function (u) { return u.email; });
  var texto = textoModelo_('primeiro_contato', lead, nomeDe_(lead.responsavel) || 'Audace Galvânica');
  var via = lead.canal === 'Landing page' && !/WhatsApp/.test(lead.origem) ? 'pelo formulário do site' : lead.canal === 'Anúncio Meta' ? 'por um anúncio de WhatsApp' : 'pelo WhatsApp';
  var corpo = '<p style="margin:0 0 12px">Chegou um lead ' + via + (lead.responsavel ? ' para <b>' + esc_(nomeDe_(lead.responsavel)) + '</b>' : ' e ele ainda está <b>sem responsável</b>') + '. Responder rápido aumenta muito a chance de venda.</p>' +
    '<table style="font-size:14px;margin:0 0 16px">' +
    [['Nome', lead.nome], ['WhatsApp', lead.whatsapp], ['Marca', lead.empresa], ['Cidade', lead.cidade], ['Momento', lead.momento], ['Volume', lead.volume], ['Necessidade', lead.necessidade], ['Campanha', lead.utm_campaign]]
      .filter(function (x) { return x[1]; })
      .map(function (x) { return '<tr><td style="color:#6B6F76;padding:3px 16px 3px 0">' + x[0] + '</td><td><b>' + esc_(valorTexto_(x[1])) + '</b></td></tr>'; }).join('') +
    '</table>' + botao_(linkZap_(lead.whatsapp, texto), 'Responder no WhatsApp', '#1F9D55') + botao_(linkLead_(lead.id), 'Abrir no CRM');
  if (lead.mensagem_inicial) corpo = corpo.replace('</table>', '<tr><td style="color:#6B6F76;padding:3px 16px 3px 0">Mensagem</td><td><b>' + esc_(lead.mensagem_inicial) + '</b></td></tr></table>');
  enviarEmail_(para.join(','), 'Novo lead: ' + valorTexto_(lead.nome) + (lead.empresa ? ' (' + valorTexto_(lead.empresa) + ')' : ''), emailHtml_('Novo lead ' + via, corpo));
}

/* 2. Resumo do dia (gatilho diário às 8h) */
function resumoDiario() {
  if (new Date().getDay() === 0) return;                       // domingo sem e-mail
  var cfg = config_();
  if (!sim_(cfg.resumo_diario)) return;
  var hoje = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var leads = tabela_('Leads').linhas.map(function (r) { return r.obj; }).filter(function (l) { return l.id; });
  var pedidos = listarPedidos_();
  var recompra = clientesParaReativar_(leads, pedidos, Number(cfg.recompra_dias) || 30);
  tabela_('Usuarios').linhas.map(function (r) { return r.obj; }).forEach(function (u) {
    if (!ativo_(u) || (u.resumo_diario !== '' && !sim_(u.resumo_diario))) return;
    var admin = u.perfil === 'Administrador';
    var meus = leads.filter(function (l) { return l.responsavel === u.email || (admin && !l.responsavel); })
      .filter(function (l) { return ETAPAS_FINAIS.indexOf(l.etapa) < 0; });
    var vencidos = meus.filter(function (l) { var d = dataIso_(l.proxima_data); return d && d <= hoje; });
    var novos = meus.filter(function (l) { return l.etapa === 'Novo' && !l.primeiro_contato_em; });
    var semPasso = meus.filter(function (l) { return l.etapa !== 'Novo' && !dataIso_(l.proxima_data); });
    var reativar = recompra.filter(function (x) { return x.lead.responsavel === u.email || (admin && !x.lead.responsavel); });
    var total = vencidos.length + novos.length + semPasso.length + reativar.length;
    if (!total) return;
    var corpo = '<p style="margin:0 0 16px">Bom dia, ' + esc_(primeiroNome_(u.nome)) + '! Estas são as prioridades de hoje.</p>' +
      (vencidos.length ? '<h3 style="font-size:15px;margin:0">Retornos de hoje e atrasados (' + vencidos.length + ')</h3>' + tabelaLeads_(vencidos, function (l) { return (l.proxima_acao ? valorTexto_(l.proxima_acao) + ' · ' : '') + dataBr_(l.proxima_data); }) : '') +
      (novos.length ? '<h3 style="font-size:15px;margin:0">Leads novos sem contato (' + novos.length + ')</h3>' + tabelaLeads_(novos, function (l) { return 'chegou em ' + dataBr_(l.criado_em); }) : '') +
      (reativar.length ? '<h3 style="font-size:15px;margin:0">Clientes para reativar (' + reativar.length + ')</h3>' + tabelaLeads_(reativar.map(function (x) { return x.lead; }), function (l) {
        var x = reativar.filter(function (y) { return y.lead.id === l.id; })[0]; return 'último pedido há ' + x.dias + ' dias'; }) : '') +
      (semPasso.length ? '<h3 style="font-size:15px;margin:0">Sem próximo passo (' + semPasso.length + ')</h3>' + tabelaLeads_(semPasso, function (l) { return l.etapa; }) : '') +
      botao_(cfg.url_crm, 'Abrir o CRM');
    try { enviarEmail_(u.email, 'Seu dia no CRM: ' + total + ' prioridade(s)', emailHtml_('Resumo de hoje', corpo)); } catch (err) { console.error(err); }
  });
}

/* 4. Lead esquecido (gatilho de hora em hora) */
function verificarEsquecidos() {
  var agora = new Date();
  var hora = Number(Utilities.formatDate(agora, TZ, 'H'));
  if (agora.getDay() === 0 || hora < 7 || hora > 20) return;
  var cfg = config_();
  var limite = (Number(cfg.alerta_horas) || 2) * 36e5;
  var t = tabela_('Leads');
  var esquecidos = t.linhas.filter(function (r) {
    var l = r.obj;
    return l.id && l.etapa === 'Novo' && !l.primeiro_contato_em && !l.alerta_enviado &&
      l.criado_em && (agora - new Date(l.criado_em)) > limite;
  });
  if (!esquecidos.length) return;
  var adm = admins_().map(function (u) { return u.email; });
  esquecidos.forEach(function (r) {
    var l = r.obj;
    var para = adm.slice();
    if (l.responsavel && para.indexOf(l.responsavel) < 0) para.push(l.responsavel);
    var horas = Math.round((agora - new Date(l.criado_em)) / 36e5);
    var corpo = '<p style="margin:0 0 12px"><b>' + esc_(valorTexto_(l.nome)) + '</b> chegou há ' + horas + ' hora(s) e ainda não recebeu contato' +
      (l.responsavel ? ' (responsável: ' + esc_(nomeDe_(l.responsavel)) + ')' : ' e está sem responsável') + '.</p>' +
      botao_(linkZap_(l.whatsapp, textoModelo_('primeiro_contato', l, nomeDe_(l.responsavel) || 'Audace Galvânica')), 'Responder agora', '#1F9D55') + botao_(linkLead_(l.id), 'Abrir no CRM');
    try { enviarEmail_(para.join(','), 'Lead esperando contato há ' + horas + ' h: ' + valorTexto_(l.nome), emailHtml_('Lead esquecido', corpo)); } catch (err) { console.error(err); }
    l.alerta_enviado = agora;
    t.gravar(r.linha, l);
  });
}

/* 20. Relatório mensal em PDF (gatilho no dia 1) */
function relatorioMensal() {
  var cfg = config_();
  if (!sim_(cfg.relatorio_mensal)) return;
  var hoje = new Date();
  var mes = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
  var rel = gerarRelatorio_(mes.getFullYear(), mes.getMonth());
  var para = admins_().map(function (u) { return u.email; }).join(',');
  enviarEmail_(para, 'Relatório de ' + rel.titulo + ' | Audace CRM', emailHtml_('Relatório de ' + rel.titulo, rel.resumoHtml + '<p>O relatório completo está em PDF, anexo.</p>'), [rel.pdf]);
}

function enviarRelatorioAgora_(user, mes) {
  exigirAdmin_(user);
  var m = String(mes || '').match(/^(\d{4})-(\d{2})$/);
  var d = m ? new Date(Number(m[1]), Number(m[2]) - 1, 1) : new Date();
  var rel = gerarRelatorio_(d.getFullYear(), d.getMonth());
  enviarEmail_(user.email, 'Relatório de ' + rel.titulo + ' | Audace CRM', emailHtml_('Relatório de ' + rel.titulo, rel.resumoHtml + '<p>O relatório completo está em PDF, anexo.</p>'), [rel.pdf]);
  return { ok: true, enviado_para: user.email };
}

function gerarRelatorio_(ano, mes) {
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var ini = new Date(ano, mes, 1), fim = new Date(ano, mes + 1, 1);
  var dentro = function (v) { if (!v) return false; var d = new Date(v); return d >= ini && d < fim; };
  var leads = tabela_('Leads').linhas.map(function (r) { return r.obj; }).filter(function (l) { return l.id; });
  var pedidos = listarPedidos_().filter(function (p) { return p.data && dentro(p.data + 'T12:00:00'); });
  var entraram = leads.filter(function (l) { return dentro(l.criado_em); });
  var ganhos = leads.filter(function (l) { return l.etapa === 'Fechado' && dentro(l.fechado_em); });
  var perdidos = leads.filter(function (l) { return l.etapa === 'Perdido' && dentro(l.fechado_em); });
  var conv = ganhos.length + perdidos.length ? Math.round(ganhos.length / (ganhos.length + perdidos.length) * 100) : 0;
  var fat = pedidos.reduce(function (s, p) { return s + p.valor; }, 0);
  var kg = pedidos.reduce(function (s, p) { return s + p.quilos; }, 0);
  var resp = entraram.filter(function (l) { return l.primeiro_contato_em; }).map(function (l) { return (new Date(l.primeiro_contato_em) - new Date(l.criado_em)) / 36e5; });
  var tResp = resp.length ? resp.reduce(function (a, b) { return a + b; }, 0) / resp.length : 0;
  var conta = function (lista, f) {
    var m = {}; lista.forEach(function (x) { var k = f(x) || 'Não informado'; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  };
  var porVendedor = {};
  ganhos.forEach(function (l) { var k = nomeDe_(l.responsavel) || 'Sem responsável'; porVendedor[k] = (porVendedor[k] || 0) + 1; });
  var titulo = MESES[mes] + ' de ' + ano;
  var kpi = function (rot, val) { return '<td style="padding:12px;border:1px solid #E3E6EB;border-radius:8px;width:25%"><div style="font-size:11px;color:#6B6F76;text-transform:uppercase;letter-spacing:.05em">' + rot + '</div><div style="font-size:22px;font-weight:bold;margin-top:4px">' + val + '</div></td>'; };
  var lista = function (tit, linhas) {
    if (!linhas.length) return '';
    var max = linhas[0][1] || 1;
    return '<h3 style="font-size:14px;margin:18px 0 6px">' + tit + '</h3><table style="width:100%;border-collapse:collapse;font-size:12px">' + linhas.slice(0, 10).map(function (x) {
      return '<tr><td style="padding:4px 8px 4px 0;width:38%">' + esc_(String(x[0])) + '</td><td><div style="background:#2F5BB7;height:10px;border-radius:0 3px 3px 0;width:' + Math.max(2, Math.round(x[1] / max * 100)) + '%"></div></td><td style="width:40px;text-align:right;font-weight:bold">' + x[1] + '</td></tr>';
    }).join('') + '</table>';
  };
  var reais = function (n) { return 'R$ ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var resumoHtml = '<table style="width:100%;border-spacing:8px;margin:0 -8px"><tr>' +
    kpi('Leads recebidos', entraram.length) + kpi('Vendas fechadas', ganhos.length) + kpi('Conversão', conv + '%') + kpi('Faturado em pedidos', reais(fat)) +
    '</tr></table>';
  var html = '<html><body style="font-family:Arial,Helvetica,sans-serif;color:#17181A;padding:24px">' +
    '<div style="background:#0A0A0A;color:#C3AA68;padding:16px 20px;border-radius:10px;font-size:12px;letter-spacing:.12em;text-transform:uppercase">Audace Galvânica · Relatório mensal do CRM</div>' +
    '<h1 style="font-size:24px;margin:18px 0 4px">' + titulo.charAt(0).toUpperCase() + titulo.slice(1) + '</h1>' +
    '<p style="color:#6B6F76;margin:0 0 12px">Gerado em ' + Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm') + '</p>' + resumoHtml +
    '<table style="width:100%;border-spacing:8px;margin:0 -8px"><tr>' +
    kpi('Pedidos no mês', pedidos.length) + kpi('Quilos banhados', String(Math.round(kg * 10) / 10).replace('.', ',') + ' kg') +
    kpi('Leads perdidos', perdidos.length) + kpi('1ª resposta (média)', tResp ? (tResp < 1 ? Math.round(tResp * 60) + ' min' : (Math.round(tResp * 10) / 10).toString().replace('.', ',') + ' h') : '-') +
    '</tr></table>' +
    lista('Leads por canal', conta(entraram, function (l) { return l.canal; })) +
    lista('Leads por campanha', conta(entraram.filter(function (l) { return l.utm_campaign; }), function (l) { return l.utm_campaign; })) +
    lista('Leads por estado', conta(entraram, function (l) { return ufDe_(l); })) +
    lista('Vendas por vendedor', Object.keys(porVendedor).map(function (k) { return [k, porVendedor[k]]; }).sort(function (a, b) { return b[1] - a[1]; })) +
    lista('Motivos de perda', conta(perdidos, function (l) { return valorTexto_(l.motivo_perda); })) +
    lista('Pedidos por tipo de banho', conta(pedidos, function (p) { return p.banho; })) +
    '</body></html>';
  var pdf = Utilities.newBlob(html, 'text/html', 'relatorio.html').getAs('application/pdf').setName('Relatorio Audace CRM ' + (mes + 1 < 10 ? '0' : '') + (mes + 1) + '-' + ano + '.pdf');
  return { titulo: titulo, resumoHtml: resumoHtml, pdf: pdf, html: html };
}

function testarEmail_(user) {
  enviarEmail_(user.email, 'Teste de e-mail | Audace CRM', emailHtml_('Os e-mails do CRM estão funcionando', '<p>Se você recebeu esta mensagem, os avisos de lead novo, o resumo do dia e o relatório mensal vão chegar normalmente.</p>'));
  return { ok: true, enviado_para: user.email };
}

/* Gatilhos de tempo: resumo diário, lead esquecido e relatório mensal */
function instalarAutomacoes() {
  var nomes = ['resumoDiario', 'verificarEsquecidos', 'relatorioMensal'];
  ScriptApp.getProjectTriggers().forEach(function (g) { if (nomes.indexOf(g.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(g); });
  ScriptApp.newTrigger('resumoDiario').timeBased().atHour(8).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('verificarEsquecidos').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('relatorioMensal').timeBased().onMonthDay(1).atHour(7).inTimezone(TZ).create();
}

function statusAutomacoes_() {
  var ativos = ScriptApp.getProjectTriggers().map(function (g) { return g.getHandlerFunction(); });
  return {
    ok: true,
    automacoes: {
      resumoDiario: ativos.indexOf('resumoDiario') >= 0,
      verificarEsquecidos: ativos.indexOf('verificarEsquecidos') >= 0,
      relatorioMensal: ativos.indexOf('relatorioMensal') >= 0
    },
    whatsapp_api: credenciaisWhatsapp_() ? true : false,
    whatsapp_entrada: entradaWhatsapp_(),
    emails_restantes: MailApp.getRemainingDailyQuota()
  };
}

/* ==================== 8. WhatsApp oficial (API da Meta) ==================== */
/* Credenciais em Configurações do projeto > Propriedades do script: WA_TOKEN e WA_PHONE_ID */

function credenciaisWhatsapp_() {
  var p = PropertiesService.getScriptProperties();
  var token = p.getProperty('WA_TOKEN'), fone = p.getProperty('WA_PHONE_ID');
  return token && fone ? { token: token, fone: fone } : null;
}

function whatsappBoasVindas_(lead) {
  if (!lead) return;
  var cfg = config_();
  var cred = credenciaisWhatsapp_();
  if (!sim_(cfg.wa_api_ativo) || !cfg.wa_modelo_boas_vindas || !cred) return;
  var d = soDigitos_(lead.whatsapp);
  if (d.length < 10) return;
  var resp = UrlFetchApp.fetch('https://graph.facebook.com/v21.0/' + encodeURIComponent(cred.fone) + '/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + cred.token },
    muteHttpExceptions: true,
    payload: JSON.stringify({
      messaging_product: 'whatsapp',
      to: (d.length <= 11 ? '55' : '') + d,
      type: 'template',
      template: {
        name: cfg.wa_modelo_boas_vindas,
        language: { code: cfg.wa_idioma || 'pt_BR' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: primeiroNome_(lead.nome) }] }]
      }
    })
  });
  var ok = resp.getResponseCode() < 300;
  registrar_(lead.id, 'Automação', 'WhatsApp', ok ? 'Boas-vindas automáticas enviadas pela API oficial do WhatsApp.' :
    'Falha ao enviar boas-vindas pela API oficial (' + resp.getResponseCode() + '). Responda manualmente.');
}

/* ==================== Leads vindos do WhatsApp (webhook da API oficial) ====================
   A Meta avisa cada mensagem recebida. O aviso passa pelo endereço /api/whatsapp do painel
   (Vercel), que repassa o corpo original e a assinatura para cá. A assinatura é conferida com
   o segredo do app (propriedade WA_APP_SECRET), então ninguém consegue criar leads falsos. */

function entradaWhatsapp_() {
  var p = PropertiesService.getScriptProperties();
  return { segredo: !!p.getProperty('WA_APP_SECRET'), token: p.getProperty('WA_VERIFY_TOKEN') || '', ultimo: p.getProperty('WA_ULTIMO_EVENTO') || '' };
}

function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function textoMensagem_(m) {
  var t = m.type;
  if (t === 'text') return (m.text && m.text.body) || '';
  if (t === 'button') return (m.button && m.button.text) || '[botão]';
  if (t === 'interactive') {
    var i = m.interactive || {};
    return (i.button_reply && i.button_reply.title) || (i.list_reply && i.list_reply.title) || '[resposta]';
  }
  var nomes = { image: 'foto', audio: 'áudio', video: 'vídeo', document: 'documento', sticker: 'figurinha', location: 'localização', contacts: 'contato' };
  var legenda = m[t] && (m[t].caption || m[t].filename);
  return '[' + (nomes[t] || t || 'mensagem') + ']' + (legenda ? ' ' + legenda : '');
}

function whatsappWebhook_(b) {
  var props = PropertiesService.getScriptProperties();
  var segredo = props.getProperty('WA_APP_SECRET');
  if (!segredo) throw erro_('Recebimento do WhatsApp não configurado.');
  var corpo = String(b.corpo || '');
  var esperado = 'sha256=' + hex_(Utilities.computeHmacSha256Signature(Utilities.newBlob(corpo).getBytes(), Utilities.newBlob(segredo).getBytes()));
  if (String(b.assinatura || '') !== esperado) throw erro_('Assinatura inválida.');
  var dados;
  try { dados = JSON.parse(corpo); } catch (err) { throw erro_('Corpo inválido.'); }
  props.setProperty('WA_ULTIMO_EVENTO', new Date().toISOString());

  var msgs = [];
  (dados.entry || []).forEach(function (e) {
    (e.changes || []).forEach(function (ch) {
      if (ch.field !== 'messages') return;                  // ignora status de entrega e ecos
      var v = ch.value || {}, nomes = {};
      (v.contacts || []).forEach(function (c) { nomes[c.wa_id] = c.profile && c.profile.name; });
      (v.messages || []).forEach(function (m) { msgs.push({ m: m, nome: nomes[m.from] || '' }); });
    });
  });
  if (!msgs.length) return { ok: true, processadas: 0, novos: 0 };

  var cache = CacheService.getScriptCache();
  var novos = [];
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = tabela_('Leads');
    var cfg = config_();
    msgs.forEach(function (x) {
      var m = x.m;
      if (!m.id || !m.from || cache.get('wam_' + m.id)) return;   // a Meta pode reenviar o mesmo aviso
      cache.put('wam_' + m.id, '1', 21600);
      var zap = formatarFone_(m.from), dig = soDigitos_(zap).slice(-11);
      var texto = limpar_(textoMensagem_(m), 1000).replace(/^'/, '');
      var aberto = null, cliente = null;
      t.linhas.forEach(function (r) {
        if (soDigitos_(r.obj.whatsapp).slice(-11) !== dig) return;
        if (ETAPAS_FINAIS.indexOf(r.obj.etapa) < 0) aberto = r;
        else if (r.obj.etapa === 'Fechado') cliente = r;
      });
      var alvo = aberto || cliente;
      if (alvo) {
        alvo.obj.atualizado_em = new Date();
        t.gravar(alvo.linha, alvo.obj);
        registrar_(alvo.obj.id, limpar_(x.nome, 60) || 'Cliente', 'WhatsApp', 'Mensagem recebida: ' + texto);
        return;
      }
      var ref = m.referral || null;
      var lead = vazio_('Leads');
      lead.id = novoId_();
      lead.criado_em = new Date(); lead.atualizado_em = new Date();
      lead.nome = limpar_(x.nome, 120) || 'Contato ' + zap;
      lead.whatsapp = zap;
      lead.etapa = 'Novo';
      if (ref) {
        lead.canal = 'Anúncio Meta';
        lead.utm_source = 'meta_ads';
        lead.utm_medium = 'click_to_whatsapp';
        lead.utm_campaign = limpar_(ref.headline || ref.source_id || '', 120);
        lead.origem = limpar_('Anúncio de clique para WhatsApp' + (ref.source_type ? ' (' + ref.source_type + ')' : '') + (ref.source_url ? ' | ' + ref.source_url : ''), 400);
      } else if (/site da audace|landing page audace/i.test(texto)) {
        lead.canal = 'Landing page';
        lead.origem = 'WhatsApp pelo site';
      } else {
        lead.canal = 'WhatsApp';
        lead.origem = 'Mensagem direta no WhatsApp';
      }
      if (cfg.distribuicao === 'rodizio') lead.responsavel = proximoDoRodizio_() || '';
      t.inserir(lead);
      t.linhas.push({ linha: t.aba.getLastRow(), obj: lead });
      registrar_(lead.id, lead.nome, 'Entrada', 'Lead criado por mensagem no WhatsApp (' + lead.canal + '): ' + texto +
        (lead.responsavel ? ' Responsável pelo rodízio: ' + nomeDe_(lead.responsavel) + '.' : ''));
      lead.mensagem_inicial = texto;
      novos.push(lead);
    });
  } finally {
    lock.releaseLock();
  }
  novos.forEach(function (l) { try { avisarNovoLead_(l); } catch (err) { console.error('aviso e-mail: ' + err); } });
  return { ok: true, processadas: msgs.length, novos: novos.length };
}

/* ==================== Modelos: texto com variáveis ==================== */

function textoModelo_(gatilho, lead, vendedor) {
  var m = listarModelos_().filter(function (x) { return x.gatilho === gatilho; })[0];
  if (!m) return '';
  var empresa = valorTexto_(lead.empresa);
  return m.texto
    .replace(/\{nome\}/g, primeiroNome_(lead.nome))
    .replace(/\{nome_completo\}/g, valorTexto_(lead.nome))
    .replace(/\{empresa\}/g, empresa)
    .replace(/\{para_empresa\}/g, empresa ? ' para a ' + empresa : '')
    .replace(/\{vendedor\}/g, primeiroNome_(vendedor))
    .replace(/\{cidade\}/g, valorTexto_(lead.cidade))
    .replace(/\{link_avaliacao\}/g, config_().link_avaliacao || '')
    .replace(/\{[a-z_]+\}/g, '');
}

/* ==================== 15. Recompra ==================== */

function clientesParaReativar_(leads, pedidos, padrao) {
  var porLead = {};
  pedidos.forEach(function (p) { (porLead[p.lead_id] = porLead[p.lead_id] || []).push(p); });
  var hoje = new Date(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') + 'T12:00:00');
  var out = [];
  leads.forEach(function (l) {
    var ps = (porLead[l.id] || []).map(function (p) { return p.data; }).filter(Boolean).sort();
    if (!ps.length || l.etapa === 'Perdido') return;
    var datas = ps.map(function (d) { return new Date(d + 'T12:00:00'); });
    var intervalo = padrao;
    if (datas.length >= 2) {
      var soma = 0;
      for (var i = 1; i < datas.length; i++) soma += (datas[i] - datas[i - 1]) / 864e5;
      intervalo = Math.max(7, Math.round(soma / (datas.length - 1)));
    }
    var dias = Math.round((hoje - datas[datas.length - 1]) / 864e5);
    if (dias > intervalo + 3) out.push({ lead: l, dias: dias, intervalo: intervalo });
  });
  return out.sort(function (a, b) { return (b.dias - b.intervalo) - (a.dias - a.intervalo); });
}

/* ==================== 21. Estado (UF) pelo texto da cidade ou pelo DDD ==================== */

var UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
var DDD_UF = { 11: 'SP', 12: 'SP', 13: 'SP', 14: 'SP', 15: 'SP', 16: 'SP', 17: 'SP', 18: 'SP', 19: 'SP', 21: 'RJ', 22: 'RJ', 24: 'RJ', 27: 'ES', 28: 'ES',
  31: 'MG', 32: 'MG', 33: 'MG', 34: 'MG', 35: 'MG', 37: 'MG', 38: 'MG', 41: 'PR', 42: 'PR', 43: 'PR', 44: 'PR', 45: 'PR', 46: 'PR', 47: 'SC', 48: 'SC', 49: 'SC',
  51: 'RS', 53: 'RS', 54: 'RS', 55: 'RS', 61: 'DF', 62: 'GO', 64: 'GO', 63: 'TO', 65: 'MT', 66: 'MT', 67: 'MS', 68: 'AC', 69: 'RO', 71: 'BA', 73: 'BA', 74: 'BA',
  75: 'BA', 77: 'BA', 79: 'SE', 81: 'PE', 87: 'PE', 82: 'AL', 83: 'PB', 84: 'RN', 85: 'CE', 88: 'CE', 86: 'PI', 89: 'PI', 91: 'PA', 93: 'PA', 94: 'PA',
  92: 'AM', 97: 'AM', 95: 'RR', 96: 'AP', 98: 'MA', 99: 'MA' };

function ufDe_(l) {
  var m = String(valorTexto_(l.cidade)).toUpperCase().match(/(?:^|[\s\-\/,(])([A-Z]{2})\)?\s*$/);
  if (m && UFS.indexOf(m[1]) >= 0) return m[1];
  var d = soDigitos_(l.whatsapp);
  if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
  return DDD_UF[Number(d.slice(0, 2))] || '';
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
    },
    inserirVarios: function (lista) {
      if (!lista.length) return;
      aba.getRange(aba.getLastRow() + 1, 1, lista.length, cab.length)
        .setValues(lista.map(function (obj) { return cab.map(function (h) { return celula_(obj[h]); }); }));
    }
  };
}

/* Acrescenta uma linha lendo só o cabeçalho (rápido em abas grandes, como o Histórico) */
function acrescentar_(nome, obj) {
  var aba = SpreadsheetApp.getActive().getSheetByName(nome);
  var cab = aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  aba.appendRow(cab.map(function (h) { return celula_(obj[h]); }));
}

function registrar_(leadId, usuario, tipo, texto) {
  var item = { id: novoId_(), lead_id: leadId, data: new Date(), usuario: usuario, tipo: tipo, texto: limpar_(texto, 2000) };
  acrescentar_('Historico', item);
  return { id: item.id, data: item.data.toISOString(), usuario: usuario, tipo: tipo, texto: valorTexto_(item.texto) };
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
  s.primeiro_contato_em = iso_(o.primeiro_contato_em);
  s.avaliacao_pedida_em = iso_(o.avaliacao_pedida_em);
  s.alerta_enviado = iso_(o.alerta_enviado);
  s.proxima_data = dataIso_(o.proxima_data);
  s.valor_estimado = Number(o.valor_estimado) || 0;
  return s;
}

function numero_(v) {
  if (typeof v === 'number') return isFinite(v) && v > 0 ? Math.round(v * 1000) / 1000 : '';
  var s = String(v || '').replace(/[^\d,.-]/g, '');
  if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  var n = Number(s);
  return isFinite(n) && n > 0 ? Math.round(n * 1000) / 1000 : '';
}

function normalizarCampo_(k, v) {
  if (k === 'whatsapp') return formatarFone_(v);
  if (k === 'email' || k === 'responsavel') return String(v || '').trim().toLowerCase().slice(0, 160);
  if (k === 'valor_estimado') { var n = numero_(v); return n ? Math.round(n * 100) / 100 : ''; }
  if (k === 'proxima_data') {
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12) : '';
  }
  if (k === 'etiquetas') {
    var vistas = {};
    return String(v || '').split(/[,;]/).map(function (x) { return limpar_(x, 30).replace(/^'/, ''); })
      .filter(function (x) { var c = x.toLowerCase(); if (!x || vistas[c]) return false; vistas[c] = true; return true; })
      .slice(0, 10).join(', ');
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

function esc_(v) {
  return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[0];
  var br = String(v).match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return br ? br[3] + '-' + br[2] + '-' + br[1] : '';
}

function dataBr_(v) {
  var s = dataIso_(v);
  return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
}

function primeiroNome_(n) { return String(valorTexto_(n) || '').trim().split(/\s+/)[0] || ''; }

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
 * Cria as abas, os modelos de mensagem, as configurações, as automações e o primeiro
 * administrador (você, o dono da planilha). A senha temporária aparece no "Registro de execução".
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
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('WA_VERIFY_TOKEN')) props.setProperty('WA_VERIFY_TOKEN', 'audace-' + Utilities.getUuid().replace(/-/g, '').slice(0, 20));

  // Configurações e modelos de mensagem padrão
  var cfgT = tabela_('Config');
  var novasCfg = Object.keys(CONFIG_PADRAO).filter(function (k) { return !cfgT.acharPor('chave', k); })
    .map(function (k) { return { chave: k, valor: CONFIG_PADRAO[k][0], descricao: CONFIG_PADRAO[k][1] }; });
  cfgT.inserirVarios(novasCfg);
  var modT = tabela_('Modelos');
  if (!modT.linhas.length) {
    modT.inserirVarios(MODELOS_PADRAO.map(function (m, i) { return { id: novoId_(), nome: m[0], gatilho: m[1], texto: m[2], ordem: i + 1 }; }));
  }

  try { instalarAutomacoes(); } catch (err) { console.log('Automações não instaladas agora: ' + err); }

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
  if (!o.recebe_leads) o.recebe_leads = 'Sim';
  if (!o.resumo_diario) o.resumo_diario = 'Sim';
  o.salt = Utilities.getUuid();
  o.senha_hash = hash_(senha, o.salt);
  if (r) t.gravar(r.linha, o); else { o.criado_em = new Date(); t.inserir(o); }
  console.log('Administrador: ' + email + ' | Senha temporária: ' + senha + ' (troque no primeiro acesso)');
}

/** Esqueceu a senha de administrador? Rode esta função no editor: gera uma senha nova para a sua conta Google. */
function redefinirMinhaSenha() {
  criarAdmin(Session.getEffectiveUser().getEmail());
}
