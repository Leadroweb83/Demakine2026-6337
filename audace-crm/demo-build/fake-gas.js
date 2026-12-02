/* Simulação dos serviços do Google Apps Script (planilha, e-mail, Drive, gatilhos).
   Usada nos testes (Node) e na demonstração pública (navegador). Não vai para produção. */
(function (root) {
  'use strict';

  function criarAmbiente(opts) {
    opts = opts || {};
    var toSigned = function (a) { return a.map(function (x) { return x > 127 ? x - 256 : x; }); };
    var toUnsigned = function (a) { return a.map(function (x) { return x < 0 ? x + 256 : x; }); };
    var enc = function (s) { return toSigned(Array.from(new TextEncoder().encode(String(s)))); };
    var dec = function (b) { return new TextDecoder().decode(new Uint8Array(toUnsigned(b))); };
    var b64enc = opts.b64enc || function (bytes) { var s = ''; toUnsigned(bytes).forEach(function (c) { s += String.fromCharCode(c); }); return btoa(s); };
    var b64dec = opts.b64dec || function (str) { var bin = atob(str); var a = []; for (var i = 0; i < bin.length; i++) a.push(bin.charCodeAt(i)); return toSigned(a); };
    var hash = opts.hash || function (bytes) {          // hash simples (não criptográfico) para a demo
      var s = toUnsigned(bytes).join(','), out = [], h = 2166136261;
      for (var r = 0; r < 32; r++) {
        for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + r; h = Math.imul(h, 16777619) >>> 0; }
        out.push(h & 255);
      }
      return toSigned(out);
    };
    var hmac = opts.hmac || function (msgBytes, keyBytes) { return hash(keyBytes.concat([124]).concat(msgBytes)); };
    var uuid = opts.uuid || function () { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); };

    function blob(bytes, tipo, nome) {
      var b = {
        _bytes: bytes, _tipo: tipo || 'application/octet-stream', _nome: nome || '',
        getBytes: function () { return b._bytes.slice(); },
        getDataAsString: function () { return dec(b._bytes); },
        getContentType: function () { return b._tipo; },
        getName: function () { return b._nome; },
        setName: function (n) { b._nome = n; return b; },
        getAs: function (t) { return blob(b._bytes, t, b._nome); }
      };
      return b;
    }

    function makeSheet() {
      var s = { data: [] };
      var width = function () { return s.data.reduce(function (m, r) { return Math.max(m, r.length); }, 0); };
      var ensure = function (r, c) { while (s.data.length < r) s.data.push([]); s.data.forEach(function (row) { while (row.length < c) row.push(''); }); };
      var range = function (r, c, nr, nc) {
        return {
          getValues: function () { ensure(r + nr - 1, c + nc - 1); return s.data.slice(r - 1, r - 1 + nr).map(function (row) { return row.slice(c - 1, c - 1 + nc); }); },
          setValues: function (v) { ensure(r + nr - 1, c + nc - 1); v.forEach(function (row, i) { row.forEach(function (x, j) { s.data[r - 1 + i][c - 1 + j] = x; }); }); return this; },
          setFontWeight: function () { return this; }, setNumberFormat: function () { return this; }
        };
      };
      s.getDataRange = function () { var w = width(); return s.data.length && w ? range(1, 1, s.data.length, w) : { getValues: function () { return [['']]; } }; };
      s.getLastColumn = width;
      s.getLastRow = function () { return s.data.length; };
      s.getMaxRows = function () { return 1000; };
      s.getRange = function (r, c, nr, nc) { return range(r, c, nr || 1, nc || 1); };
      s.appendRow = function (row) { var w = Math.max(width(), row.length), n = row.slice(); while (n.length < w) n.push(''); s.data.push(n); };
      s.deleteRow = function (r) { s.data.splice(r - 1, 1); };
      s.setFrozenRows = function () {};
      return s;
    }

    var sheets = {}, props = {}, cache = {}, mails = [], files = {}, triggers = [], fetches = [], logs = [];
    var ss = {
      getSheetByName: function (n) { return sheets[n] || null; },
      insertSheet: function (n) { return (sheets[n] = makeSheet()); },
      getUrl: function () { return opts.planilha || ''; }
    };
    function folder(id) {
      return {
        getId: function () { return id; },
        createFile: function (b) { var fid = 'F' + uuid().slice(0, 8); files[fid] = { blob: b, trashed: false }; return { getId: function () { return fid; } }; }
      };
    }
    function trigger(fn) {
      var api = {};
      ['timeBased', 'atHour', 'everyDays', 'everyHours', 'onMonthDay', 'inTimezone'].forEach(function (k) { api[k] = function () { return api; }; });
      api.create = function () { var t = { getHandlerFunction: function () { return fn; } }; triggers.push(t); return t; };
      return api;
    }

    var env = {
      SpreadsheetApp: { getActive: function () { return ss; } },
      Utilities: {
        getUuid: uuid,
        DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' },
        computeDigest: function (alg, v) { return hash(Array.isArray(v) ? v : enc(v)); },
        computeHmacSha256Signature: function (v, k) { return hmac(Array.isArray(v) ? v : enc(v), Array.isArray(k) ? k : enc(k)); },
        base64Encode: function (b) { return b64enc(Array.isArray(b) ? b : enc(b)); },
        base64Decode: function (s) { return b64dec(s); },
        base64EncodeWebSafe: function (v) { return b64enc(Array.isArray(v) ? v : enc(v)).replace(/\+/g, '-').replace(/\//g, '_'); },
        base64DecodeWebSafe: function (s) { return b64dec(s.replace(/-/g, '+').replace(/_/g, '/')); },
        newBlob: function (v, tipo, nome) { return blob(Array.isArray(v) ? v : enc(v), tipo, nome); },
        formatDate: function (d, tz, fmt) {
          var p = {};
          new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
            .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
          if (fmt === 'H') return String(Number(p.hour));
          if (fmt === 'dd/MM/yyyy HH:mm') return p.day + '/' + p.month + '/' + p.year + ' ' + p.hour + ':' + p.minute;
          return p.year + '-' + p.month + '-' + p.day;
        }
      },
      CacheService: { getScriptCache: function () { return { get: function (k) { return cache[k] || null; }, put: function (k, v) { cache[k] = v; }, remove: function (k) { delete cache[k]; } }; } },
      LockService: { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
      PropertiesService: { getScriptProperties: function () { return { getProperty: function (k) { return props[k] || null; }, setProperty: function (k, v) { props[k] = String(v); } }; } },
      ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: function (c) { return { content: c, setMimeType: function () { return this; } }; } },
      Session: {
        getScriptTimeZone: function () { return 'America/Sao_Paulo'; },
        getEffectiveUser: function () { return { getEmail: function () { return opts.dono || ''; } }; }
      },
      MailApp: {
        sendEmail: function (o) { mails.push(o); },
        getRemainingDailyQuota: function () { return 100 - mails.length; }
      },
      DriveApp: {
        createFolder: function () { return folder('PASTA1'); },
        getFolderById: function (id) { return folder(id); },
        getFileById: function (id) {
          var f = files[id];
          if (!f) throw new Error('Arquivo não encontrado');
          return { getBlob: function () { return f.blob; }, setTrashed: function (v) { f.trashed = v; } };
        }
      },
      ScriptApp: {
        getProjectTriggers: function () { return triggers.slice(); },
        deleteTrigger: function (t) { triggers.splice(triggers.indexOf(t), 1); },
        newTrigger: trigger
      },
      UrlFetchApp: {
        fetch: function (url, o) { fetches.push({ url: url, opcoes: o }); return { getResponseCode: function () { return 200; }, getContentText: function () { return '{}'; } }; }
      },
      console: { log: function (m) { logs.push(String(m)); }, error: function (m) { logs.push('ERRO ' + m); } }
    };

    var nomes = Object.keys(env);
    var gas = new Function(nomes.join(','), opts.codigo + '\n;return {' +
      'doPost: doPost, doGet: doGet, setup: setup, criarAdmin: criarAdmin, resumoDiario: resumoDiario, verificarEsquecidos: verificarEsquecidos,' +
      'relatorioMensal: relatorioMensal, instalarAutomacoes: instalarAutomacoes };')
      .apply(null, nomes.map(function (k) { return env[k]; }));

    gas.chamar = function (body) { return JSON.parse(gas.doPost({ postData: { contents: JSON.stringify(body) } }).content); };
    gas.sheets = sheets; gas.props = props; gas.mails = mails; gas.files = files; gas.triggers = triggers; gas.fetches = fetches; gas.logs = logs; gas.cache = cache;
    return gas;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { criarAmbiente: criarAmbiente };
  else root.criarAmbiente = criarAmbiente;
})(this);
