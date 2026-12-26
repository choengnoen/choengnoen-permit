/* ============================================================
   print-picker.js — หน้าต่าง "เลือกข้อมูลที่จะพิมพ์" (ไฟล์เดียวกันใช้ร่วมทุกระบบ)
   ------------------------------------------------------------
   แต่ละระบบเรียก PrintPicker.open(cfg) จากปุ่ม PDF โดย cfg มี
     sys      ชื่อระบบ (ใช้จำค่าที่เลือกล่าสุดในเบราว์เซอร์)   unit  'เคส' | 'เรื่อง'
     title    หัวรายงาน   fileName  ชื่อไฟล์ PDF   foot  ข้อความท้ายรายงาน
     scopes   [{ k:'filtered'|'all', label, n, desc }]
     rows(k)  เคสตามขอบเขต เรียงลำดับแล้ว      no(r)  เลขที่เคส
     tiles(rows)  [[ตัวเลข, คำอธิบาย], …]       legacy(k)  พิมพ์รายงานสรุปแบบเดิม
     items(r) { rows:[[ชื่อ, จำนวน, หน่วย, ราคาต่อหน่วย, เป็นเงิน]], sums:[[ชื่อ, ยอด]] }  (ไม่มีก็ได้)
     groups   [{ name, fields:[{ k, label, w, get(r, เลือก), … }] }]
        w = ความกว้างขั้นต่ำในตาราง (มม.) · t:1 = ติ๊กไว้ให้ในแบบตาราง · hd:1 = อยู่แถบหัวของกรอบ
        full:1 = ข้อความยาว ขึ้นบรรทัดเต็มท้ายกรอบ · pre = คำนำหน้าในแถบหัว · a:'c'|'r' = จัดแนวในตาราง
        tone(r) = สีป้ายสถานะ ok|mid|bad|na · sum(r) = ตัวเลขสำหรับแถวรวม · needs = ใช้ได้เมื่อติ๊กอีกช่อง
   ช่องพิเศษ: k 'items' = ตารางทรัพย์สิน · k 'itemPrice' = ราคาในตารางทรัพย์สิน
   ============================================================ */
(function () {
  if (window.PrintPicker) return;
  var PAPER = 277, NO_W = 17;   // A4 แนวนอน หักขอบซ้ายขวา 10 มม. · ความกว้างช่องเลขที่เคส
  var MODES = [
    ['block', 'กรอบแยกเรื่อง', 'ข้อมูลได้ครบทุกช่อง'],
    ['table', 'ตาราง', 'หนึ่งบรรทัดต่อเรื่อง'],
    ['legacy', 'สรุป', 'รายงานแบบเดิม']
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function num(n) { return Number(n).toLocaleString('th-TH', { maximumFractionDigits: 2 }); }
  function money(n) { return n == null || n === '' || !isFinite(n) ? '-' : num(n); }
  function toast(m) { if (window.showToast) window.showToast(m); }
  function all(cfg) { return cfg.groups.reduce(function (a, g) { return a.concat(g.fields); }, []); }

  /* ---------- ค่าที่เลือกล่าสุด ---------- */
  function load(cfg) {
    var st = null;
    try { st = JSON.parse(localStorage.getItem('printPick_' + cfg.sys) || 'null'); } catch (e) { /* ใช้ค่าตั้งต้น */ }
    var f = all(cfg), known = {};
    f.forEach(function (x) { known[x.k] = 1; });
    function pick(list, def) { return Array.isArray(list) ? list.filter(function (k) { return known[k]; }) : def; }
    st = st || {};
    var sel = st.sel || {};
    return {
      mode: MODES.some(function (m) { return m[0] === st.mode; }) ? st.mode : 'block',
      sel: {
        block: pick(sel.block, f.map(function (x) { return x.k; })),
        table: pick(sel.table, f.filter(function (x) { return x.t; }).map(function (x) { return x.k; }))
      }
    };
  }
  function save(cfg, st) { try { localStorage.setItem('printPick_' + cfg.sys, JSON.stringify(st)); } catch (e) { /* ข้าม */ } }

  /* ---------- หน้าต่างเลือก ---------- */
  function injectCss() {
    if (document.getElementById('print-picker-css')) return;
    var s = document.createElement('style');
    s.id = 'print-picker-css';
    s.textContent =
      '.pp .pp-lb{font-weight:600;font-size:14px;margin:0 0 6px;color:var(--ink,#182430)}' +
      '.pp .pp-seg{display:flex;gap:8px;margin-bottom:16px}' +
      '.pp .pp-seg label{flex:1;min-width:0;border:1px solid var(--line,#dfe2dd);border-radius:12px;padding:9px 12px;cursor:pointer;background:#fff;margin:0;display:block}' +
      '.pp .pp-seg input{position:absolute;opacity:0;width:1px;height:1px}' +
      '.pp .pp-seg b{display:block;font-size:15px;color:var(--ink,#182430)}' +
      '.pp .pp-seg span{display:block;font-size:12.5px;font-weight:400;color:var(--ink-soft,#4d5a66);overflow-wrap:anywhere}' +
      '.pp .pp-seg label:has(input:checked){border-color:var(--amber-500,#f07a1f);box-shadow:inset 0 0 0 1px var(--amber-500,#f07a1f);background:#fff8f2}' +
      '.pp .pp-seg label:has(input:focus-visible){outline:2px solid var(--amber-500,#f07a1f);outline-offset:2px}' +
      '.pp .pp-bar{display:flex;align-items:center;gap:4px 14px;margin-bottom:8px}.pp .pp-bar .pp-lb{margin:0 auto 0 0}' +
      '.pp .pp-lk{border:0;background:none;padding:6px 2px;font:inherit;font-size:14px;color:var(--navy-800,#123a5e);text-decoration:underline;cursor:pointer}' +
      '.pp .pp-gs{columns:3;column-gap:12px}' +
      '.pp .pp-g{break-inside:avoid;border:1px solid var(--line,#dfe2dd);border-radius:12px;margin:0 0 12px;padding:4px 12px 6px;background:#fff}' +
      '.pp .pp-c{display:flex;align-items:center;gap:9px;margin:0;padding:5px 0;font-size:14.5px;font-weight:400;line-height:1.35;color:var(--ink,#182430);cursor:pointer}' +
      '.pp .pp-c input{width:18px;height:18px;flex:none;margin:0;accent-color:var(--amber-500,#f07a1f)}' +
      '.pp .pp-c.h{font-weight:600;border-bottom:1px solid var(--line,#dfe2dd);margin-bottom:2px}' +
      '.pp .pp-c.off{opacity:.45;cursor:default}' +
      '.pp .pp-warn{color:#a32d2d;font-size:14px;margin-right:auto}' +
      '.pp .pp-foot{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding:14px 24px;border-top:1px solid var(--line,#dfe2dd);flex:none}' +
      '@media(max-width:820px){.pp .pp-gs{columns:2}}' +
      '@media(max-width:560px){.pp .pp-gs{columns:1}.pp .pp-seg{flex-direction:column}.pp .pp-c{padding:8px 0}.pp .pp-warn{flex-basis:100%}}';
    document.head.appendChild(s);
  }

  function open(cfg) {
    injectCss();
    var st = load(cfg), fields = all(cfg), scope = cfg.scopes[0].k, prevFocus = document.activeElement;
    var bg = document.createElement('div');
    bg.className = 'modal-backdrop pp';
    function seg(name, list, cur) {
      return '<div class="pp-seg">' + list.map(function (o) {
        return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === cur ? ' checked' : '') + '><b>' + esc(o[1]) + '</b><span>' + esc(o[2]) + '</span></label>';
      }).join('') + '</div>';
    }
    bg.innerHTML =
      '<div class="modal modal-l" role="dialog" aria-modal="true" aria-label="เลือกข้อมูลที่จะพิมพ์">' +
      '<div class="modal-head"><h3>เลือกข้อมูลที่จะพิมพ์</h3><button type="button" class="modal-close" data-x aria-label="ปิด">✕</button></div>' +
      '<div class="modal-body">' +
        (cfg.scopes.length > 1 ? '<div class="pp-lb">ขอบเขต</div>' + seg('ppScope', cfg.scopes.map(function (s) { return [s.k, s.label + ' (' + s.n + ' ' + cfg.unit + ')', s.desc || '']; }), scope) : '') +
        '<div class="pp-lb">รูปแบบ</div>' + seg('ppMode', MODES, st.mode) +
        '<div class="pp-pick"><div class="pp-bar"><div class="pp-lb">ข้อมูล</div><button type="button" class="pp-lk" data-all="1">เลือกทั้งหมด</button><button type="button" class="pp-lk" data-all="0">ล้าง</button></div>' +
        '<div class="pp-gs">' + cfg.groups.map(function (g, i) {
          return '<div class="pp-g"><label class="pp-c h"><input type="checkbox" data-g="' + i + '">' + esc(g.name) + '</label>' +
            g.fields.map(function (f) { return '<label class="pp-c"><input type="checkbox" data-k="' + f.k + '">' + esc(f.label) + '</label>'; }).join('') + '</div>';
        }).join('') + '</div></div>' +
      '</div>' +
      '<div class="modal-foot pp-foot"><span class="pp-warn" role="status"></span><button type="button" class="btn btn-outline" data-x>ยกเลิก</button><button type="button" class="btn btn-primary" data-go>พิมพ์</button></div></div>';
    document.body.appendChild(bg);

    function on(k) { return st.sel[st.mode].indexOf(k) >= 0; }
    function set(k, v) {
      var a = st.sel[st.mode], i = a.indexOf(k);
      if (v && i < 0) a.push(k); else if (!v && i >= 0) a.splice(i, 1);
    }
    function width() { return fields.reduce(function (s, f) { return s + (on(f.k) && f.w ? f.w : 0); }, NO_W); }
    function sync() {
      var legacy = st.mode === 'legacy', msg = '';
      bg.querySelector('.pp-pick').style.display = legacy ? 'none' : '';
      if (!legacy) {
        fields.forEach(function (f) {
          var c = bg.querySelector('[data-k="' + f.k + '"]'), off = !!(f.needs && !on(f.needs));
          c.checked = on(f.k) && !off; c.disabled = off;
          c.parentNode.classList.toggle('off', off);
        });
        cfg.groups.forEach(function (g, i) {
          var n = g.fields.filter(function (f) { return on(f.k); }).length, c = bg.querySelector('[data-g="' + i + '"]');
          c.checked = n === g.fields.length; c.indeterminate = n > 0 && n < g.fields.length;
        });
        if (!st.sel[st.mode].length) msg = 'ยังไม่ได้เลือกข้อมูล';
        else if (st.mode === 'table' && width() > PAPER) msg = 'ข้อมูลกว้างเกินกระดาษ ลดบางช่องหรือใช้กรอบแยกเรื่อง';
      }
      bg.querySelector('.pp-warn').textContent = msg;
      bg.querySelector('[data-go]').disabled = !!msg;
    }
    function close() { document.removeEventListener('keydown', key); bg.remove(); if (prevFocus && prevFocus.focus) prevFocus.focus(); }
    function key(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', key);
    bg.addEventListener('mousedown', function (e) { if (e.target === bg) close(); });
    bg.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'ppScope') scope = t.value;
      else if (t.name === 'ppMode') st.mode = t.value;
      else if (t.dataset.k) set(t.dataset.k, t.checked);
      else if (t.dataset.g) cfg.groups[+t.dataset.g].fields.forEach(function (f) { set(f.k, t.checked); });
      sync();
    });
    bg.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-x')) return close();
      if (b.dataset.all) { st.sel[st.mode] = b.dataset.all === '1' ? fields.map(function (f) { return f.k; }) : []; return sync(); }
      if (b.hasAttribute('data-go')) {
        save(cfg, st);
        close();
        try {
          if (st.mode === 'legacy') return cfg.legacy(scope);
          var rows = cfg.rows(scope);
          if (!rows.length) return toast('ไม่มี' + cfg.unit + 'ให้พิมพ์');
          var sc = cfg.scopes.filter(function (s) { return s.k === scope; })[0];
          print(build(cfg, rows, st.mode, st.sel[st.mode], scope === 'filtered' ? 'ตามตัวกรอง — ' + (sc.desc || '') : 'ทั้งหมด'));
        } catch (err) { console.error('print failed', err); toast('เตรียมรายงานไม่สำเร็จ: ' + (err && err.message ? err.message : err)); }
      }
    });
    sync();
    var first = bg.querySelector('input[name="ppMode"]:checked'); if (first) first.focus({ preventScroll: true });
  }

  /* ---------- สร้างหน้ารายงาน ---------- */
  function build(cfg, rows, mode, keys, scopeText) {
    var sel = {};
    keys.forEach(function (k) { sel[k] = true; });
    var showItems = !!(sel.items && cfg.items), price = !!(showItems && sel.itemPrice);
    function val(f, r) { var v = f.get(r, sel); return v == null || v === '' ? '' : String(v); }
    function pill(f, r) { var v = val(f, r); return '<span class="pl ' + (v ? f.tone(r) : 'na') + '">' + esc(v || 'ไม่ระบุ') + '</span>'; }
    function cell(f, r) { return f.tone ? pill(f, r) : (br(val(f, r)) || '-'); }
    var used = all(cfg).filter(function (f) { return sel[f.k] && f.get; });

    function itemsHtml(r) {
      var it = cfg.items(r), n = price ? 6 : 4;
      return '<table class="it"><thead><tr><th style="width:5%">ที่</th><th class="l">รายการทรัพย์สิน</th><th style="width:11%">จำนวน</th><th style="width:10%">หน่วย</th>' +
        (price ? '<th style="width:15%">ราคาต่อหน่วย (บาท)</th><th style="width:15%">เป็นเงิน (บาท)</th>' : '') + '</tr></thead><tbody>' +
        (it.rows.length ? it.rows.map(function (x, i) {
          return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(x[0] || '-') + '</td><td class="c">' + esc(x[1] === '' || x[1] == null ? '-' : x[1]) + '</td><td class="c">' + esc(x[2] || '-') + '</td>' +
            (price ? '<td class="r">' + money(x[3]) + '</td><td class="r">' + money(x[4]) + '</td>' : '') + '</tr>';
        }).join('') : '<tr><td class="c mute" colspan="' + n + '">ไม่มีรายการทรัพย์สิน</td></tr>') +
        (price ? it.sums.map(function (s, i) { return '<tr class="' + (i === it.sums.length - 1 ? 'gt' : 'st') + '"><td class="r" colspan="5">' + esc(s[0]) + '</td><td class="r">' + money(s[1]) + '</td></tr>'; }).join('') : '') +
        '</tbody></table>';
    }

    var main;
    if (mode === 'table') {
      var tot = used.reduce(function (s, f) { return s + f.w; }, NO_W), span = used.length + 1;
      main = '<table class="rep tb"><thead><tr class="sp"><td colspan="' + span + '"></td></tr><tr><th style="width:' + (NO_W / tot * 100).toFixed(2) + '%">เลขที่</th>' +
        used.map(function (f) { return '<th style="width:' + (f.w / tot * 100).toFixed(2) + '%">' + esc(f.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r, i) {
          var z = i % 2 ? ' z' : '';
          return '<tr class="d' + z + (showItems ? ' k' : '') + '"><td class="c no">' + esc(cfg.no(r)) + '</td>' +
            used.map(function (f) { return '<td class="' + (f.tone ? 'c' : (f.a || '')) + '">' + cell(f, r) + '</td>'; }).join('') + '</tr>' +
            (showItems ? '<tr class="sub' + z + '"><td></td><td colspan="' + Math.max(1, span - 1) + '">' + itemsHtml(r) + '</td></tr>' : '');
        }).join('') +
        '<tr class="tot"><td class="c">' + num(rows.length) + ' ' + esc(cfg.unit) + '</td>' + used.map(function (f) {
          return '<td class="r">' + (f.sum ? num(rows.reduce(function (s, r) { return s + (Number(f.sum(r)) || 0); }, 0)) : '') + '</td>';
        }).join('') + '</tr></tbody><tfoot><tr class="sp"><td colspan="' + span + '"></td></tr></tfoot></table>';
    } else {
      var hd = used.filter(function (f) { return f.hd; }), full = used.filter(function (f) { return f.full; });
      var gs = cfg.groups.map(function (g) {
        // ยอดรวมอยู่ท้ายตารางทรัพย์สินแล้ว ไม่แสดงซ้ำในกรอบ
        return { name: g.name, f: g.fields.filter(function (f) { return sel[f.k] && f.get && !f.hd && !f.full && !(price && f.sum); }) };
      }).filter(function (g) { return g.f.length; });
      var nc = gs.length > 4 ? (gs.length <= 6 ? 3 : 4) : gs.length;
      main = '<table class="rep"><thead><tr class="sp"><td></td></tr></thead><tbody>' + rows.map(function (r) {
        return '<tr><td><section class="case"><div class="hd"><span class="no">' + esc(cfg.no(r)) + '</span>' +
          hd.map(function (f) { var v = val(f, r); return f.tone ? '' : (v ? '<span>' + esc((f.pre || '') + v) + '</span>' : ''); }).join('') +
          '<span class="ps">' + hd.map(function (f) { return f.tone ? pill(f, r) : ''; }).join('') + '</span></div>' +
          (nc ? '<div class="cols" style="grid-template-columns:repeat(' + nc + ',minmax(0,1fr))">' + gs.map(function (g) {
            return '<div class="col"><h2>' + esc(g.name) + '</h2><dl>' + g.f.map(function (f) { return '<dt>' + esc(f.label) + '</dt><dd>' + cell(f, r) + '</dd>'; }).join('') + '</dl></div>';
          }).join('') + '</div>' : '') +
          full.map(function (f) { var v = val(f, r); return v ? '<div class="nt"><b>' + esc(f.label) + '</b> ' + br(v) + '</div>' : ''; }).join('') +
          (showItems ? itemsHtml(r) : '') + '</section></td></tr>';
      }).join('') + '</tbody><tfoot><tr class="sp"><td></td></tr></tfoot></table>';
    }

    return '<!doctype html><html lang="th"><head><meta charset="utf-8"><title>' + esc(cfg.fileName(scopeText)) + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Kanit:wght@600&family=Sarabun:wght@400;600;700&display=swap"><style>' + CSS + '</style></head><body>' +
      '<div class="gap"></div><header><h1>' + esc(cfg.title) + '</h1><div class="s0">สำนักงานทางหลวงที่ 14 (ชลบุรี) · แขวงทางหลวงระยอง · ส่งออกเมื่อ ' + esc(window.thaiLongNow ? window.thaiLongNow() : new Date().toLocaleString('th-TH')) + '</div>' +
      '<div class="sc">ขอบเขตข้อมูล: ' + esc(scopeText) + '</div></header>' +
      '<div class="tiles">' + cfg.tiles(rows).map(function (t) { return '<div class="tile"><b>' + esc(t[0]) + '</b><span>' + esc(t[1]) + '</span></div>'; }).join('') + '</div>' +
      main + '<div class="ft">' + esc(cfg.foot || '') + '</div></body></html>';
  }

  /* margin:0 = เบราว์เซอร์ไม่พิมพ์ส่วนหัว/ท้ายของตัวเอง · ระยะขอบบนล่างทำด้วยแถวเว้นระยะที่ซ้ำทุกหน้า */
  var CSS =
    '@page{size:A4 landscape;margin:0}*{box-sizing:border-box}' +
    "body{font-family:'Sarabun','Tahoma',sans-serif;font-size:9.5pt;line-height:1.4;color:#182430;margin:0;padding:0 10mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
    ".gap{height:10mm}h1{font-family:'Kanit','Sarabun',sans-serif;font-size:17pt;line-height:1.3;margin:0;color:#123a5e}" +
    '.s0{color:#4d5a66;font-size:9.5pt}.sc{color:#b45309;font-weight:600;font-size:9.5pt}' +
    '.tiles{display:flex;gap:8px;margin:8px 0 10px}.tile{flex:1;border:1px solid #c9d6e3;border-radius:8px;padding:4px 10px;background:#eef4fa}' +
    ".tile b{display:block;font-family:'Kanit','Sarabun',sans-serif;font-weight:600;font-size:14pt;line-height:1.25;color:#123a5e}.tile span{font-size:8.5pt;color:#4d5a66}" +
    'table{width:100%;border-collapse:collapse}thead{display:table-header-group}tfoot{display:table-footer-group}' +
    'table.rep{margin-top:-10mm}table.rep>tbody>tr>td{padding:0 0 8px}tr.sp td{height:10mm;padding:0!important;border:0!important}' +
    '.case{border:1px solid #123a5e;border-radius:6px;overflow:hidden;break-inside:avoid}' +
    '.hd{display:flex;flex-wrap:wrap;align-items:center;gap:0 16px;padding:4px 10px;background:#123a5e;color:#fff;font-weight:600;font-size:10.5pt}' +
    ".hd .no{font-family:'Kanit','Sarabun',sans-serif;font-size:12pt;color:#ffc48f}.hd .ps{margin-left:auto;display:flex;gap:6px}" +
    '.cols{display:grid}.col{padding:5px 10px 6px;box-shadow:-1px 0 0 #d5dde5,0 -1px 0 #d5dde5}' +
    '.col h2{font-size:9.5pt;line-height:1.4;margin:0 0 2px;color:#c2530a}' +
    'dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 8px;margin:0}dt{color:#5c6773;white-space:nowrap}dd{margin:0;font-weight:600;overflow-wrap:anywhere}' +
    '.nt{padding:3px 10px;border-top:1px solid #d5dde5;background:#fff9f2}.nt b{color:#c2530a;margin-right:6px}' +
    '.it th{background:#dfeaf5;color:#123a5e;font-weight:600;font-size:9pt;padding:2px 10px;border-top:1px solid #b9cbdc;border-bottom:1px solid #b9cbdc}.it th.l{text-align:left}' +
    '.it td{padding:1.5px 10px;border-bottom:1px solid #e6ebf0;background:#fff}.it tr{break-inside:avoid}.it tr.st td{border:0;color:#4d5a66}' +
    '.it tr.gt td{font-weight:700;color:#123a5e;border:0;border-top:1px solid #123a5e;background:#eef4fa}' +
    '.c{text-align:center}.r{text-align:right;white-space:nowrap}.mute{color:#5c6773}' +
    '.pl{display:inline-block;padding:0 8px;border-radius:9px;font-size:8.8pt;font-weight:600;line-height:1.55}' +
    '.pl.ok{background:#d3f1e4;color:#085041}.pl.mid{background:#fdebcf;color:#7a4a05}.pl.bad{background:#fbdcdc;color:#8f2323}.pl.na{background:#e8ebee;color:#4d5a66}' +
    '.tb{font-size:9pt}.tb>thead th{background:#123a5e;color:#fff;font-weight:600;padding:4px 5px;border:1px solid #123a5e}' +
    'table.tb>tbody>tr>td{padding:3px 5px;border:1px solid #d5dde5;vertical-align:top;overflow-wrap:anywhere}.tb tr.d,.tb tr.tot{break-inside:avoid}.tb tr.z>td{background:#f1f6fb}' +
    '.tb td.no{font-weight:700;color:#123a5e;white-space:nowrap}.tb tr.k{break-after:avoid}.tb tr.k>td{border-bottom:0;border-top:1.5px solid #8fa9c2}table.tb>tbody>tr.sub>td{border-top:0;padding:0 5px 5px}' +
    'table.tb>tbody>tr.tot>td{font-weight:700;background:#dfeaf5;border-top:2px solid #123a5e;white-space:nowrap}' +
    '.ft{font-size:8.5pt;color:#5c6773;margin-top:-6mm}';

  function print(html) {
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    f.srcdoc = html;
    f.onload = function () {
      var w = f.contentWindow;
      var ready = w.document.fonts && w.document.fonts.ready ? w.document.fonts.ready : Promise.resolve();
      Promise.race([ready, new Promise(function (r) { setTimeout(r, 3000); })]).then(function () {
        setTimeout(function () { try { w.focus(); w.print(); } catch (e) { console.error(e); toast('เปิดหน้าต่างพิมพ์ไม่สำเร็จ'); } }, 200);
      });
      setTimeout(function () { f.remove(); }, 120000);
    };
    document.body.appendChild(f);
    toast('กำลังเตรียมรายงาน');
  }

  window.PrintPicker = { open: open, build: build };
})();
