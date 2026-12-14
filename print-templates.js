/* ═══════════════════════════════════════════════════════════
   SURJYA BAKERY — Printable invoice designs
   invoice.html aur history.html (reprint) dono yehi use karte hain.

   SBPrint.render(templateId, data) -> HTML string (printSection me daalo)
   SBPrint.LIST                     -> selector ke liye designs ki list

   data = {
     invNo, customer, phone, dateStr,
     items: [{ name, qty, price, total }],
     subtotal, discount, oldDue, finalTotal, paid, due,
     gst: null | { rate, taxable, cgst, sgst },
     store: { name, address, phone, gst, logo, seal, upiId }
   }
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var LIST = [
    { id: 'dark-gold',     label: 'Dark Gold', preview: ['#1a1208', '#c8860a', '#f8f5f0', '#fff8ed', '#f8f5f0'] },
    { id: 'minimal-white', label: 'Minimal',   preview: ['#ffffff', '#e5e7eb', '#ffffff', '#f3f4f6', '#ffffff'] },
    { id: 'royal-blue',    label: 'Royal Blue',preview: ['#1d4ed8', '#dbeafe', '#ffffff', '#eff6ff', '#ffffff'] },
    { id: 'forest-green',  label: 'Forest',    preview: ['#166534', '#16a34a', '#f0fdf4', '#ffffff', '#dcfce7'] },
    { id: 'rose-elegant',  label: 'Rose',      preview: ['#fff1f2', '#be185d', '#fff1f2', '#ffffff', '#fce7f3'] },
    { id: 'bold-black',    label: 'Bold',      preview: ['#111111', '#facc15', '#ffffff', '#111111', '#ffffff'] },
    { id: 'receipt',       label: 'Receipt 80mm', preview: ['#ffffff', '#9ca3af', '#ffffff', '#ffffff', '#ffffff'] }
  ];

  function e(v) {
    if (typeof window.esc === 'function') return window.esc(v);
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function money(n) { return '₹' + (Number(n) || 0).toFixed(2); }
  function inr(n) {
    var x = Number(n) || 0;
    try { return x.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    catch (err) { return x.toFixed(2); }
  }
  function nm(d) { return d.store.name || 'Surjya Bakery'; }

  /* ── common pieces ── */
  function totalsRows(d, o) {
    o = o || {};
    var r = [];
    r.push(['Items total', money(d.subtotal)]);
    if (d.discount > 0) r.push(['Discount', '−' + money(d.discount), 'neg']);
    if (d.gst) {
      r.push(['Taxable value', money(d.gst.taxable)]);
      r.push(['CGST @ ' + (d.gst.rate / 2).toFixed(1) + '%', money(d.gst.cgst)]);
      r.push(['SGST @ ' + (d.gst.rate / 2).toFixed(1) + '%', money(d.gst.sgst)]);
    }
    if (d.oldDue > 0) r.push(['Old due', '+' + money(d.oldDue), 'warn']);
    return r.map(function (x) {
      return '<tr class="' + (x[2] || '') + '"><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>';
    }).join('');
  }

  function itemRows(d) {
    return d.items.map(function (i, idx) {
      return '<tr><td class="n">' + (idx + 1) + '</td><td class="nm">' + e(i.name) + '</td>' +
        '<td class="c">' + e(i.qty) + '</td><td class="r">' + money(i.price) + '</td>' +
        '<td class="r b">' + money(i.total) + '</td></tr>';
    }).join('');
  }

  function itemTable(d, cls) {
    return '<table class="' + cls + '"><thead><tr><th class="n">#</th><th>Item</th>' +
      '<th class="c">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead>' +
      '<tbody>' + itemRows(d) + '</tbody></table>';
  }

  function payLine(d) {
    return 'Paid <b>' + money(d.paid) + '</b>' +
      (d.due > 0 ? ' &nbsp;·&nbsp; <b class="dueTxt">Balance due ' + money(d.due) + '</b>'
                 : ' &nbsp;·&nbsp; <b class="okTxt">Paid in full</b>');
  }

  function qrBlock(d) {
    var s = d.store;
    if (!(s.upiId && d.due > 0)) return '';
    var url = 'upi://pay?pa=' + s.upiId + '&pn=' + encodeURIComponent(nm(d)) + '&am=' + d.due.toFixed(2) + '&cu=INR&tn=Invoice%20Payment';
    return '<div class="sbp-qr"><img alt="UPI QR" src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=' +
      encodeURIComponent(url) + '"><p>Scan &amp; pay due</p></div>';
  }
  function sealBlock(d) {
    if (!d.store.seal) return '';
    return '<div class="sbp-seal"><img alt="" src="' + e(d.store.seal) + '"><p>Authorised signatory</p></div>';
  }
  function footer(d, thanks) {
    var q = qrBlock(d), s = sealBlock(d);
    return ((q || s) ? '<div class="sbp-foot">' + (q || '<div></div>') + s + '</div>' : '') +
      '<div class="sbp-thanks">' + (thanks || 'Thank you for your visit! ☕🍪') + '</div>';
  }
  function logo(d, size, extra) {
    return d.store.logo
      ? '<img class="sbp-logo" alt="" src="' + e(d.store.logo) + '" style="width:' + size + 'px;height:' + size + 'px;' + (extra || '') + '">'
      : '';
  }
  function contact(d) {
    var s = d.store, a = [];
    if (s.address) a.push(e(s.address));
    if (s.phone) a.push('Ph: ' + e(s.phone));
    if (s.gst) a.push('GSTIN: ' + e(s.gst));
    return a;
  }

  /* shared base CSS (every design starts from this) */
  var BASE = '.sbp{font-family:var(--font-body,"Nunito",system-ui,sans-serif);color:#1a1208;font-size:13px;line-height:1.45;' +
    '-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box;width:100%;max-width:800px;margin:0 auto;background:#fff}' +
    '.sbp *{box-sizing:border-box}.sbp table{border-collapse:collapse;width:100%}' +
    '.sbp .c{text-align:center}.sbp .r{text-align:right}.sbp .b{font-weight:800}.sbp .n{width:34px;text-align:center}' +
    '.sbp .sbp-script{font-family:var(--font-head,"Sacramento",cursive);font-weight:700;line-height:1.1}' +
    '.sbp .sbp-logo{object-fit:contain;border-radius:10px}' +
    '.sbp .sbp-foot{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-top:26px}' +
    '.sbp .sbp-qr,.sbp .sbp-seal{text-align:center}.sbp .sbp-qr img{width:92px;height:92px}' +
    '.sbp .sbp-seal img{width:120px;max-height:72px;object-fit:contain}' +
    '.sbp .sbp-qr p,.sbp .sbp-seal p{font-size:11px;margin:4px 0 0;opacity:.65}' +
    '.sbp .sbp-thanks{text-align:center;font-size:12px;margin-top:20px;padding-top:14px;opacity:.8}' +
    '.sbp .tot td{padding:4px 0}.sbp .tot td:last-child{text-align:right;font-weight:700;padding-left:30px}' +
    '.sbp .neg td{color:#dc2626}.sbp .warn td{color:#b45309}' +
    '.sbp .dueTxt{color:#dc2626}.sbp .okTxt{color:#16a34a}' +
    '.sbp tr{page-break-inside:avoid}';

  function wrap(css, html) { return '<style>' + BASE + css + '</style><div class="sbp">' + html + '</div>'; }

  /* ═══ 1. DARK GOLD — dark header band, gold rule, zebra rows ═══ */
  function darkGold(d) {
    var css =
      '.dg-head{background:#1a1208;color:#fff;padding:30px 36px;display:flex;justify-content:space-between;gap:20px;align-items:center}' +
      '.dg-head h1{margin:0;font-size:30px;letter-spacing:3px;font-weight:900}.dg-head .no{color:#e8b04a;font-weight:700;margin-top:2px}' +
      '.dg-store{text-align:right}.dg-store .sbp-script{font-size:38px;color:#f3c15d}.dg-store p{margin:2px 0 0;font-size:11.5px;opacity:.75}' +
      '.dg-rule{height:6px;background:#c8860a}' +
      '.dg-body{padding:28px 36px;background:#fff}' +
      '.dg-meta{display:flex;justify-content:space-between;margin-bottom:22px}' +
      '.dg-meta small{display:block;font-size:11px;color:#9c8e7a;font-weight:700;margin-bottom:3px}.dg-meta b{font-size:16px}' +
      '.dg-t th{background:#1a1208;color:#fff;padding:10px 12px;text-align:left;font-size:12px}.dg-t th.c{text-align:center}.dg-t th.r{text-align:right}' +
      '.dg-t td{padding:10px 12px;border-bottom:1px solid #ede8df}.dg-t tbody tr:nth-child(even){background:#fff8ed}' +
      '.dg-sum{display:flex;justify-content:flex-end;margin-top:18px}.dg-sum .box{min-width:280px}' +
      '.dg-grand{margin-top:8px;background:#c8860a;color:#fff;border-radius:10px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;font-weight:900}' +
      '.dg-grand span{font-size:12px;letter-spacing:1px}.dg-grand b{font-size:26px}' +
      '.dg-pay{text-align:right;margin-top:10px;color:#6b5d48}';
    return wrap(css,
      '<div class="dg-head"><div style="display:flex;align-items:center;gap:16px">' + logo(d, 54, 'background:#fff;padding:3px') +
      '<div><h1>INVOICE</h1><div class="no"># ' + e(d.invNo) + '</div></div></div>' +
      '<div class="dg-store"><div class="sbp-script">' + e(nm(d)) + '</div>' + contact(d).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></div>' +
      '<div class="dg-rule"></div><div class="dg-body">' +
      '<div class="dg-meta"><div><small>Bill to</small><b>' + e(d.customer) + '</b>' + (d.phone ? '<div style="color:#9c8e7a">' + e(d.phone) + '</div>' : '') + '</div>' +
      '<div style="text-align:right"><small>Date</small><b>' + e(d.dateStr) + '</b></div></div>' +
      itemTable(d, 'dg-t') +
      '<div class="dg-sum"><div class="box"><table class="tot">' + totalsRows(d) + '</table>' +
      '<div class="dg-grand"><span>TOTAL</span><b>₹' + inr(d.finalTotal) + '</b></div><div class="dg-pay">' + payLine(d) + '</div></div></div>' +
      footer(d) + '</div>');
  }

  /* ═══ 2. MINIMAL — white space, hairlines, left aligned ═══ */
  function minimal(d) {
    var css =
      '.mn{padding:40px 44px}.mn-top{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:22px;border-bottom:1px solid #d1d5db}' +
      '.mn-top h2{margin:0;font-size:22px;font-weight:800}.mn-top p{margin:2px 0 0;color:#6b7280;font-size:12px}' +
      '.mn-inv{text-align:right}.mn-inv .big{font-size:13px;color:#6b7280;margin:0}.mn-inv .no{font-size:22px;font-weight:300;margin:0}' +
      '.mn-meta{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:20px 0;border-bottom:1px solid #e5e7eb}' +
      '.mn-meta small{color:#6b7280;font-size:11px;display:block;margin-bottom:3px}.mn-meta b{font-size:15px;font-weight:700}' +
      '.mn-t th{text-align:left;padding:14px 8px 10px;font-size:12px;color:#6b7280;font-weight:600;border-bottom:1px solid #1a1208}.mn-t th.c{text-align:center}.mn-t th.r{text-align:right}' +
      '.mn-t td{padding:12px 8px;border-bottom:1px solid #f1f1f1}' +
      '.mn-sum{display:flex;justify-content:flex-end;margin-top:20px}.mn-sum .box{min-width:260px}' +
      '.mn-grand{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #1a1208;margin-top:8px;padding-top:10px;font-size:13px}' +
      '.mn-grand b{font-size:26px;font-weight:800}.mn-pay{text-align:right;margin-top:8px;color:#6b7280}';
    return wrap(css,
      '<div class="mn"><div class="mn-top"><div style="display:flex;gap:14px;align-items:center">' + logo(d, 46) +
      '<div><h2>' + e(nm(d)) + '</h2>' + contact(d).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></div>' +
      '<div class="mn-inv"><p class="big">Invoice</p><p class="no">' + e(d.invNo) + '</p></div></div>' +
      '<div class="mn-meta"><div><small>Billed to</small><b>' + e(d.customer) + '</b>' + (d.phone ? '<div style="color:#6b7280">' + e(d.phone) + '</div>' : '') + '</div>' +
      '<div><small>Date</small><b>' + e(d.dateStr) + '</b></div></div>' +
      itemTable(d, 'mn-t') +
      '<div class="mn-sum"><div class="box"><table class="tot">' + totalsRows(d) + '</table>' +
      '<div class="mn-grand"><span>Total</span><b>₹' + inr(d.finalTotal) + '</b></div><div class="mn-pay">' + payLine(d) + '</div></div></div>' +
      footer(d, 'Thank you.') + '</div>');
  }

  /* ═══ 3. ROYAL BLUE — blue header, tinted rows, blue total panel ═══ */
  function royalBlue(d) {
    var css =
      '.rb-head{background:linear-gradient(120deg,#1e3a8a,#2563eb);color:#fff;padding:28px 36px;display:flex;justify-content:space-between;align-items:center;gap:18px}' +
      '.rb-head .sbp-script{font-size:40px}.rb-head p{margin:2px 0 0;font-size:11.5px;opacity:.85}' +
      '.rb-tag{background:#fff;color:#1e3a8a;border-radius:999px;padding:8px 18px;font-weight:900;letter-spacing:2px;font-size:13px;text-align:center}' +
      '.rb-tag small{display:block;letter-spacing:0;font-weight:700;color:#2563eb;font-size:12px;margin-top:2px}' +
      '.rb-body{padding:26px 36px;border:1px solid #dbeafe;border-top:0}' +
      '.rb-info{display:flex;gap:14px;margin-bottom:20px}.rb-info>div{flex:1;background:#eff6ff;border-left:5px solid #2563eb;border-radius:6px;padding:10px 14px}' +
      '.rb-info small{display:block;color:#2563eb;font-weight:800;font-size:11px;margin-bottom:2px}.rb-info b{font-size:15px}' +
      '.rb-t th{background:#2563eb;color:#fff;padding:10px 12px;text-align:left;font-size:12px}.rb-t th.c{text-align:center}.rb-t th.r{text-align:right}' +
      '.rb-t td{padding:10px 12px;border-bottom:1px solid #dbeafe}.rb-t tbody tr:nth-child(odd){background:#f8fbff}' +
      '.rb-sum{display:flex;justify-content:flex-end;margin-top:18px}.rb-sum .box{min-width:290px}' +
      '.rb-grand{background:#1e3a8a;color:#fff;border-radius:12px;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;margin-top:8px}' +
      '.rb-grand b{font-size:26px}.rb-pay{text-align:right;margin-top:10px;color:#475569}';
    return wrap(css,
      '<div class="rb-head"><div style="display:flex;gap:14px;align-items:center">' + logo(d, 54, 'background:#fff;padding:3px') +
      '<div><div class="sbp-script">' + e(nm(d)) + '</div>' + contact(d).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></div>' +
      '<div class="rb-tag">INVOICE<small># ' + e(d.invNo) + '</small></div></div>' +
      '<div class="rb-body"><div class="rb-info"><div><small>BILL TO</small><b>' + e(d.customer) + '</b>' + (d.phone ? '<div>' + e(d.phone) + '</div>' : '') + '</div>' +
      '<div style="max-width:200px"><small>DATE</small><b>' + e(d.dateStr) + '</b></div></div>' +
      itemTable(d, 'rb-t') +
      '<div class="rb-sum"><div class="box"><table class="tot">' + totalsRows(d) + '</table>' +
      '<div class="rb-grand"><span>Amount payable</span><b>₹' + inr(d.finalTotal) + '</b></div><div class="rb-pay">' + payLine(d) + '</div></div></div>' +
      footer(d) + '</div>');
  }

  /* ═══ 4. FOREST — green top bar, rounded info cards, pill total ═══ */
  function forest(d) {
    var css =
      '.fg{border:2px solid #166534;border-radius:18px;overflow:hidden}' +
      '.fg-bar{background:#166534;color:#fff;padding:22px 30px;display:flex;justify-content:space-between;align-items:center;gap:16px}' +
      '.fg-bar .sbp-script{font-size:40px;color:#bbf7d0}.fg-bar p{margin:1px 0 0;font-size:11.5px;opacity:.85}' +
      '.fg-bar .inv{text-align:right}.fg-bar .inv b{font-size:22px;letter-spacing:3px}.fg-bar .inv div{color:#bbf7d0;font-weight:700}' +
      '.fg-body{padding:24px 30px;background:#f0fdf4}' +
      '.fg-cards{display:flex;gap:14px;margin-bottom:18px}.fg-cards>div{flex:1;background:#fff;border:1.5px solid #bbf7d0;border-radius:14px;padding:10px 14px}' +
      '.fg-cards small{display:block;color:#166534;font-weight:800;font-size:11px}.fg-cards b{font-size:15px}' +
      '.fg-t{background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid #bbf7d0}' +
      '.fg-t th{background:#dcfce7;color:#166534;padding:10px 12px;text-align:left;font-size:12px}.fg-t th.c{text-align:center}.fg-t th.r{text-align:right}' +
      '.fg-t td{padding:10px 12px;border-top:1px solid #dcfce7}' +
      '.fg-sum{display:flex;justify-content:flex-end;margin-top:16px}.fg-sum .box{min-width:290px}' +
      '.fg-grand{background:#16a34a;color:#fff;border-radius:999px;padding:12px 22px;display:flex;justify-content:space-between;align-items:center;margin-top:8px}' +
      '.fg-grand b{font-size:24px}.fg-pay{text-align:right;margin-top:10px;color:#166534}';
    return wrap(css,
      '<div class="fg"><div class="fg-bar"><div style="display:flex;gap:14px;align-items:center">' + logo(d, 52, 'background:#fff;padding:3px') +
      '<div><div class="sbp-script">' + e(nm(d)) + '</div>' + contact(d).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></div>' +
      '<div class="inv"><b>INVOICE</b><div>#' + e(d.invNo) + '</div></div></div>' +
      '<div class="fg-body"><div class="fg-cards"><div><small>BILLED TO</small><b>' + e(d.customer) + '</b>' + (d.phone ? '<div>' + e(d.phone) + '</div>' : '') + '</div>' +
      '<div style="max-width:210px"><small>DATE</small><b>' + e(d.dateStr) + '</b></div></div>' +
      itemTable(d, 'fg-t') +
      '<div class="fg-sum"><div class="box"><table class="tot">' + totalsRows(d) + '</table>' +
      '<div class="fg-grand"><span>Total</span><b>₹' + inr(d.finalTotal) + '</b></div><div class="fg-pay">' + payLine(d) + '</div></div></div>' +
      footer(d, 'Thank you — come again! 🍪') + '</div></div>');
  }

  /* ═══ 5. ROSE — centred script name, double frame, soft pink ═══ */
  function rose(d) {
    var css =
      '.rs{border:1.5px solid #be185d;padding:7px;border-radius:6px}.rs-in{border:4px double #f9a8d4;padding:30px 34px;background:#fffafb}' +
      '.rs-top{text-align:center;padding-bottom:16px;border-bottom:1px solid #f9a8d4}' +
      '.rs-top .sbp-script{font-size:54px;color:#be185d}.rs-top p{margin:2px 0 0;font-size:11.5px;color:#9d174d}' +
      '.rs-title{text-align:center;margin:14px 0 4px;letter-spacing:6px;font-weight:800;color:#be185d;font-size:13px}' +
      '.rs-title span{display:block;letter-spacing:1px;color:#6b7280;font-weight:600;margin-top:2px}' +
      '.rs-meta{display:flex;justify-content:space-between;margin:16px 0}.rs-meta small{display:block;color:#be185d;font-weight:800;font-size:11px}.rs-meta b{font-size:15px}' +
      '.rs-t th{padding:9px 10px;text-align:left;font-size:12px;color:#be185d;border-top:1.5px solid #be185d;border-bottom:1.5px solid #be185d}.rs-t th.c{text-align:center}.rs-t th.r{text-align:right}' +
      '.rs-t td{padding:10px;border-bottom:1px dotted #f9a8d4}' +
      '.rs-sum{display:flex;justify-content:flex-end;margin-top:16px}.rs-sum .box{min-width:270px}' +
      '.rs-grand{border-top:1.5px solid #be185d;border-bottom:1.5px solid #be185d;margin-top:8px;padding:10px 0;display:flex;justify-content:space-between;align-items:center;color:#9d174d}' +
      '.rs-grand b{font-size:26px}.rs-pay{text-align:right;margin-top:8px;color:#6b7280}';
    return wrap(css,
      '<div class="rs"><div class="rs-in"><div class="rs-top">' + (d.store.logo ? '<div>' + logo(d, 56) + '</div>' : '') +
      '<div class="sbp-script">' + e(nm(d)) + '</div>' + contact(d).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div>' +
      '<div class="rs-title">INVOICE<span># ' + e(d.invNo) + '</span></div>' +
      '<div class="rs-meta"><div><small>BILLED TO</small><b>' + e(d.customer) + '</b>' + (d.phone ? '<div>' + e(d.phone) + '</div>' : '') + '</div>' +
      '<div style="text-align:right"><small>DATE</small><b>' + e(d.dateStr) + '</b></div></div>' +
      itemTable(d, 'rs-t') +
      '<div class="rs-sum"><div class="box"><table class="tot">' + totalsRows(d) + '</table>' +
      '<div class="rs-grand"><span>TOTAL</span><b>₹' + inr(d.finalTotal) + '</b></div><div class="rs-pay">' + payLine(d) + '</div></div></div>' +
      footer(d, 'With love from ' + e(nm(d)) + ' ♡') + '</div></div>');
  }

  /* ═══ 6. BOLD — huge INVOICE, black blocks, yellow accent ═══ */
  function bold(d) {
    var css =
      '.bd{border:4px solid #111}.bd-top{display:flex;border-bottom:4px solid #111}' +
      '.bd-l{flex:1;padding:22px 26px}.bd-l h1{margin:0;font-size:58px;line-height:.95;font-weight:900;letter-spacing:-1px}' +
      '.bd-l .no{display:inline-block;background:#facc15;color:#111;font-weight:900;padding:2px 10px;margin-top:8px;border:2px solid #111}' +
      '.bd-r{width:42%;background:#111;color:#fff;padding:22px 24px}.bd-r .sbp-script{font-size:38px;color:#facc15}.bd-r p{margin:2px 0 0;font-size:11.5px;opacity:.8}' +
      '.bd-meta{display:flex;border-bottom:4px solid #111}.bd-meta>div{flex:1;padding:12px 26px}.bd-meta>div+div{border-left:4px solid #111;max-width:230px}' +
      '.bd-meta small{display:block;font-weight:900;font-size:11px}.bd-meta b{font-size:16px}' +
      '.bd-t th{background:#111;color:#fff;padding:10px 12px;text-align:left;font-size:12px}.bd-t th.c{text-align:center}.bd-t th.r{text-align:right}' +
      '.bd-t td{padding:10px 12px;border-bottom:2px solid #111;font-weight:600}' +
      '.bd-bot{display:flex;border-top:0}.bd-bot .l{flex:1;padding:16px 26px;border-right:4px solid #111}.bd-bot .rr{width:50%}' +
      '.bd-grand{background:#facc15;border-top:4px solid #111;padding:14px 22px;display:flex;justify-content:space-between;align-items:center;font-weight:900}' +
      '.bd-grand b{font-size:32px}.bd-tot{padding:14px 22px 6px}.bd-pay{padding:8px 22px 14px;text-align:right}' +
      '.bd-ft{padding:0 26px 20px}';
    return wrap(css,
      '<div class="bd"><div class="bd-top"><div class="bd-l"><h1>INVOICE</h1><span class="no">#' + e(d.invNo) + '</span></div>' +
      '<div class="bd-r">' + logo(d, 44, 'background:#fff;padding:3px;margin-bottom:6px') + '<div class="sbp-script">' + e(nm(d)) + '</div>' +
      contact(d).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></div>' +
      '<div class="bd-meta"><div><small>BILL TO</small><b>' + e(d.customer) + '</b>' + (d.phone ? '<div>' + e(d.phone) + '</div>' : '') + '</div>' +
      '<div><small>DATE</small><b>' + e(d.dateStr) + '</b></div></div>' +
      itemTable(d, 'bd-t') +
      '<div class="bd-bot"><div class="l">' + (qrBlock(d) || '<div style="opacity:.6;font-size:12px">Thank you for shopping with us.</div>') + '</div>' +
      '<div class="rr"><div class="bd-tot"><table class="tot">' + totalsRows(d) + '</table></div>' +
      '<div class="bd-grand"><span>TOTAL</span><b>₹' + inr(d.finalTotal) + '</b></div><div class="bd-pay">' + payLine(d) + '</div></div></div>' +
      '</div><div class="bd-ft">' + (d.store.seal ? sealBlock(d) : '') + '<div class="sbp-thanks">Thank you for your visit! ☕🍪</div></div>');
  }

  /* ═══ 7. RECEIPT 80mm — thermal-paper style ═══ */
  function receipt(d) {
    var rows = d.items.map(function (i) {
      return '<div class="rc-it"><div>' + e(i.name) + '</div><div class="rc-line"><span>' + e(i.qty) + ' × ' + money(i.price) + '</span><b>' + money(i.total) + '</b></div></div>';
    }).join('');
    var tr = totalsRows(d);
    var css =
      '@page{size:80mm auto;margin:3mm}' +
      '.sbp{max-width:74mm;font-family:"Courier New",ui-monospace,monospace;font-size:12px;color:#000;padding:0}' +
      '.rc{text-align:center}.rc .sbp-script{font-size:34px;font-family:var(--font-head,"Sacramento",cursive)}' +
      '.rc p{margin:1px 0;font-size:11px}.rc-hr{border:0;border-top:1px dashed #000;margin:8px 0}' +
      '.rc-row{display:flex;justify-content:space-between;text-align:left;font-size:11.5px}' +
      '.rc-it{text-align:left;margin-bottom:6px}.rc-line{display:flex;justify-content:space-between}' +
      '.rc .tot td{padding:2px 0;font-size:12px}.rc .neg td,.rc .warn td{color:#000}' +
      '.rc-grand{display:flex;justify-content:space-between;font-size:18px;font-weight:900;border-top:2px solid #000;border-bottom:2px solid #000;padding:5px 0;margin:6px 0}' +
      '.rc-pay{text-align:left;font-size:12px}.rc .dueTxt,.rc .okTxt{color:#000}' +
      '.rc .sbp-qr img{width:100px;height:100px}.rc .sbp-foot{justify-content:center;margin-top:10px}';
    return wrap(css,
      '<div class="rc">' + (d.store.logo ? logo(d, 40) : '') + '<div class="sbp-script">' + e(nm(d)) + '</div>' +
      contact(d).map(function (x) { return '<p>' + x + '</p>'; }).join('') +
      '<hr class="rc-hr"><div class="rc-row"><span>Bill #' + e(d.invNo) + '</span><span>' + e(d.dateStr) + '</span></div>' +
      '<div class="rc-row"><span>' + e(d.customer) + '</span><span>' + e(d.phone) + '</span></div><hr class="rc-hr">' +
      rows + '<hr class="rc-hr"><table class="tot">' + tr + '</table>' +
      '<div class="rc-grand"><span>TOTAL</span><span>₹' + inr(d.finalTotal) + '</span></div>' +
      '<div class="rc-pay">' + payLine(d) + '</div><hr class="rc-hr">' +
      '<div class="sbp-foot">' + (qrBlock(d) || '') + '</div><div class="sbp-thanks" style="margin-top:6px;padding-top:0">Thank you! Visit again ☕🍪</div></div>');
  }

  var MAP = { 'dark-gold': darkGold, 'minimal-white': minimal, 'royal-blue': royalBlue, 'forest-green': forest, 'rose-elegant': rose, 'bold-black': bold, 'receipt': receipt };

  window.SBPrint = {
    LIST: LIST,
    render: function (id, d) {
      d = d || {};
      d.items = d.items || [];
      d.store = d.store || {};
      ['subtotal', 'discount', 'oldDue', 'finalTotal', 'paid', 'due'].forEach(function (k) { d[k] = Number(d[k]) || 0; });
      return (MAP[id] || darkGold)(d);
    },
    /* store settings se GST breakup nikalo (invoice + history dono me same hisab) */
    gstFrom: function (store, subtotal, discount) {
      var rate = parseFloat(store && store.gstRate) || 0;
      if (!rate) return null;
      var sale = Math.max(subtotal - discount, 0);
      var inclusive = !(store && store.gstInclusive === 'no');
      var taxable = inclusive ? sale / (1 + rate / 100) : sale;
      var tax = inclusive ? sale - taxable : sale * (rate / 100);
      return { rate: rate, taxable: taxable, cgst: tax / 2, sgst: tax / 2 };
    },
    getSaved: function () { try { return localStorage.getItem('sb_print_tpl') || 'dark-gold'; } catch (x) { return 'dark-gold'; } },
    save: function (id) { try { localStorage.setItem('sb_print_tpl', id); } catch (x) {} }
  };
})();
