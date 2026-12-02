/* Audace CRM | painel (v2)
   JavaScript puro, sem build. Conversa com a planilha pelo App da Web do Apps Script. */
(function () {
  'use strict';

  var TZ = 'America/Sao_Paulo';
  var LS = { token: 'acrm_token', api: 'acrm_api', escopo: 'acrm_escopo', periodo: 'acrm_periodo' };
  var MOMENTOS = ['Já trabalho com semijoias', 'Estou começando', 'Estou estruturando minha marca'];
  var VOLUMES = ['Até 500 g', 'De 1 kg a 5 kg', 'De 5 kg a 20 kg', 'Acima de 20 kg'];
  var MOTIVOS = ['Preço', 'Sem retorno do cliente', 'Escolheu outro fornecedor', 'Prazo de entrega', 'Volume muito baixo', 'Só estava pesquisando', 'Outro'];
  var TAGS_PADRAO = ['Atacado', 'Varejo', 'Primeira coleção', 'Amostra enviada', 'Urgente', 'VIP'];
  var GATILHO_NOME = { primeiro_contato: 'Primeiro contato', orcamento: 'Envio de orçamento', cobrar_orcamento: 'Cobrar orçamento', amostra: 'Amostra',
    acompanhamento: 'Acompanhamento', pos_venda: 'Pós-venda', reativacao: 'Reativação', avaliacao: 'Avaliação no Google', geral: 'Geral' };
  var PROGRESSO = { 'Novo': 15, 'Em contato': 35, 'Orçamento enviado': 60, 'Negociação': 85, 'Fechado': 100, 'Perdido': 100 };
  var UF_GRID = [
    ['', 'RR', '', 'AP', '', '', ''],
    ['', 'AM', 'PA', 'MA', 'CE', 'RN', ''],
    ['AC', 'RO', 'TO', 'PI', 'PE', 'PB', ''],
    ['', 'MT', 'GO', 'BA', 'SE', 'AL', ''],
    ['', 'MS', 'DF', 'MG', 'ES', '', ''],
    ['', '', 'PR', 'SP', 'RJ', '', ''],
    ['', '', 'SC', '', '', '', ''],
    ['', '', 'RS', '', '', '', '']
  ];
  var DDD_UF = { 11: 'SP', 12: 'SP', 13: 'SP', 14: 'SP', 15: 'SP', 16: 'SP', 17: 'SP', 18: 'SP', 19: 'SP', 21: 'RJ', 22: 'RJ', 24: 'RJ', 27: 'ES', 28: 'ES',
    31: 'MG', 32: 'MG', 33: 'MG', 34: 'MG', 35: 'MG', 37: 'MG', 38: 'MG', 41: 'PR', 42: 'PR', 43: 'PR', 44: 'PR', 45: 'PR', 46: 'PR', 47: 'SC', 48: 'SC', 49: 'SC',
    51: 'RS', 53: 'RS', 54: 'RS', 55: 'RS', 61: 'DF', 62: 'GO', 64: 'GO', 63: 'TO', 65: 'MT', 66: 'MT', 67: 'MS', 68: 'AC', 69: 'RO', 71: 'BA', 73: 'BA', 74: 'BA',
    75: 'BA', 77: 'BA', 79: 'SE', 81: 'PE', 87: 'PE', 82: 'AL', 83: 'PB', 84: 'RN', 85: 'CE', 88: 'CE', 86: 'PI', 89: 'PI', 91: 'PA', 93: 'PA', 94: 'PA',
    92: 'AM', 97: 'AM', 95: 'RR', 96: 'AP', 98: 'MA', 99: 'MA' };

  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  var S = {
    api: (window.AUDACE_CRM && window.AUDACE_CRM.api) || ls('api') || '',
    token: ls('token') || '',
    user: null, equipe: [], leads: [], pedidos: [], modelos: [], config: {}, waApi: false,
    etapas: [], canais: [], tipos: [], banhos: [], gatilhos: [], planilha: '',
    view: 'inicio', busca: '', escopo: ls('escopo') || '', periodo: ls('periodo') || '30',
    filtros: { etapa: '', resp: '', canal: '', tag: '' },
    calMes: '', calSel: '', ajustes: 'conta', drawer: null, sync: 0, carregando: false, instalar: null, idx: { leads: {}, pedidos: {} }
  };

  /* ==================== Utilidades ==================== */

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(LS[k]);
      if (v === null) localStorage.removeItem(LS[k]); else localStorage.setItem(LS[k], v);
    } catch (e) { return null; }
  }
  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function isoDia(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
  function hojeIso(offset) { return isoDia(new Date(Date.now() + (offset || 0) * 864e5)); }
  function somaDias(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function difDias(a, b) { return Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5); }
  function dataBr(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : ''; }
  function dataBrAno(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
  function dataHora(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  function atras(iso) {
    if (!iso) return '';
    var min = Math.round((Date.now() - new Date(iso).getTime()) / 6e4);
    if (min < 1) return 'agora';
    if (min < 60) return 'há ' + min + ' min';
    var h = Math.round(min / 60);
    if (h < 24) return 'há ' + h + ' h';
    var d = Math.round(h / 24);
    if (d < 31) return 'há ' + d + (d === 1 ? ' dia' : ' dias');
    var m = Math.round(d / 30);
    return 'há ' + m + (m === 1 ? ' mês' : ' meses');
  }
  function horas(h) {
    if (h === null || h === undefined || !isFinite(h)) return '-';
    if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
    if (h < 48) return String(Math.round(h * 10) / 10).replace('.', ',') + ' h';
    return Math.round(h / 24) + ' dias';
  }
  function reais(n) { return (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }); }
  function kg(n) { return String(Math.round((Number(n) || 0) * 10) / 10).replace('.', ',') + ' kg'; }
  function primeiroNome(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function iniciais(n) {
    var p = String(n || '').trim().split(/\s+/);
    return ((p[0] || '').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase() || '?';
  }
  function membro(email) { for (var i = 0; i < S.equipe.length; i++) if (S.equipe[i].email === email) return S.equipe[i]; return null; }
  function nomeResp(email) { var m = membro(email); return m ? m.nome : (email || ''); }
  function isAdmin() { return S.user && S.user.perfil === 'Administrador'; }
  function aberto(l) { return l.etapa !== 'Fechado' && l.etapa !== 'Perdido'; }
  function acharLead(id) { return S.idx.leads[id] || null; }
  function trocarLead(lead) {
    for (var i = 0; i < S.leads.length; i++) if (S.leads[i].id === lead.id) { S.leads[i] = lead; indexar(); return; }
    S.leads.push(lead); indexar();
  }
  function tagsDe(l) { return String(l.etiquetas || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean); }
  function mesNome(ym, curto) {
    var d = new Date(ym + '-15T12:00:00Z');
    return d.toLocaleDateString('pt-BR', { month: curto ? 'short' : 'long', year: curto ? undefined : 'numeric', timeZone: 'UTC' }).replace('.', '');
  }
  function ufDe(l) {
    var m = String(l.cidade || '').toUpperCase().match(/(?:^|[\s\-\/,(])([A-Z]{2})\)?\s*$/);
    var ufs = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
    if (m && ufs.indexOf(m[1]) >= 0) return m[1];
    var d = digits(l.whatsapp);
    if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
    return DDD_UF[Number(d.slice(0, 2))] || '';
  }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function cidadeDe(l) { return String(l.cidade || '').replace(/\s*[-\/,]\s*[A-Za-z]{2}\s*$/, '').trim(); }

  function toast(msg, erro) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-error', !!erro);
    toastEl.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.classList.remove('is-on'); }, erro ? 5000 : 2600);
  }

  /* ==================== Dados derivados ==================== */

  function indexar() {
    var leads = {}, ped = {};
    S.leads.forEach(function (l) { leads[l.id] = l; });
    S.pedidos.forEach(function (p) { (ped[p.lead_id] = ped[p.lead_id] || []).push(p); });
    Object.keys(ped).forEach(function (k) { ped[k].sort(function (a, b) { return a.data < b.data ? -1 : 1; }); });
    S.idx = { leads: leads, pedidos: ped };
  }
  function pedidosDe(id) { return S.idx.pedidos[id] || []; }

  /* 14 e 15: ficha de cliente e previsão de recompra */
  function cliente(l) {
    var ps = pedidosDe(l.id).filter(function (p) { return p.data; });
    if (!ps.length) return null;
    var padrao = Number(S.config.recompra_dias) || 30;
    var intervalo = padrao;
    if (ps.length >= 2) {
      var soma = 0;
      for (var i = 1; i < ps.length; i++) soma += difDias(ps[i].data, ps[i - 1].data);
      intervalo = Math.max(7, Math.round(soma / (ps.length - 1)));
    }
    var ultimo = ps[ps.length - 1].data;
    var dias = difDias(hojeIso(), ultimo);
    var total = ps.reduce(function (s, p) { return s + p.valor; }, 0);
    return {
      pedidos: ps, n: ps.length, total: total, quilos: ps.reduce(function (s, p) { return s + p.quilos; }, 0),
      ticket: total / ps.length, ultimo: ultimo, dias: dias, intervalo: intervalo, previsto: somaDias(ultimo, intervalo),
      reativar: l.etapa !== 'Perdido' && dias > intervalo + 3
    };
  }

  function agenda(l) {
    if (!aberto(l)) return null;
    var hoje = hojeIso();
    if (l.proxima_data) {
      if (l.proxima_data < hoje) {
        var n = difDias(hoje, l.proxima_data);
        return { tipo: 'late', txt: 'Atrasado ' + n + (n === 1 ? ' dia' : ' dias') };
      }
      if (l.proxima_data === hoje) return { tipo: 'today', txt: 'Hoje' };
      return { tipo: 'ok', txt: dataBr(l.proxima_data) };
    }
    if (l.etapa === 'Novo') return { tipo: 'today', txt: 'Sem contato' };
    return { tipo: 'late', txt: 'Sem próximo passo' };
  }

  /* 6. Modelos de mensagem */
  function modeloPor(gatilho) { for (var i = 0; i < S.modelos.length; i++) if (S.modelos[i].gatilho === gatilho) return S.modelos[i]; return null; }
  function preencher(texto, l) {
    var c = cliente(l);
    var emp = l.empresa || '';
    return String(texto || '')
      .replace(/\{nome\}/g, primeiroNome(l.nome))
      .replace(/\{nome_completo\}/g, l.nome || '')
      .replace(/\{empresa\}/g, emp)
      .replace(/\{para_empresa\}/g, emp ? ' para a ' + emp : '')
      .replace(/\{vendedor\}/g, primeiroNome(S.user && S.user.nome))
      .replace(/\{cidade\}/g, cidadeDe(l))
      .replace(/\{valor\}/g, l.valor_estimado ? reais(l.valor_estimado) : '')
      .replace(/\{proxima_acao\}/g, l.proxima_acao || '')
      .replace(/\{link_avaliacao\}/g, S.config.link_avaliacao || '')
      .replace(/\{dias_ultimo_pedido\}/g, c ? String(c.dias) : '')
      .replace(/\{[a-z_]+\}/g, '');
  }
  function gatilhoSugerido(l) {
    var c = cliente(l);
    if (l.etapa === 'Novo') return l.canal === 'Landing page' ? 'primeiro_contato' : 'geral';
    if (l.etapa === 'Orçamento enviado') return 'cobrar_orcamento';
    if (l.etapa === 'Fechado' || c) {
      if (c && c.reativar) return 'reativacao';
      if (c && c.dias <= 30 && !l.avaliacao_pedida_em && S.config.link_avaliacao) return 'avaliacao';
      return 'pos_venda';
    }
    if (tagsDe(l).indexOf('Amostra enviada') >= 0) return 'amostra';
    return 'acompanhamento';
  }
  function waLink(l, texto) {
    var d = digits(l.whatsapp);
    if (!d) return '';
    if (d.length <= 11) d = '55' + d;
    return 'https://wa.me/' + d + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }

  /* 7. Sugestões de acompanhamento */
  function sugestoes(base) {
    var hoje = hojeIso(), out = [];
    base.forEach(function (l) {
      if (!digits(l.whatsapp)) return;
      if (l.proxima_data && l.proxima_data > hoje) return;          // já tem plano marcado
      var parado = l.atualizado_em ? difDias(hoje, isoDia(new Date(l.atualizado_em))) : 0;
      var c = cliente(l), g = '', motivo = '';
      if (l.etapa === 'Orçamento enviado' && parado >= 3) { g = 'cobrar_orcamento'; motivo = 'Orçamento sem resposta há ' + parado + ' dias'; }
      else if (l.etapa === 'Negociação' && parado >= 4) { g = 'acompanhamento'; motivo = 'Negociação parada há ' + parado + ' dias'; }
      else if (l.etapa === 'Em contato' && parado >= 5) { g = 'acompanhamento'; motivo = 'Sem conversa há ' + parado + ' dias'; }
      else if (aberto(l) && tagsDe(l).indexOf('Amostra enviada') >= 0 && parado >= 4) { g = 'amostra'; motivo = 'Amostra enviada há ' + parado + ' dias'; }
      else if (c && !c.reativar && c.dias >= 3 && c.dias <= 30 && !l.avaliacao_pedida_em) {
        g = S.config.link_avaliacao ? 'avaliacao' : 'pos_venda';
        motivo = 'Comprou há ' + c.dias + ' dias: ' + (g === 'avaliacao' ? 'peça uma avaliação' : 'pergunte do resultado');
      }
      if (g && modeloPor(g)) out.push({ lead: l, gatilho: g, motivo: motivo, parado: parado });
    });
    return out.sort(function (a, b) { return b.parado - a.parado; });
  }

  /* ==================== API ==================== */

  function api(acao, dados) {
    var body = Object.assign({ acao: acao, token: S.token }, dados || {});
    return fetch(S.api, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // evita preflight CORS no Apps Script
      body: JSON.stringify(body),
      redirect: 'follow'
    }).then(function (r) {
      if (!r.ok) throw new Error('Falha de conexão (' + r.status + ').');
      return r.json();
    }).catch(function (err) {
      if (err && err.name === 'SyntaxError') throw new Error('A API não respondeu como esperado. Confira o endereço do App da Web.');
      if (err && /Failed to fetch|NetworkError|Load failed/i.test(err.message)) throw new Error('Sem conexão com a planilha. Verifique a internet.');
      throw err;
    }).then(function (res) {
      if (!res || !res.ok) {
        if (res && res.codigo === 'SESSAO') sair(true);
        throw new Error((res && res.erro) || 'Algo deu errado.');
      }
      return res;
    });
  }
  function falha(err) { toast(err.message || 'Algo deu errado.', true); }

  /* ==================== Ícones ==================== */

  function svg(p, fill) {
    return '<svg viewBox="0 0 24 24" ' + (fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + ' aria-hidden="true">' + p + '</svg>';
  }
  var I = {
    inicio: svg('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    agenda: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>'),
    funil: svg('<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="8" rx="1.5"/>'),
    leads: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
    clientes: svg('<path d="M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>'),
    relatorios: svg('<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>'),
    ajustes: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
    mais: svg('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'),
    novo: svg('<path d="M12 5v14M5 12h14"/>'),
    busca: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    zap: svg('<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/>', true),
    fone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>'),
    mail: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'),
    estrela: svg('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    seta: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    esq: svg('<path d="m15 18-6-6 6-6"/>'),
    dir: svg('<path d="m9 18 6-6-6-6"/>'),
    baixar: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
    subir: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
    arquivo: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'),
    lixo: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
    relogio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    alvo: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
    sacola: svg('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>'),
    globo: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    camera: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>'),
    google: svg('<path d="M21 12.2c0-.7-.1-1.3-.2-2H12v3.8h5.1a4.4 4.4 0 0 1-1.9 2.9v2.4h3.1c1.8-1.7 2.7-4.1 2.7-7.1Z"/><path d="M12 21c2.6 0 4.7-.9 6.3-2.3l-3.1-2.4c-.9.6-2 .9-3.2.9-2.5 0-4.6-1.7-5.3-3.9H3.5v2.5A9 9 0 0 0 12 21Z"/><path d="M6.7 13.3a5.4 5.4 0 0 1 0-3.5V7.3H3.5a9 9 0 0 0 0 8.1z"/><path d="M12 6.6c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9 9 0 0 0 3.5 7.3l3.2 2.5C7.4 8.3 9.5 6.6 12 6.6Z"/>', true),
    maos: svg('<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8"/>'),
    bandeira: svg('<path d="M4 22V4a1 1 0 0 1 1-1h12l-2 4 2 4H5"/>'),
    ponto: svg('<circle cx="12" cy="12" r="4"/>'),
    sino: svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
    celular: svg('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>'),
    sair: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    planilha: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>')
  };
  var CANAL_ICON = {
    'Landing page': ['ch-landing', I.globo], 'WhatsApp': ['ch-whatsapp', I.zap], 'Anúncio Meta': ['ch-meta', I.alvo], 'Instagram': ['ch-instagram', I.camera],
    'Indicação': ['ch-indicacao', I.maos], 'Telefone': ['ch-telefone', I.fone], 'Google': ['ch-google', I.google],
    'Feira / evento': ['ch-feira', I.bandeira], 'Importação': ['ch-importacao', I.subir], 'Outro': ['ch-outro', I.ponto]
  };
  var ETAPA_ICON = { 'Novo': I.novo, 'Em contato': I.zap, 'Orçamento enviado': I.arquivo, 'Negociação': I.maos };

  /* ==================== Telas de entrada ==================== */

  function telaConfig() {
    app.innerHTML =
      '<main class="auth"><div class="auth__card">' +
      '<img class="auth__logo" src="img/audace_logo_negative_240w.png" alt="Audace Galvânica" width="170" height="56">' +
      '<h1 class="auth__title">Conectar a planilha</h1>' +
      '<form data-form="config"><label class="field"><span>Endereço do App da Web</span>' +
      '<input class="input" name="api" type="url" required placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></label>' +
      '<p class="auth__note">Cole o endereço que o Google mostrou ao publicar o script. Ele fica salvo só neste navegador. Para valer para toda a equipe, coloque-o no arquivo <code>config.js</code>.</p>' +
      '<p class="auth__msg" data-msg></p><button class="btn btn--primary btn--block" type="submit">Conectar</button></form></div></main>';
  }

  function telaLogin(msg) {
    app.innerHTML =
      '<main class="auth"><div class="auth__card">' +
      '<img class="auth__logo" src="img/audace_logo_negative_240w.png" alt="Audace Galvânica" width="170" height="56">' +
      '<h1 class="auth__title">CRM de relacionamento</h1>' +
      '<form data-form="login">' +
      '<label class="field"><span>E-mail</span><input class="input" name="email" type="email" required autocomplete="username" inputmode="email"></label>' +
      '<label class="field"><span>Senha</span><input class="input" name="senha" type="password" required autocomplete="current-password"></label>' +
      '<p class="auth__msg" data-msg>' + esc(msg || '') + '</p>' +
      '<button class="btn btn--primary btn--block" type="submit">Entrar</button></form></div></main>';
    var f = app.querySelector('input[name="email"]');
    if (f) f.focus();
  }

  function telaCarregando() { app.innerHTML = '<div class="loading"><div class="spinner"></div><span>Carregando seus leads…</span></div>'; }

  /* ==================== Início ==================== */

  var VIEWS = ['inicio', 'agenda', 'funil', 'leads', 'clientes', 'relatorios', 'ajustes', 'mais'];

  function aplicarDados(r) {
    if (r.usuario) S.user = r.usuario;
    if (r.equipe) S.equipe = r.equipe;
    if (r.leads) S.leads = r.leads;
    if (r.pedidos) S.pedidos = r.pedidos;
    if (r.modelos) S.modelos = r.modelos;
    if (r.config) S.config = r.config;
    if ('whatsapp_api' in r) S.waApi = r.whatsapp_api;
    indexar();
  }

  function iniciar() {
    if (!S.api) return telaConfig();
    if (!S.token) return telaLogin();
    telaCarregando();
    api('iniciar').then(function (r) {
      aplicarDados(r);
      S.etapas = r.etapas; S.canais = r.canais; S.tipos = r.tipos_nota; S.banhos = r.banhos || []; S.gatilhos = r.gatilhos || []; S.planilha = r.planilha;
      S.sync = Date.now();
      if (!S.escopo) S.escopo = isAdmin() ? 'todos' : 'meus';
      S.calMes = hojeIso().slice(0, 7); S.calSel = hojeIso();
      var h = location.hash.replace('#', '');
      var leadHash = h.match(/^lead-(L[0-9a-f]+)$/);
      if (VIEWS.indexOf(h) >= 0) S.view = h;
      desenharShell();
      if (leadHash && acharLead(leadHash[1])) abrirLead(leadHash[1]);
    }).catch(function (err) {
      if (!S.token) return;
      app.innerHTML = '<div class="loading"><p>' + esc(err.message) + '</p><button class="btn" data-act="recarregar">Tentar de novo</button></div>';
    });
  }

  function sair(expirou) {
    S.token = ''; S.user = null; ls('token', null);
    fecharDrawer(true);
    telaLogin(expirou ? 'Sua sessão expirou. Entre de novo.' : '');
  }

  /* ==================== Estrutura ==================== */

  var TITULOS = { inicio: '', agenda: 'Agenda', funil: 'Funil de vendas', leads: 'Todos os leads', clientes: 'Clientes', relatorios: 'Relatórios', ajustes: 'Ajustes', mais: 'Mais opções' };

  function navItens() {
    return [
      { v: 'inicio', t: 'Início', i: I.inicio, n: contarPendentes() },
      { v: 'agenda', t: 'Agenda', i: I.agenda },
      { v: 'funil', t: 'Funil', i: I.funil },
      { v: 'leads', t: 'Leads', i: I.leads },
      { v: 'clientes', t: 'Clientes', i: I.clientes, n: paraReativar().length },
      { v: 'relatorios', t: 'Relatórios', i: I.relatorios },
      { v: 'ajustes', t: 'Ajustes', i: I.ajustes }
    ];
  }
  function navBtn(n, cur) {
    return '<button class="nav-btn" data-nav="' + n.v + '"' + (cur ? ' aria-current="page"' : '') + '>' + n.i + '<span>' + n.t + '</span>' +
      (n.n ? '<span class="count" aria-label="' + n.n + ' pendentes">' + n.n + '</span>' : '') + '</button>';
  }
  function navHtml() { return navItens().map(function (n) { return navBtn(n, S.view === n.v); }).join(''); }
  function tabHtml() {
    var itens = navItens().slice(0, 4).concat([{ v: 'mais', t: 'Mais', i: I.mais }]);
    var cur = ['clientes', 'relatorios', 'ajustes', 'mais'].indexOf(S.view) >= 0 ? 'mais' : S.view;
    return itens.map(function (n) { return navBtn(n, cur === n.v); }).join('');
  }

  function desenharShell() {
    app.innerHTML =
      '<div class="shell">' +
      '<aside class="side" aria-label="Menu">' +
      '<div class="side__brand"><img class="side__logo" src="img/audace_logo_negative_240w.png" alt="Audace Galvânica" width="150" height="50">' +
      '<div class="side__who"><div class="side__name">' + esc(S.user.nome) + '</div><div class="side__role">' + esc(S.user.perfil) + '</div></div></div>' +
      '<nav class="side__nav" data-nav-side>' + navHtml() + '</nav>' +
      '<div class="minical" data-minical>' + miniCalHtml() + '</div>' +
      '<div class="side__foot">' +
      (S.planilha ? '<a class="linkbtn" href="' + esc(S.planilha) + '" target="_blank" rel="noopener">Abrir planilha</a>' : '') +
      '<button class="linkbtn" data-act="instalar"' + (S.instalar ? '' : ' hidden') + '>Instalar app</button>' +
      '<button class="linkbtn" data-act="sair">Sair</button></div>' +
      '</aside>' +
      '<div class="main">' +
      '<header class="top">' +
      '<div class="top__titles"><h1 data-title></h1><div class="top__sub" data-sub></div></div>' +
      '<div class="top__search">' + I.busca + '<label class="sr-only" for="busca">Buscar lead</label>' +
      '<input class="input" id="busca" type="search" placeholder="Buscar nome, empresa, cidade, WhatsApp ou etiqueta" value="' + esc(S.busca) + '" autocomplete="off"></div>' +
      '<button class="btn btn--primary btn--new" data-act="novo" aria-label="Novo lead">' + I.novo + '<span>Novo lead</span></button>' +
      '</header>' +
      '<section class="content" data-content></section>' +
      '</div>' +
      '<nav class="tabbar" data-nav-tab aria-label="Menu">' + tabHtml() + '</nav>' +
      '</div>';
    desenharView();
  }

  function saudacao() {
    var h = Number(new Intl.DateTimeFormat('en', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
    return (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + primeiroNome(S.user.nome);
  }

  function atualizarMoldura() {
    var side = app.querySelector('[data-nav-side]');
    if (!side) return;
    side.innerHTML = navHtml();
    app.querySelector('[data-nav-tab]').innerHTML = tabHtml();
    app.querySelector('[data-minical]').innerHTML = miniCalHtml();
    app.querySelector('[data-title]').textContent = S.view === 'inicio' ? saudacao() : TITULOS[S.view];
    var hoje = new Date().toLocaleDateString('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
    app.querySelector('[data-sub]').textContent = S.view === 'inicio' ? hoje.charAt(0).toUpperCase() + hoje.slice(1) + (S.sync ? ' · atualizado ' + atras(new Date(S.sync).toISOString()) : '') : '';
    var inst = app.querySelector('[data-act="instalar"]');
    if (inst) inst.hidden = !S.instalar;
  }

  function irPara(v) {
    S.view = v;
    if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
    desenharView();
    window.scrollTo(0, 0);
  }

  function desenharView() {
    var c = app.querySelector('[data-content]');
    if (!c) return;
    atualizarMoldura();
    var f = { inicio: viewInicio, agenda: viewAgenda, funil: viewFunil, leads: viewLeads, clientes: viewClientes, relatorios: viewRelatorios, ajustes: viewAjustes, mais: viewMais }[S.view] || viewInicio;
    c.innerHTML = f();
    aplicarDinamicos(c);
  }

  /* Larguras e porcentagens via CSSOM (a política de segurança não permite estilo dentro do HTML) */
  function aplicarDinamicos(raiz) {
    raiz.querySelectorAll('[data-w]').forEach(function (el) {
      var f = Number(el.getAttribute('data-w')) / 100;
      el.style.width = el.classList.contains('bar__fill') ? 'calc((100% - 72px) * ' + f + ')' : (f * 100) + '%';
    });
    raiz.querySelectorAll('[data-p]').forEach(function (el) { el.style.setProperty('--p', el.getAttribute('data-p') + '%'); });
  }

  /* ==================== Filtros comuns ==================== */

  function noEscopo(l) { return S.escopo !== 'meus' || l.responsavel === S.user.email || !l.responsavel; }
  function casaBusca(l) {
    var q = S.busca.trim().toLowerCase();
    if (!q) return true;
    var alvo = [l.nome, l.empresa, l.cidade, l.email, l.whatsapp, l.necessidade, l.observacoes, l.etiquetas].join(' ').toLowerCase();
    var qd = digits(q);
    return alvo.indexOf(q) >= 0 || (qd.length >= 4 && digits(l.whatsapp).indexOf(qd) >= 0);
  }
  function escopoHtml() {
    return '<div class="seg" role="group" aria-label="Quais leads mostrar">' +
      '<button data-escopo="meus" aria-pressed="' + (S.escopo === 'meus') + '">Meus</button>' +
      '<button data-escopo="todos" aria-pressed="' + (S.escopo !== 'meus') + '">Todos</button></div>';
  }
  function contarPendentes() {
    var hoje = hojeIso();
    return S.leads.filter(function (l) {
      return aberto(l) && noEscopo(l) && ((l.proxima_data && l.proxima_data <= hoje) || (!l.proxima_data && l.etapa === 'Novo'));
    }).length;
  }
  function paraReativar() {
    return S.leads.filter(noEscopo).map(function (l) { return { lead: l, c: cliente(l) }; })
      .filter(function (x) { return x.c && x.c.reativar; })
      .sort(function (a, b) { return (b.c.dias - b.c.intervalo) - (a.c.dias - a.c.intervalo); });
  }

  /* ==================== Peças reutilizáveis ==================== */

  function opcoes(lista, atual, vazio) {
    return (vazio ? '<option value="">' + esc(vazio) + '</option>' : '') + lista.map(function (o) {
      var v = typeof o === 'string' ? o : o.v, t = typeof o === 'string' ? o : o.t;
      return '<option value="' + esc(v) + '"' + (String(atual) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }
  function ring(l) {
    return '<span class="ring" data-etapa="' + esc(l.etapa) + '" data-p="' + (PROGRESSO[l.etapa] || 10) + '" title="' + esc(l.etapa) + '"><span>' + esc(iniciais(l.nome)) + '</span></span>';
  }
  function zapBtn(l, cls) {
    if (!digits(l.whatsapp)) return '';
    return '<button class="' + (cls || 'icon-btn icon-btn--zap') + '" data-zap-menu="' + esc(l.id) + '" aria-label="WhatsApp de ' + esc(l.nome) + '">' + I.zap + (cls ? 'WhatsApp' : '') + '</button>';
  }
  function linhaLead(l, meta, lado) {
    var ag = agenda(l);
    return '<li class="row" data-lead="' + esc(l.id) + '" tabindex="0">' + ring(l) +
      '<div class="row__main"><div class="row__name">' + esc(l.nome) + '</div><div class="row__meta">' + esc(meta || [l.empresa, l.proxima_acao].filter(Boolean).join(' · ') || l.etapa) + '</div></div>' +
      '<div class="row__side">' + (lado !== undefined ? lado : (ag ? '<span class="pill pill--plain pill--' + ag.tipo + '">' + esc(ag.txt) + '</span>' : '')) + zapBtn(l) + '</div></li>';
  }
  function cartaoLista(titulo, dica, lista, vazio, render, link) {
    return '<div class="card"><div class="card__head"><h2>' + esc(titulo) + '</h2>' +
      (link ? '<button class="card__link" data-nav="' + link[0] + '">' + esc(link[1]) + '</button>' : '<span class="hint">' + esc(dica) + '</span>') + '</div>' +
      (lista.length ? '<ul class="rows">' + lista.map(render).join('') + '</ul>' : '<div class="empty">' + esc(vazio) + '</div>') + '</div>';
  }
  function tile(rotulo, valor, rodape, icone, nav, alerta) {
    return '<button class="tile' + (alerta ? ' is-alert' : '') + '" data-nav="' + nav + '"><span class="tile__icon">' + icone + '</span>' +
      '<span class="tile__label">' + esc(rotulo) + '</span><span class="tile__value">' + esc(valor) + '</span>' +
      '<span class="tile__foot"><span>' + esc(rodape) + '</span>' + I.seta + '</span></button>';
  }
  function mesAtual() { return hojeIso().slice(0, 7); }
  function mesAnterior(ym) { var d = new Date(ym + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); }
  function ultimosMeses(n) { var out = [], m = mesAtual(); for (var i = 0; i < n; i++) { out.unshift(m); m = mesAnterior(m); } return out; }
  function mesDe(iso) { return iso ? isoDia(new Date(iso)).slice(0, 7) : ''; }
  function tempoResposta(lista) {
    var hs = lista.filter(function (l) { return l.primeiro_contato_em && l.criado_em; })
      .map(function (l) { return (new Date(l.primeiro_contato_em) - new Date(l.criado_em)) / 36e5; }).filter(function (h) { return h >= 0; });
    return hs.length ? hs.reduce(function (a, b) { return a + b; }, 0) / hs.length : null;
  }

  /* ==================== Início (painel) ==================== */

  function viewInicio() {
    var hoje = hojeIso(), mes = mesAtual(), ant = mesAnterior(mes);
    var leadsMes = S.leads.filter(function (l) { return mesDe(l.criado_em) === mes; }).length;
    var leadsAnt = S.leads.filter(function (l) { return mesDe(l.criado_em) === ant; }).length;
    var pedMes = S.pedidos.filter(function (p) { return p.data && p.data.slice(0, 7) === mes; });
    var fatMes = pedMes.reduce(function (s, p) { return s + p.valor; }, 0);
    var desde90 = new Date(Date.now() - 90 * 864e5).toISOString();
    var ganhos = S.leads.filter(function (l) { return l.etapa === 'Fechado' && l.fechado_em >= desde90; }).length;
    var perdidos = S.leads.filter(function (l) { return l.etapa === 'Perdido' && l.fechado_em >= desde90; }).length;
    var conv = ganhos + perdidos ? Math.round(ganhos / (ganhos + perdidos) * 100) : 0;
    var desde30 = new Date(Date.now() - 30 * 864e5).toISOString();
    var resp = tempoResposta(S.leads.filter(function (l) { return l.criado_em >= desde30; }));
    var delta = leadsAnt ? Math.round((leadsMes - leadsAnt) / leadsAnt * 100) : null;

    var base = S.leads.filter(function (l) { return aberto(l) && noEscopo(l) && casaBusca(l); });
    var hojeLista = base.filter(function (l) { return l.proxima_data && l.proxima_data <= hoje; })
      .sort(function (a, b) { return a.proxima_data < b.proxima_data ? -1 : 1; });
    var novos = base.filter(function (l) { return l.etapa === 'Novo' && !l.proxima_data; })
      .sort(function (a, b) { return a.criado_em < b.criado_em ? -1 : 1; });
    var semPasso = base.filter(function (l) { return l.etapa !== 'Novo' && !l.proxima_data; });
    var sug = sugestoes(S.leads.filter(function (l) { return noEscopo(l) && casaBusca(l); }));
    var reat = paraReativar().filter(function (x) { return casaBusca(x.lead); });

    var abertos = S.leads.filter(function (l) { return aberto(l) && noEscopo(l); });
    var etapasAbertas = S.etapas.filter(function (e) { return e !== 'Fechado' && e !== 'Perdido'; });

    return '<div class="toolbar">' + escopoHtml() + '<span class="muted">' + (S.escopo === 'meus' ? 'Seus leads e os ainda sem responsável.' : 'Leads de toda a equipe.') + '</span></div>' +
      '<div class="grid g-4">' +
      tile('Leads no mês', leadsMes, delta === null ? leadsAnt + ' no mês passado' : (delta >= 0 ? '+' : '') + delta + '% vs mês passado', I.leads, 'leads') +
      tile('Vendas no mês', reais(fatMes), pedMes.length + (pedMes.length === 1 ? ' pedido registrado' : ' pedidos registrados'), I.sacola, 'clientes') +
      tile('Conversão (90 dias)', conv + '%', ganhos + ' ganhos de ' + (ganhos + perdidos) + ' decididos', I.alvo, 'relatorios') +
      tile('1ª resposta (30 dias)', horas(resp), 'tempo médio até o 1º contato', I.relogio, 'relatorios', resp !== null && resp > 2) +
      '</div>' +
      '<div class="grid g-main">' +
      cartaoLista('Agenda de hoje', '', hojeLista, 'Nenhum retorno para hoje. Bom trabalho!', function (l) {
        return linhaLead(l, [l.proxima_acao || 'Retornar', l.empresa].filter(Boolean).join(' · '));
      }, ['agenda', 'Ver agenda']) +
      '<div class="card"><div class="card__head"><h2>Funil agora</h2><button class="card__link" data-nav="funil">Abrir funil</button></div>' +
      '<ul class="plist">' + etapasAbertas.map(function (e) {
        var lista = abertos.filter(function (l) { return l.etapa === e; });
        var pct = abertos.length ? Math.round(lista.length / abertos.length * 100) : 0;
        var soma = lista.reduce(function (s, l) { return s + (Number(l.valor_estimado) || 0); }, 0);
        return '<li data-etapa="' + esc(e) + '"><span class="plist__icon">' + (ETAPA_ICON[e] || I.ponto) + '</span>' +
          '<div><div class="plist__bar"><i data-w="' + Math.max(pct, 2) + '"></i></div><div class="plist__label">' + esc(e) + '</div></div>' +
          '<div class="plist__val">' + lista.length + (soma ? '<small>' + reais(soma) + '</small>' : '<small>' + pct + '%</small>') + '</div></li>';
      }).join('') + '</ul></div>' +
      '</div>' +
      '<div class="grid g-chart">' + cartaoGrafico() + cartaoOrigens() + '</div>' +
      '<div class="grid g-2">' +
      cartaoLista('Novos aguardando contato', 'mais antigos primeiro', novos, 'Nenhum lead novo esperando.', function (l) {
        return linhaLead(l, 'Chegou ' + atras(l.criado_em) + ' · ' + [l.canal, l.volume].filter(Boolean).join(' · '));
      }) +
      cartaoLista('Sugestões de acompanhamento', sug.length + ' sugestão(ões)', sug.slice(0, 8), 'Nada para cobrar agora.', function (s) {
        var m = modeloPor(s.gatilho);
        return linhaLead(s.lead, s.motivo, '<a class="btn btn--sm btn--zap" href="' + esc(waLink(s.lead, preencher(m.texto, s.lead))) + '" target="_blank" rel="noopener" data-zap-send="' + esc(s.lead.id) + '" data-modelo="' + esc(m.id) + '">Enviar</a>');
      }) +
      cartaoLista('Clientes para reativar', 'recompra atrasada', reat.slice(0, 8), 'Todos os clientes estão comprando em dia.', function (x) {
        var m = modeloPor('reativacao');
        return linhaLead(x.lead, 'Último pedido há ' + x.c.dias + ' dias · costuma comprar a cada ' + x.c.intervalo,
          m ? '<a class="btn btn--sm btn--zap" href="' + esc(waLink(x.lead, preencher(m.texto, x.lead))) + '" target="_blank" rel="noopener" data-zap-send="' + esc(x.lead.id) + '" data-modelo="' + esc(m.id) + '">Reativar</a>' : '');
      }) +
      cartaoLista('Sem próximo passo', 'todo lead aberto precisa de data', semPasso, 'Todos os leads em aberto têm próximo passo.', function (l) {
        return linhaLead(l, l.etapa + ' · mexido ' + atras(l.atualizado_em));
      }) +
      '</div>';
  }

  /* Gráfico de linhas: leads recebidos e vendas fechadas por mês (12 meses) */
  function cartaoGrafico() {
    var meses = ultimosMeses(12);
    var leads = meses.map(function (m) { return S.leads.filter(function (l) { return mesDe(l.criado_em) === m; }).length; });
    var vendas = meses.map(function (m) { return S.leads.filter(function (l) { return l.etapa === 'Fechado' && mesDe(l.fechado_em) === m; }).length; });
    var W = 640, H = 230, L = 34, R = 64, T = 14, B = 28;
    var max = Math.max(4, Math.max.apply(null, leads.concat(vendas)));
    var passo = Math.ceil(max / 4); max = passo * 4;
    var x = function (i) { return L + i * (W - L - R) / (meses.length - 1); };
    var y = function (v) { return T + (H - T - B) * (1 - v / max); };
    var caminho = function (vals) {
      var pts = vals.map(function (v, i) { return [x(i), y(v)]; });
      var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        var c1y = Math.min(y(0), Math.max(T, p1[1] + (p2[1] - p0[1]) / 6));
        var c2y = Math.min(y(0), Math.max(T, p2[1] - (p3[1] - p1[1]) / 6));
        d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
      }
      return d;
    };
    var linhaL = caminho(leads), linhaV = caminho(vendas);
    var grade = '';
    for (var g = 0; g <= 4; g++) {
      var v = passo * g;
      grade += '<line class="gridline" x1="' + L + '" x2="' + (W - R + 8) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="axis" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    }
    var rotulos = meses.map(function (m, i) { return '<text class="axis" x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(mesNome(m, true)) + '</text>'; }).join('');
    var w = (W - L - R) / (meses.length - 1);
    var hits = meses.map(function (m, i) { return '<rect class="hit" data-hit="' + i + '" x="' + (x(i) - w / 2) + '" y="' + T + '" width="' + w + '" height="' + (H - T - B) + '"/>'; }).join('');
    var u = meses.length - 1;
    var yl = y(leads[u]), yv = y(vendas[u]);
    if (Math.abs(yl - yv) < 14) { if (yl <= yv) yv = yl + 14; else yl = yv + 14; }
    S.grafico = { meses: meses, leads: leads, vendas: vendas, x: meses.map(function (m, i) { return x(i) / W; }), yl: leads.map(function (v) { return y(v); }), yv: vendas.map(function (v) { return y(v); }), W: W, H: H };
    return '<div class="card"><div class="card__head"><h2>Leads e vendas</h2><span class="muted">últimos 12 meses</span>' +
      '<div class="legend"><span><i></i>Leads recebidos</span><span><i class="k2"></i>Vendas fechadas</span></div></div>' +
      '<div class="chart" data-chart><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Leads recebidos e vendas fechadas por mês nos últimos 12 meses">' +
      grade + rotulos +
      '<path class="area s1" d="' + linhaL + ' L' + x(u) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + ' Z"/>' +
      '<path class="line s1" d="' + linhaL + '"/><path class="line s2" d="' + linhaV + '"/>' +
      '<circle class="dot s1" cx="' + x(u) + '" cy="' + y(leads[u]) + '" r="4.5"/><circle class="dot s2" cx="' + x(u) + '" cy="' + y(vendas[u]) + '" r="4.5"/>' +
      '<text class="endlabel" x="' + (x(u) + 9) + '" y="' + (yl + 4) + '">' + leads[u] + (leads[u] === 1 ? ' lead' : ' leads') + '</text>' +
      '<text class="endlabel" x="' + (x(u) + 9) + '" y="' + (yv + 4) + '">' + vendas[u] + (vendas[u] === 1 ? ' venda' : ' vendas') + '</text>' +
      '<g data-cross></g>' + hits + '</svg><div class="chart__tip" data-tip hidden></div></div></div>';
  }

  function mostrarDica(i) {
    var g = S.grafico, ch = app.querySelector('[data-chart]');
    if (!g || !ch) return;
    var px = g.x[i] * g.W;
    ch.querySelector('[data-cross]').innerHTML = '<line class="cross" x1="' + px + '" x2="' + px + '" y1="14" y2="' + (g.H - 28) + '"/>' +
      '<circle class="dot s1" cx="' + px + '" cy="' + g.yl[i] + '" r="5"/><circle class="dot s2" cx="' + px + '" cy="' + g.yv[i] + '" r="5"/>';
    var tip = ch.querySelector('[data-tip]');
    tip.innerHTML = '<b>' + esc(cap(mesNome(g.meses[i]))) + '</b><br><i class="k1"></i>' + g.leads[i] + ' leads recebidos<br><i class="k2"></i>' + g.vendas[i] + ' vendas fechadas';
    tip.hidden = false;
    var w = ch.clientWidth - 32;
    var left = Math.max(96, Math.min(16 + g.x[i] * w, ch.clientWidth - 96));
    tip.style.left = left + 'px';
    tip.style.top = Math.max(0, (Math.min(g.yl[i], g.yv[i]) / g.H) * (w * g.H / g.W) - 78) + 'px';
  }
  function esconderDica() {
    var ch = app.querySelector('[data-chart]');
    if (!ch) return;
    ch.querySelector('[data-cross]').innerHTML = '';
    ch.querySelector('[data-tip]').hidden = true;
  }

  function cartaoOrigens() {
    var desde = new Date(Date.now() - 90 * 864e5).toISOString();
    var lista = S.leads.filter(function (l) { return l.criado_em >= desde; });
    var cont = contar(lista, function (l) { return l.canal; });
    return '<div class="card"><div class="card__head"><h2>Origem dos leads</h2><span class="hint">90 dias</span></div>' +
      (cont.length ? '<ul class="olist">' + cont.slice(0, 6).map(function (c) {
        var ic = CANAL_ICON[c.k] || CANAL_ICON.Outro;
        return '<li><span class="olist__icon ' + ic[0] + '">' + ic[1] + '</span><span class="olist__name">' + esc(c.k) + '</span>' +
          '<span class="olist__n">' + c.n + '</span><span class="olist__pct">' + Math.round(c.n / lista.length * 100) + '%</span></li>';
      }).join('') + '</ul>' : '<div class="empty">Sem leads nos últimos 90 dias.</div>') + '</div>';
  }

  /* ==================== Agenda e calendários ==================== */

  function semanasDoMes(ym) {
    var ini = new Date(ym + '-01T12:00:00Z');
    var dia = new Date(ini); dia.setUTCDate(1 - ini.getUTCDay());
    var semanas = [];
    for (var s = 0; s < 6; s++) {
      var linha = [];
      for (var d = 0; d < 7; d++) { linha.push(dia.toISOString().slice(0, 10)); dia.setUTCDate(dia.getUTCDate() + 1); }
      semanas.push(linha);
      if (dia.toISOString().slice(0, 7) !== ym && s >= 3) break;
    }
    return semanas;
  }
  function eventos() {
    var ev = {}, hoje = hojeIso();
    var add = function (d, tipo, item) { (ev[d] = ev[d] || { retornos: [], pedidos: [], recompras: [] })[tipo].push(item); };
    S.leads.forEach(function (l) {
      if (!noEscopo(l)) return;
      if (aberto(l) && l.proxima_data) add(l.proxima_data, 'retornos', l);
      var c = cliente(l);
      if (c && l.etapa !== 'Perdido' && c.previsto >= hoje) add(c.previsto, 'recompras', { lead: l, c: c });
    });
    S.pedidos.forEach(function (p) { var l = acharLead(p.lead_id); if (l && noEscopo(l) && p.data) add(p.data, 'pedidos', { lead: l, p: p }); });
    return ev;
  }

  function miniCalHtml() {
    var ym = S.calMes || mesAtual(), hoje = hojeIso(), ev = eventos();
    var sel = new Date((S.calSel || hoje) + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(/\./g, '');
    return '<div class="minical__head"><p class="minical__title">' + esc(sel.charAt(0).toUpperCase() + sel.slice(1)) + '</p>' +
      '<button class="cal-nav" data-cal-mes="-1" aria-label="Mês anterior">' + I.esq + '</button><button class="cal-nav" data-cal-mes="1" aria-label="Próximo mês">' + I.dir + '</button></div>' +
      '<div class="minical__month">' + esc(cap(mesNome(ym))) + '</div>' +
      '<div class="minical__grid">' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (d) { return '<span class="minical__dow">' + d + '</span>'; }).join('') +
      semanasDoMes(ym).map(function (s) {
        return s.map(function (d) {
          var e = ev[d];
          var cls = 'minical__day' + (d.slice(0, 7) !== ym ? ' is-out' : '') + (d === hoje ? ' is-today' : '') + (d === S.calSel ? ' is-sel' : '');
          var dots = e ? '<span class="dots">' + (e.retornos.length ? '<i></i>' : '') + (e.pedidos.length ? '<i class="p"></i>' : '') + '</span>' : '';
          return '<button class="' + cls + '" data-dia="' + d + '" aria-label="' + esc(dataBrAno(d)) + (e ? ', com compromissos' : '') + '">' + Number(d.slice(8)) + dots + '</button>';
        }).join('');
      }).join('') + '</div>';
  }

  function viewAgenda() {
    var ym = S.calMes, hoje = hojeIso(), ev = eventos();
    var sel = S.calSel, e = ev[sel] || { retornos: [], pedidos: [], recompras: [] };
    var atrasados = sel === hoje ? S.leads.filter(function (l) { return aberto(l) && noEscopo(l) && l.proxima_data && l.proxima_data < hoje; }) : [];
    var titulo = new Date(sel + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    var grade = semanasDoMes(ym).map(function (s) {
      return s.map(function (d) {
        var x = ev[d] || { retornos: [], pedidos: [], recompras: [] };
        var chips = x.retornos.map(function (l) { return '<span class="chip' + (d < hoje ? ' chip--late' : '') + '" data-etapa="' + esc(l.etapa) + '">' + esc(primeiroNome(l.nome) + (l.empresa ? ' · ' + l.empresa : '')) + '</span>'; })
          .concat(x.pedidos.map(function (o) { return '<span class="chip chip--pedido">' + esc('Pedido · ' + primeiroNome(o.lead.nome)) + '</span>'; }))
          .concat(x.recompras.map(function (o) { return '<span class="chip chip--recompra">' + esc('Recompra · ' + primeiroNome(o.lead.nome)) + '</span>'; }));
        var mais = chips.length > 3 ? '<span class="chip chip--more">+' + (chips.length - 3) + '</span>' : '';
        var dots = '<span class="cal__dots">' + x.retornos.map(function () { return '<i' + (d < hoje ? ' class="l"' : '') + '></i>'; }).join('') + x.pedidos.map(function () { return '<i class="p"></i>'; }).join('') + '</span>';
        return '<button class="cal__day' + (d.slice(0, 7) !== ym ? ' is-out' : '') + (d === hoje ? ' is-today' : '') + (d === sel ? ' is-sel' : '') + '" data-dia="' + d + '" aria-label="' + esc(dataBrAno(d)) + '">' +
          '<span class="cal__n">' + Number(d.slice(8)) + '</span>' + chips.slice(0, 3).join('') + mais + dots + '</button>';
      }).join('');
    }).join('');
    var bloco = function (tit, itens, render) { return itens.length ? '<h3 class="section-title">' + tit + '</h3><ul class="rows">' + itens.map(render).join('') + '</ul>' : ''; };
    var vazio = !e.retornos.length && !e.pedidos.length && !e.recompras.length && !atrasados.length;
    return '<div class="toolbar"><div class="seg" role="group" aria-label="Mês"><button data-cal-mes="-1" aria-label="Mês anterior">‹</button>' +
      '<button data-cal-hoje aria-pressed="' + (ym === mesAtual()) + '">Hoje</button><button data-cal-mes="1" aria-label="Próximo mês">›</button></div>' +
      '<h2>' + esc(cap(mesNome(ym))) + '</h2><div class="grow">' + escopoHtml() + '</div></div>' +
      '<div class="agenda"><div class="card"><div class="card__head"><h2>Calendário</h2><span class="hint">retornos, pedidos e recompras previstas</span></div>' +
      '<div class="cal"><div class="cal__grid">' + ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(function (d) { return '<span class="cal__dow">' + d + '</span>'; }).join('') + grade + '</div></div>' +
      '<div class="cal__legend"><span><i></i>Retorno</span><span><i class="l"></i>Atrasado</span><span><i class="p"></i>Pedido</span><span><i class="r"></i>Recompra prevista</span></div></div>' +
      '<div class="card"><div class="card__head"><h2>' + esc(cap(titulo)) + '</h2></div><div class="card__body form-stack">' +
      (vazio ? '<div class="empty">Nada marcado para este dia.</div>' : '') +
      bloco('Atrasados', atrasados, function (l) { return linhaLead(l, 'Era para ' + dataBr(l.proxima_data) + ' · ' + (l.proxima_acao || l.etapa), ''); }) +
      bloco('Retornos', e.retornos, function (l) { return linhaLead(l, l.proxima_acao || l.etapa, ''); }) +
      bloco('Pedidos', e.pedidos, function (o) { return linhaLead(o.lead, o.p.banho + (o.p.quilos ? ' · ' + kg(o.p.quilos) : '') + (o.p.valor ? ' · ' + reais(o.p.valor) : ''), ''); }) +
      bloco('Recompras previstas', e.recompras, function (o) { return linhaLead(o.lead, 'Compra a cada ' + o.c.intervalo + ' dias · último em ' + dataBr(o.c.ultimo), ''); }) +
      '</div></div></div>';
  }

  /* ==================== Funil ==================== */

  function viewFunil() {
    var limite = new Date(Date.now() - 30 * 864e5).toISOString();
    var base = S.leads.filter(function (l) { return noEscopo(l) && casaBusca(l); });
    return '<div class="toolbar">' + escopoHtml() +
      '<span class="muted">Arraste os cartões entre as colunas. No celular, toque no lead e escolha a etapa. Fechados e perdidos: últimos 30 dias.</span></div>' +
      '<div class="board">' + S.etapas.map(function (et) {
        var lista = base.filter(function (l) { return l.etapa === et && (aberto(l) || (l.fechado_em || l.atualizado_em) >= limite); })
          .sort(function (a, b) {
            var ka = a.proxima_data || '9999', kb = b.proxima_data || '9999';
            return ka === kb ? (a.atualizado_em < b.atualizado_em ? 1 : -1) : (ka < kb ? -1 : 1);
          });
        var soma = lista.reduce(function (s, l) { return s + (Number(l.valor_estimado) || 0); }, 0);
        return '<section class="col" data-col="' + esc(et) + '" data-etapa="' + esc(et) + '" aria-label="' + esc(et) + '">' +
          '<div class="col__head"><span class="dot"></span><h2>' + esc(et) + '</h2><span class="col__count">' + lista.length + '</span></div>' +
          (soma ? '<div class="col__sum">' + reais(soma) + ' em potencial</div>' : '') +
          '<div class="col__list">' + (lista.length ? lista.map(cartao).join('') : '<div class="empty">Vazio</div>') + '</div></section>';
      }).join('') + '</div>';
  }

  function cartao(l) {
    var ag = agenda(l), tags = tagsDe(l);
    return '<article class="lead-card" draggable="true" data-lead="' + esc(l.id) + '" data-etapa="' + esc(l.etapa) + '" tabindex="0">' +
      '<div class="lead-card__name">' + esc(l.nome) + '</div>' +
      (l.empresa || l.cidade ? '<div class="lead-card__co">' + esc([l.empresa, l.cidade].filter(Boolean).join(' · ')) + '</div>' : '') +
      (tags.length ? '<div class="tags">' + tags.slice(0, 3).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="lead-card__meta">' + (l.valor_estimado ? '<strong class="num">' + reais(l.valor_estimado) + '</strong>' : '') + (l.volume ? '<span>' + esc(l.volume) + '</span>' : '') + (l.canal ? '<span>· ' + esc(l.canal) + '</span>' : '') + '</div>' +
      '<div class="lead-card__foot">' +
      (ag ? '<span class="pill pill--plain pill--' + ag.tipo + '">' + esc(ag.txt) + '</span>' :
        (l.etapa === 'Perdido' && l.motivo_perda ? '<span class="pill pill--plain">' + esc(l.motivo_perda) + '</span>' : '<span></span>')) +
      '<span class="avatar' + (l.responsavel ? '' : ' avatar--none') + '" title="' + esc(l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável') + '">' +
      esc(l.responsavel ? iniciais(nomeResp(l.responsavel)) : '?') + '</span></div></article>';
  }

  /* ==================== Leads ==================== */

  function todasTags() {
    var m = {};
    TAGS_PADRAO.forEach(function (t) { m[t.toLowerCase()] = t; });
    S.leads.forEach(function (l) { tagsDe(l).forEach(function (t) { if (!m[t.toLowerCase()]) m[t.toLowerCase()] = t; }); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });
  }

  function filtrarLista() {
    var f = S.filtros;
    return S.leads.filter(function (l) {
      if (!casaBusca(l)) return false;
      if (f.etapa === 'abertos' && !aberto(l)) return false;
      if (f.etapa && f.etapa !== 'abertos' && l.etapa !== f.etapa) return false;
      if (f.resp === '-' && l.responsavel) return false;
      if (f.resp && f.resp !== '-' && l.responsavel !== f.resp) return false;
      if (f.canal && l.canal !== f.canal) return false;
      if (f.tag && tagsDe(l).map(function (t) { return t.toLowerCase(); }).indexOf(f.tag.toLowerCase()) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.criado_em < b.criado_em ? 1 : -1; });
  }

  function viewLeads() {
    var lista = filtrarLista(), f = S.filtros;
    var resp = S.equipe.map(function (u) { return { v: u.email, t: u.nome }; }).concat([{ v: '-', t: 'Sem responsável' }]);
    return '<div class="toolbar">' +
      '<label class="sr-only" for="f-etapa">Etapa</label><select class="select" id="f-etapa" data-filtro="etapa">' + opcoes([{ v: 'abertos', t: 'Em aberto' }].concat(S.etapas), f.etapa, 'Todas as etapas') + '</select>' +
      '<label class="sr-only" for="f-resp">Responsável</label><select class="select" id="f-resp" data-filtro="resp">' + opcoes(resp, f.resp, 'Todos os responsáveis') + '</select>' +
      '<label class="sr-only" for="f-canal">Canal</label><select class="select" id="f-canal" data-filtro="canal">' + opcoes(S.canais, f.canal, 'Todos os canais') + '</select>' +
      '<label class="sr-only" for="f-tag">Etiqueta</label><select class="select" id="f-tag" data-filtro="tag">' + opcoes(todasTags(), f.tag, 'Todas as etiquetas') + '</select>' +
      '<div class="grow">' + (isAdmin() ? '<button class="btn" data-ajustes="importar">' + I.subir + 'Importar</button>' : '') +
      '<button class="btn" data-act="csv">' + I.baixar + 'Exportar</button></div></div>' +
      '<div class="card"><div class="card__head"><h2>' + lista.length + ' lead(s)</h2><span class="hint">mais recentes primeiro</span></div>' +
      (lista.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nome</th><th>Etapa</th><th>Próximo passo</th><th>Canal</th><th>Etiquetas</th><th>Responsável</th><th class="num">Valor</th><th>Entrada</th></tr></thead><tbody>' +
        lista.map(function (l) {
          var ag = agenda(l);
          return '<tr data-lead="' + esc(l.id) + '" tabindex="0">' +
            '<td><div class="strong">' + esc(l.nome) + '</div><div class="muted">' + esc([l.empresa, l.cidade].filter(Boolean).join(' · ')) + '</div></td>' +
            '<td><span class="pill" data-etapa="' + esc(l.etapa) + '">' + esc(l.etapa) + '</span></td>' +
            '<td>' + (ag ? '<span class="pill pill--plain pill--' + ag.tipo + '">' + esc(ag.txt) + '</span>' : '<span class="muted">' + esc(l.motivo_perda || '') + '</span>') +
            (l.proxima_acao && aberto(l) ? '<div class="muted">' + esc(l.proxima_acao) + '</div>' : '') + '</td>' +
            '<td>' + esc(l.canal) + '</td><td><div class="tags">' + tagsDe(l).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div></td>' +
            '<td>' + esc(l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável') + '</td>' +
            '<td class="num">' + (l.valor_estimado ? reais(l.valor_estimado) : '') + '</td>' +
            '<td class="muted">' + esc(atras(l.criado_em)) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">Nenhum lead com esses filtros.</div>') + '</div>';
  }

  function baixarArquivo(nome, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function exportarCsv() {
    var cols = [['Nome', 'nome'], ['WhatsApp', 'whatsapp'], ['E-mail', 'email'], ['Empresa', 'empresa'], ['Cidade', 'cidade'],
      ['Etapa', 'etapa'], ['Responsável', 'responsavel'], ['Canal', 'canal'], ['Etiquetas', 'etiquetas'], ['Momento', 'momento'], ['Volume', 'volume'],
      ['Necessidade', 'necessidade'], ['Valor estimado', 'valor_estimado'], ['Próximo passo', 'proxima_acao'], ['Data do retorno', 'proxima_data'],
      ['Motivo da perda', 'motivo_perda'], ['Criado em', 'criado_em'], ['Campanha', 'utm_campaign'], ['Origem', 'origem'], ['Observações', 'observacoes']];
    var linhas = [cols.map(function (c) { return c[0]; })].concat(filtrarLista().map(function (l) {
      return cols.map(function (c) {
        var v = l[c[1]];
        if (c[1] === 'responsavel') v = v ? nomeResp(v) : '';
        if (c[1] === 'criado_em') v = dataHora(v);
        if (c[1] === 'proxima_data') v = dataBrAno(v);
        if (c[1] === 'valor_estimado') v = v ? String(v).replace('.', ',') : '';
        return v;
      });
    }));
    var csv = '﻿' + linhas.map(function (r) {
      return r.map(function (v) {
        var s = String(v === null || v === undefined ? '' : v);
        if (/^[=+\-@]/.test(s)) s = "'" + s;
        return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(';');
    }).join('\r\n');
    baixarArquivo('leads-audace-' + hojeIso() + '.csv', new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  }

  /* ==================== Clientes (14 e 15) ==================== */

  function viewClientes() {
    var lista = S.leads.filter(function (l) { return noEscopo(l) && casaBusca(l); })
      .map(function (l) { return { lead: l, c: cliente(l) }; }).filter(function (x) { return x.c; })
      .sort(function (a, b) { return (b.c.reativar - a.c.reativar) || (b.c.total - a.c.total); });
    var desde = somaDias(hojeIso(), -365);
    var ped12 = S.pedidos.filter(function (p) { var l = acharLead(p.lead_id); return l && noEscopo(l) && p.data >= desde; });
    var fat12 = ped12.reduce(function (s, p) { return s + p.valor; }, 0);
    var ativos = lista.filter(function (x) { return !x.c.reativar; }).length;
    var reat = lista.filter(function (x) { return x.c.reativar; }).length;
    var m = modeloPor('reativacao');
    return '<div class="toolbar">' + escopoHtml() + '<span class="muted">Clientes são leads com pelo menos um pedido registrado.</span></div>' +
      '<div class="grid g-4">' +
      tile('Clientes', lista.length, ativos + ' comprando em dia', I.clientes, 'clientes') +
      tile('Faturado em 12 meses', reais(fat12), ped12.length + ' pedidos', I.sacola, 'relatorios') +
      tile('Ticket médio', reais(ped12.length ? fat12 / ped12.length : 0), 'por pedido', I.alvo, 'relatorios') +
      tile('Para reativar', reat, 'recompra atrasada', I.sino, 'clientes', reat > 0) +
      '</div>' +
      '<div class="card"><div class="card__head"><h2>Carteira de clientes</h2><span class="hint">recompra prevista pela média entre pedidos</span></div>' +
      (lista.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Cliente</th><th class="num">Pedidos</th><th class="num">Total</th><th>Último pedido</th><th>Próxima compra</th><th>Situação</th><th></th></tr></thead><tbody>' +
        lista.map(function (x) {
          var l = x.lead, c = x.c;
          return '<tr data-lead="' + esc(l.id) + '" tabindex="0"><td><div class="strong">' + esc(l.nome) + '</div><div class="muted">' + esc([l.empresa, l.cidade].filter(Boolean).join(' · ')) + '</div></td>' +
            '<td class="num">' + c.n + '</td><td class="num">' + reais(c.total) + '</td>' +
            '<td>' + dataBrAno(c.ultimo) + '<div class="muted">' + (c.dias === 0 ? 'hoje' : 'há ' + c.dias + (c.dias === 1 ? ' dia' : ' dias')) + '</div></td>' +
            '<td>' + dataBrAno(c.previsto) + '<div class="muted">a cada ' + c.intervalo + ' dias</div></td>' +
            '<td>' + (c.reativar ? '<span class="pill pill--plain pill--late">Reativar</span>' : '<span class="pill pill--plain pill--ok">Em dia</span>') + '</td>' +
            '<td class="num">' + (c.reativar && m && digits(l.whatsapp) ? '<a class="btn btn--sm btn--zap" href="' + esc(waLink(l, preencher(m.texto, l))) + '" target="_blank" rel="noopener" data-zap-send="' + esc(l.id) + '" data-modelo="' + esc(m.id) + '">Reativar</a>' : zapBtn(l)) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">Ainda não há pedidos registrados. Abra um lead e use a aba Pedidos.</div>') + '</div>';
  }

  /* ==================== Relatórios ==================== */

  var PERIODOS = [{ v: 'mes', t: 'Este mês' }, { v: '30', t: '30 dias' }, { v: '90', t: '90 dias' }, { v: '365', t: '12 meses' }, { v: 'tudo', t: 'Tudo' }];

  function inicioPeriodo() {
    if (S.periodo === 'tudo') return '';
    if (S.periodo === 'mes') return new Date(hojeIso().slice(0, 8) + '01T00:00:00-03:00').toISOString();
    return new Date(Date.now() - (Number(S.periodo) || 30) * 864e5).toISOString();
  }
  function contar(lista, fn) {
    var m = {};
    lista.forEach(function (l) { var k = fn(l) || 'Não informado'; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function (k) { return { k: k, n: m[k] }; }).sort(function (a, b) { return b.n - a.n; });
  }
  function ordenar(itens, ordem) {
    return itens.slice().sort(function (a, b) {
      var ia = ordem.indexOf(a.k), ib = ordem.indexOf(b.k);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }
  function barras(titulo, dica, itens, fmt) {
    var max = itens.reduce(function (m, i) { return Math.max(m, i.n); }, 0) || 1;
    return '<div class="card"><div class="card__head"><h2>' + esc(titulo) + '</h2><span class="hint">' + esc(dica) + '</span></div><div class="card__body">' +
      (itens.length ? '<ul class="bars">' + itens.map(function (i) {
        var val = fmt ? fmt(i) : String(i.n);
        return '<li class="bar" title="' + esc(i.k + ': ' + val) + '"><span class="bar__label">' + esc(i.k) + '</span>' +
          '<span class="bar__track"><span class="bar__fill" data-w="' + (i.n / max * 100).toFixed(1) + '"></span><span class="bar__val">' + esc(val) + '</span></span></li>';
      }).join('') + '</ul>' : '<div class="empty">Sem dados no período.</div>') + '</div></div>';
  }
  function mapaUF(lista) {
    var cont = {};
    lista.forEach(function (l) { var uf = ufDe(l); if (uf) cont[uf] = (cont[uf] || 0) + 1; });
    var max = Object.keys(cont).reduce(function (m, k) { return Math.max(m, cont[k]); }, 0);
    var cidades = contar(lista.filter(function (l) { return cidadeDe(l); }), function (l) { return cidadeDe(l) + (ufDe(l) ? ' - ' + ufDe(l) : ''); }).slice(0, 6);
    var maxC = cidades.length ? cidades[0].n : 1;
    return '<div class="card"><div class="card__head"><h2>Mapa de clientes e leads</h2><span class="hint">por estado (cidade ou DDD)</span></div><div class="card__body">' +
      '<div class="tilemap" role="img" aria-label="Leads por estado">' + UF_GRID.map(function (linha) {
        return linha.map(function (uf) {
          if (!uf) return '<span class="uf is-empty"></span>';
          var n = cont[uf] || 0;
          var step = n ? Math.max(1, Math.ceil(n / max * 5)) : 0;
          return '<span class="uf" data-step="' + step + '" title="' + uf + ': ' + n + ' lead(s)">' + uf + (n ? '<small>' + n + '</small>' : '') + '</span>';
        }).join('');
      }).join('') + '</div>' +
      '<div class="scale"><span>menos</span><i></i><i></i><i></i><i></i><i></i><span>mais</span></div>' +
      (cidades.length ? '<h3 class="section-title">Cidades com mais leads</h3><ul class="bars">' + cidades.map(function (c) {
        return '<li class="bar"><span class="bar__label">' + esc(c.k) + '</span><span class="bar__track"><span class="bar__fill" data-w="' + (c.n / maxC * 100).toFixed(1) + '"></span><span class="bar__val">' + c.n + '</span></span></li>';
      }).join('') + '</ul>' : '') + '</div></div>';
  }

  function viewRelatorios() {
    var ini = inicioPeriodo();
    var noPeriodo = function (iso) { return !ini || (iso && iso >= ini); };
    var entraram = S.leads.filter(function (l) { return noPeriodo(l.criado_em); });
    var ganhos = S.leads.filter(function (l) { return l.etapa === 'Fechado' && noPeriodo(l.fechado_em); });
    var perdidos = S.leads.filter(function (l) { return l.etapa === 'Perdido' && noPeriodo(l.fechado_em); });
    var pedidos = S.pedidos.filter(function (p) { return p.data && noPeriodo(p.data + 'T15:00:00.000Z'); });
    var fat = pedidos.reduce(function (s, p) { return s + p.valor; }, 0);
    var decididos = ganhos.length + perdidos.length;
    var taxa = decididos ? Math.round(ganhos.length / decididos * 100) : 0;
    var resp = tempoResposta(entraram);

    var porResp = {};
    var pega = function (k) { return (porResp[k] = porResp[k] || { k: k, n: 0, v: 0 }); };
    ganhos.forEach(function (l) { pega(l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável').n++; });
    pedidos.forEach(function (p) { var l = acharLead(p.lead_id); if (l) pega(l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável').v += p.valor; });
    var tempos = {};
    entraram.forEach(function (l) {
      if (!l.primeiro_contato_em) return;
      var k = l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável';
      (tempos[k] = tempos[k] || []).push((new Date(l.primeiro_contato_em) - new Date(l.criado_em)) / 36e5);
    });
    var tempoItens = Object.keys(tempos).map(function (k) {
      var m = tempos[k].reduce(function (a, b) { return a + b; }, 0) / tempos[k].length;
      return { k: k, n: Math.max(0.01, m), h: m, q: tempos[k].length };
    }).sort(function (a, b) { return a.h - b.h; });
    var campanhas = contar(entraram.filter(function (l) { return l.utm_campaign; }), function (l) { return l.utm_campaign; });
    var banhos = {};
    pedidos.forEach(function (p) { banhos[p.banho] = (banhos[p.banho] || 0) + p.quilos; });
    var banhoItens = Object.keys(banhos).map(function (k) { return { k: k, n: Math.max(banhos[k], 0.001) }; }).sort(function (a, b) { return b.n - a.n; });
    var mesesPdf = ultimosMeses(12).reverse().map(function (m) { return { v: m, t: cap(mesNome(m)) }; });

    return '<div class="toolbar"><div class="seg" role="group" aria-label="Período">' + PERIODOS.map(function (p) {
      return '<button data-periodo="' + p.v + '" aria-pressed="' + (S.periodo === p.v) + '">' + p.t + '</button>';
    }).join('') + '</div><span class="muted">Relatórios da equipe toda.</span></div>' +
      '<div class="grid g-4">' +
      tile('Leads recebidos', entraram.length, ganhos.length + ' vendas fechadas', I.leads, 'leads') +
      tile('Faturado em pedidos', reais(fat), pedidos.length + ' pedidos · ' + kg(pedidos.reduce(function (s, p) { return s + p.quilos; }, 0)), I.sacola, 'clientes') +
      tile('Taxa de conversão', taxa + '%', ganhos.length + ' ganhos de ' + decididos + ' decididos', I.alvo, 'funil') +
      tile('1ª resposta média', horas(resp), 'do lead entrar até o 1º contato', I.relogio, 'inicio', resp !== null && resp > 2) +
      '</div>' +
      '<div class="grid g-auto">' +
      barras('De onde vêm os leads', 'por canal', contar(entraram, function (l) { return l.canal; })) +
      barras('Funil agora', 'leads em aberto por etapa', S.etapas.filter(function (e) { return e !== 'Fechado' && e !== 'Perdido'; }).map(function (e) {
        return { k: e, n: S.leads.filter(function (l) { return l.etapa === e; }).length };
      })) +
      barras('Tempo de 1ª resposta', 'média por responsável (menor é melhor)', tempoItens, function (i) { return horas(i.h) + ' · ' + i.q + ' lead(s)'; }) +
      barras('Faturamento por responsável', 'pedidos e vendas novas no período', Object.keys(porResp).map(function (k) { return porResp[k]; }).filter(function (i) { return i.n || i.v; })
        .map(function (i) { return { k: i.k, n: Math.max(i.v, 0.001), q: i.n, v: i.v }; }).sort(function (a, b) { return b.v - a.v || b.q - a.q; }),
        function (i) { return reais(i.v) + (i.q ? ' · ' + i.q + (i.q === 1 ? ' venda nova' : ' vendas novas') : ''); }) +
      barras('Volume informado', 'leads por faixa', ordenar(contar(entraram, function (l) { return l.volume; }), VOLUMES.concat(['Não informado']))) +
      barras('Banhos mais pedidos', 'quilos no período', banhoItens, function (i) { return kg(i.n); }) +
      barras('Por que perdemos', 'motivos das perdas', contar(perdidos, function (l) { return l.motivo_perda; })) +
      (campanhas.length ? barras('Campanhas (UTM)', 'leads por campanha', campanhas) : '') +
      mapaUF(entraram) +
      (isAdmin() ? '<div class="card"><div class="card__head"><h2>Relatório mensal em PDF</h2></div><div class="card__body form-stack">' +
        '<p class="help">Todo dia 1 o CRM envia o relatório do mês anterior para os administradores. Para receber agora no seu e-mail, escolha o mês.</p>' +
        '<form data-form="pdf" class="note-form__row"><label class="sr-only" for="pdf-mes">Mês</label><select class="select" id="pdf-mes" name="mes">' + opcoes(mesesPdf, mesAnterior(mesAtual())) + '</select>' +
        '<button class="btn btn--primary" type="submit">' + I.mail + 'Enviar PDF</button></form></div></div>' : '') +
      '</div>';
  }

  /* ==================== Ajustes ==================== */

  function viewAjustes() {
    var abas = [['conta', 'Minha conta']];
    if (isAdmin()) abas = abas.concat([['equipe', 'Equipe'], ['avisos', 'Distribuição e avisos'], ['mensagens', 'Mensagens prontas'], ['whatsapp', 'WhatsApp oficial'], ['importar', 'Importar contatos']]);
    if (!abas.some(function (a) { return a[0] === S.ajustes; })) S.ajustes = 'conta';
    var corpo = { conta: ajConta, equipe: ajEquipe, avisos: ajAvisos, mensagens: ajMensagens, whatsapp: ajWhatsapp, importar: ajImportar }[S.ajustes]();
    return '<div class="settings"><nav class="card settings__nav" aria-label="Seções">' + abas.map(function (a) {
      return '<button data-ajustes="' + a[0] + '" aria-current="' + (S.ajustes === a[0]) + '">' + a[1] + '</button>';
    }).join('') + '</nav><div class="form-stack">' + corpo + '</div></div>';
  }

  function ajConta() {
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return '<div class="card"><div class="card__head"><h2>Minha conta</h2></div><div class="card__body form-stack">' +
      '<p class="help"><b>' + esc(S.user.nome) + '</b> · ' + esc(S.user.email) + ' · ' + esc(S.user.perfil) + '</p>' +
      '<label class="check"><input type="checkbox" data-pref="resumo_diario"' + (S.user.resumo_diario ? ' checked' : '') + '> Receber o resumo do dia por e-mail às 8h</label>' +
      '<div class="toolbar"><button class="btn" data-act="senha">Trocar senha</button><button class="btn" data-act="sair">' + I.sair + 'Sair</button></div></div></div>' +
      '<div class="card"><div class="card__head"><h2>Instalar como aplicativo</h2></div><div class="card__body form-stack">' +
      '<p class="help">O CRM pode ficar na tela inicial do celular ou do computador e abrir em tela cheia, como um app.</p>' +
      (S.instalar ? '<div><button class="btn btn--primary" data-act="instalar">' + I.celular + 'Instalar agora</button></div>' :
        '<p class="help">' + (ios ? 'No iPhone: toque em <b>Compartilhar</b> no Safari e depois em <b>Adicionar à Tela de Início</b>.' :
          'No Android ou no computador: abra o menu do navegador (⋮) e toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.') + '</p>') +
      '</div></div>';
  }

  function ajEquipe() {
    return '<div class="card"><div class="card__head"><h2>Pessoas com acesso</h2><span class="hint">' + S.equipe.length + ' usuário(s)</span></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nome</th><th>Perfil</th><th>Recebe leads</th><th>Situação</th><th class="num">Ações</th></tr></thead><tbody>' +
      S.equipe.map(function (u) {
        return '<tr><td><div class="strong">' + esc(u.nome) + (u.email === S.user.email ? ' (você)' : '') + '</div><div class="muted">' + esc(u.email) + '</div></td>' +
          '<td>' + esc(u.perfil) + '</td><td>' + (u.recebe_leads ? 'Sim' : 'Não') + '</td>' +
          '<td>' + (u.ativo ? '<span class="pill pill--plain pill--ok">Ativo</span>' : '<span class="pill pill--plain">Desativado</span>') + '</td>' +
          '<td class="num"><button class="btn btn--sm" data-user-edit="' + esc(u.email) + '">Editar</button></td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="card"><div class="card__head"><h2>Adicionar pessoa</h2></div><div class="card__body">' +
      '<form data-form="usuario" class="grid-2">' +
      '<label class="field"><span>Nome</span><input class="input" name="nome" required maxlength="80"></label>' +
      '<label class="field"><span>E-mail</span><input class="input" name="email" type="email" required></label>' +
      '<label class="field"><span>Perfil</span><select class="select" name="perfil">' + opcoes(['Vendedor', 'Administrador'], 'Vendedor') + '</select></label>' +
      '<label class="check"><input type="checkbox" name="recebe_leads" checked> Entra no rodízio de leads do site</label>' +
      '<div class="full"><button class="btn btn--primary" type="submit">Criar acesso</button></div>' +
      '<p class="full help">Vendedor trabalha os leads. Administrador também gerencia a equipe, os ajustes e pode excluir leads. O sistema gera uma senha temporária para você passar à pessoa.</p>' +
      '</form></div></div>';
  }

  function ajAvisos() {
    var c = S.config;
    return '<div class="card"><div class="card__head"><h2>Distribuição e avisos</h2></div><div class="card__body">' +
      '<form data-form="config-avisos" class="grid-2">' +
      '<label class="field full"><span>Leads do site</span><select class="select" name="distribuicao">' +
      opcoes([{ v: 'manual', t: 'Ficam sem responsável até alguém assumir' }, { v: 'rodizio', t: 'Rodízio automático entre quem recebe leads' }], c.distribuicao) + '</select></label>' +
      '<label class="check full"><input type="checkbox" name="aviso_email"' + (c.aviso_email === 'Sim' ? ' checked' : '') + '> Enviar e-mail na hora em que chega lead pelo site (para o responsável ou, sem responsável, para os administradores)</label>' +
      '<label class="field"><span>Avisar lead esquecido depois de (horas)</span><input class="input" name="alerta_horas" type="number" min="1" max="72" value="' + esc(c.alerta_horas) + '"></label>' +
      '<label class="field"><span>Recompra padrão (dias)</span><input class="input" name="recompra_dias" type="number" min="7" max="365" value="' + esc(c.recompra_dias) + '"></label>' +
      '<label class="check full"><input type="checkbox" name="resumo_diario"' + (c.resumo_diario === 'Sim' ? ' checked' : '') + '> Enviar o resumo do dia às 8h (cada pessoa pode desligar em Minha conta)</label>' +
      '<label class="check full"><input type="checkbox" name="relatorio_mensal"' + (c.relatorio_mensal === 'Sim' ? ' checked' : '') + '> Enviar o relatório do mês em PDF no dia 1</label>' +
      '<label class="field full"><span>Link de avaliação no Google</span><input class="input" name="link_avaliacao" type="url" placeholder="https://g.page/r/…/review" value="' + esc(c.link_avaliacao) + '"></label>' +
      '<p class="full help">Onde achar: no Perfil da Empresa no Google, toque em <b>Pedir avaliações</b> e copie o link.</p>' +
      '<label class="field full"><span>Endereço do CRM (usado nos e-mails)</span><input class="input" name="url_crm" type="url" value="' + esc(c.url_crm) + '"></label>' +
      '<div class="full"><button class="btn btn--primary" type="submit">Salvar ajustes</button></div></form></div></div>' +
      '<div class="card"><div class="card__head"><h2>Automações</h2></div><div class="card__body form-stack" data-automacoes>' +
      '<p class="help">Resumo do dia às 8h, alerta de lead esquecido (de hora em hora, das 7h às 20h) e relatório mensal no dia 1.</p>' +
      '<div class="toolbar"><button class="btn" data-act="status-auto">Verificar automações</button><button class="btn" data-act="testar-email">' + I.mail + 'Enviar e-mail de teste</button></div></div></div>';
  }

  function ajMensagens() {
    var vars = ['{nome}', '{nome_completo}', '{empresa}', '{para_empresa}', '{vendedor}', '{cidade}', '{valor}', '{proxima_acao}', '{dias_ultimo_pedido}', '{link_avaliacao}'];
    return '<div class="card"><div class="card__head"><h2>Mensagens prontas de WhatsApp</h2><button class="card__link" data-modelo-edit="">+ Nova mensagem</button></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nome</th><th>Quando usar</th><th>Texto</th><th class="num">Ações</th></tr></thead><tbody>' +
      S.modelos.map(function (m) {
        return '<tr><td class="strong">' + esc(m.nome) + '</td><td>' + esc(GATILHO_NOME[m.gatilho] || m.gatilho) + '</td><td class="muted">' + esc(m.texto.slice(0, 110)) + (m.texto.length > 110 ? '…' : '') + '</td>' +
          '<td class="num"><button class="btn btn--sm" data-modelo-edit="' + esc(m.id) + '">Editar</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="card__body"><p class="help">Variáveis que o CRM troca pelos dados do lead: ' + vars.map(function (v) { return '<span class="code">' + v + '</span>'; }).join(' ') + '</p></div></div>';
  }

  function ajWhatsapp() {
    var c = S.config;
    var webhook = location.origin.replace(/^https?:\/\/[^/]*vercel\.app$/, 'https://crm.audacegalvanica.com.br') + '/api/whatsapp';
    return '<div class="card"><div class="card__head"><h2>Leads automáticos pelo WhatsApp</h2></div><div class="card__body form-stack">' +
      '<p class="help">Cada mensagem que chega no WhatsApp da Audace vira lead no CRM, sozinha. Quem já é lead ou cliente ganha a mensagem no histórico, sem duplicar. ' +
      'O CRM separa quem veio de <b>anúncio de clique para WhatsApp</b> (com o nome da campanha), quem veio pelos <b>botões do site</b> e quem mandou mensagem direta.</p>' +
      '<div data-wa-entrada><button class="btn" data-act="wa-entrada">Ver dados de conexão</button></div>' +
      '<div class="help"><b>Como ligar (uma vez):</b><ol>' +
      '<li>No Meta for Developers, no app do WhatsApp, abra <b>WhatsApp &gt; Configuração &gt; Webhook</b>.</li>' +
      '<li>Em "URL de retorno", cole <span class="code">' + esc(webhook) + '</span> e, em "Token de verificação", o token mostrado acima. Clique em verificar e salvar.</li>' +
      '<li>Assine o campo <span class="code">messages</span>.</li>' +
      '<li>No Apps Script, em <b>Configurações do projeto &gt; Propriedades do script</b>, adicione <span class="code">WA_APP_SECRET</span> com a "Chave secreta do app" (Configurações do app &gt; Básico). Ela garante que só a Meta consegue criar leads.</li></ol></div>' +
      '<p class="help">Receber mensagens não tem custo na Meta. O número precisa estar conectado à API oficial; a Meta permite manter o mesmo número também no app WhatsApp Business (coexistência), conforme a disponibilidade da conta.</p>' +
      '</div></div>' +
      '<div class="card"><div class="card__head"><h2>Boas-vindas automáticas (API da Meta)</h2></div><div class="card__body form-stack">' +
      '<div class="status ' + (S.waApi ? 'is-on' : 'is-off') + '"><i></i>' + (S.waApi ? 'Credenciais configuradas no Apps Script' : 'Credenciais ainda não configuradas') + '</div>' +
      '<p class="help">Com a API oficial, o lead que preenche o site recebe as boas-vindas no WhatsApp na hora, sem ninguém clicar. A Meta cobra por conversa iniciada pela empresa e exige um número e um modelo de mensagem aprovados.</p>' +
      '<div class="help"><b>Como ligar:</b><ol>' +
      '<li>No Meta Business, crie o app do WhatsApp, registre o número e aprove um modelo de mensagem com uma variável no corpo (o primeiro nome).</li>' +
      '<li>No Apps Script, em <b>Configurações do projeto &gt; Propriedades do script</b>, adicione <span class="code">WA_TOKEN</span> (token permanente) e <span class="code">WA_PHONE_ID</span> (ID do número).</li>' +
      '<li>Preencha o nome do modelo abaixo e ative.</li></ol></div>' +
      '<form data-form="config-wa" class="grid-2">' +
      '<label class="field"><span>Nome do modelo aprovado</span><input class="input" name="wa_modelo_boas_vindas" value="' + esc(c.wa_modelo_boas_vindas) + '" placeholder="boas_vindas_audace"></label>' +
      '<label class="field"><span>Idioma do modelo</span><input class="input" name="wa_idioma" value="' + esc(c.wa_idioma) + '"></label>' +
      '<label class="check full"><input type="checkbox" name="wa_api_ativo"' + (c.wa_api_ativo === 'Sim' ? ' checked' : '') + '> Enviar boas-vindas automáticas para leads do site</label>' +
      '<div class="full"><button class="btn btn--primary" type="submit">Salvar</button></div></form></div></div>';
  }

  function ajImportar() {
    return '<div class="card"><div class="card__head"><h2>Importar contatos</h2></div><div class="card__body form-stack">' +
      '<p class="help">Envie uma planilha em <b>CSV</b> (no Excel: Salvar como &gt; CSV). A primeira linha precisa ter os títulos. O CRM reconhece colunas como ' +
      '<span class="code">nome</span>, <span class="code">whatsapp</span> ou <span class="code">telefone</span>, <span class="code">email</span>, <span class="code">empresa</span>, <span class="code">cidade</span>, ' +
      '<span class="code">etapa</span>, <span class="code">etiquetas</span>, <span class="code">valor</span> e <span class="code">observações</span>. Contatos com WhatsApp já cadastrado são ignorados.</p>' +
      '<label class="drop" data-drop>' + I.subir + '<b>Escolher arquivo CSV</b><span class="muted">ou arraste aqui</span><input type="file" accept=".csv,.txt,text/csv" data-import-file hidden></label>' +
      '<div data-import-preview></div></div></div>';
  }

  /* ==================== Mais (celular) ==================== */

  function viewMais() {
    return '<div class="more">' +
      '<button data-nav="clientes">' + I.clientes + 'Clientes</button>' +
      '<button data-nav="relatorios">' + I.relatorios + 'Relatórios</button>' +
      '<button data-nav="ajustes">' + I.ajustes + 'Ajustes</button>' +
      (S.instalar ? '<button data-act="instalar">' + I.celular + 'Instalar app</button>' : '') +
      (S.planilha ? '<button data-act="planilha">' + I.planilha + 'Abrir planilha</button>' : '') +
      '<button data-act="sair">' + I.sair + 'Sair</button></div>';
  }

  /* ==================== Gaveta do lead ==================== */

  function abrirLead(id, novo) {
    var l = novo ? { id: '', nome: '', etapa: 'Novo', canal: 'WhatsApp', responsavel: S.user.email } : acharLead(id);
    if (!l) return;
    fecharDrawer(true);
    S.drawer = { id: l.id, aba: novo ? 'dados' : 'resumo', sujo: false, historico: null, anexos: null, tags: tagsDe(l) };
    var el = document.createElement('div');
    el.className = 'overlay';
    el.setAttribute('data-overlay', '');
    el.innerHTML = '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-title">' + gavetaHtml(l) + '</aside>';
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    aplicarDinamicos(el);
    var foco = el.querySelector(novo ? 'input[name="nome"]' : '.drawer__close');
    if (foco) foco.focus();
    if (!novo) { carregarHistorico(l.id); history.replaceState(null, '', '#lead-' + l.id); }
  }

  function gavetaHtml(l) {
    var novo = !l.id, d = S.drawer, c = novo ? null : cliente(l);
    var resp = [{ v: '', t: 'Sem responsável' }].concat(S.equipe.filter(function (u) { return u.ativo || u.email === l.responsavel; }).map(function (u) { return { v: u.email, t: u.nome }; }));
    var origem = [l.origem, l.utm_source && ('utm_source: ' + l.utm_source), l.utm_campaign && ('campanha: ' + l.utm_campaign)].filter(Boolean);
    var aval = modeloPor('avaliacao');
    var podeAvaliar = !novo && (c || l.etapa === 'Fechado') && aval && digits(l.whatsapp);
    var nPed = novo ? 0 : pedidosDe(l.id).length;
    var tab = function (k, t, n) { return '<button role="tab" data-aba="' + k + '" aria-selected="' + (d.aba === k) + '">' + t + (n ? '<span class="count">' + n + '</span>' : '') + '</button>'; };
    var painel = function (k) { return novo ? '' : (d.aba === k ? '' : ' hidden'); };

    return '<div class="drawer__head"><div class="drawer__top"><div><h2 class="drawer__title" id="dr-title">' + (novo ? 'Novo lead' : esc(l.nome)) + '</h2>' +
      (novo ? '' : '<div class="drawer__sub">' + esc([l.empresa, l.cidade, l.etapa].filter(Boolean).join(' · ')) + (l.criado_em ? ' · entrou ' + esc(atras(l.criado_em)) : '') + '</div>') +
      '</div><button class="icon-btn drawer__close" data-act="fechar" aria-label="Fechar">' + I.x + '</button></div>' +
      (novo ? '<div class="tabs"></div>' : '<div class="drawer__quick">' + zapBtn(l, 'btn btn--sm btn--zap') +
        (digits(l.whatsapp) ? '<a class="btn btn--sm" href="tel:+55' + esc(digits(l.whatsapp)) + '">' + I.fone + 'Ligar</a>' : '') +
        (l.email ? '<a class="btn btn--sm" href="mailto:' + esc(l.email) + '">' + I.mail + 'E-mail</a>' : '') +
        (podeAvaliar ? (S.config.link_avaliacao ? '<a class="btn btn--sm" href="' + esc(waLink(l, preencher(aval.texto, l))) + '" target="_blank" rel="noopener" data-avaliar="' + esc(l.id) + '">' + I.estrela + 'Pedir avaliação</a>'
          : '<button class="btn btn--sm" data-act="sem-link">' + I.estrela + 'Pedir avaliação</button>') : '') + '</div>' +
        '<div class="tabs" role="tablist">' + tab('resumo', 'Resumo') + tab('dados', 'Dados') + tab('pedidos', 'Pedidos', nPed) + tab('arquivos', 'Arquivos') + '</div>') +
      '</div>' +
      '<form id="lead-form" data-form="lead" autocomplete="off"></form>' +
      '<div class="drawer__body">' +

      /* Resumo */
      (novo ? '' : '<div data-painel="resumo"' + painel('resumo') + '><h3 class="section-title">Etapa</h3><div class="stages">' + S.etapas.map(function (e) {
        return '<button class="stage-btn" data-etapa="' + esc(e) + '" data-mover="' + esc(e) + '" aria-pressed="' + (l.etapa === e) + '">' + esc(e) + '</button>';
      }).join('') + '</div>' + (l.etapa === 'Perdido' && l.motivo_perda ? '<p class="muted">Motivo: ' + esc(l.motivo_perda) + '</p>' : '') + '</div>') +

      '<div class="box grid-2"' + (novo ? '' : ' data-painel="resumo"' + painel('resumo')) + '>' +
      '<h3 class="section-title full">Próximo passo</h3>' +
      '<label class="field full"><span>O que fazer</span><input class="input" form="lead-form" name="proxima_acao" maxlength="200" value="' + esc(l.proxima_acao) + '" placeholder="Ex.: enviar orçamento do banho de ouro 1 mícron"></label>' +
      '<label class="field"><span>Quando</span><input class="input" form="lead-form" name="proxima_data" type="date" value="' + esc(l.proxima_data) + '"></label>' +
      '<div class="field"><span>Atalhos</span><div class="toolbar">' +
      '<button class="btn btn--sm" type="button" data-quando="1">Amanhã</button><button class="btn btn--sm" type="button" data-quando="3">3 dias</button><button class="btn btn--sm" type="button" data-quando="7">1 semana</button></div></div>' +
      '<div class="full"><h3 class="section-title">Etiquetas</h3><div class="tag-editor" data-tags>' + tagsEditorHtml() + '</div>' +
      '<input type="hidden" form="lead-form" name="etiquetas" value="' + esc(d.tags.join(', ')) + '">' +
      '<div class="tag-sug">' + sugestoesTagHtml() + '</div></div>' +
      '</div>' +

      (novo ? '' : '<div class="box" data-painel="resumo"' + painel('resumo') + '><h3 class="section-title">Registrar contato</h3>' +
        '<form class="note-form" data-form="nota"><textarea class="textarea" name="texto" maxlength="2000" required placeholder="O que foi conversado? Ex.: enviou fotos das peças, quer teste com 1 kg"></textarea>' +
        '<div class="note-form__row"><label class="sr-only" for="nota-tipo">Tipo</label><select class="select" id="nota-tipo" name="tipo">' + opcoes(S.tipos, 'WhatsApp') + '</select>' +
        '<button class="btn btn--primary" type="submit">Registrar</button></div></form></div>' +
        '<div data-painel="resumo"' + painel('resumo') + '><h3 class="section-title">Histórico</h3><ul class="timeline" data-timeline><li class="muted">Carregando…</li></ul></div>') +

      /* Dados */
      '<div class="box grid-2"' + (novo ? '' : ' data-painel="dados"' + painel('dados')) + '>' +
      '<h3 class="section-title full">Contato</h3>' +
      '<label class="field full"><span>Nome *</span><input class="input" form="lead-form" name="nome" required maxlength="120" value="' + esc(l.nome) + '"></label>' +
      '<label class="field"><span>WhatsApp</span><input class="input" form="lead-form" name="whatsapp" type="tel" inputmode="tel" value="' + esc(l.whatsapp) + '" placeholder="(00) 00000-0000"></label>' +
      '<label class="field"><span>E-mail</span><input class="input" form="lead-form" name="email" type="email" value="' + esc(l.email) + '"></label>' +
      '<label class="field"><span>Marca / Empresa</span><input class="input" form="lead-form" name="empresa" maxlength="120" value="' + esc(l.empresa) + '"></label>' +
      '<label class="field"><span>Cidade / UF</span><input class="input" form="lead-form" name="cidade" maxlength="80" value="' + esc(l.cidade) + '" placeholder="Ex.: Limeira - SP"></label>' +
      '<h3 class="section-title full">Negócio</h3>' +
      '<label class="field"><span>Canal</span><select class="select" form="lead-form" name="canal">' + opcoes(S.canais, l.canal) + '</select></label>' +
      '<label class="field"><span>Responsável</span><select class="select" form="lead-form" name="responsavel">' + opcoes(resp, l.responsavel || '') + '</select></label>' +
      '<label class="field"><span>Momento</span><select class="select" form="lead-form" name="momento">' + opcoes(MOMENTOS.indexOf(l.momento) < 0 && l.momento ? MOMENTOS.concat([l.momento]) : MOMENTOS, l.momento, 'Não informado') + '</select></label>' +
      '<label class="field"><span>Volume</span><select class="select" form="lead-form" name="volume">' + opcoes(VOLUMES.indexOf(l.volume) < 0 && l.volume ? VOLUMES.concat([l.volume]) : VOLUMES, l.volume, 'Não informado') + '</select></label>' +
      '<label class="field"><span>Valor estimado (R$)</span><input class="input" form="lead-form" name="valor_estimado" inputmode="decimal" value="' + esc(l.valor_estimado ? String(l.valor_estimado).replace('.', ',') : '') + '" placeholder="0"></label>' +
      '<label class="field"><span>Necessidade</span><input class="input" form="lead-form" name="necessidade" maxlength="200" value="' + esc(l.necessidade) + '"></label>' +
      '<label class="field full"><span>Observações</span><textarea class="textarea" form="lead-form" name="observacoes" maxlength="4000">' + esc(l.observacoes) + '</textarea></label>' +
      (origem.length ? '<p class="full muted">Origem: ' + esc(origem.join(' | ')) + '</p>' : '') +
      (l.primeiro_contato_em ? '<p class="full muted">Primeiro contato em ' + esc(dataHora(l.primeiro_contato_em)) + ' (' + horas((new Date(l.primeiro_contato_em) - new Date(l.criado_em)) / 36e5) + ' depois da entrada)</p>' : '') +
      '</div>' +

      /* Pedidos */
      (novo ? '' : '<div class="form-stack" data-painel="pedidos"' + painel('pedidos') + '>' + pedidosHtml(l, c) + '</div>') +

      /* Arquivos */
      (novo ? '' : '<div class="form-stack" data-painel="arquivos"' + painel('arquivos') + '>' +
        '<label class="drop" data-drop>' + I.subir + '<b>Enviar fotos, orçamentos ou PDFs</b><span class="muted">até 10 MB por arquivo · ficam no Google Drive da Audace</span>' +
        '<input type="file" multiple data-anexo-file hidden></label><ul class="files" data-anexos><li class="muted">Carregando…</li></ul></div>') +

      '</div>' +
      '<div class="drawer__foot">' +
      (!novo && isAdmin() ? '<button class="btn btn--danger btn--ghost" data-act="excluir">Excluir lead</button>' : '') +
      '<button class="btn btn--primary" data-act="salvar-lead">' + (novo ? 'Cadastrar lead' : 'Salvar alterações') + '</button></div>';
  }

  function tagsEditorHtml() {
    return S.drawer.tags.map(function (t) { return '<span class="tag">' + esc(t) + '<button type="button" data-tag-del="' + esc(t) + '" aria-label="Remover ' + esc(t) + '">×</button></span>'; }).join('') +
      '<label class="sr-only" for="tag-nova">Nova etiqueta</label><input class="input" id="tag-nova" data-tag-input placeholder="Nova etiqueta e Enter" maxlength="30">';
  }
  function sugestoesTagHtml() {
    var tem = S.drawer.tags.map(function (x) { return x.toLowerCase(); });
    return todasTags().filter(function (t) { return tem.indexOf(t.toLowerCase()) < 0; }).slice(0, 8)
      .map(function (t) { return '<button type="button" data-tag-add="' + esc(t) + '">+ ' + esc(t) + '</button>'; }).join('');
  }
  function atualizarTags() {
    var box = document.querySelector('[data-tags]');
    if (!box) return;
    box.innerHTML = tagsEditorHtml();
    document.querySelector('input[name="etiquetas"]').value = S.drawer.tags.join(', ');
    var sug = document.querySelector('.tag-sug');
    if (sug) sug.innerHTML = sugestoesTagHtml();
    S.drawer.sujo = true;
  }
  function addTag(t) {
    t = String(t || '').replace(/,/g, ' ').trim().slice(0, 30);
    if (!t || S.drawer.tags.map(function (x) { return x.toLowerCase(); }).indexOf(t.toLowerCase()) >= 0 || S.drawer.tags.length >= 10) return;
    S.drawer.tags.push(t);
    atualizarTags();
    var inp = document.querySelector('[data-tag-input]');
    if (inp) inp.focus();
  }

  function pedidosHtml(l, c) {
    var ps = pedidosDe(l.id).slice().reverse();
    return (c ? '<div class="stats"><div class="stat"><b>' + c.n + '</b><span>Pedidos</span></div><div class="stat"><b>' + reais(c.total) + '</b><span>Total</span></div>' +
      '<div class="stat"><b>' + reais(c.ticket) + '</b><span>Ticket médio</span></div><div class="stat"><b>' + kg(c.quilos) + '</b><span>Banhados</span></div></div>' +
      '<div class="box"><b>Recompra:</b> ' + (c.reativar ? '<span class="pill pill--plain pill--late">atrasada</span> ' : '') +
      (c.dias === 0 ? 'último pedido hoje' : 'último pedido há ' + c.dias + (c.dias === 1 ? ' dia' : ' dias')) + '; costuma comprar a cada ' + c.intervalo + ' dias. Próxima compra prevista: <b>' + dataBrAno(c.previsto) + '</b>.</div>' : '') +
      '<div class="box"><h3 class="section-title">Registrar pedido</h3><form data-form="pedido" class="grid-2">' +
      '<label class="field"><span>Data</span><input class="input" name="data" type="date" value="' + hojeIso() + '" required></label>' +
      '<label class="field"><span>Banho</span><select class="select" name="banho">' + opcoes(S.banhos, 'Ouro') + '</select></label>' +
      '<label class="field"><span>Camada</span><input class="input" name="camada" maxlength="40" placeholder="Ex.: 1 mícron, 10 milésimos"></label>' +
      '<label class="field"><span>Quilos</span><input class="input" name="quilos" inputmode="decimal" placeholder="Ex.: 2,5"></label>' +
      '<label class="field"><span>Valor (R$)</span><input class="input" name="valor" inputmode="decimal" placeholder="Ex.: 1.250,00"></label>' +
      '<label class="field"><span>Observação</span><input class="input" name="observacao" maxlength="400"></label>' +
      '<div class="full"><button class="btn btn--gold" type="submit">' + I.sacola + 'Registrar pedido</button>' +
      (l.etapa !== 'Fechado' ? ' <span class="muted">O lead passa para "Fechado" automaticamente.</span>' : '') + '</div></form></div>' +
      (ps.length ? '<div class="box"><h3 class="section-title">Histórico de pedidos</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Banho</th><th class="num">Quilos</th><th class="num">Valor</th><th></th></tr></thead><tbody>' +
        ps.map(function (p) {
          return '<tr><td>' + dataBrAno(p.data) + (p.observacao ? '<div class="muted">' + esc(p.observacao) + '</div>' : '') + '</td><td>' + esc(p.banho) + (p.camada ? '<div class="muted">' + esc(p.camada) + '</div>' : '') + '</td>' +
            '<td class="num">' + (p.quilos ? kg(p.quilos) : '') + '</td><td class="num">' + (p.valor ? reais(p.valor) : '') + '</td>' +
            '<td class="num"><button class="icon-btn" data-pedido-del="' + esc(p.id) + '" aria-label="Excluir pedido">' + I.lixo + '</button></td></tr>';
        }).join('') + '</tbody></table></div></div>' : '');
  }

  function redesenharGaveta() {
    if (!S.drawer) return;
    var d = document.querySelector('.drawer');
    var l = acharLead(S.drawer.id);
    if (!d || !l) return;
    var scroll = d.querySelector('.drawer__body').scrollTop;
    S.drawer.tags = tagsDe(l);
    d.innerHTML = gavetaHtml(l);
    aplicarDinamicos(d);
    d.querySelector('.drawer__body').scrollTop = scroll;
    S.drawer.sujo = false;
    if (S.drawer.historico) desenharHistorico(); else carregarHistorico(l.id);
    if (S.drawer.anexos) desenharAnexos(); else if (S.drawer.aba === 'arquivos') carregarAnexos(l.id);
  }

  function trocarAba(aba) {
    if (!S.drawer) return;
    S.drawer.aba = aba;
    document.querySelectorAll('.tabs [data-aba]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-aba') === aba)); });
    document.querySelectorAll('[data-painel]').forEach(function (p) { p.hidden = p.getAttribute('data-painel') !== aba; });
    if (aba === 'arquivos' && !S.drawer.anexos) carregarAnexos(S.drawer.id);
    var body = document.querySelector('.drawer__body');
    if (body) body.scrollTop = 0;
  }

  function carregarHistorico(id) {
    api('historico', { lead_id: id }).then(function (r) {
      if (!S.drawer || S.drawer.id !== id) return;
      S.drawer.historico = r.itens;
      desenharHistorico();
    }).catch(function (err) {
      var t = document.querySelector('[data-timeline]');
      if (t) t.innerHTML = '<li class="muted">' + esc(err.message) + '</li>';
    });
  }
  function desenharHistorico() {
    var t = document.querySelector('[data-timeline]');
    if (!t || !S.drawer) return;
    var itens = S.drawer.historico || [];
    t.innerHTML = itens.length ? itens.map(function (h) {
      return '<li class="tl tl--' + esc(String(h.tipo).replace(/\s/g, '')) + '"><div class="tl__head"><b>' + esc(h.tipo) + '</b> · ' + esc(h.usuario) + ' · ' + esc(dataHora(h.data)) + '</div>' +
        '<div class="tl__text">' + esc(h.texto) + '</div></li>';
    }).join('') : '<li class="muted">Nenhum registro ainda.</li>';
  }

  /* 23. Arquivos */
  function carregarAnexos(id) {
    api('anexos', { lead_id: id }).then(function (r) {
      if (!S.drawer || S.drawer.id !== id) return;
      S.drawer.anexos = r.itens;
      desenharAnexos();
    }).catch(function (err) {
      var t = document.querySelector('[data-anexos]');
      if (t) t.innerHTML = '<li class="muted">' + esc(err.message) + '</li>';
    });
  }
  function tamanho(b) { return b > 1048576 ? String(Math.round(b / 104857.6) / 10).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function desenharAnexos() {
    var t = document.querySelector('[data-anexos]');
    if (!t || !S.drawer) return;
    var itens = S.drawer.anexos || [];
    t.innerHTML = itens.length ? itens.map(function (a) {
      return '<li class="file"><span class="file__icon">' + I.arquivo + '</span><div class="file__main"><div class="file__name">' + esc(a.nome) + '</div>' +
        '<div class="muted">' + tamanho(a.tamanho) + ' · ' + esc(a.usuario) + ' · ' + esc(dataHora(a.data)) + '</div></div>' +
        '<button class="icon-btn" data-anexo-ver="' + esc(a.id) + '" aria-label="Abrir ' + esc(a.nome) + '">' + I.baixar + '</button>' +
        '<button class="icon-btn" data-anexo-del="' + esc(a.id) + '" aria-label="Excluir ' + esc(a.nome) + '">' + I.lixo + '</button></li>';
    }).join('') : '<li class="muted">Nenhum arquivo ainda.</li>';
  }
  function enviarArquivos(files) {
    if (!S.drawer || !files || !files.length) return;
    var id = S.drawer.id;
    var lista = Array.prototype.slice.call(files);
    var seguir = function () {
      var f = lista.shift();
      if (!f) { if (S.drawer && S.drawer.id === id) { S.drawer.historico = null; carregarAnexos(id); carregarHistorico(id); } return; }
      if (f.size > 10 * 1048576) { toast(f.name + ' passa de 10 MB.', true); return seguir(); }
      toast('Enviando ' + f.name + '…');
      var leitor = new FileReader();
      leitor.onload = function () {
        var dados = String(leitor.result).split(',')[1] || '';
        api('anexar', { lead_id: id, nome: f.name, tipo: f.type || 'application/octet-stream', dados: dados }).then(function () {
          toast(f.name + ' enviado.');
        }).catch(falha).then(seguir);
      };
      leitor.onerror = function () { toast('Não consegui ler ' + f.name + '.', true); seguir(); };
      leitor.readAsDataURL(f);
    };
    seguir();
  }
  function verAnexo(aid) {
    toast('Abrindo arquivo…');
    api('baixar_anexo', { id: aid }).then(function (r) {
      var bin = atob(r.dados), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var blob = new Blob([bytes], { type: r.tipo });
      if (/^image\//.test(r.tipo)) {
        var url = URL.createObjectURL(blob);
        dialogo('<h2>' + esc(r.nome) + '</h2><img class="preview" src="' + url + '" alt="' + esc(r.nome) + '">' +
          '<div class="dialog__btns"><button class="btn" data-act="fechar-dialogo">Fechar</button><a class="btn btn--primary" href="' + url + '" download="' + esc(r.nome) + '">' + I.baixar + 'Baixar</a></div>', true);
      } else baixarArquivo(r.nome, blob);
    }).catch(falha);
  }

  function fecharDrawer(forcar) {
    if (!S.drawer) return;
    if (!forcar && S.drawer.sujo && !confirm('Você tem alterações não salvas neste lead. Fechar mesmo assim?')) return;
    var o = document.querySelector('[data-overlay]');
    if (o) o.remove();
    fecharMenu();
    document.body.style.overflow = '';
    S.drawer = null;
    if (/^#lead-/.test(location.hash)) history.replaceState(null, '', '#' + S.view);
  }

  function salvarLead() {
    var form = document.getElementById('lead-form');
    if (!form) return;
    var el = form.elements;
    if (!el.nome.value.trim()) { trocarAba('dados'); el.nome.focus(); toast('Informe o nome do lead.', true); return; }
    var dados = {};
    ['nome', 'whatsapp', 'email', 'empresa', 'cidade', 'canal', 'responsavel', 'momento', 'volume', 'valor_estimado', 'necessidade', 'observacoes', 'proxima_acao', 'proxima_data', 'etiquetas']
      .forEach(function (k) { if (el[k]) dados[k] = el[k].value; });
    var novo = !S.drawer.id;
    if (!novo) dados.id = S.drawer.id; else dados.etapa = 'Novo';
    var btn = document.querySelector('[data-act="salvar-lead"]'); btn.disabled = true;
    api('salvar_lead', { lead: dados }).then(function (r) {
      trocarLead(r.lead);
      toast(novo ? 'Lead cadastrado.' : 'Alterações salvas.');
      if (novo) { fecharDrawer(true); abrirLead(r.lead.id); }
      else { S.drawer.historico = null; redesenharGaveta(); }
      desenharView();
    }).catch(falha).then(function () { if (btn.isConnected) btn.disabled = false; });
  }

  function mover(id, etapa, motivo) {
    var l = acharLead(id);
    if (!l || l.etapa === etapa) return Promise.resolve();
    if (etapa === 'Perdido' && motivo === undefined) return pedirMotivo().then(function (m) { if (m) return mover(id, etapa, m); });
    var antes = l.etapa;
    l.etapa = etapa;
    desenharView();
    return api('mover_lead', { id: id, etapa: etapa, motivo: motivo || '' }).then(function (r) {
      trocarLead(r.lead);
      toast(r.lead.nome + ' → ' + etapa);
      desenharView();
      if (S.drawer && S.drawer.id === id) { S.drawer.historico = null; redesenharGaveta(); }
      if (etapa === 'Fechado') toast('Venda fechada! Registre o pedido na aba Pedidos.');
    }).catch(function (err) { l.etapa = antes; desenharView(); falha(err); });
  }

  function pedirMotivo() {
    return new Promise(function (resolve) {
      dialogo('<h2>Por que o lead foi perdido?</h2><p>Isso aparece nos relatórios e ajuda a vender mais.</p>' +
        '<form data-form="motivo" class="note-form"><select class="select" name="motivo" required>' + opcoes(MOTIVOS, '', 'Escolha o motivo') + '</select>' +
        '<input class="input" name="detalhe" maxlength="120" placeholder="Detalhe (opcional)">' +
        '<div class="dialog__btns"><button class="btn" type="button" data-act="fechar-dialogo">Cancelar</button><button class="btn btn--primary" type="submit">Marcar como perdido</button></div></form>');
      pedirMotivo.resolve = resolve;
    });
  }

  function registrarNota(form) {
    var texto = form.elements.texto.value.trim();
    if (!texto) return;
    var id = S.drawer.id;
    var btn = form.querySelector('[type="submit"]'); btn.disabled = true;
    api('nota', { lead_id: id, tipo: form.elements.tipo.value, texto: texto }).then(function (r) {
      trocarLead(r.lead);
      if (S.drawer && S.drawer.id === id) {
        S.drawer.historico = [r.item].concat(S.drawer.historico || []);
        form.elements.texto.value = '';
        desenharHistorico();
      }
      toast('Contato registrado. Defina o próximo passo.');
      var passo = document.querySelector('[name="proxima_acao"]');
      if (passo) passo.focus();
      desenharView();
    }).catch(falha).then(function () { btn.disabled = false; });
  }

  /* WhatsApp enviado: registra no histórico e tira o lead de "Novo" */
  function aoEnviarZap(id, modeloId) {
    var l = acharLead(id);
    if (!l) return;
    var m = null;
    S.modelos.forEach(function (x) { if (x.id === modeloId) m = x; });
    setTimeout(function () {
      var p = m ? api('nota', { lead_id: id, tipo: 'WhatsApp', texto: 'Mensagem enviada: ' + m.nome }).then(function (r) { trocarLead(r.lead); }) : Promise.resolve();
      p.then(function () { return l.etapa === 'Novo' ? mover(id, 'Em contato') : null; }).then(function () {
        if (S.drawer && S.drawer.id === id) { S.drawer.historico = null; redesenharGaveta(); }
        desenharView();
      }).catch(falha);
    }, 300);
  }

  /* Menu com as mensagens prontas */
  function abrirMenuZap(btn, id) {
    fecharMenu();
    var l = acharLead(id);
    if (!l) return;
    var sug = gatilhoSugerido(l);
    var lista = S.modelos.slice().sort(function (a, b) { return (b.gatilho === sug) - (a.gatilho === sug); });
    var el = document.createElement('div');
    el.className = 'menu';
    el.setAttribute('data-menu', '');
    el.setAttribute('role', 'menu');
    el.innerHTML = '<div class="menu__title">Mensagem para ' + esc(primeiroNome(l.nome)) + '</div>' + lista.map(function (m) {
      var txt = preencher(m.texto, l);
      return '<a role="menuitem" href="' + esc(waLink(l, txt)) + '" target="_blank" rel="noopener" data-zap-send="' + esc(l.id) + '" data-modelo="' + esc(m.id) + '">' +
        '<b>' + esc(m.nome) + (m.gatilho === sug ? ' <span class="pill pill--plain pill--info">sugerida</span>' : '') + '</b><span>' + esc(txt) + '</span></a>';
    }).join('') + '<a role="menuitem" href="' + esc(waLink(l)) + '" target="_blank" rel="noopener" data-zap-send="' + esc(l.id) + '"><b>Só abrir a conversa</b><span>Sem mensagem pronta</span></a>';
    document.body.appendChild(el);
    var r = btn.getBoundingClientRect();
    var top = r.bottom + 6, left = Math.min(r.left, window.innerWidth - el.offsetWidth - 12);
    if (top + el.offsetHeight > window.innerHeight - 12) top = Math.max(12, r.top - el.offsetHeight - 6);
    el.style.top = top + 'px';
    el.style.left = Math.max(12, left) + 'px';
    var a = el.querySelector('a'); if (a) a.focus();
  }
  function fecharMenu() { var m = document.querySelector('[data-menu]'); if (m) m.remove(); }

  /* ==================== Diálogos ==================== */

  function dialogo(html, largo) {
    fecharDialogo();
    var el = document.createElement('div');
    el.className = 'dialog-wrap';
    el.setAttribute('data-dialog', '');
    el.innerHTML = '<div class="dialog' + (largo ? ' dialog--wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(el);
    var f = el.querySelector('input:not([type=hidden]), select, textarea, button.btn--primary');
    if (f) f.focus();
  }
  function fecharDialogo() {
    var d = document.querySelector('[data-dialog]');
    if (d) { d.querySelectorAll('img[src^="blob:"]').forEach(function (i) { URL.revokeObjectURL(i.src); }); d.remove(); }
    if (pedirMotivo.resolve) { var r = pedirMotivo.resolve; pedirMotivo.resolve = null; r(null); }
  }

  function trocarSenha() {
    dialogo('<h2>Trocar senha</h2><form data-form="senha" class="note-form">' +
      '<label class="field"><span>Senha atual</span><input class="input" name="atual" type="password" required autocomplete="current-password"></label>' +
      '<label class="field"><span>Nova senha (mín. 8 caracteres)</span><input class="input" name="nova" type="password" required minlength="8" autocomplete="new-password"></label>' +
      '<div class="dialog__btns"><button class="btn" type="button" data-act="fechar-dialogo">Cancelar</button><button class="btn btn--primary" type="submit">Salvar</button></div></form>');
  }

  function editarUsuario(email) {
    var u = membro(email);
    if (!u) return;
    dialogo('<h2>' + esc(u.nome) + '</h2><p>' + esc(u.email) + '</p>' +
      '<form data-form="usuario-edit" class="grid-2"><input type="hidden" name="email" value="' + esc(u.email) + '">' +
      '<label class="field full"><span>Nome</span><input class="input" name="nome" value="' + esc(u.nome) + '" required maxlength="80"></label>' +
      '<label class="field"><span>Perfil</span><select class="select" name="perfil">' + opcoes(['Vendedor', 'Administrador'], u.perfil) + '</select></label>' +
      '<label class="field"><span>Situação</span><select class="select" name="ativo">' + opcoes([{ v: 'sim', t: 'Ativo' }, { v: 'nao', t: 'Desativado' }], u.ativo ? 'sim' : 'nao') + '</select></label>' +
      '<label class="check full"><input type="checkbox" name="recebe_leads"' + (u.recebe_leads ? ' checked' : '') + '> Entra no rodízio de leads do site</label>' +
      '<label class="check full"><input type="checkbox" name="resumo_diario"' + (u.resumo_diario ? ' checked' : '') + '> Recebe o resumo do dia por e-mail</label>' +
      '<label class="check full"><input type="checkbox" name="nova_senha"> Gerar nova senha temporária</label>' +
      '<div class="dialog__btns full"><button class="btn" type="button" data-act="fechar-dialogo">Cancelar</button><button class="btn btn--primary" type="submit">Salvar</button></div></form>');
  }

  function salvarUsuario(form, novo) {
    var f = form.elements;
    var dados = { nome: f.nome.value, email: f.email.value, perfil: f.perfil.value, recebe_leads: f.recebe_leads.checked };
    if (!novo) { dados.ativo = f.ativo.value === 'sim'; dados.nova_senha = f.nova_senha.checked; dados.resumo_diario = f.resumo_diario.checked; }
    var btn = form.querySelector('[type="submit"]'); btn.disabled = true;
    api('salvar_usuario', { usuario: dados }).then(function (r) {
      var i = S.equipe.findIndex(function (u) { return u.email === r.usuario.email; });
      if (i >= 0) S.equipe[i] = r.usuario; else S.equipe.push(r.usuario);
      if (r.usuario.email === S.user.email) S.user = r.usuario;
      fecharDialogo();
      if (r.senha_temporaria) {
        dialogo('<h2>Acesso pronto</h2><p>Envie estes dados para <b>' + esc(r.usuario.nome) + '</b>. A senha só aparece agora.</p>' +
          '<p>Endereço: <b>' + esc(location.origin) + '</b><br>E-mail: <b>' + esc(r.usuario.email) + '</b></p>' +
          '<div class="secret">' + esc(r.senha_temporaria) + '</div><p>Peça para trocar a senha no primeiro acesso (Ajustes &gt; Minha conta).</p>' +
          '<div class="dialog__btns"><button class="btn btn--primary" data-act="fechar-dialogo">Entendi</button></div>');
      } else toast('Usuário salvo.');
      desenharView();
    }).catch(falha).then(function () { if (btn.isConnected) btn.disabled = false; });
  }

  function editarModelo(id) {
    var m = null;
    S.modelos.forEach(function (x) { if (x.id === id) m = x; });
    m = m || { id: '', nome: '', gatilho: 'geral', texto: '' };
    dialogo('<h2>' + (m.id ? 'Editar mensagem' : 'Nova mensagem') + '</h2><form data-form="modelo" class="form-stack"><input type="hidden" name="id" value="' + esc(m.id) + '">' +
      '<label class="field"><span>Nome</span><input class="input" name="nome" value="' + esc(m.nome) + '" required maxlength="80"></label>' +
      '<label class="field"><span>Quando usar</span><select class="select" name="gatilho">' + opcoes(S.gatilhos.map(function (g) { return { v: g, t: GATILHO_NOME[g] || g }; }), m.gatilho) + '</select></label>' +
      '<label class="field"><span>Texto</span><textarea class="textarea" name="texto" required maxlength="1500" rows="6">' + esc(m.texto) + '</textarea></label>' +
      '<p class="help">Use {nome}, {empresa}, {para_empresa}, {vendedor}, {cidade}, {valor}, {proxima_acao}, {dias_ultimo_pedido} e {link_avaliacao}.</p>' +
      '<div class="dialog__btns">' + (m.id ? '<button class="btn btn--danger btn--ghost" type="button" data-modelo-del="' + esc(m.id) + '">Excluir</button>' : '') +
      '<button class="btn" type="button" data-act="fechar-dialogo">Cancelar</button><button class="btn btn--primary" type="submit">Salvar</button></div></form>', true);
  }

  /* 22. Importação de CSV */
  var importacao = null;
  var SINONIMOS = {
    nome: ['nome', 'name', 'cliente', 'contato', 'nome completo'], whatsapp: ['whatsapp', 'telefone', 'celular', 'fone', 'phone', 'whats', 'zap'],
    email: ['email', 'e-mail', 'mail'], empresa: ['empresa', 'marca', 'loja', 'company'], cidade: ['cidade', 'cidade/uf', 'city', 'local'],
    etapa: ['etapa', 'status', 'fase'], etiquetas: ['etiquetas', 'tags', 'etiqueta'], valor_estimado: ['valor', 'valor estimado', 'value'],
    observacoes: ['observacoes', 'obs', 'notas', 'nota']
  };
  function semAcento(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
  function lerCsv(texto) {
    texto = texto.replace(/^﻿/, '');
    var prim = texto.split(/\r?\n/)[0] || '';
    var conta = function (c) { return prim.split(c).length - 1; };
    var sep = conta(';') >= conta(',') ? ';' : ',';
    if (conta('\t') > conta(sep)) sep = '\t';
    var linhas = [], campo = '', linha = [], aspas = false;
    for (var i = 0; i < texto.length; i++) {
      var ch = texto[i];
      if (aspas) {
        if (ch === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
        else if (ch === '"') aspas = false;
        else campo += ch;
      } else if (ch === '"') aspas = true;
      else if (ch === sep) { linha.push(campo); campo = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && texto[i + 1] === '\n') i++; linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
      else campo += ch;
    }
    if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
    return linhas.filter(function (l) { return l.some(function (c) { return c.trim(); }); });
  }
  function prepararImportacao(file) {
    var leitor = new FileReader();
    leitor.onload = function () {
      var linhas = lerCsv(String(leitor.result));
      if (linhas.length < 2) { toast('O arquivo não tem contatos.', true); return; }
      var cab = linhas[0].map(semAcento);
      var mapa = {};
      Object.keys(SINONIMOS).forEach(function (k) {
        var i = cab.findIndex(function (h) { return SINONIMOS[k].indexOf(h) >= 0; });
        if (i >= 0) mapa[k] = i;
      });
      if (!('nome' in mapa)) { toast('Não achei a coluna "nome" no arquivo.', true); return; }
      var leads = linhas.slice(1).map(function (r) {
        var o = {};
        Object.keys(mapa).forEach(function (k) { o[k] = (r[mapa[k]] || '').trim(); });
        return o;
      }).filter(function (o) { return o.nome; });
      importacao = { leads: leads };
      var box = document.querySelector('[data-import-preview]');
      var colunas = Object.keys(mapa);
      box.innerHTML = '<div class="box form-stack"><b>' + esc(file.name) + ': ' + leads.length + ' contato(s)</b>' +
        '<p class="help">Colunas reconhecidas: ' + colunas.map(function (c) { return '<span class="code">' + c + '</span>'; }).join(' ') + '</p>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr>' + colunas.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        leads.slice(0, 5).map(function (o) { return '<tr>' + colunas.map(function (c) { return '<td>' + esc(o[c]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
        (leads.length > 5 ? '<p class="muted">e mais ' + (leads.length - 5) + '…</p>' : '') +
        '<form data-form="importar" class="grid-2"><label class="field"><span>Canal</span><select class="select" name="canal">' + opcoes(S.canais, 'Importação') + '</select></label>' +
        '<label class="field"><span>Responsável</span><select class="select" name="responsavel">' + opcoes([{ v: '', t: 'Sem responsável' }].concat(S.equipe.filter(function (u) { return u.ativo; }).map(function (u) { return { v: u.email, t: u.nome }; })), '') + '</select></label>' +
        '<div class="full"><button class="btn btn--primary" type="submit">' + I.subir + 'Importar ' + leads.length + ' contato(s)</button></div></form></div>';
    };
    leitor.readAsText(file, 'utf-8');
  }
  function importar(form) {
    if (!importacao) return;
    var btn = form.querySelector('[type="submit"]'); btn.disabled = true;
    var lotes = [], todos = importacao.leads.slice();
    while (todos.length) lotes.push(todos.splice(0, 200));
    var total = { criados: 0, ignorados: 0, invalidos: 0 };
    var canal = form.elements.canal.value, resp = form.elements.responsavel.value;
    var proximo = function () {
      var lote = lotes.shift();
      if (!lote) {
        importacao = null;
        return api('leads').then(function (r) {
          aplicarDados(r);
          if (S.view === 'ajustes' && S.ajustes === 'importar') desenharView(); else atualizarMoldura();
          toast(total.criados + ' importado(s), ' + total.ignorados + ' já existia(m).');
        });
      }
      return api('importar', { leads: lote, canal: canal, responsavel: resp }).then(function (r) {
        total.criados += r.criados; total.ignorados += r.ignorados; total.invalidos += r.invalidos;
        return proximo();
      });
    };
    proximo().catch(falha).then(function () { if (btn.isConnected) btn.disabled = false; });
  }

  function salvarConfig(form) {
    var dados = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      dados[el.name] = el.type === 'checkbox' ? (el.checked ? 'Sim' : 'Não') : el.value;
    });
    var btn = form.querySelector('[type="submit"]'); btn.disabled = true;
    api('salvar_config', { config: dados }).then(function (r) { S.config = r.config; toast('Ajustes salvos.'); desenharView(); })
      .catch(falha).then(function () { if (btn.isConnected) btn.disabled = false; });
  }

  function statusAutomacoes() {
    api('status_automacoes').then(function (r) {
      var a = r.automacoes, box = document.querySelector('[data-automacoes]');
      if (!box) return;
      var st = function (ok, txt) { return '<div class="status ' + (ok ? 'is-on' : 'is-off') + '"><i></i>' + txt + (ok ? '' : ' (desligado)') + '</div>'; };
      box.innerHTML = st(a.resumoDiario, 'Resumo do dia às 8h') + st(a.verificarEsquecidos, 'Alerta de lead esquecido') + st(a.relatorioMensal, 'Relatório mensal em PDF') +
        '<p class="help">E-mails que ainda podem sair hoje: ' + r.emails_restantes + '.</p>' +
        '<div class="toolbar"><button class="btn" data-act="instalar-auto">Reinstalar automações</button><button class="btn" data-act="testar-email">' + I.mail + 'Enviar e-mail de teste</button></div>';
    }).catch(falha);
  }

  /* ==================== Eventos ==================== */

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest('[data-menu]') && !t.closest('[data-zap-menu]')) fecharMenu();

    var send = t.closest('[data-zap-send]');
    if (send) { e.stopPropagation(); fecharMenu(); aoEnviarZap(send.getAttribute('data-zap-send'), send.getAttribute('data-modelo')); return; }
    var zm = t.closest('[data-zap-menu]');
    if (zm) { e.stopPropagation(); abrirMenuZap(zm, zm.getAttribute('data-zap-menu')); return; }
    var av = t.closest('[data-avaliar]');
    if (av) {
      var aid = av.getAttribute('data-avaliar');
      setTimeout(function () {
        api('pedir_avaliacao', { id: aid }).then(function (r) { trocarLead(r.lead); if (S.drawer) { S.drawer.historico = null; redesenharGaveta(); } toast('Pedido de avaliação registrado.'); }).catch(falha);
      }, 300);
      return;
    }

    var nav = t.closest('[data-nav]');
    if (nav) { fecharDrawer(); if (!S.drawer) irPara(nav.getAttribute('data-nav')); return; }
    var aj = t.closest('[data-ajustes]');
    if (aj) { S.ajustes = aj.getAttribute('data-ajustes'); if (S.view !== 'ajustes') irPara('ajustes'); else desenharView(); return; }
    var escB = t.closest('[data-escopo]');
    if (escB) { S.escopo = escB.getAttribute('data-escopo'); ls('escopo', S.escopo); desenharView(); return; }
    var per = t.closest('[data-periodo]');
    if (per) { S.periodo = per.getAttribute('data-periodo'); ls('periodo', S.periodo); desenharView(); return; }

    var cm = t.closest('[data-cal-mes]');
    if (cm) {
      var d = new Date(S.calMes + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + Number(cm.getAttribute('data-cal-mes')));
      S.calMes = d.toISOString().slice(0, 7);
      if (S.view === 'agenda') desenharView(); else app.querySelector('[data-minical]').innerHTML = miniCalHtml();
      return;
    }
    if (t.closest('[data-cal-hoje]')) { S.calMes = mesAtual(); S.calSel = hojeIso(); desenharView(); return; }
    var dia = t.closest('[data-dia]');
    if (dia) {
      S.calSel = dia.getAttribute('data-dia'); S.calMes = S.calSel.slice(0, 7);
      if (S.view !== 'agenda') { fecharDrawer(); if (!S.drawer) irPara('agenda'); } else desenharView();
      return;
    }

    var aba = t.closest('[data-aba]');
    if (aba) { trocarAba(aba.getAttribute('data-aba')); return; }
    var mov = t.closest('[data-mover]');
    if (mov && S.drawer) {
      if (S.drawer.sujo && !confirm('Há alterações não salvas no formulário. Mudar a etapa e descartá-las?')) return;
      mover(S.drawer.id, mov.getAttribute('data-mover'));
      return;
    }
    var q = t.closest('[data-quando]');
    if (q) {
      var inp = document.querySelector('[name="proxima_data"]');
      if (inp) { inp.value = hojeIso(Number(q.getAttribute('data-quando'))); S.drawer.sujo = true; }
      return;
    }
    var ta = t.closest('[data-tag-add]'); if (ta) { addTag(ta.getAttribute('data-tag-add')); return; }
    var td = t.closest('[data-tag-del]');
    if (td) { var v = td.getAttribute('data-tag-del'); S.drawer.tags = S.drawer.tags.filter(function (x) { return x !== v; }); atualizarTags(); return; }
    var pd = t.closest('[data-pedido-del]');
    if (pd) {
      if (!confirm('Excluir este pedido?')) return;
      var pid = pd.getAttribute('data-pedido-del');
      api('excluir_pedido', { id: pid }).then(function () {
        S.pedidos = S.pedidos.filter(function (p) { return p.id !== pid; }); indexar();
        S.drawer.historico = null; redesenharGaveta(); desenharView(); toast('Pedido excluído.');
      }).catch(falha);
      return;
    }
    var avr = t.closest('[data-anexo-ver]'); if (avr) { verAnexo(avr.getAttribute('data-anexo-ver')); return; }
    var adl = t.closest('[data-anexo-del]');
    if (adl) {
      if (!confirm('Excluir este arquivo?')) return;
      api('excluir_anexo', { id: adl.getAttribute('data-anexo-del') }).then(function () { S.drawer.historico = null; carregarAnexos(S.drawer.id); carregarHistorico(S.drawer.id); toast('Arquivo excluído.'); }).catch(falha);
      return;
    }
    var ue = t.closest('[data-user-edit]'); if (ue) { editarUsuario(ue.getAttribute('data-user-edit')); return; }
    var me = t.closest('[data-modelo-edit]'); if (me) { editarModelo(me.getAttribute('data-modelo-edit')); return; }
    var md = t.closest('[data-modelo-del]');
    if (md) {
      if (!confirm('Excluir esta mensagem pronta?')) return;
      api('excluir_modelo', { id: md.getAttribute('data-modelo-del') }).then(function (r) { S.modelos = r.modelos; fecharDialogo(); desenharView(); toast('Mensagem excluída.'); }).catch(falha);
      return;
    }

    var act = t.closest('[data-act]');
    if (act) {
      switch (act.getAttribute('data-act')) {
        case 'novo': abrirLead(null, true); return;
        case 'fechar': fecharDrawer(); return;
        case 'salvar-lead': salvarLead(); return;
        case 'excluir':
          if (!confirm('Excluir este lead, o histórico, os pedidos e os arquivos? Não dá para desfazer.')) return;
          var id = S.drawer.id;
          api('excluir_lead', { id: id }).then(function () {
            S.leads = S.leads.filter(function (l) { return l.id !== id; });
            S.pedidos = S.pedidos.filter(function (p) { return p.lead_id !== id; }); indexar();
            fecharDrawer(true); desenharView(); toast('Lead excluído.');
          }).catch(falha);
          return;
        case 'csv': exportarCsv(); return;
        case 'sair': sair(); return;
        case 'senha': trocarSenha(); return;
        case 'fechar-dialogo': fecharDialogo(); return;
        case 'recarregar': iniciar(); return;
        case 'planilha': window.open(S.planilha, '_blank', 'noopener'); return;
        case 'sem-link':
          toast('Configure o link de avaliação em Ajustes > Distribuição e avisos.', true);
          if (isAdmin()) { fecharDrawer(); if (!S.drawer) { S.ajustes = 'avisos'; irPara('ajustes'); } }
          return;
        case 'instalar':
          if (S.instalar) { S.instalar.prompt(); S.instalar.userChoice.then(function () { S.instalar = null; desenharView(); }); }
          return;
        case 'testar-email':
          api('testar_email').then(function (r) { toast('E-mail de teste enviado para ' + r.enviado_para + '.'); }).catch(falha);
          return;
        case 'status-auto': statusAutomacoes(); return;
        case 'wa-entrada':
          api('status_automacoes').then(function (r) {
            var w = r.whatsapp_entrada || {}, box = document.querySelector('[data-wa-entrada]');
            if (!box) return;
            box.innerHTML = '<div class="form-stack"><div class="status ' + (w.segredo ? 'is-on' : 'is-off') + '"><i></i>' + (w.segredo ? 'Chave secreta do app configurada' : 'Falta a chave WA_APP_SECRET no Apps Script') + '</div>' +
              '<div class="status ' + (w.ultimo ? 'is-on' : 'is-off') + '"><i></i>' + (w.ultimo ? 'Última mensagem recebida em ' + esc(dataHora(w.ultimo)) : 'Nenhuma mensagem recebida ainda') + '</div>' +
              '<label class="field"><span>Token de verificação</span><input class="input" readonly value="' + esc(w.token || 'Rode a função setup no Apps Script') + '" data-copiar></label></div>';
          }).catch(falha);
          return;
        case 'instalar-auto':
          api('instalar_automacoes').then(function () { toast('Automações instaladas.'); statusAutomacoes(); }).catch(falha);
          return;
      }
    }

    if (t.closest('[data-overlay]') && !t.closest('.drawer')) { fecharDrawer(); return; }
    if (t.closest('[data-dialog]') && !t.closest('.dialog')) { fecharDialogo(); return; }

    var lead = t.closest('[data-lead]');
    if (lead && !t.closest('a, button, select, input')) abrirLead(lead.getAttribute('data-lead'));
  });

  document.addEventListener('mouseover', function (e) {
    var h = e.target.closest && e.target.closest('[data-hit]');
    if (h) mostrarDica(Number(h.getAttribute('data-hit')));
  });
  document.addEventListener('mouseout', function (e) {
    if (e.target.closest && e.target.closest('[data-chart]') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-chart]'))) esconderDica();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.querySelector('[data-menu]')) fecharMenu();
      else if (document.querySelector('[data-dialog]')) fecharDialogo();
      else fecharDrawer();
      return;
    }
    if (e.target.matches && e.target.matches('[data-tag-input]') && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault(); addTag(e.target.value); return;
    }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-lead]')) abrirLead(e.target.getAttribute('data-lead'));
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'busca') {
      S.busca = e.target.value;
      if (['relatorios', 'ajustes', 'mais'].indexOf(S.view) >= 0) { S.view = 'leads'; history.replaceState(null, '', '#leads'); }
      clearTimeout(document.busca_t);
      document.busca_t = setTimeout(desenharView, 120);
      return;
    }
    if (S.drawer && e.target.getAttribute && e.target.getAttribute('form') === 'lead-form') S.drawer.sujo = true;
    if (e.target.name === 'whatsapp' && e.target.getAttribute('form') === 'lead-form') {
      var d = digits(e.target.value).slice(0, 13);
      if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
      d = d.slice(0, 11);
      var out = d;
      if (d.length > 2) out = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 6) out = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
      e.target.value = out;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    var f = t.getAttribute && t.getAttribute('data-filtro');
    if (f) { S.filtros[f] = t.value; desenharView(); return; }
    if (t.matches && t.matches('[data-anexo-file]')) { enviarArquivos(t.files); t.value = ''; return; }
    if (t.matches && t.matches('[data-import-file]')) { if (t.files[0]) prepararImportacao(t.files[0]); t.value = ''; return; }
    if (t.matches && t.matches('[data-pref]')) {
      var pref = {}; pref[t.getAttribute('data-pref')] = t.checked;
      api('salvar_preferencias', { preferencias: pref }).then(function (r) { S.user = r.usuario; toast('Preferência salva.'); }).catch(falha);
      return;
    }
    if (S.drawer && t.getAttribute && t.getAttribute('form') === 'lead-form') S.drawer.sujo = true;
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    var tipo = form.getAttribute('data-form');
    if (!tipo) return;
    e.preventDefault();
    var msg = form.querySelector('[data-msg]');
    var btn = form.querySelector('[type="submit"]');

    if (tipo === 'config') {
      var url = form.elements.api.value.trim();
      if (!/^https:\/\/script\.google(usercontent)?\.com\/.+/.test(url)) { msg.textContent = 'O endereço precisa começar com https://script.google.com/'; return; }
      S.api = url; ls('api', url); iniciar();
    } else if (tipo === 'login') {
      btn.disabled = true; msg.textContent = '';
      api('login', { email: form.elements.email.value, senha: form.elements.senha.value }).then(function (r) {
        S.token = r.token; ls('token', r.token); iniciar();
      }).catch(function (err) { msg.textContent = err.message; btn.disabled = false; });
    } else if (tipo === 'lead') {
      salvarLead();
    } else if (tipo === 'nota') {
      registrarNota(form);
    } else if (tipo === 'motivo') {
      var m = form.elements.motivo.value;
      if (!m) return;
      var det = form.elements.detalhe.value.trim();
      var r = pedirMotivo.resolve; pedirMotivo.resolve = null;
      fecharDialogo();
      if (r) r(det ? m + ': ' + det : m);
    } else if (tipo === 'usuario') {
      salvarUsuario(form, true);
    } else if (tipo === 'usuario-edit') {
      salvarUsuario(form, false);
    } else if (tipo === 'senha') {
      btn.disabled = true;
      api('trocar_senha', { atual: form.elements.atual.value, nova: form.elements.nova.value }).then(function (r) {
        S.token = r.token; ls('token', r.token); fecharDialogo(); toast('Senha alterada.');
      }).catch(falha).then(function () { if (btn.isConnected) btn.disabled = false; });
    } else if (tipo === 'pedido') {
      var f = form.elements, id = S.drawer.id;
      btn.disabled = true;
      api('salvar_pedido', { pedido: { lead_id: id, data: f.data.value, banho: f.banho.value, camada: f.camada.value, quilos: f.quilos.value, valor: f.valor.value, observacao: f.observacao.value } })
        .then(function (r) {
          S.pedidos.push(r.pedido); trocarLead(r.lead);
          if (S.drawer && S.drawer.id === id) { S.drawer.historico = null; redesenharGaveta(); }
          desenharView(); toast('Pedido registrado.');
        }).catch(falha).then(function () { if (btn.isConnected) btn.disabled = false; });
    } else if (tipo === 'modelo') {
      var fm = form.elements;
      btn.disabled = true;
      api('salvar_modelo', { modelo: { id: fm.id.value, nome: fm.nome.value, gatilho: fm.gatilho.value, texto: fm.texto.value } })
        .then(function (r2) { S.modelos = r2.modelos; fecharDialogo(); desenharView(); toast('Mensagem salva.'); })
        .catch(falha).then(function () { if (btn.isConnected) btn.disabled = false; });
    } else if (tipo === 'config-avisos' || tipo === 'config-wa') {
      salvarConfig(form);
    } else if (tipo === 'importar') {
      importar(form);
    } else if (tipo === 'pdf') {
      btn.disabled = true;
      api('enviar_relatorio', { mes: form.elements.mes.value }).then(function (r3) { toast('Relatório enviado para ' + r3.enviado_para + '.'); })
        .catch(falha).then(function () { btn.disabled = false; });
    }
  });

  /* Arrastar e soltar: cartões do funil e arquivos */
  var arrastando = null;
  document.addEventListener('dragstart', function (e) {
    var c = e.target.closest && e.target.closest('.lead-card');
    if (!c) return;
    arrastando = c.getAttribute('data-lead');
    c.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', arrastando); } catch (err) { /* navegador antigo */ }
  });
  document.addEventListener('dragend', function (e) {
    var c = e.target.closest && e.target.closest('.lead-card');
    if (c) c.classList.remove('is-dragging');
    document.querySelectorAll('.col.is-over').forEach(function (x) { x.classList.remove('is-over'); });
    arrastando = null;
  });
  document.addEventListener('dragover', function (e) {
    var dz = e.target.closest && e.target.closest('[data-drop]');
    if (dz && !arrastando) { e.preventDefault(); dz.classList.add('is-over'); return; }
    var col = e.target.closest && e.target.closest('[data-col]');
    if (!col || !arrastando) return;
    e.preventDefault();
    var board = col.closest('.board');
    if (board) {
      var r = board.getBoundingClientRect();
      if (e.clientX > r.right - 70) board.scrollLeft += 18;
      else if (e.clientX < r.left + 70) board.scrollLeft -= 18;
    }
    document.querySelectorAll('.col.is-over').forEach(function (x) { if (x !== col) x.classList.remove('is-over'); });
    col.classList.add('is-over');
  });
  document.addEventListener('dragleave', function (e) { var dz = e.target.closest && e.target.closest('[data-drop]'); if (dz) dz.classList.remove('is-over'); });
  document.addEventListener('drop', function (e) {
    var dz = e.target.closest && e.target.closest('[data-drop]');
    if (dz && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      e.preventDefault(); dz.classList.remove('is-over');
      if (dz.querySelector('[data-import-file]')) prepararImportacao(e.dataTransfer.files[0]);
      else enviarArquivos(e.dataTransfer.files);
      return;
    }
    var col = e.target.closest && e.target.closest('[data-col]');
    if (!col || !arrastando) return;
    e.preventDefault();
    col.classList.remove('is-over');
    mover(arrastando, col.getAttribute('data-col'));
  });

  /* Atualização automática a cada 60 s com a aba visível (pega leads novos do site) */
  function sincronizar() {
    if (!S.user || document.hidden || S.carregando) return;
    S.carregando = true;
    var antes = S.leads.length;
    api('leads').then(function (r) {
      aplicarDados(r); S.sync = Date.now();
      var novos = r.leads.length - antes;
      if (novos > 0) toast(novos === 1 ? '1 lead novo chegou.' : novos + ' leads novos chegaram.');
      if (!document.querySelector('.drawer') && !document.querySelector('[data-dialog]') && !document.querySelector('[data-menu]') && document.activeElement.id !== 'busca' && S.view !== 'ajustes') desenharView();
      else atualizarMoldura();
    }).catch(function () { /* tenta de novo no próximo ciclo */ }).then(function () { S.carregando = false; });
  }
  setInterval(sincronizar, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.sync && Date.now() - S.sync > 30000) sincronizar(); });
  window.addEventListener('beforeunload', function (e) { if (S.drawer && S.drawer.sujo) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('resize', function () { fecharMenu(); });

  /* 24. Aplicativo instalável */
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.instalar = e; if (S.user) atualizarMoldura(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.AUDACE_CRM_DEMO) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* segue sem modo app */ }); });
  }

  iniciar();
})();
