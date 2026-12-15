/* ═══════════════════════════════════════════════════════════
   SURJYA BAKERY — PDF invoice designs (jsPDF)
   invoice.html aur history.html dono yehi use karte hain, taaki
   dono jagah chuna hua design hi PDF me aaye.
   generatePDF(data, templateId?) -> jsPDF doc
   ═══════════════════════════════════════════════════════════ */
// ── PDF Generators per template ──
function generatePDF(data, tpl) {
    const { jsPDF } = window.jspdf;
    // tpl na diya ho to invoice page ka chuna hua, warna saved Print Design
    const selectedTemplate = tpl || (typeof window.__pdfTemplate === "function" ? window.__pdfTemplate() : "dark-gold");
    const { invNo, customer, phone, items, subtotal, oldDue, discount, finalTotal, paid, due, store, address, dateStr } = data;

    switch (selectedTemplate) {
        case "dark-gold":    return pdf_DarkGold(jsPDF, data);
        case "minimal-white":return pdf_Minimal(jsPDF, data);
        case "royal-blue":   return pdf_RoyalBlue(jsPDF, data);
        case "forest-green": return pdf_Forest(jsPDF, data);
        case "rose-elegant": return pdf_Rose(jsPDF, data);
        case "bold-black":   return pdf_Bold(jsPDF, data);
        default:             return pdf_DarkGold(jsPDF, data);
    }
}

/* ── Shared branding helpers: Logo / GST / Seal+Signature ── */
function _addLogo(doc, d, x, y, size, withBg) {
    if (!d.logo) return;
    try {
        if (withBg) { doc.setFillColor(255,255,255); doc.roundedRect(x-1.2, y-1.2, size+2.4, size+2.4, 1.5, 1.5, "F"); }
        doc.addImage(d.logo, "JPEG", x, y, size, size);
    } catch(e) {}
}
function _addSealSignature(doc, d, x, y, labelColor) {
    if (d.seal) {
        try { doc.addImage(d.seal, "JPEG", x, y, 32, 17); } catch(e) {}
    }
    doc.setFontSize(6.5); doc.setFont("helvetica","normal");
    doc.setTextColor(...(labelColor || [140,130,115]));
    doc.text("Authorized Signatory", x+16, y+21, {align:"center"});
}

function formatINR(n) {
    return Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function _addWatermark(doc, d) {
    try {
        const label = d.due > 0 ? "DUE" : "PAID";
        const color = d.due > 0 ? [220,38,38] : [22,163,74];
        doc.saveGraphicsState();
        doc.setGState(new doc.GState({ opacity: 0.09 }));
        doc.setTextColor(...color);
        doc.setFontSize(60);
        doc.setFont("helvetica", "bold");
        doc.text(label, 74, 120, { angle: 35, align: "center" });
        doc.restoreGraphicsState();
    } catch(e) { /* GState not supported in this jsPDF build — skip watermark gracefully */ }
}

// Ensure there's enough room left on the page for totals + footer;
// if not, start a fresh page so nothing gets cut off on long carts.

// Totals ko sirf utni jagah chahiye jitni sach me lagti hai (pehle 55mm maanta tha,
// isliye lambe bill me page 1 ka aadha hissa khaali chhoot jata tha).
function _totalsHeight(d) {
    let h = 20;
    if (d.discount > 0) h += 5;
    if (d.oldDue > 0) h += 5;
    if (d.gstRate > 0) h += 15;
    return h;
}

// QR / seal / thank-you footer: jagah ho to usi page par, warna naye page par (kate bina).
function _footerStart(doc, d, contentEndY) {
    const need = (d.qr ? 32 : (d.seal ? 26 : 6)) + 8;
    if (contentEndY + 12 + need > 205) { doc.addPage(); return 15; }
    return contentEndY + 12;
}

function _ensureSpace(doc, y, needed) {
    if (y + needed > 195) { doc.addPage(); return 15; }
    return y;
}

function _addUpiQr(doc, d, x, y, labelColor) {
    if (!d.qr) return;
    try { doc.addImage(d.qr, "PNG", x, y, 24, 24); } catch(e) {}
    doc.setFontSize(6.5); doc.setFont("helvetica","normal");
    doc.setTextColor(...(labelColor || [140,130,115]));
    doc.text("Scan & Pay Due", x+12, y+28, {align:"center"});
}

/* ── Template 1: Dark Gold ── */
function pdf_DarkGold(jsPDF, d) {
    const doc = new jsPDF({ unit:"mm", format:"a5" });
    doc.setFillColor(26,18,8); doc.rect(0,0,148,22,"F");
    doc.setFillColor(200,134,10); doc.rect(0,0,5,22,"F");
    const lx = d.logo ? 28 : 12;
    _addLogo(doc, d, 9, 3, 16, true);
    doc.setTextColor(255,255,255); doc.setFontSize(13); doc.setFont("helvetica","bold");
    doc.text("INVOICE", lx, 10);
    doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(`# ${d.invNo}`, lx, 16);
    doc.setFontSize(10); doc.setFont("helvetica","bold"); doc.text(d.store, 144, 10, {align:"right"});
    doc.setFontSize(7); doc.setFont("helvetica","normal"); if(d.address) doc.text(d.address, 144, 15, {align:"right"});
    if(d.gst) { doc.setFontSize(6.5); doc.text(`GSTIN: ${d.gst}`, 144, 19.5, {align:"right"}); }
    doc.setTextColor(26,18,8);
    doc.setFontSize(9); doc.setFont("helvetica","bold"); doc.text("Bill To", 10, 30);
    doc.setFont("helvetica","normal"); doc.text(d.customer, 10, 36);
    if(d.phone) doc.text(d.phone, 10, 41);
    doc.setFont("helvetica","bold"); doc.text("Date", 138, 30, {align:"right"});
    doc.setFont("helvetica","normal"); doc.text(d.dateStr, 138, 36, {align:"right"});
    _autoTable(doc, d, 46, [26,18,8], [255,255,255]);
    let y = doc.lastAutoTable.finalY + 6;
    y = _ensureSpace(doc, y, _totalsHeight(d));
    const contentEndY = _totals(doc, d, y, [200,134,10]);
    let footerY = _footerStart(doc, d, contentEndY);
    if (d.qr) _addUpiQr(doc, d, 10, footerY, [140,130,115]);
    if (d.seal) _addSealSignature(doc, d, 104, footerY, [140,130,115]);
    footerY += d.qr ? 32 : (d.seal ? 26 : 6);
    doc.setTextColor(156,142,122); doc.setFontSize(7);
    doc.text(`Thank you for visiting ${d.store}!`, 74, footerY, {align:"center"});
    _addWatermark(doc, d);
    return doc;
}

/* ── Template 2: Minimal White ── */
function pdf_Minimal(jsPDF, d) {
    const doc = new jsPDF({ unit:"mm", format:"a5" });
    doc.setDrawColor(200,134,10); doc.setLineWidth(1.2);
    doc.line(10, 8, 138, 8);
    _addLogo(doc, d, 122, 3, 16, false);
    doc.setTextColor(26,18,8); doc.setFontSize(18); doc.setFont("helvetica","bold");
    doc.text(d.store, 10, 17);
    doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.setTextColor(156,142,122);
    doc.text(`Invoice #${d.invNo}  •  ${d.dateStr}`, 10, 23);
    if(d.gst) { doc.setFontSize(7); doc.text(`GSTIN: ${d.gst}`, 10, 28); }
    doc.setLineWidth(0.2); doc.setDrawColor(220,215,210);
    doc.line(10, 31, 138, 31);
    doc.setTextColor(26,18,8); doc.setFontSize(9); doc.setFont("helvetica","bold");
    doc.text(d.customer, 10, 38); doc.setFont("helvetica","normal"); doc.setFontSize(8);
    if(d.phone) doc.text(d.phone, 10, 43);
    _autoTable(doc, d, 49, [245,240,235], [26,18,8], true);
    let y = doc.lastAutoTable.finalY + 6;
    y = _ensureSpace(doc, y, _totalsHeight(d));
    const contentEndY = _totals(doc, d, y, [200,134,10]);
    let footerY = _footerStart(doc, d, contentEndY);
    if (d.qr) _addUpiQr(doc, d, 10, footerY, [140,130,115]);
    if (d.seal) _addSealSignature(doc, d, 104, footerY, [140,130,115]);
    footerY += d.qr ? 32 : (d.seal ? 26 : 4);
    doc.setDrawColor(200,134,10); doc.setLineWidth(0.8);
    doc.line(10, footerY, 138, footerY);
    doc.setTextColor(156,142,122); doc.setFontSize(7);
    doc.text(`Thank you! — ${d.store}`, 74, footerY+5, {align:"center"});
    _addWatermark(doc, d);
    return doc;
}

/* ── Template 3: Royal Blue ── */
function pdf_RoyalBlue(jsPDF, d) {
    const doc = new jsPDF({ unit:"mm", format:"a5" });
    doc.setFillColor(30,58,95); doc.rect(0,0,148,26,"F");
    doc.setFillColor(59,130,246); doc.rect(0,23,148,3,"F");
    const lx = d.logo ? 26 : 10;
    _addLogo(doc, d, 8, 4, 16, true);
    doc.setTextColor(255,255,255); doc.setFontSize(14); doc.setFont("helvetica","bold");
    doc.text("INVOICE", lx, 12);
    doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(`#${d.invNo}`, lx, 18);
    doc.setFontSize(10); doc.setFont("helvetica","bold"); doc.text(d.store, 144, 12, {align:"right"});
    doc.setFontSize(7); doc.setFont("helvetica","normal"); if(d.address) doc.text(d.address,144,18,{align:"right"});
    if(d.gst) { doc.setFontSize(6.5); doc.text(`GSTIN: ${d.gst}`, 144, 22.5, {align:"right"}); }
    doc.setTextColor(30,58,95);
    doc.setFontSize(9); doc.setFont("helvetica","bold"); doc.text("Customer:", 10, 35);
    doc.setFont("helvetica","normal"); doc.text(d.customer, 35, 35);
    if(d.phone) doc.text(d.phone, 35, 40);
    doc.setFont("helvetica","bold"); doc.text("Date:", 105, 35);
    doc.setFont("helvetica","normal"); doc.text(d.dateStr, 118, 35);
    _autoTable(doc, d, 46, [30,58,95], [255,255,255]);
    let y = doc.lastAutoTable.finalY + 6;
    y = _ensureSpace(doc, y, _totalsHeight(d));
    const contentEndY = _totals(doc, d, y, [59,130,246]);
    let footerY = _footerStart(doc, d, contentEndY);
    if (d.qr) _addUpiQr(doc, d, 10, footerY, [225,232,245]);
    if (d.seal) _addSealSignature(doc, d, 104, footerY, [225,232,245]);
    footerY += d.qr ? 32 : (d.seal ? 26 : 6);
    doc.setFillColor(30,58,95); doc.rect(0, footerY-4, 148, 8, "F");
    doc.setTextColor(255,255,255); doc.setFontSize(7);
    doc.text(`Thank you for your business! — ${d.store}`, 74, footerY+1, {align:"center"});
    _addWatermark(doc, d);
    return doc;
}

/* ── Template 4: Forest Green ── */
function pdf_Forest(jsPDF, d) {
    const doc = new jsPDF({ unit:"mm", format:"a5" });
    doc.setFillColor(20,83,45); doc.rect(0,0,148,24,"F");
    doc.setFillColor(34,197,94); doc.rect(0,21,148,3,"F");
    const lx = d.logo ? 26 : 10;
    _addLogo(doc, d, 8, 3, 15, true);
    doc.setTextColor(255,255,255); doc.setFontSize(13); doc.setFont("helvetica","bold");
    doc.text("BILL / INVOICE", lx, 11);
    doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.text(`#${d.invNo}  •  ${d.dateStr}`, lx, 17);
    doc.setFontSize(9); doc.setFont("helvetica","bold"); doc.text(d.store, 144, 11, {align:"right"});
    doc.setFontSize(7); doc.setFont("helvetica","normal"); if(d.address) doc.text(d.address,144,17,{align:"right"});
    if(d.gst) { doc.setFontSize(6.5); doc.text(`GSTIN: ${d.gst}`, 144, 21.5, {align:"right"}); }
    doc.setTextColor(20,83,45); doc.setFontSize(9); doc.setFont("helvetica","bold");
    doc.text(d.customer, 10, 33); doc.setFont("helvetica","normal"); doc.setFontSize(8);
    if(d.phone) doc.text(d.phone, 10, 38);
    _autoTable(doc, d, 44, [20,83,45], [255,255,255]);
    let y = doc.lastAutoTable.finalY + 6;
    y = _ensureSpace(doc, y, _totalsHeight(d));
    const contentEndY = _totals(doc, d, y, [22,163,74]);
    let footerY = _footerStart(doc, d, contentEndY);
    if (d.qr) _addUpiQr(doc, d, 10, footerY, [140,130,115]);
    if (d.seal) _addSealSignature(doc, d, 104, footerY, [140,130,115]);
    footerY += d.qr ? 32 : (d.seal ? 26 : 4);
    doc.setTextColor(156,142,122); doc.setFontSize(7);
    doc.text(d.store + "  - Thank you!", 74, footerY, {align:"center"});
    _addWatermark(doc, d);
    return doc;
}

/* ── Template 5: Rose Elegant ── */
function pdf_Rose(jsPDF, d) {
    const doc = new jsPDF({ unit:"mm", format:"a5" });
    doc.setFillColor(255,241,242); doc.rect(0,0,148,210,"F");
    doc.setFillColor(190,18,60); doc.rect(0,0,148,8,"F");
    doc.setFillColor(253,164,175); doc.rect(0,8,148,3,"F");
    _addLogo(doc, d, 8, 12, 14, true);
    doc.setTextColor(190,18,60); doc.setFontSize(16); doc.setFont("helvetica","bold");
    doc.text(d.store.toUpperCase(), 74, 22, {align:"center"});
    doc.setFontSize(7); doc.setFont("helvetica","normal"); doc.setTextColor(156,142,122);
    doc.text("INVOICE", 74, 28, {align:"center"});
    doc.setDrawColor(253,164,175); doc.setLineWidth(0.5);
    doc.line(20, 31, 128, 31);
    doc.setTextColor(26,18,8); doc.setFontSize(8); doc.setFont("helvetica","bold");
    doc.text(`Invoice: ${d.invNo}`, 10, 38); doc.setFont("helvetica","normal");
    doc.text(d.customer, 10, 44); if(d.phone) doc.text(d.phone, 10, 49);
    if(d.gst) { doc.setFontSize(7); doc.text(`GSTIN: ${d.gst}`, 10, 54); }
    doc.setFont("helvetica","bold"); doc.text(d.dateStr, 138, 38, {align:"right"});
    _autoTable(doc, d, 58, [190,18,60], [255,255,255], false, [255,236,239]);
    let y = doc.lastAutoTable.finalY + 6;
    y = _ensureSpace(doc, y, _totalsHeight(d));
    const contentEndY = _totals(doc, d, y, [190,18,60]);
    let footerY = _footerStart(doc, d, contentEndY);
    if (d.qr) _addUpiQr(doc, d, 20, footerY, [190,18,60]);
    if (d.seal) _addSealSignature(doc, d, 96, footerY, [190,18,60]);
    footerY += d.qr ? 32 : (d.seal ? 26 : 6);
    doc.setDrawColor(253,164,175); doc.line(20, footerY, 128, footerY);
    doc.setTextColor(190,18,60); doc.setFontSize(7);
    doc.text(`With love - ${d.store}`, 74, footerY+5, {align:"center"});
    _addWatermark(doc, d);
    return doc;
}

/* ── Template 6: Bold Black ── */
function pdf_Bold(jsPDF, d) {
    const doc = new jsPDF({ unit:"mm", format:"a5" });
    doc.setFillColor(0,0,0); doc.rect(0,0,148,28,"F");
    doc.setFillColor(250,204,21); doc.rect(0,25,148,6,"F");
    const lx = d.logo ? 30 : 10;
    _addLogo(doc, d, 8, 4, 18, true);
    doc.setTextColor(255,255,255); doc.setFontSize(20); doc.setFont("helvetica","bold");
    doc.text("INVOICE", lx, 16);
    doc.setFontSize(7); doc.setFont("helvetica","normal"); doc.setTextColor(156,156,156);
    doc.text(`#${d.invNo}`, lx, 22);
    doc.setTextColor(0,0,0); doc.setFontSize(9); doc.setFont("helvetica","bold");
    doc.text(d.store, 144, 22, {align:"right"});
    doc.setTextColor(26,18,8); doc.setFontSize(11); doc.setFont("helvetica","bold");
    doc.text(d.customer.toUpperCase(), 10, 40);
    doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.setTextColor(100,100,100);
    if(d.phone) doc.text(d.phone, 10, 46);
    if(d.gst) { doc.setFontSize(7); doc.text(`GSTIN: ${d.gst}`, 10, 51); }
    doc.setFont("helvetica","bold"); doc.setTextColor(26,18,8); doc.text(d.dateStr, 138, 40, {align:"right"});
    _autoTable(doc, d, 56, [0,0,0], [255,255,255]);
    let y = doc.lastAutoTable.finalY + 6;
    y = _ensureSpace(doc, y, _totalsHeight(d));
    const contentEndY = _totals(doc, d, y, [202,138,4]);
    let footerY = _footerStart(doc, d, contentEndY);
    if (d.qr) _addUpiQr(doc, d, 10, footerY, [90,90,90]);
    if (d.seal) _addSealSignature(doc, d, 104, footerY, [90,90,90]);
    footerY += d.qr ? 32 : (d.seal ? 26 : 6);
    doc.setFillColor(0,0,0); doc.rect(0, footerY-4, 148, 8, "F");
    doc.setFillColor(250,204,21); doc.rect(0, footerY-4, 5, 8, "F");
    doc.setTextColor(255,255,255); doc.setFontSize(7);
    doc.text(`THANK YOU — ${d.store.toUpperCase()}`, 74, footerY+1, {align:"center"});
    _addWatermark(doc, d);
    return doc;
}

/* ── Shared helpers ── */
function _autoTable(doc, d, startY, headFill, headText, lightHead=false, altColor=null) {
    const rows = d.items.map(i => [
        i.name, String(i.qty),
        `Rs.${formatINR(i.price)}`,
        `Rs.${formatINR(i.total)}`
    ]);
    doc.autoTable({
        startY, head: [["Item","Qty","Rate","Total"]], body: rows,
        theme: "striped",
        headStyles: {
            fillColor: lightHead ? [245,240,235] : headFill,
            textColor: lightHead ? [26,18,8] : headText,
            fontSize: 8, fontStyle: "bold"
        },
        bodyStyles: { fontSize: 8 },
        alternateRowStyles: altColor ? { fillColor: altColor } : {},
        columnStyles: { 0:{cellWidth:60}, 1:{halign:"center"}, 2:{halign:"right"}, 3:{halign:"right",fontStyle:"bold"} },
        margin: { left:10, right:10 }
    });
}

function _totals(doc, d, y, accentColor) {
    doc.setFontSize(8); doc.setTextColor(156,142,122); doc.setFont("helvetica","normal");
    if(d.discount > 0) { doc.text("Discount:", 90, y); doc.text(`-Rs.${formatINR(d.discount)}`, 138, y, {align:"right"}); y+=5; }
    if(d.oldDue   > 0) { doc.text("Old Due:",  90, y); doc.text(`+Rs.${formatINR(d.oldDue)}`,   138, y, {align:"right"}); y+=5; }

    // GST tax breakup (only if a rate is configured in Settings)
    if (d.gstRate > 0) {
        const saleValue = Math.max((d.subtotal || 0) - (d.discount || 0), 0);
        const taxable   = d.gstInclusive === "no" ? saleValue : saleValue / (1 + d.gstRate / 100);
        const taxAmt    = d.gstInclusive === "no" ? saleValue * (d.gstRate / 100) : saleValue - taxable;
        const half      = taxAmt / 2;
        doc.text("Taxable Value:", 90, y); doc.text(`Rs.${formatINR(taxable)}`, 138, y, {align:"right"}); y += 5;
        doc.text(`CGST @ ${(d.gstRate/2).toFixed(1)}%:`, 90, y); doc.text(`Rs.${formatINR(half)}`, 138, y, {align:"right"}); y += 5;
        doc.text(`SGST @ ${(d.gstRate/2).toFixed(1)}%:`, 90, y); doc.text(`Rs.${formatINR(half)}`, 138, y, {align:"right"}); y += 5;
    }

    doc.setDrawColor(...accentColor); doc.setLineWidth(0.4); doc.line(10, y+2, 138, y+2);
    doc.setFontSize(13); doc.setFont("helvetica","bold"); doc.setTextColor(...accentColor);
    doc.text(`Rs.${formatINR(d.finalTotal)}`, 138, y+10, {align:"right"});
    doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.setTextColor(26,18,8);
    doc.text(`Paid: Rs.${formatINR(d.paid)}`, 10, y+10);
    if(d.due > 0) {
        doc.setTextColor(220,38,38); doc.text(`Balance Due: Rs.${formatINR(d.due)}`, 10, y+16);
    } else {
        doc.setTextColor(22,163,74); doc.text("Paid in Full", 10, y+16);
    }
    return y + 16; // bottom-most y actually used, so callers can position the footer safely
}

