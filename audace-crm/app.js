/* Audace CRM | painel
   JavaScript puro, sem build. Conversa com a planilha pelo App da Web do Apps Script. */
(function () {
  'use strict';

  var TZ = 'America/Sao_Paulo';
  var LS = { token: 'acrm_token', api: 'acrm_api', escopo: 'acrm_escopo', periodo: 'acrm_periodo' };
  var MOMENTOS = ['Já trabalho com semijoias', 'Estou começando', 'Estou estruturando minha marca'];
  var VOLUMES = ['Até 500 g', 'De 1 kg a 5 kg', 'De 5 kg a 20 kg', 'Acima de 20 kg'];
  var MOTIVOS = ['Preço', 'Sem retorno do cliente', 'Escolheu outro fornecedor', 'Prazo de entrega', 'Volume muito baixo', 'Só estava pesquisando', 'Outro'];

  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  var S = {
    api: (window.AUDACE_CRM && window.AUDACE_CRM.api) || ls('api') || '',
    token: ls('token') || '',
    user: null, equipe: [], leads: [], etapas: [], canais: [], tipos: [],
    planilha: '', view: 'hoje', busca: '',
    escopo: ls('escopo') || '', periodo: ls('periodo') || 'mes',
    filtros: { etapa: '', resp: '', canal: '' },
    sync: 0, drawer: null, carregando: false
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
  function hojeIso(offset) {
    var d = new Date(Date.now() + (offset || 0) * 864e5);
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  function dataBr(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : ''; }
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
  function reais(n) {
    return (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  }
  function primeiroNome(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function iniciais(n) {
    var p = String(n || '').trim().split(/\s+/);
    return ((p[0] || '').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase() || '?';
  }
  function membro(email) {
    for (var i = 0; i < S.equipe.length; i++) if (S.equipe[i].email === email) return S.equipe[i];
    return null;
  }
  function nomeResp(email) { var m = membro(email); return m ? m.nome : (email || ''); }
  function isAdmin() { return S.user && S.user.perfil === 'Administrador'; }
  function aberto(l) { return l.etapa !== 'Fechado' && l.etapa !== 'Perdido'; }
  function acharLead(id) { for (var i = 0; i < S.leads.length; i++) if (S.leads[i].id === id) return S.leads[i]; return null; }
  function trocarLead(lead) {
    for (var i = 0; i < S.leads.length; i++) if (S.leads[i].id === lead.id) { S.leads[i] = lead; return; }
    S.leads.push(lead);
  }

  function agenda(l) {
    if (!aberto(l)) return null;
    var hoje = hojeIso();
    if (l.proxima_data) {
      if (l.proxima_data < hoje) return { tipo: 'late', txt: 'Atrasado ' + dataBr(l.proxima_data) };
      if (l.proxima_data === hoje) return { tipo: 'today', txt: 'Hoje' };
      return { tipo: 'ok', txt: dataBr(l.proxima_data) };
    }
    if (l.etapa === 'Novo') return { tipo: 'today', txt: 'Sem contato' };
    return { tipo: 'late', txt: 'Sem próximo passo' };
  }

  function waLink(l, texto) {
    var d = digits(l.whatsapp);
    if (!d) return '';
    if (d.length <= 11) d = '55' + d;
    return 'https://wa.me/' + d + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }
  function waTexto(l) {
    var nome = primeiroNome(l.nome);
    var eu = primeiroNome(S.user && S.user.nome);
    if (l.canal === 'Landing page' && l.etapa === 'Novo') {
      return 'Olá, ' + nome + '! Tudo bem? Aqui é ' + eu + ', da Audace Galvânica. Recebemos seu pedido de consultoria sobre banhos para semijoias' +
        (l.empresa ? ' para a ' + l.empresa : '') + '. Podemos conversar agora?';
    }
    return 'Olá, ' + nome + '! Tudo bem? Aqui é ' + eu + ', da Audace Galvânica.';
  }

  function toast(msg, erro) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-error', !!erro);
    toastEl.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.classList.remove('is-on'); }, erro ? 5000 : 2600);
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
        if (res && res.codigo === 'SESSAO') { sair(true); }
        throw new Error((res && res.erro) || 'Algo deu errado.');
      }
      return res;
    });
  }

  function falha(err) { toast(err.message || 'Algo deu errado.', true); }

  /* ==================== Ícones ==================== */

  var I = {
    hoje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/></svg>',
    funil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="8" rx="1.5"/></svg>',
    leads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    painel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 14h4M7 9h10M7 19h7"/></svg>',
    equipe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    mais: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>',
    fone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    baixar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    planilha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>'
  };

  /* ==================== Telas de entrada ==================== */

  function telaConfig() {
    app.innerHTML =
      '<main class="auth"><div class="auth__card">' +
      '<img class="auth__logo" src="img/audace_logo_negative_240w.png" alt="Audace Galvânica" width="160" height="53">' +
      '<h1 class="auth__title">Conectar a planilha</h1>' +
      '<form data-form="config">' +
      '<label class="field"><span>Endereço do App da Web</span>' +
      '<input class="input" name="api" type="url" required placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></label>' +
      '<p class="auth__note">Cole o endereço que o Google mostrou ao publicar o script. Ele fica salvo só neste navegador. Para valer para toda a equipe, coloque-o no arquivo <code>config.js</code>.</p>' +
      '<p class="auth__msg" data-msg></p>' +
      '<button class="btn btn--primary btn--block" type="submit">Conectar</button>' +
      '</form></div></main>';
  }

  function telaLogin(msg) {
    app.innerHTML =
      '<main class="auth"><div class="auth__card">' +
      '<img class="auth__logo" src="img/audace_logo_negative_240w.png" alt="Audace Galvânica" width="160" height="53">' +
      '<h1 class="auth__title">CRM de relacionamento</h1>' +
      '<form data-form="login">' +
      '<label class="field"><span>E-mail</span><input class="input" name="email" type="email" required autocomplete="username" inputmode="email"></label>' +
      '<label class="field"><span>Senha</span><input class="input" name="senha" type="password" required autocomplete="current-password"></label>' +
      '<p class="auth__msg" data-msg>' + esc(msg || '') + '</p>' +
      '<button class="btn btn--primary btn--block" type="submit">Entrar</button>' +
      '</form></div></main>';
    var f = app.querySelector('input[name="email"]');
    if (f) f.focus();
  }

  function telaCarregando() {
    app.innerHTML = '<div class="loading"><div class="spinner"></div><span>Carregando seus leads…</span></div>';
  }

  /* ==================== Início ==================== */

  function iniciar() {
    if (!S.api) return telaConfig();
    if (!S.token) return telaLogin();
    telaCarregando();
    api('iniciar').then(function (r) {
      S.user = r.usuario; S.equipe = r.equipe; S.leads = r.leads;
      S.etapas = r.etapas; S.canais = r.canais; S.tipos = r.tipos_nota; S.planilha = r.planilha;
      S.sync = Date.now();
      if (!S.escopo) S.escopo = isAdmin() ? 'todos' : 'meus';
      var h = location.hash.replace('#', '');
      if (['hoje', 'funil', 'leads', 'painel', 'equipe'].indexOf(h) >= 0) S.view = h;
      if (S.view === 'equipe' && !isAdmin()) S.view = 'hoje';
      desenharShell();
    }).catch(function (err) {
      if (!S.token) return;               // a sessão caiu e já voltou para o login
      app.innerHTML = '<div class="loading"><p>' + esc(err.message) + '</p><button class="btn" data-act="recarregar">Tentar de novo</button></div>';
    });
  }

  function sair(expirou) {
    S.token = ''; S.user = null; ls('token', null);
    fecharDrawer(true);
    telaLogin(expirou ? 'Sua sessão expirou. Entre de novo.' : '');
  }

  /* ==================== Estrutura ==================== */

  var TITULOS = { hoje: 'Hoje', funil: 'Funil de vendas', leads: 'Todos os leads', painel: 'Relatórios', equipe: 'Equipe' };

  function navItens() {
    var itens = [
      { v: 'hoje', t: 'Hoje', i: I.hoje, n: contarPendentes() },
      { v: 'funil', t: 'Funil', i: I.funil },
      { v: 'leads', t: 'Leads', i: I.leads },
      { v: 'painel', t: 'Relatórios', i: I.painel }
    ];
    if (isAdmin()) itens.push({ v: 'equipe', t: 'Equipe', i: I.equipe });
    return itens;
  }

  function navHtml() {
    return navItens().map(function (n) {
      return '<button class="nav-btn" data-nav="' + n.v + '"' + (S.view === n.v ? ' aria-current="page"' : '') + '>' +
        n.i + '<span>' + n.t + '</span>' + (n.n ? '<span class="count" aria-label="' + n.n + ' pendentes">' + n.n + '</span>' : '') + '</button>';
    }).join('');
  }

  function desenharShell() {
    app.innerHTML =
      '<div class="shell">' +
      '<aside class="side" aria-label="Menu">' +
      '<img class="side__logo" src="img/audace_logo_negative_240w.png" alt="Audace Galvânica" width="132" height="44">' +
      '<nav data-nav-side>' + navHtml() + '</nav>' +
      '<div class="side__foot"><div class="side__user">' + esc(S.user.nome) + '</div>' +
      '<div class="side__role">' + esc(S.user.perfil) + ' · ' + esc(S.user.email) + '</div>' +
      '<div class="side__links">' +
      (S.planilha ? '<a class="linkbtn" href="' + esc(S.planilha) + '" target="_blank" rel="noopener">Abrir planilha</a>' : '') +
      '<button class="linkbtn" data-act="senha">Trocar senha</button><button class="linkbtn" data-act="sair">Sair</button></div></div>' +
      '</aside>' +
      '<div class="main">' +
      '<header class="top"><h1 data-title>' + TITULOS[S.view] + '</h1>' +
      '<div class="top__search">' + I.busca + '<label class="sr-only" for="busca">Buscar lead</label>' +
      '<input class="input" id="busca" type="search" placeholder="Buscar por nome, empresa, cidade ou WhatsApp" value="' + esc(S.busca) + '" autocomplete="off"></div>' +
      '<span class="top__sync" data-sync></span>' +
      '<button class="btn btn--primary btn--new" data-act="novo">' + I.mais + '<span>Novo lead</span></button>' +
      '</header>' +
      '<section class="content" data-content></section>' +
      '</div>' +
      '<nav class="tabbar" data-nav-tab aria-label="Menu">' + navHtml() + '</nav>' +
      '</div>';
    app.querySelector('[data-nav-tab]').style.setProperty('--tabs', navItens().length);
    desenharView();
  }

  function atualizarNav() {
    var side = app.querySelector('[data-nav-side]');
    if (!side) return;
    side.innerHTML = navHtml();
    app.querySelector('[data-nav-tab]').innerHTML = navHtml();
    app.querySelector('[data-title]').textContent = TITULOS[S.view];
    var s = app.querySelector('[data-sync]');
    if (s) s.textContent = S.sync ? 'Atualizado ' + atras(new Date(S.sync).toISOString()) : '';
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
    atualizarNav();
    var html = { hoje: viewHoje, funil: viewFunil, leads: viewLeads, painel: viewPainel, equipe: viewEquipe }[S.view]();
    c.innerHTML = html;
    aplicarBarras(c);
  }

  /* ==================== Filtros comuns ==================== */

  function noEscopo(l) {
    if (S.escopo !== 'meus') return true;
    return l.responsavel === S.user.email || !l.responsavel;
  }
  function casaBusca(l) {
    var q = S.busca.trim().toLowerCase();
    if (!q) return true;
    var alvo = [l.nome, l.empresa, l.cidade, l.email, l.whatsapp, l.necessidade, l.observacoes].join(' ').toLowerCase();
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

  /* ==================== Hoje ==================== */

  function linhaLead(l, extra) {
    var ag = agenda(l);
    var meta = [l.empresa, l.cidade, l.proxima_acao].filter(Boolean).join(' · ');
    return '<li class="row" data-lead="' + esc(l.id) + '" tabindex="0">' +
      '<span class="avatar' + (l.responsavel ? '' : ' avatar--none') + '" title="' + esc(l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável') + '">' +
      esc(l.responsavel ? iniciais(nomeResp(l.responsavel)) : '?') + '</span>' +
      '<div class="row__main"><div class="row__name">' + esc(l.nome) + '</div>' +
      '<div class="row__meta">' + esc(extra || meta || l.etapa) + '</div></div>' +
      '<div class="row__side">' + (ag ? '<span class="pill pill--plain pill--' + ag.tipo + '">' + esc(ag.txt) + '</span>' : '') +
      (waLink(l) ? '<a class="icon-btn icon-btn--zap" href="' + esc(waLink(l, waTexto(l))) + '" target="_blank" rel="noopener" data-zap="' + esc(l.id) + '" aria-label="WhatsApp de ' + esc(l.nome) + '">' + I.zap + '</a>' : '') +
      '</div></li>';
  }

  function blocoLista(titulo, dica, lista, vazio, extraFn) {
    return '<div class="card"><div class="card__head"><h2>' + titulo + '</h2><span class="hint">' + dica + '</span></div>' +
      (lista.length ? '<ul class="rows">' + lista.map(function (l) { return linhaLead(l, extraFn && extraFn(l)); }).join('') + '</ul>'
        : '<div class="empty">' + vazio + '</div>') + '</div>';
  }

  function viewHoje() {
    var hoje = hojeIso(), semana = hojeIso(7);
    var base = S.leads.filter(function (l) { return aberto(l) && noEscopo(l) && casaBusca(l); });
    var vencidos = base.filter(function (l) { return l.proxima_data && l.proxima_data <= hoje; })
      .sort(function (a, b) { return a.proxima_data < b.proxima_data ? -1 : 1; });
    var novos = base.filter(function (l) { return l.etapa === 'Novo' && !l.proxima_data; })
      .sort(function (a, b) { return a.criado_em < b.criado_em ? -1 : 1; });
    var semPasso = base.filter(function (l) { return l.etapa !== 'Novo' && !l.proxima_data; })
      .sort(function (a, b) { return a.atualizado_em < b.atualizado_em ? -1 : 1; });
    var proximos = base.filter(function (l) { return l.proxima_data > hoje && l.proxima_data <= semana; })
      .sort(function (a, b) { return a.proxima_data < b.proxima_data ? -1 : 1; });
    var atrasados = vencidos.filter(function (l) { return l.proxima_data < hoje; }).length;

    return '<div class="filters">' + escopoHtml() + '<span class="hint muted">' +
      (S.escopo === 'meus' ? 'Seus leads e os ainda sem responsável.' : 'Leads de toda a equipe.') + '</span></div>' +
      '<div class="kpis">' +
      kpi('Atrasados', atrasados, 'retornos vencidos', atrasados > 0) +
      kpi('Para hoje', vencidos.length - atrasados, 'retornos marcados') +
      kpi('Novos sem contato', novos.length, 'responda rápido: lead esfria') +
      kpi('Sem próximo passo', semPasso.length, 'defina data de retorno', semPasso.length > 0) +
      '</div>' +
      '<div class="today">' +
      blocoLista('Retornos de hoje e atrasados', vencidos.length + ' lead(s)', vencidos, 'Nenhum retorno pendente. Bom trabalho!') +
      blocoLista('Novos leads aguardando contato', 'mais antigos primeiro', novos, 'Nenhum lead novo esperando.', function (l) {
        return 'Chegou ' + atras(l.criado_em) + ' · ' + (l.canal || '') + (l.volume ? ' · ' + l.volume : '');
      }) +
      blocoLista('Sem próximo passo', 'todo lead aberto precisa de uma data', semPasso, 'Todos os leads em aberto têm próximo passo.', function (l) {
        return l.etapa + ' · mexido ' + atras(l.atualizado_em);
      }) +
      blocoLista('Próximos 7 dias', proximos.length + ' agendado(s)', proximos, 'Nada agendado para a semana.') +
      '</div>';
  }

  function kpi(rotulo, valor, sub, alerta) {
    return '<div class="card kpi' + (alerta ? ' kpi--alert' : '') + '"><div class="kpi__label">' + esc(rotulo) + '</div>' +
      '<div class="kpi__value">' + esc(valor) + '</div><div class="kpi__sub">' + esc(sub) + '</div></div>';
  }

  /* ==================== Funil ==================== */

  function viewFunil() {
    var limite = new Date(Date.now() - 30 * 864e5).toISOString();
    var base = S.leads.filter(function (l) { return noEscopo(l) && casaBusca(l); });
    return '<div class="filters">' + escopoHtml() +
      '<span class="hint muted">Arraste os cartões entre as colunas. No celular, toque no lead e escolha a etapa. Fechados e perdidos: últimos 30 dias.</span></div>' +
      '<div class="board">' + S.etapas.map(function (et) {
        var lista = base.filter(function (l) {
          if (l.etapa !== et) return false;
          return aberto(l) || (l.fechado_em || l.atualizado_em) >= limite;
        }).sort(function (a, b) {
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
    var ag = agenda(l);
    return '<article class="lead-card" draggable="true" data-lead="' + esc(l.id) + '" data-etapa="' + esc(l.etapa) + '" tabindex="0">' +
      '<div class="lead-card__name">' + esc(l.nome) + '</div>' +
      (l.empresa || l.cidade ? '<div class="lead-card__co">' + esc([l.empresa, l.cidade].filter(Boolean).join(' · ')) + '</div>' : '') +
      '<div class="lead-card__meta">' + (l.volume ? '<span>' + esc(l.volume) + '</span>' : '') +
      (l.canal ? '<span>· ' + esc(l.canal) + '</span>' : '') + '</div>' +
      '<div class="lead-card__foot">' +
      (ag ? '<span class="pill pill--plain pill--' + ag.tipo + '">' + esc(ag.txt) + '</span>' :
        (l.etapa === 'Perdido' && l.motivo_perda ? '<span class="pill pill--plain">' + esc(l.motivo_perda) + '</span>' : '<span></span>')) +
      (l.valor_estimado ? '<strong>' + reais(l.valor_estimado) + '</strong>' : '') +
      '<span class="avatar' + (l.responsavel ? '' : ' avatar--none') + '" title="' + esc(l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável') + '">' +
      esc(l.responsavel ? iniciais(nomeResp(l.responsavel)) : '?') + '</span>' +
      '</div></article>';
  }

  /* ==================== Lista ==================== */

  function filtrarLista() {
    var f = S.filtros;
    return S.leads.filter(function (l) {
      if (!casaBusca(l)) return false;
      if (f.etapa === 'abertos' && !aberto(l)) return false;
      if (f.etapa && f.etapa !== 'abertos' && l.etapa !== f.etapa) return false;
      if (f.resp === '-' && l.responsavel) return false;
      if (f.resp && f.resp !== '-' && l.responsavel !== f.resp) return false;
      if (f.canal && l.canal !== f.canal) return false;
      return true;
    }).sort(function (a, b) { return a.criado_em < b.criado_em ? 1 : -1; });
  }

  function opcoes(lista, atual, vazio) {
    return (vazio ? '<option value="">' + esc(vazio) + '</option>' : '') + lista.map(function (o) {
      var v = typeof o === 'string' ? o : o.v, t = typeof o === 'string' ? o : o.t;
      return '<option value="' + esc(v) + '"' + (String(atual) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }

  function viewLeads() {
    var lista = filtrarLista();
    var f = S.filtros;
    var resp = S.equipe.map(function (u) { return { v: u.email, t: u.nome }; }).concat([{ v: '-', t: 'Sem responsável' }]);
    return '<div class="filters">' +
      '<label class="sr-only" for="f-etapa">Etapa</label><select class="select" id="f-etapa" data-filtro="etapa">' +
      opcoes([{ v: 'abertos', t: 'Em aberto' }].concat(S.etapas), f.etapa, 'Todas as etapas') + '</select>' +
      '<label class="sr-only" for="f-resp">Responsável</label><select class="select" id="f-resp" data-filtro="resp">' + opcoes(resp, f.resp, 'Todos os responsáveis') + '</select>' +
      '<label class="sr-only" for="f-canal">Canal</label><select class="select" id="f-canal" data-filtro="canal">' + opcoes(S.canais, f.canal, 'Todos os canais') + '</select>' +
      '<div class="grow"><button class="btn" data-act="csv">' + I.baixar + 'Exportar planilha</button></div>' +
      '</div>' +
      '<div class="card"><div class="card__head"><h2>' + lista.length + ' lead(s)</h2><span class="hint">mais recentes primeiro</span></div>' +
      (lista.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nome</th><th>Etapa</th><th>Próximo passo</th><th>Canal</th><th>Volume</th><th>Responsável</th><th class="num">Valor</th><th>Entrada</th></tr></thead><tbody>' +
        lista.map(function (l) {
          var ag = agenda(l);
          return '<tr data-lead="' + esc(l.id) + '" tabindex="0">' +
            '<td><div class="strong">' + esc(l.nome) + '</div><div class="muted">' + esc([l.empresa, l.cidade].filter(Boolean).join(' · ')) + '</div></td>' +
            '<td><span class="pill" data-etapa="' + esc(l.etapa) + '">' + esc(l.etapa) + '</span></td>' +
            '<td>' + (ag ? '<span class="pill pill--plain pill--' + ag.tipo + '">' + esc(ag.txt) + '</span>' : '<span class="muted">' + esc(l.motivo_perda || '') + '</span>') +
            (l.proxima_acao && aberto(l) ? '<div class="muted">' + esc(l.proxima_acao) + '</div>' : '') + '</td>' +
            '<td>' + esc(l.canal) + '</td><td>' + esc(l.volume) + '</td>' +
            '<td>' + esc(l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável') + '</td>' +
            '<td class="num">' + (l.valor_estimado ? reais(l.valor_estimado) : '') + '</td>' +
            '<td class="muted">' + esc(atras(l.criado_em)) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">Nenhum lead com esses filtros.</div>') +
      '</div>';
  }

  function exportarCsv() {
    var cols = [['Nome', 'nome'], ['WhatsApp', 'whatsapp'], ['E-mail', 'email'], ['Empresa', 'empresa'], ['Cidade', 'cidade'],
      ['Etapa', 'etapa'], ['Responsável', 'responsavel'], ['Canal', 'canal'], ['Momento', 'momento'], ['Volume', 'volume'],
      ['Necessidade', 'necessidade'], ['Valor estimado', 'valor_estimado'], ['Próximo passo', 'proxima_acao'], ['Data do retorno', 'proxima_data'],
      ['Motivo da perda', 'motivo_perda'], ['Criado em', 'criado_em'], ['Campanha', 'utm_campaign'], ['Origem', 'origem'], ['Observações', 'observacoes']];
    var linhas = [cols.map(function (c) { return c[0]; })].concat(filtrarLista().map(function (l) {
      return cols.map(function (c) {
        var v = l[c[1]];
        if (c[1] === 'responsavel') v = v ? nomeResp(v) : '';
        if (c[1] === 'criado_em') v = dataHora(v);
        if (c[1] === 'proxima_data') v = v ? v.split('-').reverse().join('/') : '';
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
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'leads-audace-' + hojeIso() + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /* ==================== Relatórios ==================== */

  var PERIODOS = [{ v: 'mes', t: 'Este mês' }, { v: '30', t: '30 dias' }, { v: '90', t: '90 dias' }, { v: 'tudo', t: 'Tudo' }];

  function inicioPeriodo() {
    if (S.periodo === 'tudo') return '';
    if (S.periodo === 'mes') {
      var h = hojeIso();
      return new Date(h.slice(0, 8) + '01T00:00:00-03:00').toISOString();
    }
    return new Date(Date.now() - Number(S.periodo) * 864e5).toISOString();
  }

  function contar(lista, fn) {
    var m = {};
    lista.forEach(function (l) { var k = fn(l) || 'Não informado'; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function (k) { return { k: k, n: m[k] }; }).sort(function (a, b) { return b.n - a.n; });
  }

  /* Faixas ordinais (volume) seguem a ordem natural, não a contagem */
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

  function aplicarBarras(raiz) {
    raiz.querySelectorAll('.bar__fill[data-w]').forEach(function (el) {
      el.style.width = 'calc((100% - 72px) * ' + (Number(el.getAttribute('data-w')) / 100) + ')';
    });
  }

  function viewPainel() {
    var ini = inicioPeriodo();
    var noPeriodo = function (iso) { return !ini || (iso && iso >= ini); };
    var entraram = S.leads.filter(function (l) { return noPeriodo(l.criado_em); });
    var ganhos = S.leads.filter(function (l) { return l.etapa === 'Fechado' && noPeriodo(l.fechado_em); });
    var perdidos = S.leads.filter(function (l) { return l.etapa === 'Perdido' && noPeriodo(l.fechado_em); });
    var decididos = ganhos.length + perdidos.length;
    var taxa = decididos ? Math.round(ganhos.length / decididos * 100) : 0;
    var valor = ganhos.reduce(function (s, l) { return s + (Number(l.valor_estimado) || 0); }, 0);
    var dias = ganhos.map(function (l) { return (new Date(l.fechado_em) - new Date(l.criado_em)) / 864e5; }).filter(function (d) { return d >= 0; });
    var ciclo = dias.length ? Math.round(dias.reduce(function (a, b) { return a + b; }, 0) / dias.length) : 0;
    var abertos = S.leads.filter(aberto);
    var potencial = abertos.reduce(function (s, l) { return s + (Number(l.valor_estimado) || 0); }, 0);

    var funil = S.etapas.filter(function (e) { return e !== 'Fechado' && e !== 'Perdido'; }).map(function (e) {
      return { k: e, n: abertos.filter(function (l) { return l.etapa === e; }).length };
    });
    var porResp = {};
    ganhos.forEach(function (l) {
      var k = l.responsavel ? nomeResp(l.responsavel) : 'Sem responsável';
      porResp[k] = porResp[k] || { k: k, n: 0, v: 0 };
      porResp[k].n++; porResp[k].v += Number(l.valor_estimado) || 0;
    });
    var campanhas = contar(entraram.filter(function (l) { return l.utm_campaign; }), function (l) { return l.utm_campaign; });

    return '<div class="filters"><div class="seg" role="group" aria-label="Período">' + PERIODOS.map(function (p) {
      return '<button data-periodo="' + p.v + '" aria-pressed="' + (S.periodo === p.v) + '">' + p.t + '</button>';
    }).join('') + '</div><span class="hint muted">Relatórios da equipe toda.</span></div>' +
      '<div class="kpis">' +
      kpi('Leads recebidos', entraram.length, 'no período') +
      kpi('Vendas fechadas', ganhos.length, reais(valor) + ' em valor estimado') +
      kpi('Taxa de conversão', taxa + '%', ganhos.length + ' ganhos de ' + decididos + ' decididos') +
      kpi('Tempo até fechar', !dias.length ? '-' : (ciclo < 1 ? '< 1 dia' : ciclo + (ciclo === 1 ? ' dia' : ' dias')), 'média dos fechados') +
      kpi('Em aberto', abertos.length, potencial ? reais(potencial) + ' em potencial' : 'leads no funil') +
      '</div>' +
      '<div class="dash">' +
      barras('De onde vêm os leads', 'leads recebidos por canal', contar(entraram, function (l) { return l.canal; })) +
      barras('Funil agora', 'leads em aberto por etapa', funil) +
      barras('Volume informado', 'leads recebidos por faixa', ordenar(contar(entraram, function (l) { return l.volume; }), VOLUMES.concat(['Não informado']))) +
      barras('Por que perdemos', 'motivos das perdas', contar(perdidos, function (l) { return l.motivo_perda; })) +
      barras('Vendas por responsável', 'fechados no período', Object.keys(porResp).map(function (k) { return porResp[k]; }).sort(function (a, b) { return b.v - a.v || b.n - a.n; }),
        function (i) { return i.n + (i.v ? ' · ' + reais(i.v) : ''); }) +
      (campanhas.length ? barras('Campanhas (UTM)', 'leads por campanha', campanhas) : '') +
      '</div>';
  }

  /* ==================== Equipe ==================== */

  function viewEquipe() {
    if (!isAdmin()) return '<div class="empty">Só administradores veem esta tela.</div>';
    return '<div class="dash">' +
      '<div class="card"><div class="card__head"><h2>Pessoas com acesso</h2><span class="hint">' + S.equipe.length + ' usuário(s)</span></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nome</th><th>Perfil</th><th>Situação</th><th class="num">Ações</th></tr></thead><tbody>' +
      S.equipe.map(function (u) {
        var eu = u.email === S.user.email;
        return '<tr><td><div class="strong">' + esc(u.nome) + (eu ? ' (você)' : '') + '</div><div class="muted">' + esc(u.email) + '</div></td>' +
          '<td>' + esc(u.perfil) + '</td>' +
          '<td>' + (u.ativo ? '<span class="pill pill--plain pill--ok">Ativo</span>' : '<span class="pill pill--plain">Desativado</span>') + '</td>' +
          '<td class="num"><button class="btn btn--sm" data-user-edit="' + esc(u.email) + '">Editar</button></td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="card"><div class="card__head"><h2>Adicionar pessoa</h2></div><div class="card__body">' +
      '<form data-form="usuario" class="grid-2">' +
      '<label class="field"><span>Nome</span><input class="input" name="nome" required maxlength="80"></label>' +
      '<label class="field"><span>E-mail</span><input class="input" name="email" type="email" required></label>' +
      '<label class="field"><span>Perfil</span><select class="select" name="perfil">' + opcoes(['Vendedor', 'Administrador'], 'Vendedor') + '</select></label>' +
      '<div class="field"><span>&nbsp;</span><button class="btn btn--primary" type="submit">Criar acesso</button></div>' +
      '<p class="full muted">Vendedor vê e trabalha todos os leads. Administrador também gerencia a equipe e pode excluir leads. ' +
      'O sistema gera uma senha temporária para você passar à pessoa.</p>' +
      '</form></div></div></div>';
  }

  function editarUsuario(email) {
    var u = membro(email);
    if (!u) return;
    dialogo('<h2>' + esc(u.nome) + '</h2><p>' + esc(u.email) + '</p>' +
      '<form data-form="usuario-edit" class="grid-2">' +
      '<input type="hidden" name="email" value="' + esc(u.email) + '">' +
      '<label class="field full"><span>Nome</span><input class="input" name="nome" value="' + esc(u.nome) + '" required maxlength="80"></label>' +
      '<label class="field"><span>Perfil</span><select class="select" name="perfil">' + opcoes(['Vendedor', 'Administrador'], u.perfil) + '</select></label>' +
      '<label class="field"><span>Situação</span><select class="select" name="ativo">' + opcoes([{ v: 'sim', t: 'Ativo' }, { v: 'nao', t: 'Desativado' }], u.ativo ? 'sim' : 'nao') + '</select></label>' +
      '<label class="full"><input type="checkbox" name="nova_senha"> Gerar nova senha temporária</label>' +
      '<div class="dialog__btns full"><button class="btn" type="button" data-act="fechar-dialogo">Cancelar</button><button class="btn btn--primary" type="submit">Salvar</button></div>' +
      '</form>');
  }

  function salvarUsuario(form, novo) {
    var f = form.elements;
    var dados = { nome: f.nome.value, email: f.email.value, perfil: f.perfil.value };
    if (!novo) { dados.ativo = f.ativo.value === 'sim'; dados.nova_senha = f.nova_senha.checked; }
    var btn = form.querySelector('[type="submit"]'); btn.disabled = true;
    api('salvar_usuario', { usuario: dados }).then(function (r) {
      var i = S.equipe.findIndex(function (u) { return u.email === r.usuario.email; });
      if (i >= 0) S.equipe[i] = r.usuario; else S.equipe.push(r.usuario);
      if (r.usuario.email === S.user.email) S.user = r.usuario;
      fecharDialogo();
      if (r.senha_temporaria) {
        dialogo('<h2>Acesso pronto</h2><p>Envie estes dados para <b>' + esc(r.usuario.nome) + '</b>. A senha só aparece agora.</p>' +
          '<p>Endereço: <b>' + esc(location.origin) + '</b><br>E-mail: <b>' + esc(r.usuario.email) + '</b></p>' +
          '<div class="secret">' + esc(r.senha_temporaria) + '</div>' +
          '<p>Peça para trocar a senha no primeiro acesso (menu "Trocar senha").</p>' +
          '<div class="dialog__btns"><button class="btn btn--primary" data-act="fechar-dialogo">Entendi</button></div>');
      } else toast('Usuário salvo.');
      if (S.view === 'equipe') desenharView(); else desenharShell();
    }).catch(falha).then(function () { btn.disabled = false; });
  }

  /* ==================== Gaveta do lead ==================== */

  function abrirLead(id, novo) {
    var l = novo ? { id: '', nome: '', etapa: 'Novo', canal: 'WhatsApp', responsavel: S.user.email } : acharLead(id);
    if (!l) return;
    S.drawer = { id: l.id, sujo: false, historico: null };
    var el = document.createElement('div');
    el.className = 'overlay';
    el.setAttribute('data-overlay', '');
    el.innerHTML = '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-title">' + gavetaHtml(l) + '</aside>';
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    var foco = el.querySelector(novo ? 'input[name="nome"]' : '.drawer__close');
    if (foco) foco.focus();
    if (!novo) carregarHistorico(l.id);
  }

  function gavetaHtml(l) {
    var novo = !l.id;
    var resp = [{ v: '', t: 'Sem responsável' }].concat(S.equipe.filter(function (u) { return u.ativo || u.email === l.responsavel; })
      .map(function (u) { return { v: u.email, t: u.nome } }));
    var zap = waLink(l, waTexto(l));
    var origem = [l.origem, l.utm_source && ('utm_source: ' + l.utm_source), l.utm_campaign && ('campanha: ' + l.utm_campaign)].filter(Boolean);
    return '<div class="drawer__head"><div><h2 class="drawer__title" id="dr-title">' + (novo ? 'Novo lead' : esc(l.nome)) + '</h2>' +
      (novo ? '' : '<div class="drawer__sub">' + esc([l.empresa, l.cidade].filter(Boolean).join(' · ')) + (l.criado_em ? ' · entrou ' + esc(atras(l.criado_em)) : '') + '</div>') +
      '</div><button class="icon-btn drawer__close" data-act="fechar" aria-label="Fechar">' + I.x + '</button></div>' +
      '<div class="drawer__body">' +
      (novo ? '' :
        '<div class="drawer__actions">' +
        (zap ? '<a class="btn btn--zap" href="' + esc(zap) + '" target="_blank" rel="noopener" data-zap="' + esc(l.id) + '">' + I.zap + 'WhatsApp</a>' : '') +
        (digits(l.whatsapp) ? '<a class="btn" href="tel:+55' + esc(digits(l.whatsapp)) + '">' + I.fone + 'Ligar</a>' : '') +
        (l.email ? '<a class="btn" href="mailto:' + esc(l.email) + '">' + I.mail + 'E-mail</a>' : '') +
        '</div>' +
        '<div><h3 class="section-title">Etapa</h3><div class="stages">' + S.etapas.map(function (e) {
          return '<button class="stage-btn" data-etapa="' + esc(e) + '" data-mover="' + esc(e) + '" aria-pressed="' + (l.etapa === e) + '">' + esc(e) + '</button>';
        }).join('') + '</div>' + (l.etapa === 'Perdido' && l.motivo_perda ? '<p class="muted">Motivo: ' + esc(l.motivo_perda) + '</p>' : '') + '</div>') +

      '<form class="box grid-2" data-form="lead" autocomplete="off">' +
      '<h3 class="section-title full">Próximo passo</h3>' +
      '<label class="field full"><span>O que fazer</span><input class="input" name="proxima_acao" maxlength="200" value="' + esc(l.proxima_acao) + '" placeholder="Ex.: enviar orçamento do banho de ouro 1 mícron"></label>' +
      '<label class="field"><span>Quando</span><input class="input" name="proxima_data" type="date" value="' + esc(l.proxima_data) + '"></label>' +
      '<div class="field"><span>Atalhos</span><div class="drawer__actions">' +
      '<button class="btn btn--sm" type="button" data-quando="1">Amanhã</button><button class="btn btn--sm" type="button" data-quando="3">3 dias</button><button class="btn btn--sm" type="button" data-quando="7">1 semana</button></div></div>' +

      '<h3 class="section-title full">Contato</h3>' +
      '<label class="field full"><span>Nome *</span><input class="input" name="nome" required maxlength="120" value="' + esc(l.nome) + '"></label>' +
      '<label class="field"><span>WhatsApp</span><input class="input" name="whatsapp" type="tel" inputmode="tel" value="' + esc(l.whatsapp) + '" placeholder="(00) 00000-0000"></label>' +
      '<label class="field"><span>E-mail</span><input class="input" name="email" type="email" value="' + esc(l.email) + '"></label>' +
      '<label class="field"><span>Marca / Empresa</span><input class="input" name="empresa" maxlength="120" value="' + esc(l.empresa) + '"></label>' +
      '<label class="field"><span>Cidade / UF</span><input class="input" name="cidade" maxlength="80" value="' + esc(l.cidade) + '"></label>' +

      '<h3 class="section-title full">Negócio</h3>' +
      '<label class="field"><span>Canal</span><select class="select" name="canal">' + opcoes(S.canais, l.canal) + '</select></label>' +
      '<label class="field"><span>Responsável</span><select class="select" name="responsavel">' + opcoes(resp, l.responsavel || '') + '</select></label>' +
      '<label class="field"><span>Momento</span><select class="select" name="momento">' + opcoes(MOMENTOS.indexOf(l.momento) < 0 && l.momento ? MOMENTOS.concat([l.momento]) : MOMENTOS, l.momento, 'Não informado') + '</select></label>' +
      '<label class="field"><span>Volume</span><select class="select" name="volume">' + opcoes(VOLUMES.indexOf(l.volume) < 0 && l.volume ? VOLUMES.concat([l.volume]) : VOLUMES, l.volume, 'Não informado') + '</select></label>' +
      '<label class="field"><span>Valor estimado (R$)</span><input class="input" name="valor_estimado" inputmode="decimal" value="' + esc(l.valor_estimado ? String(l.valor_estimado).replace('.', ',') : '') + '" placeholder="0"></label>' +
      '<label class="field"><span>Necessidade</span><input class="input" name="necessidade" maxlength="200" value="' + esc(l.necessidade) + '"></label>' +
      '<label class="field full"><span>Observações</span><textarea class="textarea" name="observacoes" maxlength="4000">' + esc(l.observacoes) + '</textarea></label>' +
      (origem.length ? '<p class="full muted">Origem: ' + esc(origem.join(' | ')) + '</p>' : '') +
      '</form>' +

      (novo ? '' :
        '<div class="box"><h3 class="section-title">Registrar contato</h3>' +
        '<form class="note-form" data-form="nota"><textarea class="textarea" name="texto" maxlength="2000" required placeholder="O que foi conversado? Ex.: enviou fotos das peças, quer teste com 1 kg"></textarea>' +
        '<div class="note-form__row"><label class="sr-only" for="nota-tipo">Tipo</label><select class="select" id="nota-tipo" name="tipo">' + opcoes(S.tipos, 'WhatsApp') + '</select>' +
        '<button class="btn btn--primary" type="submit">Registrar</button></div></form></div>' +
        '<div><h3 class="section-title">Histórico</h3><ul class="timeline" data-timeline><li class="muted">Carregando…</li></ul></div>') +
      '</div>' +
      '<div class="drawer__foot">' +
      (!novo && isAdmin() ? '<button class="btn btn--danger btn--ghost" data-act="excluir">Excluir</button>' : '') +
      '<button class="btn btn--primary" data-act="salvar-lead">' + (novo ? 'Cadastrar lead' : 'Salvar alterações') + '</button></div>';
  }

  function redesenharGaveta() {
    if (!S.drawer) return;
    var d = document.querySelector('.drawer');
    var l = acharLead(S.drawer.id);
    if (!d || !l) return;
    var scroll = d.querySelector('.drawer__body').scrollTop;
    d.innerHTML = gavetaHtml(l);
    d.querySelector('.drawer__body').scrollTop = scroll;
    S.drawer.sujo = false;
    if (S.drawer.historico) desenharHistorico(); else carregarHistorico(l.id);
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

  function fecharDrawer(forcar) {
    if (!S.drawer) return;
    if (!forcar && S.drawer.sujo && !confirm('Você tem alterações não salvas neste lead. Fechar mesmo assim?')) return;
    var o = document.querySelector('[data-overlay]');
    if (o) o.remove();
    document.body.style.overflow = '';
    S.drawer = null;
  }

  function salvarLead() {
    var form = document.querySelector('[data-form="lead"]');
    if (!form) return;
    if (!form.elements.nome.value.trim()) { form.elements.nome.focus(); toast('Informe o nome do lead.', true); return; }
    var dados = {};
    ['nome', 'whatsapp', 'email', 'empresa', 'cidade', 'canal', 'responsavel', 'momento', 'volume', 'valor_estimado', 'necessidade', 'observacoes', 'proxima_acao', 'proxima_data']
      .forEach(function (k) { dados[k] = form.elements[k].value; });
    var novo = !S.drawer.id;
    if (!novo) dados.id = S.drawer.id;
    else dados.etapa = 'Novo';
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
    if (etapa === 'Perdido' && motivo === undefined) {
      return pedirMotivo().then(function (m) { if (m) return mover(id, etapa, m); });
    }
    var antes = l.etapa;
    l.etapa = etapa;                                // otimista: tela responde na hora
    desenharView();
    return api('mover_lead', { id: id, etapa: etapa, motivo: motivo || '' }).then(function (r) {
      trocarLead(r.lead);
      toast(r.lead.nome + ' → ' + etapa);
      desenharView();
      if (S.drawer && S.drawer.id === id) { S.drawer.historico = null; redesenharGaveta(); }
      if (etapa === 'Fechado') toast('Venda fechada! Lembre de preencher o valor.');
    }).catch(function (err) {
      l.etapa = antes; desenharView(); falha(err);
    });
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

  /* Primeiro WhatsApp para um lead novo já o move para "Em contato" */
  function aoAbrirZap(id) {
    var l = acharLead(id);
    if (l && l.etapa === 'Novo') {
      setTimeout(function () { mover(id, 'Em contato'); }, 400);
    }
  }

  /* ==================== Diálogos ==================== */

  function dialogo(html) {
    fecharDialogo();
    var el = document.createElement('div');
    el.className = 'dialog-wrap';
    el.setAttribute('data-dialog', '');
    el.innerHTML = '<div class="dialog" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(el);
    var f = el.querySelector('input:not([type=hidden]), select, button.btn--primary');
    if (f) f.focus();
  }
  function fecharDialogo() {
    var d = document.querySelector('[data-dialog]');
    if (d) d.remove();
    if (pedirMotivo.resolve) { var r = pedirMotivo.resolve; pedirMotivo.resolve = null; r(null); }
  }

  function trocarSenha() {
    dialogo('<h2>Trocar senha</h2><form data-form="senha" class="note-form">' +
      '<label class="field"><span>Senha atual</span><input class="input" name="atual" type="password" required autocomplete="current-password"></label>' +
      '<label class="field"><span>Nova senha (mín. 8 caracteres)</span><input class="input" name="nova" type="password" required minlength="8" autocomplete="new-password"></label>' +
      '<div class="dialog__btns"><button class="btn" type="button" data-act="fechar-dialogo">Cancelar</button><button class="btn btn--primary" type="submit">Salvar</button></div></form>');
  }

  /* ==================== Eventos ==================== */

  document.addEventListener('click', function (e) {
    var t = e.target;
    var zap = t.closest('[data-zap]');
    if (zap) { e.stopPropagation(); aoAbrirZap(zap.getAttribute('data-zap')); return; }

    var nav = t.closest('[data-nav]');
    if (nav) { fecharDrawer(); if (!S.drawer) irPara(nav.getAttribute('data-nav')); return; }

    var esc_ = t.closest('[data-escopo]');
    if (esc_) { S.escopo = esc_.getAttribute('data-escopo'); ls('escopo', S.escopo); desenharView(); return; }

    var per = t.closest('[data-periodo]');
    if (per) { S.periodo = per.getAttribute('data-periodo'); ls('periodo', S.periodo); desenharView(); return; }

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

    var ue = t.closest('[data-user-edit]');
    if (ue) { editarUsuario(ue.getAttribute('data-user-edit')); return; }

    var act = t.closest('[data-act]');
    if (act) {
      switch (act.getAttribute('data-act')) {
        case 'novo': abrirLead(null, true); return;
        case 'fechar': fecharDrawer(); return;
        case 'salvar-lead': salvarLead(); return;
        case 'excluir':
          if (!confirm('Excluir este lead e todo o histórico? Não dá para desfazer.')) return;
          var id = S.drawer.id;
          api('excluir_lead', { id: id }).then(function () {
            S.leads = S.leads.filter(function (l) { return l.id !== id; });
            fecharDrawer(true); desenharView(); toast('Lead excluído.');
          }).catch(falha);
          return;
        case 'csv': exportarCsv(); return;
        case 'sair': sair(); return;
        case 'senha': trocarSenha(); return;
        case 'fechar-dialogo': fecharDialogo(); return;
        case 'recarregar': iniciar(); return;
      }
    }

    if (t.closest('[data-overlay]') && !t.closest('.drawer')) { fecharDrawer(); return; }
    if (t.closest('[data-dialog]') && !t.closest('.dialog')) { fecharDialogo(); return; }

    var lead = t.closest('[data-lead]');
    if (lead && !t.closest('a, button, select, input')) abrirLead(lead.getAttribute('data-lead'));
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.querySelector('[data-dialog]')) fecharDialogo();
      else fecharDrawer();
      return;
    }
    if (e.key === 'Enter' && e.target.matches('[data-lead]')) abrirLead(e.target.getAttribute('data-lead'));
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'busca') {
      S.busca = e.target.value;
      if (S.view === 'painel' || S.view === 'equipe') { S.view = 'leads'; history.replaceState(null, '', '#leads'); }
      clearTimeout(document.busca_t);
      document.busca_t = setTimeout(desenharView, 120);
      return;
    }
    if (S.drawer && e.target.closest('[data-form="lead"]')) S.drawer.sujo = true;
    if (e.target.name === 'whatsapp' && e.target.closest('[data-form="lead"]')) {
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
    var f = e.target.getAttribute && e.target.getAttribute('data-filtro');
    if (f) { S.filtros[f] = e.target.value; desenharView(); return; }
    if (S.drawer && e.target.closest('[data-form="lead"]')) S.drawer.sujo = true;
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
    }
  });

  /* Arrastar e soltar no funil (computador) */
  var arrastando = null;
  document.addEventListener('dragstart', function (e) {
    var c = e.target.closest && e.target.closest('.lead-card');
    if (!c) return;
    arrastando = c.getAttribute('data-lead');
    c.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', arrastando); } catch (err) { /* IE */ }
  });
  document.addEventListener('dragend', function (e) {
    var c = e.target.closest && e.target.closest('.lead-card');
    if (c) c.classList.remove('is-dragging');
    document.querySelectorAll('.col.is-over').forEach(function (x) { x.classList.remove('is-over'); });
    arrastando = null;
  });
  document.addEventListener('dragover', function (e) {
    var col = e.target.closest && e.target.closest('[data-col]');
    if (!col || !arrastando) return;
    e.preventDefault();
    // Rola o funil sozinho quando o cartão chega perto da borda (colunas fora da tela)
    var board = col.closest('.board');
    if (board) {
      var r = board.getBoundingClientRect();
      if (e.clientX > r.right - 70) board.scrollLeft += 18;
      else if (e.clientX < r.left + 70) board.scrollLeft -= 18;
    }
    document.querySelectorAll('.col.is-over').forEach(function (x) { if (x !== col) x.classList.remove('is-over'); });
    col.classList.add('is-over');
  });
  document.addEventListener('drop', function (e) {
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
      S.leads = r.leads; S.sync = Date.now();
      var novos = r.leads.length - antes;
      if (novos > 0) toast(novos === 1 ? '1 lead novo chegou.' : novos + ' leads novos chegaram.');
      if (!document.querySelector('.drawer') && !document.querySelector('[data-dialog]') && document.activeElement.id !== 'busca') desenharView();
      else atualizarNav();
    }).catch(function () { /* silencioso: tenta de novo no próximo ciclo */ }).then(function () { S.carregando = false; });
  }
  setInterval(sincronizar, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.sync && Date.now() - S.sync > 30000) sincronizar(); });
  window.addEventListener('beforeunload', function (e) { if (S.drawer && S.drawer.sujo) { e.preventDefault(); e.returnValue = ''; } });

  iniciar();
})();
