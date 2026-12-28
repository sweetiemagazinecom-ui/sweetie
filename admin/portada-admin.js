/* =========================================================
   Panel de Sweetie: vista previa de la portada,
   corrector en español, buscador de links (Ctrl+K)
   y botón de video
   ========================================================= */

/* ---------- 1) Vista previa de "Armar la portada" ---------- */
(function () {
  try {
    if (!window.CMS || !window.h || !window.createClass) return;
    var h = window.h, createClass = window.createClass, CMS = window.CMS;

    function slug(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
    var DAY = 86400000;
    var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    function fdate(iso) { var p = String(iso || '').split('-'); if (p.length < 3) return ''; return (+p[2]) + ' de ' + MESES[(+p[1]) - 1] + ' de ' + p[0]; }
    function sdate(iso) { var p = String(iso || '').split('-'); if (p.length < 3) return ''; return (+p[2]) + ' ' + MESES[(+p[1]) - 1].slice(0, 3) + '.'; }
    function arr(l) { return Array.isArray(l) ? l : (l ? [l] : []); }
    function vis(a) { return !a.draft && a._at <= Date.now(); }
    function recent(a) { return Date.now() - a._at <= 30 * DAY; }
    function isPP(a) { return slug(a.category) === 'ponele-play'; }
    function prep(list) {
      return (list || []).map(function (a) {
        var t = /^\d{1,2}:\d{2}$/.test(String(a.time || '').trim()) ? String(a.time).trim() : '00:00';
        if (t.length === 4) t = '0' + t;
        a.date = String(a.date || '').slice(0, 10);
        a._at = Date.parse(a.date + 'T' + t + ':00-03:00') || 0;
        a.id = a.id || slug(a.title);
        return a;
      });
    }

    function compose(P, notes) {
      var all = notes.filter(vis).sort(function (a, b) { return b._at - a._at; });
      var news = all.filter(function (a) { return !isPP(a); });
      if (!news.length) news = all;
      if (!news.length) return null;
      var missing = [], auto = {}, used = [];
      function by(ref) { var k = slug(ref); if (!k) return null; return all.filter(function (a) { return slug(a.title) === k || slug(a.id) === k; })[0] || null; }
      function pick(l) {
        var o = [];
        arr(l).forEach(function (r) {
          var a = by(r);
          if (a) { if (o.indexOf(a) < 0) o.push(a); } else if (r) missing.push(String(r));
        });
        return o;
      }
      function take(l, max) { var o = []; l.forEach(function (a) { if (o.length < max && used.indexOf(a) < 0) { o.push(a); used.push(a); } }); return o; }
      var lp = pick(P.lead)[0];
      var lead = lp || news.filter(function (a) { return a.featured; })[0] || news[0];
      if (!lp) auto[lead.id] = true;
      used.push(lead);
      var below = take(pick(P.secondary), 3);
      var side = take(pick(P.side), 3);
      var cardSel = take(pick(P.card).concat(pick(P.card2)), 2);
      var more = [];
      var custom = (Array.isArray(P.blocks) ? P.blocks : []).map(function (b) {
        b = b || {};
        var max = b.style === 'fila' ? 4 : (b.style === 'lista' ? 6 : 3);
        return { b: b, items: take(pick(b.notes), max) };
      }).filter(function (x) { return x.items.length; });
      if (P.autoFill !== false) {
        var pool = news.filter(function (a) { return recent(a) && used.indexOf(a) < 0; });
        var fillTo = function (a, max, needImg) {
          pool.forEach(function (n) {
            if (a.length < max && used.indexOf(n) < 0 && (!needImg || n.image)) { a.push(n); used.push(n); auto[n.id] = true; }
          });
        };
        fillTo(side, 3, false); fillTo(cardSel, 2, true); fillTo(below, 3, true);
      }
      return { lead: lead, below: below, side: side, card: cardSel[0] || null, card2: cardSel[1] || null, more: more, custom: custom, auto: auto, missing: missing, autoSections: P.autoSections !== false };
    }

    function imgUrl(a) { return window.location.origin + '/' + String(a.image).replace(/^\//, ''); }
    function ph(a) { return a.image ? h('div', { className: 'ph' }, h('img', { src: imgUrl(a), alt: '' })) : h('div', { className: 'ph empty' }, h('span', null, 'Sweetie')); }
    function vol(a) { return h('span', { className: 'vol' }, a.kicker || a.category || 'Nota'); }
    function tg(C, a) { return C.auto[a.id] ? h('span', { className: 'au' }, 'auto') : null; }
    function card(C, a, cls) {
      return h('div', { className: 'card ' + (cls || ''), key: a.id }, ph(a), vol(a),
        h('h3', { className: 'h' }, a.title, tg(C, a)),
        cls === 'big' && a.dek ? h('p', { className: 'dek' }, a.dek) : null);
    }
    function li(C, a) {
      return h('div', { className: 'item', key: a.id }, ph(a),
        h('div', null, h('span', { className: 'vol' }, fdate(a.date)), h('h2', { className: 'h' }, a.title, tg(C, a)),
          a.dek ? h('p', { className: 'dek' }, a.dek) : null));
    }
    function block(C, x, j) {
      var b = x.b, t = String(b.title || '').trim(), st = b.style || 'grande', it = x.items, inner;
      if (st === 'fila') inner = h('div', { className: 'row' }, it.map(function (a) { return card(C, a); }));
      else if (st === 'lista') inner = h('div', { className: 'list' + (it.length > 1 ? ' multi' : '') }, it.map(function (a) { return li(C, a); }));
      else if (it.length === 1) inner = h('div', { className: 'list' }, li(C, it[0]));
      else inner = h('div', { className: 'secgrid' }, it.map(function (a, i) { return card(C, a, i === 0 ? 'big' : ''); }));
      return h('section', { className: 'sec', key: 'b' + j }, t ? h('h2', { className: 'blockhead' }, t) : null, inner);
    }

    var Preview = createClass({
      getInitialState: function () { return { notes: window.__SW_NOTES || null }; },
      componentDidMount: function () {
        var self = this;
        if (window.__SW_NOTES) return;
        fetch('/data/notas.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
          window.__SW_NOTES = prep(d.articles);
          self.setState({ notes: window.__SW_NOTES });
        }).catch(function () { self.setState({ notes: [] }); });
      },
      render: function () {
        var notes = this.state.notes;
        if (!notes) return h('div', { className: 'pvbar' }, 'Cargando las notas…');
        var P = this.props.entry.get('data').toJS();
        var C = compose(P, notes);
        if (!C) return h('div', { className: 'pvbar' }, 'Todavía no hay notas publicadas para mostrar.');
        var w = window.innerWidth;
        var pane = w < 900 ? w : (w - 250) / 2;
        var scale = Math.max(0.3, Math.min(0.8, (pane - 24) / 1200));
        var lead = C.lead;
        var cardEl = function (c) { return h('div', { className: 'scard' }, ph(c), vol(c), h('h3', { className: 'h' }, c.title, tg(C, c))); };
        var front = h('div', { className: 'front' },
          h('div', { className: 'lead' }, ph(lead), vol(lead),
            h('h2', { className: 'h' }, lead.title, tg(C, lead)),
            lead.dek ? h('p', { className: 'dek' }, lead.dek) : null,
            h('div', { className: 'meta' }, 'Por ' + (lead.author || 'Julieta Ochoa') + ' · ' + fdate(lead.date))),
          C.below.length ? h('div', { className: 'leadmore' }, C.below.map(function (a) { return card(C, a); })) : null,
          h('aside', { className: 'side' },
            h('h2', { className: 'blockhead' }, 'Lo último'),
            C.side.length ? h('ul', { className: 'latest' }, C.side.map(function (a) {
              return h('li', { key: a.id }, h('time', null, sdate(a.date)), vol(a), h('h3', { className: 'h' }, a.title, tg(C, a)));
            })) : h('p', { className: 'meta' }, 'Sin notas en Lo último.'),
            C.card ? cardEl(C.card) : null),
          C.card2 ? h('div', { className: 'side2' }, cardEl(C.card2)) : null);
        return h('div', { className: 'pvroot' },
          h('div', { className: 'pvbar' }, 'Vista previa de la portada. "auto" = lo completó el sitio solo.'),
          C.missing.length ? h('div', { className: 'pvwarn' }, 'No se encontró o no está publicada: ' + C.missing.join(', ')) : null,
          h('div', { className: 'pvc', style: { zoom: scale } },
            front,
            C.more.length ? h('div', { className: 'row' }, C.more.map(function (a) { return card(C, a); })) : null,
            C.custom.map(function (x, j) { return block(C, x, j); }),
            C.autoSections ? h('div', { className: 'autosec' }, 'Debajo: bloques automáticos por sección (Actualidad, Música…)') : null));
      }
    });

    var CSS = ''
      + ':root{--paper:#fff;--paper-2:#F2F8F9;--ink:#13343B;--ink-2:#3F5D64;--muted:#6B858A;--band:#84BCC8;--link:#2F6E7A;--accent:#C2506E;--rule:#D5E3E6;--rule-strong:#13343B;--head:Newsreader,Georgia,"Times New Roman",serif;--ui:Jost,system-ui,sans-serif}'
      + '*{box-sizing:border-box}body{margin:0;background:#fff;color:var(--ink);font-family:var(--ui);font-size:16px;line-height:1.5}'
      + 'img{display:block;max-width:100%}'
      + '.pvroot{padding:8px}.pvbar{font:600 13px Jost,system-ui,sans-serif;color:#2F6E7A;background:#F2F8F9;padding:8px 10px;margin-bottom:8px}'
      + '.pvwarn{font:500 13px Jost,system-ui,sans-serif;background:#FCEBEB;color:#791F1F;padding:8px 10px;margin-bottom:8px}'
      + '.pvc{width:1200px}.autosec{margin-top:36px;padding:28px;border:1px dashed #B3B3B3;color:var(--muted);text-align:center;font-size:18px}'
      + '.vol{display:block;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--link)}'
      + '.h{font-family:var(--head);font-weight:500;line-height:1.12;letter-spacing:-.005em;margin:6px 0 0}'
      + '.dek{font-family:var(--head);color:var(--ink-2);margin:8px 0 0;line-height:1.45}.meta{margin-top:8px;font-size:13px;color:var(--muted)}'
      + '.au{font:400 11px Jost,sans-serif;background:#EFEFEF;color:#5E5E5E;border-radius:4px;padding:0 5px;margin-left:6px;letter-spacing:0;vertical-align:middle}'
      + '.ph{position:relative;overflow:hidden;background:var(--paper-2)}.ph img{width:100%;height:100%;object-fit:cover}'
      + '.ph.empty{display:grid;place-items:center;min-height:120px}.ph.empty span{font-size:30px;color:var(--band)}'
      + '.front{display:grid;grid-template-columns:minmax(0,8fr) minmax(0,4fr);grid-template-areas:"lead side" "more side2";gap:0 32px}.lead{grid-area:lead;min-width:0}'
      + '.lead .ph{aspect-ratio:16/9}.lead .h{font-size:48px;margin-top:12px}.lead .dek{font-size:21px}.lead .vol{margin-top:16px}'
      + '.leadmore{grid-area:more;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:28px;padding-top:20px;border-top:1px solid var(--rule)}.leadmore .card .h{font-size:18px}'
      + '.side{grid-area:side;min-width:0;border-left:1px solid var(--rule);padding-left:32px;display:flex;flex-direction:column}.side2{grid-area:side2;min-width:0;border-left:1px solid var(--rule);padding-left:32px;padding-top:49px}.side2 .scard{margin-top:0}'
      + '.blockhead{display:flex;align-items:center;gap:12px;margin:0 0 14px;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}.blockhead:after{content:"";flex:1;height:1px;background:var(--rule-strong)}'
      + '.latest{margin:0;padding:0;list-style:none}.latest li{padding:16px 0;border-bottom:1px solid var(--rule)}.latest li:first-child{padding-top:4px}'
      + '.latest time{display:block;font-size:12px;color:var(--muted);margin-bottom:2px}.latest .h{font-size:19px;margin-top:4px}'
      + '.scard{display:block;margin-top:22px}.scard .ph{aspect-ratio:3/2}.scard .vol{margin-top:12px}.scard .h{font-size:19px}'
      + '.row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px 24px;margin-top:36px;padding-top:24px;border-top:1px solid var(--rule)}.sec .row{margin-top:0;padding-top:0;border-top:0}'
      + '.card .ph{aspect-ratio:3/2}.card .vol{margin-top:12px}.card .h{font-size:20px}.sec{margin-top:44px}'
      + '.secgrid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr);gap:24px}.secgrid .big .ph{aspect-ratio:16/10}.secgrid .big .h{font-size:28px}.secgrid .card .h{font-size:19px}'
      + '.list .item{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:20px;padding:20px 0;border-bottom:1px solid var(--rule)}.list .item .ph{aspect-ratio:3/2}.list .item .h{font-size:26px}'
      + '.sec .list .item{border-bottom:0;padding-top:0}.sec .list.multi .item{border-bottom:1px solid var(--rule);padding-top:20px}.sec .list.multi .item:first-child{padding-top:0}';
    CMS.registerPreviewStyle('https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500&display=swap');
    CMS.registerPreviewStyle(CSS, { raw: true });
    CMS.registerPreviewTemplate('portada', Preview);
  } catch (e) {
    if (window.console) console.error('Vista previa de la portada:', e);
  }
})();

/* ---------- 2) Corrector ortográfico en español ---------- */
(function () {
  try {
    document.documentElement.setAttribute('lang', 'es');
    function mark(el) { el.setAttribute('spellcheck', 'true'); el.setAttribute('lang', 'es'); }
    function scan(root) {
      if (!root.querySelectorAll) return;
      var q = root.querySelectorAll('[contenteditable="true"],textarea,input');
      for (var i = 0; i < q.length; i++) if (q[i].getAttribute('spellcheck') !== 'true') mark(q[i]);
    }
    scan(document);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.matches && n.matches('[contenteditable="true"],textarea,input')) mark(n);
          scan(n);
        });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {
    if (window.console) console.error('Corrector:', e);
  }
})();

/* ---------- 3) Ctrl+K: sugerencias del diccionario de links (y agregar uno nuevo) ---------- */
(function () {
  try {
    var LINKS = null, ADDED = [];
    var selText = '';
    function loadLinks() {
      if (LINKS) return Promise.resolve(LINKS);
      return fetch('/data/notas.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
        LINKS = (d.links || []).filter(function (l) { return l && l.name && l.url; });
        return LINKS;
      }).catch(function () { LINKS = []; return LINKS; });
    }
    function all() { return (LINKS || []).concat(ADDED); }
    function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
    function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
    function inEditor(n) { var el = n && (n.nodeType === 1 ? n : n.parentElement); return !!(el && el.closest && el.closest('[data-lexical-editor="true"]')); }
    function curSel() {
      var s = window.getSelection();
      return (s && s.rangeCount && !s.isCollapsed && inEditor(s.anchorNode)) ? s.toString().trim() : '';
    }

    function toast(msg, link) {
      var t = document.createElement('div');
      t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100000;background:#222;color:#fff;padding:10px 16px;border-radius:8px;font:14px system-ui,sans-serif;max-width:90vw';
      t.textContent = msg + ' ';
      if (link) { var a = document.createElement('a'); a.href = link.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = link.text; a.style.cssText = 'color:#9fd7e3;text-decoration:underline'; t.appendChild(a); }
      t.setAttribute('popover', 'manual');
      t.style.margin = '0'; t.style.inset = 'auto auto 24px 50%'; t.style.border = '0';
      document.body.appendChild(t);
      try { t.showPopover(); } catch (e) {}
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 7000);
    }

    /* guarda el link nuevo en data/links usando tu sesión de GitHub; si no se puede, abre el formulario ya completado */
    function formUrl(name, url) { return window.location.origin + window.location.pathname + '#/collections/links/new?name=' + encodeURIComponent(name) + '&url=' + encodeURIComponent(url); }
    function saveEntry(name, url) {
      var user = null;
      try { user = JSON.parse(localStorage.getItem('sveltia-cms.user') || 'null'); } catch (e) {}
      if (!user || !user.token) { window.open(formUrl(name, url), '_blank'); toast('Te abrí el formulario del diccionario ya completado: tocá Guardar.'); return; }
      var repo = 'sweetiemagazinecom-ui/sweetie', branch = 'main';
      fetch('/admin/config.yml', { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (c) {
        var m = c.match(/repo:\s*(\S+)/); if (m) repo = m[1];
        m = c.match(/branch:\s*(\S+)/); if (m) branch = m[1];
      }).catch(function () {}).then(function () {
        var api = 'https://api.github.com/repos/' + repo + '/contents/data/links/' + slug(name) + '.json';
        var H = { Authorization: 'Bearer ' + user.token, Accept: 'application/vnd.github+json' };
        return fetch(api + '?ref=' + encodeURIComponent(branch), { headers: H }).then(function (ex) {
          if (ex.status === 200) { toast('«' + name + '» ya estaba en el diccionario (no lo cambié).'); return; }
          var body = { message: 'Create Link “' + name + '”', content: btoa(unescape(encodeURIComponent(JSON.stringify({ name: name, url: url }, null, 2) + '\n'))), branch: branch };
          return fetch(api, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify(body) }).then(function (r) {
            if (r.status === 201 || r.status === 200) { ADDED.push({ name: name, url: url }); toast('Guardado en el diccionario: «' + name + '».'); }
            else throw new Error('HTTP ' + r.status);
          });
        });
      }).catch(function () {
        toast('No pude guardarlo solo en el diccionario.', { text: 'Abrir el formulario ya completado', href: formUrl(name, url) });
      });
    }

    function rank(text) {
      var k = norm(text), out = [];
      all().forEach(function (l) {
        var n = norm(l.name), sc = -1;
        if (!k) sc = 9;
        else if (n === k) sc = 0;
        else if (n.indexOf(k) === 0) sc = 1;
        else if (n.indexOf(k) >= 0) sc = 2;
        else if (n.length >= 3 && k.indexOf(n) >= 0) sc = 3;
        else if (norm(l.url).indexOf(k) >= 0) sc = 5;
        else { var ws = k.split(/\s+/).filter(function (w) { return w.length >= 4; }); if (ws.some(function (w) { return n.indexOf(w) >= 0; })) sc = 4; }
        if (sc >= 0) out.push({ l: l, sc: sc });
      });
      out.sort(function (a, b) { return a.sc - b.sc || a.l.name.length - b.l.name.length; });
      return out.slice(0, 6).map(function (x) { return x.l; });
    }
    function looksUrl(q) { return /^(https?:\/\/|www\.|mailto:)/i.test(q) || (!/\s/.test(q) && /\.[a-z]{2,}(\/|$)/i.test(q)); }

    var cur = null; /* panel de sugerencias abierto */
    function attach(pop) {
      var input = pop.querySelector('input[aria-label="URL"]');
      if (!input) return;
      var box = document.createElement('div');
      box.setAttribute('popover', 'manual');
      box.style.cssText = 'margin:0;inset:auto;position:fixed;padding:6px;border:1px solid rgba(128,128,128,.4);border-radius:10px;background:Canvas;color:CanvasText;box-shadow:0 8px 24px rgba(0,0,0,.25);font:14px system-ui,sans-serif;overflow:auto;max-height:50vh';
      document.body.appendChild(box);
      var st = { pop: pop, input: input, box: box, matches: [], hi: -1, skip: false, saveRow: false, chk: null };
      cur = st;

      function place() {
        var r = pop.getBoundingClientRect();
        box.style.top = (r.bottom + 6) + 'px'; box.style.left = r.left + 'px'; box.style.width = Math.max(r.width, 300) + 'px';
      }
      function choose(l) {
        st.skip = true;
        input.value = l.url;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        setTimeout(function () {
          var ok = pop.querySelector('button[aria-label="Insert"]');
          if (ok && !ok.disabled && ok.getAttribute('aria-disabled') !== 'true') ok.click();
          else input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
        }, 60);
      }
      function render() {
        var q = input.value.trim();
        var text = (q && !looksUrl(q)) ? q : selText;
        st.matches = rank(text);
        if (st.hi >= st.matches.length) st.hi = -1;
        var exact = !!selText && all().some(function (l) { return norm(l.name) === norm(selText); });
        st.saveRow = !!selText && !exact;
        box.textContent = '';
        var head = document.createElement('div');
        head.style.cssText = 'font-size:12px;opacity:.7;padding:2px 6px 6px';
        head.textContent = st.matches.length ? 'Del diccionario de links' : ('No encontré «' + (text || 'nada') + '» en el diccionario de links.');
        box.appendChild(head);
        st.matches.forEach(function (l, i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.style.cssText = 'display:block;width:100%;text-align:left;padding:7px 8px;border:0;border-radius:6px;cursor:pointer;font:inherit;color:inherit;background:' + (i === st.hi ? 'rgba(47,110,122,.18)' : 'transparent');
          var n = document.createElement('div'); n.style.fontWeight = '600'; n.textContent = l.name;
          var u = document.createElement('div'); u.style.cssText = 'font-size:12px;opacity:.7;word-break:break-all'; u.textContent = l.url;
          b.appendChild(n); b.appendChild(u);
          b.addEventListener('mousedown', function (e) { e.preventDefault(); });
          b.addEventListener('click', function () { choose(l); });
          b.addEventListener('mouseenter', function () { st.hi = i; });
          box.appendChild(b);
        });
        if (st.saveRow) {
          var row = document.createElement('label');
          row.style.cssText = 'display:flex;gap:8px;align-items:flex-start;margin-top:6px;padding:8px;border-top:1px solid rgba(128,128,128,.35);cursor:pointer';
          var c = document.createElement('input'); c.type = 'checkbox'; c.checked = st.chk === null ? true : st.chk;
          c.addEventListener('change', function () { st.chk = c.checked; });
          var s = document.createElement('span');
          s.textContent = 'Guardar «' + selText + '» en el diccionario con el link que pegues arriba';
          row.appendChild(c); row.appendChild(s); box.appendChild(row);
          st.chkEl = c;
        } else { st.chkEl = null; }
        place();
      }
      function onApply() {
        if (st.skip) return;
        var u = input.value.trim();
        if (!u || !st.saveRow || !st.chkEl || !st.chkEl.checked || !looksUrl(u)) return;
        if (!/^(https?:|mailto:)/i.test(u)) u = 'https://' + u;
        saveEntry(selText, u);
      }
      input.addEventListener('input', function () { st.hi = -1; render(); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' && st.matches.length) { e.preventDefault(); st.hi = Math.min(st.hi + 1, st.matches.length - 1); render(); }
        else if (e.key === 'ArrowUp' && st.matches.length) { e.preventDefault(); st.hi = Math.max(st.hi - 1, 0); render(); }
        else if (e.key === 'Enter') {
          if (st.hi >= 0 && st.matches[st.hi]) { e.preventDefault(); e.stopPropagation(); choose(st.matches[st.hi]); }
          else if (!input.value.trim() && st.matches.length && selText) { e.preventDefault(); e.stopPropagation(); choose(st.matches[0]); }
          else onApply();
        }
      }, true);
      pop.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button[aria-label="Insert"]');
        if (b) onApply();
      }, true);
      loadLinks().then(render);
      render();
      try { box.showPopover(); } catch (e) {}
      st.place = place; st.render = render;
    }
    function detach() {
      if (!cur) return;
      try { cur.box.hidePopover(); } catch (e) {}
      if (cur.box.parentNode) cur.box.parentNode.removeChild(cur.box);
      cur = null;
    }
    function isOpen(el) {
      try { if (el.matches(':popover-open')) return true; } catch (e) {}
      var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    }
    function tick() {
      var pops = document.querySelectorAll('.floating-link-editor'), open = null;
      for (var i = 0; i < pops.length; i++) if (isOpen(pops[i])) { open = pops[i]; break; }
      if (open && (!cur || cur.pop !== open)) { detach(); attach(open); }
      else if (!open && cur) detach();
      else if (cur && cur.place) cur.place();
    }
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') selText = curSel();
    }, true);
    document.addEventListener('mousedown', function (e) {
      if (e.target.closest && e.target.closest('button[aria-label="Link"]')) selText = curSel();
    }, true);
    setInterval(tick, 150);
    loadLinks();
  } catch (e) {
    if (window.console) console.error('Buscador de links:', e);
  }
})();

/* ---------- 4) Botón "Video" en el editor de notas (archivos de video subidos) ---------- */
(function () {
  try {
    if (!window.CMS || !window.CMS.registerEditorComponent) return;
    window.CMS.registerEditorComponent({
      id: 'video',
      label: 'Video',
      fields: [
        { name: 'src', label: 'Archivo de video (MP4)', widget: 'file', hint: 'Máximo 25 MB por archivo. Mejor en MP4 (H.264), 720p. Para videos más largos, usá un link de YouTube o Vimeo.' },
        { name: 'caption', label: 'Epígrafe (opcional)', widget: 'string', required: false }
      ],
      pattern: /^\{\{video (\S+)(?: \| ([^}]*))?\}\}$/,
      fromBlock: function (m) { return { src: m[1], caption: (m[2] || '').trim() }; },
      toBlock: function (o) {
        var c = String(o.caption || '').replace(/[{}\r\n]+/g, ' ').trim();
        return '{{video ' + (o.src || '') + (c ? ' | ' + c : '') + '}}';
      },
      toPreview: function (o) {
        var c = String(o.caption || '').replace(/</g, '&lt;');
        return '<video controls preload="metadata" style="max-width:100%" src="' + (o.src || '') + '"></video>' + (c ? '<p>' + c + '</p>' : '');
      }
    });
  } catch (e) {
    if (window.console) console.error('Botón de video:', e);
  }
})();

/* ---------- 5) Vista previa de "Datos de la revista" (se ve como queda en la revista) ---------- */
(function () {
  try {
    if (!window.CMS || !window.h || !window.createClass) return;
    var h = window.h, createClass = window.createClass, CMS = window.CMS;
    function s(v) { return v == null ? '' : String(v); }
    function ok(v) { v = s(v).trim(); return /^#[0-9a-f]{3,8}$/i.test(v) ? v : ''; }
    function src(v) { v = s(v).trim(); if (!v) return ''; if (/^(https?:|data:|blob:)/.test(v)) return v; return window.location.origin + '/' + v.replace(/^\//, ''); }
    function clean(a) { return (Array.isArray(a) ? a : []).filter(function (i) { return i && (i.titulo || i.respuesta || i.detalle); }); }
    function box(it, sm, k) {
      var im = src(it.imagen), t = it.titulo || it.nombre || '', r = it.respuesta || it.rol || '';
      return h('div', { className: 'dbox' + (sm ? ' sm' : '') + (im ? '' : ' noimg'), key: k },
        im ? h('span', { className: 'dimg' }, h('img', { src: im, alt: '' })) : null,
        h('span', { className: 'dtxt' }, h('b', { className: 'dt' }, t), r ? h('span', { className: 'dr' }, r) : null, it.detalle ? h('span', { className: 'dd' }, it.detalle) : null));
    }
    function group(g, sm, k) {
      return h('section', { className: 'dgrp', key: k },
        g.titulo ? h('h2', { className: 'dgh', style: g.color ? { color: g.color } : null }, g.titulo) : null,
        h('div', { className: 'dgrid' + (!sm && (g.columnas === '2' || g.columnas === '3') ? ' c' + g.columnas : '') },
          g.items.map(function (i, n) { return box(i, sm, 'i' + n); })));
    }
    var DatosPreview = createClass({
      render: function () {
        var D = this.props.entry.get('data').toJS();
        var G = { izq: [], der: [], fin: [] };
        (Array.isArray(D.grupos) ? D.grupos : []).forEach(function (g) {
          if (!g) return; var it = clean(g.items); if (!it.length) return;
          var u = s(g.ubicacion || 'izquierda'), k = u === 'derecha' ? 'der' : (u === 'final' ? 'fin' : 'izq');
          G[k].push({ titulo: g.titulo || '', columnas: s(g.columnas || '1'), color: ok(g.color), items: it });
        });
        var bd = (Array.isArray(D.cumple) ? D.cumple : []).filter(function (p) { return p && p.nombre; });
        var side = bd.length || G.der.length;
        var bar = h('div', { className: 'pvbar' }, 'Vista previa de Datos. Acá se ven todos los casilleros; en la revista cada uno sale solo el día que programaste.');
        if (!G.izq.length && !side && !G.fin.length) return h('div', { className: 'pvroot' }, bar, h('div', { className: 'pvbar' }, 'Todavía no hay casilleros para mostrar.'));
        var tc = ok(D.colorTitulos) || '#8F5F9C', rc = ok(D.colorRespuestas) || '#205C8A';
        var w = window.innerWidth, pane = w < 900 ? w : (w - 250) / 2;
        var scale = Math.max(0.3, Math.min(0.8, (pane - 24) / 1200));
        var kids = [];
        if (G.izq.length) kids.push(h('div', { className: 'dleft', key: 'l' }, G.izq.map(function (g, n) { return group(g, false, 'l' + n); })));
        if (side) kids.push(h('aside', { className: 'dbd', key: 'r' },
          bd.length ? h('h2', { className: 'dbh' }, D.cumpleTitulo || 'Feliz cumpleaños') : null,
          bd.length && D.cumpleBajada ? h('p', { className: 'dbs' }, D.cumpleBajada) : null,
          bd.length ? h('ul', null, bd.map(function (p, n) { return h('li', { key: 'p' + n }, box(p, true, 'b' + n)); })) : null,
          G.der.map(function (g, n) { return group(g, true, 'r' + n); })));
        if (G.fin.length) kids.push(h('div', { className: 'dfull', key: 'f' }, G.fin.map(function (g, n) { return group(g, false, 'f' + n); })));
        var vars = {}; vars['--dtc'] = tc; vars['--drc'] = rc;
        return h('div', { className: 'pvroot' }, bar,
          h('div', { className: 'pvc', style: { zoom: scale } },
            h('div', { className: 'datos' + (!G.izq.length ? ' noleft' : (side ? '' : ' solo')), style: vars }, kids)));
      }
    });
    CMS.registerPreviewStyle('.datos{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:0 48px;align-items:start}.dleft{min-width:0}.datos.solo,.datos.noleft{grid-template-columns:1fr}.dbd .dgrp{margin-top:34px}.dbd .dgh{font-size:24px;margin-bottom:14px}.dfull{grid-column:1/-1;margin-top:48px;padding-top:32px;border-top:1px solid var(--rule)}.dfull .dgrp+.dgrp{margin-top:36px}.dgrp+.dgrp{margin-top:44px}.dgh{margin:0 0 18px;font-family:var(--head);font-weight:600;font-size:clamp(26px,3vw,36px);line-height:1.05;letter-spacing:.04em;text-transform:uppercase;color:var(--dtc,var(--link))}.dgrid{display:grid;grid-template-columns:minmax(0,1fr);gap:22px 32px}.dgrid.c2{grid-template-columns:repeat(2,minmax(0,1fr))}.dgrid.c3{grid-template-columns:repeat(3,minmax(0,1fr))}.dbox{display:flex;align-items:center;gap:18px;min-width:0}.dimg{flex:none;width:96px;height:96px;border-radius:20px;overflow:hidden;background:var(--paper-2)}.dimg img{width:100%;height:100%;object-fit:cover}.dtxt{display:block;min-width:0}.dt{display:block;font-family:var(--head);font-weight:600;font-size:clamp(18px,2vw,22px);line-height:1.05;letter-spacing:.04em;text-transform:uppercase;text-wrap:balance}.dr{display:block;margin-top:6px;overflow-wrap:anywhere;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--drc,var(--accent))}.dd{display:block;margin-top:4px;white-space:pre-line;font-size:14px;line-height:1.4;color:var(--ink-2)}a.dbox:hover .dt{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}.dbd{border-left:1px solid var(--rule);padding-left:32px}.dbh{margin:0;font-family:var(--head);font-weight:600;font-size:26px;line-height:1.05;letter-spacing:.04em;text-transform:uppercase}.dbs{margin:6px 0 0;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--drc,var(--accent))}.dbd ul{list-style:none;margin:22px 0 0;padding:0;display:grid;gap:18px}.dbox.sm{gap:14px}.dbox.sm .dimg{width:64px;height:64px;border-radius:16px}.dbox.sm .dt{font-size:17px;letter-spacing:.03em}.dbox.sm .dr{font-size:12px;margin-top:4px}.dt+.dr{margin-top:6px}.dbox .dr:first-child{margin-top:0}', { raw: true });
    CMS.registerPreviewTemplate('datos', DatosPreview);
  } catch (e) {
    if (window.console) console.error('Vista previa de Datos:', e);
  }
})();

/* ---------- 6) Aviso si un video pesa demasiado (la revista no acepta archivos de más de 25 MB) ---------- */
(function () {
  try {
    var MAX = 25 * 1024 * 1024;
    function isVideo(f) { return /\.(mp4|mov|m4v|webm|avi|mkv)$/i.test(f.name) || /^video\//.test(f.type || ''); }
    function tooBig(files) { return [].filter.call(files || [], function (f) { return isVideo(f) && f.size > MAX; }); }
    function warn(big) {
      var mb = Math.round(big[0].size / 1048576);
      alert('Ese video pesa ' + mb + ' MB y el máximo es 25 MB (si pasa, la revista no se publica).\n\n' +
        'Podés achicarlo (por ejemplo con HandBrake o un compresor online, en MP4 de 720p) o subirlo a YouTube o Vimeo y pegar el link en la nota.');
    }
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || t.type !== 'file') return;
      var big = tooBig(t.files);
      if (!big.length) return;
      e.stopImmediatePropagation();
      try { t.value = ''; } catch (x) {}
      warn(big);
    }, true);
    document.addEventListener('drop', function (e) {
      var big = tooBig(e.dataTransfer && e.dataTransfer.files);
      if (!big.length) return;
      e.preventDefault(); e.stopImmediatePropagation();
      warn(big);
    }, true);
  } catch (e) {
    if (window.console) console.error('Aviso de videos pesados:', e);
  }
})();

/* ---------- 7) Cuando falla un guardado: explica qué pasó y qué archivos se estaban subiendo ---------- */
(function () {
  try {
    var LAST = null;
    var origFetch = window.fetch ? window.fetch.bind(window) : null;
    if (!origFetch) return;
    function mb(n) { var m = n / 1048576; return (m >= 10 ? Math.round(m) : Math.round(m * 10) / 10).toString().replace('.', ',') + ' MB'; }
    function parseCommit(init) {
      try {
        var b = init && init.body; if (typeof b !== 'string' || b.indexOf('fileChanges') < 0) return null;
        var j = JSON.parse(b), fc = j && j.variables && j.variables.input && j.variables.input.fileChanges; if (!fc) return null;
        var files = (fc.additions || []).map(function (a) {
          var c = String(a.contents || ''), pad = (c.match(/=+$/) || [''])[0].length;
          return { path: String(a.path || ''), bytes: Math.max(0, Math.floor(c.length * 3 / 4) - pad) };
        });
        return { files: files, error: null };
      } catch (e) { return null; }
    }
    window.fetch = function (url, init) {
      var u = typeof url === 'string' ? url : ((url && url.url) || '');
      var info = /graphql/i.test(u) ? parseCommit(init) : null;
      var p = origFetch.apply(null, arguments);
      if (!info) return p;
      return p.then(function (r) {
        if (r.ok) {
          return r.clone().json().then(function (j) {
            if (j && j.errors && j.errors.length) { info.error = { kind: 'graphql', msg: j.errors.map(function (e) { return e.message; }).join(' | ') }; LAST = info; }
            else LAST = null;
            return r;
          }).catch(function () { LAST = null; return r; });
        }
        return r.clone().text().then(function (t) { info.error = { kind: 'http', status: r.status, msg: String(t).slice(0, 300) }; LAST = info; return r; })
          .catch(function () { info.error = { kind: 'http', status: r.status, msg: '' }; LAST = info; return r; });
      }, function (e) { info.error = { kind: 'network', msg: String((e && e.message) || e) }; LAST = info; throw e; });
    };

    function cause(err) {
      if (!err) return 'No pude ver el motivo exacto.';
      if (err.kind === 'network') return 'No se pudo enviar el guardado a GitHub porque se cortó la conexión. Pasa con internet inestable o cuando los archivos nuevos pesan mucho.';
      if (err.kind === 'graphql') return 'GitHub respondió con un error al guardar.';
      var s = err.status;
      if (s === 401) return 'GitHub no reconoce tu sesión (se venció). Cerrá sesión en el panel y volvé a entrar.';
      if (s === 403) return 'GitHub rechazó el guardado (falta de permiso o límite de uso). Esperá unos minutos y probá de nuevo.';
      if (s === 404) return 'GitHub no encontró el repositorio, o tu cuenta no tiene permiso para guardar en él.';
      if (s === 413) return 'Lo que se quiso guardar es demasiado grande para GitHub.';
      if (s === 502 || s === 503 || s === 504) return 'GitHub tardó demasiado o está con problemas. Probá de nuevo; si son muchos archivos, guardá de a pocos.';
      return 'GitHub respondió con el error ' + s + '.';
    }
    function flag(f) {
      var ext = (f.path.split('.').pop() || '').toLowerCase(), m = f.bytes / 1048576;
      if (/^(mp4|mov|m4v|webm|avi|mkv)$/.test(ext)) { if (m > 25) return ' ⚠ pasa el máximo de 25 MB'; if (m > 10) return ' ⚠ muy pesado'; return ''; }
      if (m > 8) return ' ⚠ muy pesada';
      if (m > 4) return ' ⚠ pesada';
      return '';
    }
    function buildCore() {
      var box = document.createElement('div');
      box.setAttribute('data-sw-detail', '1');
      box.style.cssText = 'margin:12px 0 0;padding:12px 14px;background:rgba(194,80,110,.10);border-left:3px solid #C2506E;border-radius:6px;font:14px/1.5 system-ui,sans-serif;max-height:42vh;overflow:auto;text-align:left';
      function line(txt, bold, small) { var d = document.createElement('div'); d.textContent = txt; if (bold) d.style.fontWeight = '700'; if (small) { d.style.fontSize = '12px'; d.style.opacity = '.75'; d.style.wordBreak = 'break-word'; } d.style.marginTop = '6px'; box.appendChild(d); return d; }
      var head = line('Qué pasó', true); head.style.marginTop = '0';
      if (!LAST) {
        line('No pude ver qué archivos se estaban guardando. Revisá tu conexión y probá guardar de nuevo; si la nota tiene muchas imágenes, guardá primero con pocas y agregá el resto después.');
        return box;
      }
      line(cause(LAST.error));
      var files = LAST.files.filter(function (f) { return !/\.(json|md|ya?ml)$/i.test(f.path); }).sort(function (a, b) { return b.bytes - a.bytes; });
      if (!files.length) line('En este guardado no se estaba subiendo ninguna imagen ni archivo nuevo, así que el problema no es una imagen.');
      else {
        var total = files.reduce(function (s, f) { return s + f.bytes; }, 0);
        line('Se estaban guardando ' + files.length + (files.length === 1 ? ' archivo nuevo' : ' archivos nuevos') + ' (' + mb(total) + ' en total), de más pesado a más liviano:', true);
        files.slice(0, 10).forEach(function (f) {
          var d = document.createElement('div'); d.style.cssText = 'margin-top:3px;padding-left:10px;word-break:break-word';
          d.textContent = '• ' + f.path.replace(/^\/+/, '') + ' — ' + mb(f.bytes) + flag(f); box.appendChild(d);
        });
        if (files.length > 10) line('… y ' + (files.length - 10) + ' más.', false, true);
        var heavy = files.filter(function (f) { return flag(f); }).length;
        if (heavy) line('Los marcados con ⚠ son los más probables. Achicalos antes de subirlos, o guardá la nota con pocos archivos por vez.');
        else if (total > 20 * 1048576) line('El total es grande. Guardá la nota con pocas imágenes por vez y agregá el resto después.');
      }
      if (LAST.error && LAST.error.msg) line('Detalle técnico: ' + LAST.error.msg, false, true);
      return box;
    }

    /* ----- prueba de conexión con GitHub: averigua qué tamaño de envío logra pasar desde tu computadora ----- */
    function randB64(n) {
      var bytes = new Uint8Array(n);
      for (var i = 0; i < n; i += 65536) crypto.getRandomValues(bytes.subarray(i, Math.min(n, i + 65536)));
      var s = '', CH = 0x8000;
      for (var j = 0; j < n; j += CH) s += String.fromCharCode.apply(null, bytes.subarray(j, Math.min(n, j + CH)));
      return btoa(s);
    }
    function timed(url, init) {
      var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 25000);
      init.signal = ctl.signal;
      return origFetch(url, init).then(function (r) { clearTimeout(t); return { ok: true, status: r.status }; },
        function (e) { clearTimeout(t); return { ok: false, err: String((e && e.name === 'AbortError') ? 'tardó demasiado' : (e && e.message) || e) }; });
    }
    function runConnTest(out, btn) {
      var user = null;
      try { user = JSON.parse(localStorage.getItem('sveltia-cms.user') || 'null'); } catch (e) {}
      function line(t, bold) { var d = document.createElement('div'); d.textContent = t; d.style.marginTop = '4px'; if (bold) d.style.fontWeight = '700'; out.appendChild(d); }
      out.textContent = '';
      if (!user || !user.token) { line('No encuentro tu sesión de GitHub. Cerrá sesión en el panel, volvé a entrar y probá de nuevo.'); return; }
      btn.disabled = true; btn.textContent = 'Probando…';
      var H = { Authorization: 'Bearer ' + user.token, Accept: 'application/vnd.github+json' };
      var repo = 'sweetiemagazinecom-ui/sweetie', res = { gql: [], rest: [] };
      var sizes = [20, 100, 300, 600, 1200, 3000];
      function mbl(kb) { return kb >= 1000 ? (kb / 1000) + ' MB' : kb + ' KB'; }
      fetch('/admin/config.yml', { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (c) { var m = c.match(/repo:\s*(\S+)/); if (m) repo = m[1]; }).catch(function () {})
      .then(function () { return timed('https://api.github.com/user', { headers: H }); })
      .then(function (r) {
        line('Conexión básica con GitHub: ' + (r.ok ? '✓ funciona (' + r.status + ')' : '✗ falla (' + r.err + ')'), true);
        res.basic = r;
        var chain = Promise.resolve();
        [['gql', 'Envíos al guardado normal del panel'], ['rest', 'Envíos por la vía alternativa']].forEach(function (g) {
          chain = chain.then(function () { line(g[1] + ':', true); var fails = 0; var p = Promise.resolve();
            sizes.forEach(function (kb) {
              p = p.then(function () {
                if (fails >= 2) { res[g[0]].push({ kb: kb, ok: null }); return; }
                var bytes = kb * 1024, req;
                if (g[0] === 'gql') req = timed('https://api.github.com/graphql', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify({ query: 'query($pad:String){viewer{login}}', variables: { pad: randB64(bytes).slice(0, Math.round(bytes * 1.33)) } }) });
                else req = timed('https://api.github.com/repos/' + repo + '/git/blobs', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify({ content: randB64(bytes), encoding: 'base64' }) });
                return req.then(function (r) {
                  res[g[0]].push({ kb: kb, ok: r.ok });
                  if (!r.ok) fails++; else fails = 0;
                  line('   ' + mbl(kb) + ': ' + (r.ok ? '✓ pasó' : '✗ se cortó (' + r.err + ')'));
                });
              });
            });
            return p;
          });
        });
        return chain;
      }).then(function () {
        function maxOk(a) { var m = 0; a.forEach(function (x) { if (x.ok) m = Math.max(m, x.kb); }); return m; }
        var g = maxOk(res.gql), r = maxOk(res.rest), allOk = res.gql.concat(res.rest).every(function (x) { return x.ok !== false; });
        line('Conclusión', true);
        if (!res.basic.ok) line('Algo bloquea la conexión de este navegador con GitHub: probá en otro navegador o en una ventana de incógnito (sin extensiones), apagá la VPN o la protección web del antivirus, o probá con los datos del celular.');
        else if (allOk) line('Tu conexión pasa todos los tamaños. El problema no parece ser la red; mandame una captura de esta pantalla.');
        else if (g === 0 && r === 0) line('Los envíos con datos se cortan siempre desde tu computadora, aunque sean chicos. Suele ser una extensión del navegador, la VPN o el antivirus. Probá en incógnito, en otro navegador o con los datos del celular.');
        else line('Los envíos grandes se cortan en tu conexión: pasa hasta ' + mbl(Math.max(g, r)) + ' pero no más. Suele ser la VPN, el antivirus o el router. Probá en otro navegador, sin VPN o con los datos del celular. Mientras tanto, subí imágenes de menos de ' + mbl(Math.max(g, r)) + '.');
        btn.disabled = false; btn.textContent = 'Volver a probar la conexión';
      });
    }
    function build() {
      var box = buildCore();
      var wrap = document.createElement('div'); wrap.style.marginTop = '12px';
      var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'Probar mi conexión con GitHub';
      btn.style.cssText = 'padding:7px 14px;border:1px solid #C2506E;border-radius:6px;background:transparent;color:inherit;font:600 13px system-ui,sans-serif;cursor:pointer';
      var out = document.createElement('div'); out.style.cssText = 'margin-top:8px;font-size:13px;line-height:1.45';
      btn.addEventListener('click', function () { runConnTest(out, btn); });
      wrap.appendChild(btn); wrap.appendChild(out); box.appendChild(wrap);
      return box;
    }
    function enhance(dlg) {
      if (dlg.getAttribute('data-sw-done')) return;
      var t = dlg.innerText || '';
      if (!/error while saving|saving the entry|al guardar la entrada/i.test(t)) return;
      dlg.setAttribute('data-sw-done', '1');
      var box = build();
      var ok = [].filter.call(dlg.querySelectorAll('button'), function (b) { return /^(ok|aceptar)$/i.test((b.innerText || '').trim()); })[0];
      if (ok && ok.parentElement && ok.parentElement.parentElement) ok.parentElement.parentElement.insertBefore(box, ok.parentElement);
      else dlg.appendChild(box);
    }
    setInterval(function () {
      var ds = document.querySelectorAll('dialog[open],[role="dialog"],[role="alertdialog"]');
      for (var i = 0; i < ds.length; i++) enhance(ds[i]);
    }, 300);
  } catch (e) {
    if (window.console) console.error('Detalle de errores:', e);
  }
})();

/* ---------- 8) Achica solas las imágenes pesadas al subirlas (menos peso = guardados rápidos y sin cortes) ---------- */
(function () {
  try {
    var MAXSIDE = 1600, QUALITY = 0.85, MINBYTES = 350 * 1024, busy = false;
    function isImg(f) { return /^image\/(png|jpeg|webp)$/i.test(f.type || '') || /\.(png|jpe?g|webp)$/i.test(f.name || ''); }
    function mb(n) { return n >= 1048576 ? (Math.round(n / 104857.6) / 10).toString().replace('.', ',') + ' MB' : Math.round(n / 1024) + ' KB'; }
    function toast(t) {
      var d = document.createElement('div'); d.textContent = t;
      d.setAttribute('popover', 'manual');
      d.style.cssText = 'margin:0;inset:auto auto 24px 50%;transform:translateX(-50%);border:0;background:#222;color:#fff;padding:10px 16px;border-radius:8px;font:14px system-ui,sans-serif;max-width:90vw';
      document.body.appendChild(d); try { d.showPopover(); } catch (e) {}
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 4500);
    }
    function load(file) {
      return new Promise(function (res, rej) {
        var u = URL.createObjectURL(file), im = new Image();
        im.onload = function () { URL.revokeObjectURL(u); res(im); };
        im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('no se pudo leer')); };
        im.src = u;
      });
    }
    /* devuelve el mismo archivo si ya está liviano, o uno achicado */
    function compress(file) {
      if (!isImg(file)) return Promise.resolve(file);
      return load(file).then(function (im) {
        var w = im.naturalWidth, h = im.naturalHeight, s = Math.min(1, MAXSIDE / Math.max(w, h));
        if (s === 1 && file.size <= MINBYTES) return file;
        var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
        var c = document.createElement('canvas'); c.width = cw; c.height = ch;
        var x = c.getContext('2d'); x.drawImage(im, 0, 0, cw, ch);
        var alpha = false;
        try { var d = x.getImageData(0, 0, cw, ch).data; for (var i = 3; i < d.length; i += 4) { if (d[i] < 250) { alpha = true; break; } } } catch (e) {}
        var type = alpha ? 'image/png' : 'image/jpeg';
        return new Promise(function (res) {
          c.toBlob(function (b) {
            if (!b || b.size >= file.size) { res(file); return; }
            var name = (file.name || 'imagen').replace(/\.[^.]+$/, '') + (alpha ? '.png' : '.jpg');
            var f = new File([b], name, { type: type, lastModified: Date.now() });
            f.__swSaved = { before: file.size, after: b.size };
            res(f);
          }, type, QUALITY);
        });
      }).catch(function () { return file; });
    }
    function report(list) {
      var b = 0, a = 0, n = 0;
      list.forEach(function (f) { if (f && f.__swSaved) { b += f.__swSaved.before; a += f.__swSaved.after; n++; } });
      if (n) toast((n === 1 ? 'Imagen achicada: ' : n + ' imágenes achicadas: ') + mb(b) + ' → ' + mb(a));
    }
    function needs(files) { return [].some.call(files || [], function (f) { return isImg(f) && !f.__swSaved; }); }

    /* 1) elegir archivos con "Browse" / "Upload" */
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (busy || !t || t.type !== 'file' || !t.files || !t.files.length || !needs(t.files)) return;
      e.stopImmediatePropagation();
      var files = [].slice.call(t.files);
      Promise.all(files.map(compress)).then(function (out) {
        var dt = new DataTransfer(); out.forEach(function (f) { dt.items.add(f); });
        busy = true;
        try { t.files = dt.files; t.dispatchEvent(new Event('change', { bubbles: true })); } finally { busy = false; }
        report(out);
      }).catch(function () {
        busy = true; try { t.dispatchEvent(new Event('change', { bubbles: true })); } finally { busy = false; }
      });
    }, true);

    /* 2) arrastrar y soltar, o pegar con Ctrl+V: no se pueden achicar solas, así que solo avisamos si pesan mucho */
    var lastWarn = 0;
    function warnHeavy(files) {
      var big = [].filter.call(files || [], function (f) { return isImg(f) && f.size > 1.5 * 1048576; })[0];
      if (!big || Date.now() - lastWarn < 8000) return;
      lastWarn = Date.now();
      toast('Esa imagen pesa ' + mb(big.size) + '. Para que se achique sola y guarde rápido, usá el botón Browse o Paste en vez de arrastrar o pegar con Ctrl+V.');
    }
    document.addEventListener('drop', function (e) { if (!busy && e.dataTransfer) warnHeavy(e.dataTransfer.files); }, true);
    document.addEventListener('paste', function (e) { if (!busy && e.clipboardData) warnHeavy(e.clipboardData.files); }, true);

    /* 3) botón "Paste" (pegar imagen del portapapeles) */
    if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
      var origRead = navigator.clipboard.read.bind(navigator.clipboard);
      navigator.clipboard.read = function () {
        return origRead().then(function (items) {
          return Promise.all(items.map(function (it) {
            var t = [].filter.call(it.types, function (x) { return /^image\/(png|jpeg|webp)$/.test(x); })[0];
            if (!t) return it;
            return it.getType(t).then(function (b) {
              return compress(new File([b], 'pegada.' + t.split('/')[1], { type: t })).then(function (f) {
                if (!f.__swSaved) return it;
                report([f]);
                return { types: [f.type], getType: function () { return Promise.resolve(f); } };
              });
            }).catch(function () { return it; });
          }));
        });
      };
    }
  } catch (e) {
    if (window.console) console.error('Achicar imágenes:', e);
  }
})();

/* ---------- 9) Videos: se suben directo a tu repositorio (el guardado normal del panel se corta con archivos grandes) ---------- */
(function () {
  try {
    var busy = false;
    function isVideo(f) { return /\.(mp4|mov|m4v|webm)$/i.test(f.name || '') || /^video\//.test(f.type || ''); }
    function mb(n) { return (Math.round(n / 104857.6) / 10).toString().replace('.', ',') + ' MB'; }
    function toast(t, sticky) {
      var d = document.createElement('div'); d.textContent = t; d.setAttribute('data-sw-vtoast', '1');
      d.setAttribute('popover', 'manual');
      d.style.cssText = 'margin:0;inset:auto auto 24px 50%;transform:translateX(-50%);border:0;background:#222;color:#fff;padding:10px 16px;border-radius:8px;font:14px system-ui,sans-serif;max-width:90vw;text-align:center';
      document.body.appendChild(d); try { d.showPopover(); } catch (e) {}
      if (!sticky) setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 9000);
      return d;
    }
    function clearToasts() { [].forEach.call(document.querySelectorAll('[data-sw-vtoast]'), function (n) { n.parentNode && n.parentNode.removeChild(n); }); }
    function slug(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'video'; }
    function b64(file) {
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(',') + 1)); };
        r.onerror = function () { rej(new Error('No pude leer el archivo')); };
        r.readAsDataURL(file);
      });
    }
    function conf() {
      var repo = 'sweetiemagazinecom-ui/sweetie', branch = 'main', folder = 'uploads';
      return fetch('/admin/config.yml', { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (c) {
        var m = c.match(/repo:\s*(\S+)/); if (m) repo = m[1];
        m = c.match(/branch:\s*(\S+)/); if (m) branch = m[1];
        m = c.match(/^media_folder:\s*(\S+)/m); if (m) folder = m[1].replace(/^\/+|\/+$/g, '');
        return { repo: repo, branch: branch, folder: folder };
      }).catch(function () { return { repo: repo, branch: branch, folder: folder }; });
    }
    function setVal(inp, v) {
      var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(inp, v); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    /* completa solo el campo con la ruta del video ya subido (usa la opción "Enter URL" del panel) */
    function attach(dlg, path) {
      return new Promise(function (res) {
        var btn = [].filter.call(dlg.querySelectorAll('button'), function (b) { return /Enter URL/i.test(b.innerText || ''); })[0];
        if (!btn) { res(false); return; }
        btn.click();
        setTimeout(function () {
          var inp = [].filter.call(dlg.querySelectorAll('input'), function (i) { return i.type !== 'file' && i.type !== 'checkbox' && i.type !== 'radio' && i.offsetParent; }).pop();
          if (!inp) { res(false); return; }
          inp.focus(); setVal(inp, path);
          setTimeout(function () {
            var ins = [].filter.call(dlg.querySelectorAll('button'), function (b) { return /^insert$/i.test((b.innerText || '').trim()); })[0];
            if (ins && !ins.disabled) { ins.click(); res(true); } else res(false);
          }, 250);
        }, 350);
      });
    }

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (busy || !t || t.type !== 'file' || !t.files || !t.files.length) return;
      var file = t.files[0];
      if (!isVideo(file)) return;
      e.stopImmediatePropagation();
      var dlg = t.closest('dialog') || document;
      try { t.value = ''; } catch (x) {}
      var user = null;
      try { user = JSON.parse(localStorage.getItem('sveltia-cms.user') || 'null'); } catch (x) {}
      if (!user || !user.token) { alert('No encuentro tu sesión de GitHub. Cerrá sesión en el panel, volvé a entrar y probá de nuevo.'); return; }
      busy = true;
      var wait = toast('Subiendo el video (' + mb(file.size) + ')… no cierres esta pestaña.', true);
      var path;
      conf().then(function (c) {
        var ext = (file.name.match(/\.[a-z0-9]+$/i) || ['.mp4'])[0].toLowerCase();
        var name = slug(file.name.replace(/\.[^.]+$/, '')) + '-' + Date.now().toString(36) + ext;
        path = c.folder + '/' + name;
        return b64(file).then(function (data) {
          return fetch('https://api.github.com/repos/' + c.repo + '/contents/' + path, {
            method: 'PUT',
            headers: { Authorization: 'Bearer ' + user.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: 'Upload “' + path + '”', content: data, branch: c.branch })
          });
        });
      }).then(function (r) {
        if (r.status === 201 || r.status === 200) return true;
        return r.text().then(function (tx) { var m = ''; try { m = JSON.parse(tx).message; } catch (x) { m = tx.slice(0, 160); } throw new Error('GitHub respondió ' + r.status + (m ? ': ' + m : '')); });
      }).then(function () {
        clearToasts();
        return attach(dlg, '/' + path).then(function (ok) {
          toast(ok ? 'Video subido y agregado a la nota ✓' : 'Video subido ✓. En esta ventana tocá «Enter URL» y pegá: /' + path);
        });
      }).catch(function (err) {
        clearToasts();
        var msg = String((err && err.message) || err);
        alert('No se pudo subir el video.\n\n' + (/Failed to fetch/i.test(msg) ? 'Se cortó la conexión con GitHub. Probá de nuevo; si sigue, achicá el video.' : msg));
      }).then(function () { busy = false; });
    }, true);
  } catch (e) {
    if (window.console) console.error('Subida de videos:', e);
  }
})();

/* ---------- 10) Vista previa de los anuncios ---------- */
(function () {
  try {
    if (!window.CMS || !window.h || !window.createClass) return;
    var h = window.h, createClass = window.createClass, CMS = window.CMS;
    function s(v) { return v == null ? '' : String(v); }
    function src(v) { v = s(v).trim(); if (!v) return ''; if (/^(https?:|data:|blob:)/.test(v)) return v; return window.location.origin + '/' + v.replace(/^\//, ''); }
    var P = createClass({
      render: function () {
        var D = this.props.entry.get('data').toJS();
        var img = src(D.imagen), card = !!(D.titulo || D.texto || D.boton);
        var inner = [img ? h('img', { src: img, alt: '' }) : null,
          card ? h('span', { className: 'ad-txt' }, D.titulo ? h('b', null, D.titulo) : null, D.texto ? h('span', null, D.texto) : null, D.boton ? h('em', { className: 'ad-btn' }, D.boton) : null) : null];
        var ph = (!img && !card) ? h('p', { className: 'pvbar' }, 'Cargá una imagen o un texto para ver el anuncio.') : null;
        return h('div', { className: 'pvroot' },
          h('div', { className: 'pvbar' }, 'Así se ve el anuncio en la revista.'),
          h('div', { style: { padding: '8px 16px', maxWidth: '760px' } }, ph || h('aside', { className: 'ad ' + (card ? 'ad-card' : 'ad-banner') },
            h('span', { className: 'ad-tag' }, D.etiqueta || 'Publicidad'),
            h('a', { className: 'ad-box', href: '#', onClick: function (e) { e.preventDefault(); } }, inner))));
      }
    });
    CMS.registerPreviewStyle('.ad{margin:16px 0;padding:12px 0;border-block:1px solid #D5E3E6;font-family:Jost,system-ui,sans-serif}.ad-tag{display:block;margin-bottom:8px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#6B858A}.ad-box{display:flex;gap:16px;align-items:center;color:inherit;text-decoration:none}.ad-banner .ad-box{display:block}.ad-banner img{width:100%;height:auto;border-radius:12px}.ad-card .ad-box{background:#F2F8F9;padding:12px;border-radius:12px}.ad-card img{flex:none;width:150px;height:150px;object-fit:cover;border-radius:10px}.ad-txt{display:flex;flex-direction:column;gap:6px;min-width:0}.ad-txt b{font-family:Newsreader,Georgia,serif;font-size:21px;font-weight:600;line-height:1.2}.ad-txt span{font-size:15px;line-height:1.45;color:#3F5D64}.ad-btn{align-self:flex-start;margin-top:4px;padding:8px 16px;border-radius:999px;background:#2F6E7A;color:#fff;font-style:normal;font-size:14px;font-weight:600}', { raw: true });
    CMS.registerPreviewTemplate('anuncios', P);
  } catch (e) {
    if (window.console) console.error('Vista previa de anuncios:', e);
  }
})();
