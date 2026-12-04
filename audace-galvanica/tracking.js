/* Audace Galvânica | rastreamento (Google Ads + GA4 via Google Tag Manager)
   Só observa cliques e rolagem: não muda layout, textos nem animações.
   Nenhum dado pessoal (nome, WhatsApp, e-mail) vai para os eventos. */
(function () {
  'use strict';
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') { window.gtag = function () { window.dataLayer.push(arguments); }; }
  var gtag = window.gtag;

  /* ---------- 5. Origem do lead: gclid e UTM guardados na sessão ---------- */
  var CHAVES = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  function guardarOrigem() {
    try {
      var q = new URLSearchParams(location.search), achou = {};
      CHAVES.forEach(function (k) { if (q.get(k)) achou[k] = q.get(k).slice(0, 200); });
      if (Object.keys(achou).length) {
        achou.landing = location.pathname;
        sessionStorage.setItem('audace_origem', JSON.stringify(achou));
      }
    } catch (e) { /* navegador sem sessionStorage: segue sem guardar */ }
  }
  guardarOrigem();
  /* Usada pelo formulário (script.js) para incluir a origem no e-mail, no CRM e no WhatsApp */
  window.audaceOrigem = function () {
    var o = {};
    try { o = JSON.parse(sessionStorage.getItem('audace_origem') || '{}') || {}; } catch (e) { o = {}; }
    var q = new URLSearchParams(location.search);
    CHAVES.forEach(function (k) { if (q.get(k)) o[k] = q.get(k).slice(0, 200); });
    return o;
  };

  /* Seção mais próxima do elemento clicado (ex.: hero, formulario, onde-estamos) */
  function localDe(el) {
    if (el.closest('.wa-float')) return 'botao-flutuante';
    var s = el.closest('section[id]');
    if (s) return s.id;
    if (el.closest('footer')) return 'rodape';
    if (el.closest('header')) return 'topo';
    var outro = el.closest('[id]');
    return outro ? outro.id : 'pagina';
  }
  function texto(el) { return (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 100); }

  /* ---------- 3 e 4. Cliques (um ouvinte só, para nunca duplicar) ---------- */
  var RE_ZAP = /^(https?:\/\/(wa\.me|api\.whatsapp\.com|(www\.)?whatsapp\.com\/send)|whatsapp:)/i;
  var RE_MAPS = /^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
  var RE_INSTA = /^https?:\/\/(www\.)?instagram\.com\//i;
  var RE_CTA = /quero minha consultoria|solicitar consultoria/i;

  document.addEventListener('click', function (e) {
    if (e.button && e.button !== 0) return;
    var el = e.target && e.target.closest ? e.target.closest('a[href], button') : null;
    if (!el) return;
    var href = el.tagName === 'A' ? el.getAttribute('href') || '' : '';
    var local = localDe(el);

    if (href && RE_ZAP.test(href)) {
      var mesmaAba = !el.target || el.target === '_self';
      var saiu = false;
      var seguir = function () { if (!saiu) { saiu = true; location.href = el.href; } };
      if (mesmaAba && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        // Link na mesma aba: segura a troca de página até o evento sair (no máximo 1 s)
        e.preventDefault();
        setTimeout(seguir, 1000);
      }
      gtag('event', 'conversion', {
        send_to: 'AW-18613933293/cErWCK3bsMUdEO2p6KtF', value: 1.0, currency: 'BRL', transport_type: 'beacon',
        event_callback: mesmaAba ? seguir : undefined
      });
      gtag('event', 'contact', { method: 'whatsapp', link_location: local, transport_type: 'beacon' });
      return;
    }
    if (href && RE_MAPS.test(href)) {
      gtag('event', 'click_maps', { link_location: local, link_text: texto(el), transport_type: 'beacon' });
      return;
    }
    if (href && RE_INSTA.test(href)) {
      gtag('event', 'click_instagram', { link_location: local, transport_type: 'beacon' });
      return;
    }
    var envio = el.matches('.lead-form [type="submit"]');
    if (envio || RE_CTA.test(texto(el))) {
      gtag('event', 'select_content', { content_type: 'cta', content_id: envio ? 'SOLICITAR CONSULTORIA' : texto(el), link_location: local });
    }
  }, true);

  /* ---------- 4. FAQ: pergunta aberta pela pessoa (a primeira já vem aberta e não conta) ---------- */
  document.addEventListener('click', function (e) {
    var s = e.target && e.target.closest ? e.target.closest('#perguntas-frequentes details > summary') : null;
    if (!s || s.parentNode.open) return;          // só quando vai abrir, não quando fecha
    gtag('event', 'faq_open', { question: texto(s) });
  }, true);

  /* ---------- 4. Formulário visto (50% na tela, uma vez) ---------- */
  function observarFormulario() {
    var f = document.getElementById('formulario');
    if (!f || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (itens) {
      if (itens.some(function (i) { return i.isIntersecting; })) {
        gtag('event', 'view_form', { form_name: 'consultoria' });
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(f);
  }

  /* ---------- 4. Rolagem de 75% (uma vez por sessão) ---------- */
  function observarRolagem() {
    var feito = false;
    try { feito = sessionStorage.getItem('audace_scroll75') === '1'; } catch (e) { /* segue */ }
    if (feito) return;
    var agendado = false;
    var checar = function () {
      agendado = false;
      var doc = document.documentElement;
      var total = doc.scrollHeight - window.innerHeight;
      if (total <= 0 || (window.scrollY || doc.scrollTop) / total < 0.75) return;
      window.removeEventListener('scroll', aoRolar);
      try { sessionStorage.setItem('audace_scroll75', '1'); } catch (e) { /* segue */ }
      gtag('event', 'scroll_75', { percent_scrolled: 75 });
    };
    var aoRolar = function () { if (!agendado) { agendado = true; requestAnimationFrame(checar); } };
    window.addEventListener('scroll', aoRolar, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { observarFormulario(); observarRolagem(); });
  else { observarFormulario(); observarRolagem(); }
})();
