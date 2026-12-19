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
      + '.latest{margin:0;padding:0;list-style:none}.latest li{padding:14px 0;border-bottom:1px solid var(--rule)}.latest li:first-child{padding-top:0}'
      + '.latest time{display:block;font-size:12px;color:var(--muted);margin-bottom:2px}.latest .h{font-size:19px;margin-top:4px}'
      + '.scard{display:flex;flex-direction:column;flex:1;margin-top:14px}.scard .ph{flex:1;min-height:200px}.scard .ph img{position:absolute;inset:0;width:100%;height:100%}.scard .h{font-size:19px}'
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
