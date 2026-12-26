/* ============================================================
   name-title.js — ตัวเลือกคำนำหน้าชื่อ หน้าช่องกรอกชื่อบุคคล
   ไฟล์เดียวกันคัดลอกไว้ในระบบ accident / theft / landboundary / permit (ห้ามแก้เฉพาะระบบ)
   - ข้อมูลยังเก็บเป็นข้อความเดียวเหมือนเดิม เช่น "นายสมชาย ใจดี"
     โค้ดเดิมที่อ่าน/ตั้งค่า input.value ได้ชื่อเต็มรวมคำนำหน้าเสมอ ไม่ต้องแก้
   - เปิดข้อมูลเก่า: แยกคำนำหน้าให้เอง ถ้าไม่มีคำนำหน้า ช่องเลือกจะว่างไว้
   - พิมพ์หรือวางชื่อที่มีคำนำหน้าติดมา: ย้ายคำนำหน้าไปช่องเลือกให้
   - เลือกคำนำหน้าแต่ไม่กรอกชื่อ = ถือว่าช่องว่าง
   ช่องใหม่ในอนาคต: เพิ่ม id ใน FIELDS หรือใส่ data-name-title ที่ input ("police" = มียศตำรวจ)
   ============================================================ */
(function () {
  'use strict';

  var GENERAL = ['นาย', 'นาง', 'นางสาว', 'เด็กชาย', 'เด็กหญิง', 'ว่าที่ ร.ต.', 'ว่าที่ ร.ต.หญิง'];
  var RANKS = ['ส.ต.ต.', 'ส.ต.ท.', 'ส.ต.อ.', 'จ.ส.ต.', 'ด.ต.', 'ร.ต.ต.', 'ร.ต.ท.', 'ร.ต.อ.', 'พ.ต.ต.', 'พ.ต.ท.', 'พ.ต.อ.'];
  var POLICE = RANKS.concat(RANKS.map(function (r) { return r + 'หญิง'; }));
  // แบบเขียนอื่นที่อาจอยู่ในข้อมูลเก่า: แยกได้ แต่ไม่แปลงคำ (คงตามที่บันทึกไว้)
  var OLD_FORMS = ['น.ส.', 'ด.ช.', 'ด.ญ.', 'ว่าที่ร้อยตรีหญิง', 'ว่าที่ร้อยตรี', 'ว่าที่ร.ต.หญิง', 'ว่าที่ร.ต.'];
  var KNOWN = GENERAL.concat(POLICE, OLD_FORMS).sort(function (a, b) { return b.length - a.length; });
  // คำที่ขึ้นต้นเหมือนคำนำหน้าแต่เป็นตำแหน่ง
  var NOT_TITLE = /^นาย(ช่าง|ทะเบียน|อำเภอ|ตรวจ|แพทย์|หน้า|ก\s|กเทศ|กสมาคม|กองค์|กอบ|กเหล่า|กรัฐ)/;
  // อักษรที่ขึ้นต้นชื่อไม่ได้ (สระตาม/วรรณยุกต์) แปลว่าตัดคำผิดที่ เช่น "นายิกา"
  var BAD_START = /^[\u0E30-\u0E3A\u0E45\u0E47-\u0E4E]/;

  var FIELDS = [
    '#f_driverName', 'input[id^="f_op_"][id$="_driverName"]',            // accident
    '#f_assignedToName', '#f_suspectName', '.asg-name',                   // theft
    '#f_ownerName', '#f_proxyName', '#f_surveyorName', '#stf_name',       // landboundary (f_proxyName ใช้ใน permit ด้วย)
    '#f_applicantName', '#f_landOwnerName',                               // permit
    '#newMemberInput', '#ownerNameInput', '#gateOwnerName',               // รายชื่อเจ้าหน้าที่ (ทุกระบบ)
    'input[data-name-title]'
  ].join(',');
  var POLICE_FIELDS = '#f_policeOfficer,input[data-name-title="police"]'; // theft
  var ALL = FIELDS + ',' + POLICE_FIELDS;

  var NATIVE = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  function split(text) {
    var s = String(text == null ? '' : text);
    if (NOT_TITLE.test(s)) return null;
    for (var i = 0; i < KNOWN.length; i++) {
      if (s.indexOf(KNOWN[i]) !== 0) continue;
      var m = /^(\s*)([\s\S]*)$/.exec(s.slice(KNOWN[i].length));
      if (!m[2] || BAD_START.test(m[2])) continue;
      return { title: KNOWN[i], sep: m[1], name: m[2] };
    }
    return null;
  }

  function enhance(input) {
    if (input._nameTitle || input.type === 'hidden' || !input.parentNode) return;
    input._nameTitle = true;
    var police = input.matches(POLICE_FIELDS);
    var full = NATIVE.get.call(input);
    var focused = document.activeElement === input;

    var wrap = document.createElement('div');
    wrap.className = 'nt-wrap';
    var sel = document.createElement('select');
    sel.className = 'nt-title';
    sel.setAttribute('aria-label', 'คำนำหน้า');
    [''].concat(police ? POLICE.concat(GENERAL) : GENERAL).forEach(addOption);
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(sel);
    wrap.appendChild(input);

    var sep = '';   // ช่องว่างหลังคำนำหน้าในข้อมูลเดิม เก็บไว้ให้ข้อความเหมือนเดิมทุกตัวถ้าไม่ได้แก้

    function addOption(t) {
      var o = document.createElement('option');
      o.value = t; o.textContent = t || 'คำนำหน้า';
      sel.appendChild(o);
    }
    function setTitle(t) {
      if (![].some.call(sel.options, function (o) { return o.value === t; })) addOption(t);
      if (sel.value !== t) sel.value = t;
    }
    function setFull(v) {
      var p = split(v);
      sep = p ? p.sep : '';
      setTitle(p ? p.title : '');
      NATIVE.set.call(input, p ? p.name : v);
    }
    // ชื่อที่พิมพ์/วางมีคำนำหน้าติดมา → ย้ายไปช่องเลือก
    function absorb(force) {
      var raw = NATIVE.get.call(input).replace(/^\s+/, ''), p = split(raw);
      if (p && (force || !sel.value || p.title === sel.value)) setFull(raw);
    }

    Object.defineProperty(input, 'value', {
      configurable: true,
      get: function () {
        var name = NATIVE.get.call(this);
        if (!sel.value) return name;
        return name.trim() ? sel.value + sep + name.replace(/^\s+/, '') : '';
      },
      set: function (v) { setFull(v == null ? '' : v); }
    });

    // ดักก่อนตัวฟังเดิมของหน้า ให้ได้ชื่อเต็มที่ถูกต้องแล้ว (วางข้อความ / เลือกจากรายการแนะนำของเบราว์เซอร์)
    input.addEventListener('input', function (e) {
      if (!e.isTrusted) return;
      if (!e.inputType || e.inputType === 'insertFromPaste' || e.inputType === 'insertReplacementText') absorb(true);
    }, true);
    input.addEventListener('change', function (e) { if (e.isTrusted) absorb(false); }, true);
    // เปลี่ยนคำนำหน้า = ชื่อเต็มเปลี่ยน แจ้งโค้ดเดิมที่ฟังช่องชื่ออยู่
    sel.addEventListener('change', function () { sep = ''; input.dispatchEvent(new Event('change')); });

    setFull(full);
    if (focused) input.focus();   // การย้ายช่องเข้ากรอบใหม่ทำให้เคอร์เซอร์หลุด
  }

  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.matches(ALL)) enhance(root);
    [].forEach.call(root.querySelectorAll(ALL), enhance);
  }

  var st = document.createElement('style');
  st.setAttribute('data-name-title', '1');
  st.textContent =
    '.nt-wrap{display:flex;gap:6px;width:100%;min-width:0}' +
    '.nt-wrap>.nt-title{flex:0 0 112px;width:112px;min-width:0}' +
    '.nt-wrap>input{flex:1 1 0!important;width:auto!important;min-width:0!important}' +
    '.nt-wrap .dsel-btn{padding-left:10px;padding-right:8px;gap:4px}' +
    '.nt-wrap .dsel-size{display:none}' +
    '.nt-wrap .dsel-menu{min-width:150px;right:auto}';
  document.head.appendChild(st);

  function start() {
    scan(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) { [].forEach.call(m.addedNodes, scan); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
