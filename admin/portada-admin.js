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
      var cardSel = take(pick(P.card), 1);
      var more = take(pick(P.row), 4);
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
        fillTo(side, 3, false); fillTo(cardSel, 1, true); fillTo(below, 3, true); fillTo(more, 4, false);
      }
      return { lead: lead, below: below, side: side, card: cardSel[0] || null, more: more, custom: custom, auto: auto, missing: missing, autoSections: P.autoSections !== false };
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
        var front = h('div', { className: 'front' },
          h('div', { className: 'lcol' },
            h('div', { className: 'lead' }, ph(lead), vol(lead),
              h('h2', { className: 'h' }, lead.title, tg(C, lead)),
              lead.dek ? h('p', { className: 'dek' }, lead.dek) : null,
              h('div', { className: 'meta' }, 'Por ' + (lead.author || 'Julieta Ochoa') + ' · ' + fdate(lead.date))),
            C.below.length ? h('div', { className: 'leadmore' }, C.below.map(function (a) { return card(C, a); })) : null),
          h('aside', { className: 'side' },
            h('h2', { className: 'blockhead' }, 'Lo último'),
            C.side.length ? h('ul', { className: 'latest' }, C.side.map(function (a) {
              return h('li', { key: a.id }, h('time', null, sdate(a.date)), vol(a), h('h3', { className: 'h' }, a.title, tg(C, a)));
            })) : h('p', { className: 'meta' }, 'Sin notas en Lo último.'),
            C.card ? h('div', { className: 'scard' }, ph(C.card), vol(C.card), h('h3', { className: 'h' }, C.card.title, tg(C, C.card))) : null));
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
      + '.front{display:grid;grid-template-columns:minmax(0,8fr) minmax(0,4fr);gap:0 32px}.lcol{min-width:0}'
      + '.lead .ph{aspect-ratio:16/9}.lead .h{font-size:48px;margin-top:12px}.lead .dek{font-size:21px}.lead .vol{margin-top:16px}'
      + '.leadmore{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:28px;padding-top:20px;border-top:1px solid var(--rule)}.leadmore .card .h{font-size:18px}'
      + '.side{border-left:1px solid var(--rule);padding-left:32px;display:flex;flex-direction:column}'
      + '.blockhead{display:flex;align-items:center;gap:12px;margin:0 0 14px;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}.blockhead:after{content:"";flex:1;height:1px;background:var(--rule-strong)}'
      + '.latest{margin:0;padding:0;list-style:none;flex:1;display:flex;flex-direction:column}.latest li{padding:14px 0;border-bottom:1px solid var(--rule);flex:1;display:flex;flex-direction:column;justify-content:center}'
      + '.latest time{display:block;font-size:12px;color:var(--muted);margin-bottom:2px}.latest .h{font-size:19px;margin-top:4px}'
      + '.scard{display:block;margin-top:14px}.scard .ph{aspect-ratio:3/2}.scard .vol{margin-top:12px}.scard .h{font-size:19px}'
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

/* ---------- 3) Ctrl+K en una palabra: buscar en el diccionario de links o agregar uno nuevo ---------- */
(function () {
  try {
    var LINKS = null;
    function loadLinks() {
      if (LINKS) return Promise.resolve(LINKS);
      return fetch('/data/notas.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
        LINKS = (d.links || []).filter(function (l) { return l && l.name && l.url; });
        return LINKS;
      }).catch(function () { LINKS = []; return LINKS; });
    }
    function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
    function editorOf(node) { return node && node.closest ? node.closest('[data-slate-editor="true"]') : null; }

    function toast(msg) {
      var t = document.createElement('div');
      t.textContent = msg;
      t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100000;background:#222;color:#fff;padding:10px 16px;border-radius:8px;font:14px system-ui,sans-serif;max-width:90vw';
      document.body.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 6000);
    }
    function copy(s) { try { navigator.clipboard.writeText(s); } catch (e) {} }

    function fire(ed) {
      var ev = new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', keyCode: 75, which: 75, ctrlKey: true, bubbles: true, cancelable: true });
      ev.__sw = true;
      ed.dispatchEvent(ev);
    }
    function findBtn() {
      var bs = document.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        var t = bs[i].getAttribute('title') || bs[i].getAttribute('aria-label') || '';
        if (/^(link|enlace)/i.test(t)) return bs[i];
      }
      return null;
    }
    /* aplica el link a la selección usando la función de link del propio editor */
    function apply(ed, range, url) {
      ed.focus();
      var s = window.getSelection();
      s.removeAllRanges(); s.addRange(range);
      var orig = window.prompt, used = false;
      window.prompt = function () { used = true; window.prompt = orig; return url; };
      setTimeout(function () {
        fire(ed);
        setTimeout(function () {
          if (!used) { var b = findBtn(); if (b) b.click(); }
          setTimeout(function () {
            if (!used) {
              window.prompt = orig;
              copy(url);
              toast('No pude aplicarlo solo. El link quedó copiado: usá el botón de link del editor y pegalo (Ctrl+V).');
            }
          }, 250);
        }, 250);
      }, 80);
    }

    function openSearch(ed, range, text) {
      var ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:8vh 12px 0;font-family:system-ui,sans-serif';
      var box = document.createElement('div');
      box.style.cssText = 'background:#fff;color:#1a1a1a;border-radius:12px;width:100%;max-width:520px;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.3)';
      box.innerHTML =
        '<div style="font-weight:600;font-size:16px;margin-bottom:8px">Link para «<span id="sw-t"></span>»</div>'
        + '<input id="sw-q" type="text" placeholder="Buscar en el diccionario de links…" style="width:100%;padding:10px;border:1px solid #bbb;border-radius:8px;font-size:15px;box-sizing:border-box">'
        + '<div id="sw-l" style="max-height:34vh;overflow:auto;margin-top:8px"></div>'
        + '<div style="border-top:1px solid #ddd;margin-top:10px;padding-top:10px">'
        + '<div style="font-weight:600;margin-bottom:6px">O agregar uno nuevo</div>'
        + '<input id="sw-u" type="text" placeholder="Pegá el link (https://…)" style="width:100%;padding:10px;border:1px solid #bbb;border-radius:8px;font-size:15px;box-sizing:border-box">'
        + '<label style="display:flex;gap:6px;align-items:center;margin:8px 0;font-size:14px"><input id="sw-s" type="checkbox" checked> Guardarlo también en el diccionario</label>'
        + '<button id="sw-ok" type="button" style="padding:8px 14px;border-radius:8px;border:0;background:#2F6E7A;color:#fff;font-size:14px;cursor:pointer">Usar este link</button> '
        + '<button id="sw-x" type="button" style="padding:8px 14px;border-radius:8px;border:1px solid #bbb;background:#fff;font-size:14px;cursor:pointer">Cancelar</button>'
        + '</div>';
      ov.appendChild(box);
      document.body.appendChild(ov);
      var $ = function (id) { return box.querySelector('#' + id); };
      $('sw-t').textContent = text.trim();
      var q = $('sw-q'), list = $('sw-l'), shown = [];
      q.value = text.trim();

      function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
      function done(url, save) {
        close();
        if (save) window.open(window.location.origin + window.location.pathname + '#/collections/links/new?name=' + encodeURIComponent(text.trim()) + '&url=' + encodeURIComponent(url), '_blank');
        apply(ed, range, url);
      }
      function draw() {
        var k = norm(q.value);
        shown = (LINKS || []).filter(function (l) { return !k || norm(l.name).indexOf(k) >= 0 || norm(l.url).indexOf(k) >= 0; }).slice(0, 8);
        list.innerHTML = '';
        if (!shown.length) { list.textContent = 'No hay links guardados que coincidan.'; list.style.cssText = 'margin-top:8px;color:#666;font-size:14px'; return; }
        list.style.cssText = 'max-height:34vh;overflow:auto;margin-top:8px';
        shown.forEach(function (l) {
          var b = document.createElement('button');
          b.type = 'button';
          b.style.cssText = 'display:block;width:100%;text-align:left;padding:8px 10px;border:0;border-top:1px solid #eee;background:#fff;cursor:pointer;font-size:14px';
          var n = document.createElement('div'); n.style.fontWeight = '600'; n.textContent = l.name;
          var u = document.createElement('div'); u.style.cssText = 'font-size:12px;color:#666;word-break:break-all'; u.textContent = l.url;
          b.appendChild(n); b.appendChild(u);
          b.onclick = function () { done(l.url, false); };
          list.appendChild(b);
        });
      }
      loadLinks().then(function () { draw(); });
      q.addEventListener('input', draw);
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && shown[0]) { e.preventDefault(); done(shown[0].url, false); } });
      $('sw-x').onclick = close;
      $('sw-ok').onclick = function () {
        var u = $('sw-u').value.trim();
        if (!u) { toast('Pegá el link primero.'); return; }
        if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
        done(u, $('sw-s').checked);
      };
      $('sw-u').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('sw-ok').click(); } });
      ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
      q.focus(); q.select();
    }

    document.addEventListener('keydown', function (e) {
      if (e.__sw || !(e.ctrlKey || e.metaKey) || String(e.key).toLowerCase() !== 'k') return;
      var ed = editorOf(document.activeElement);
      if (!ed) return;
      var sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      e.preventDefault(); e.stopPropagation();
      var text = sel.toString();
      if (!text.trim()) { toast('Seleccioná primero la palabra o frase que querés linkear.'); return; }
      openSearch(ed, sel.getRangeAt(0).cloneRange(), text);
    }, true);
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
        var bar = h('div', { className: 'pvbar' }, 'Vista previa de Datos, tal como se ve en la revista.');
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
