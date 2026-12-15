/* ══════════════════════════════════════════════════════════
   Surjya Bakery — shared Firebase Auth helpers (Path A)
   Har protected page me load hota hai. Page ka apna
   firebase.initializeApp() ke baad ye khud auth check karta hai.
   Asli security Firestore Rules se aati hai (firestore.rules);
   ye file sirf login/role ko UI me sync rakhti hai.
   ══════════════════════════════════════════════════════════ */
window.SB_DOMAIN = "surjya.app";
window.SB_SESSION_KEYS = ["loggedIn", "userRole", "staffId", "staffName", "userUid"];

window.sbToEmail = function (id) {
  id = String(id || "").trim().toLowerCase();
  return id.indexOf("@") > -1 ? id : id + "@" + window.SB_DOMAIN;
};

window.sbClearSession = function () {
  window.SB_SESSION_KEYS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
};

window.sbLogout = function () {
  window.sbClearSession();
  var go = function () { window.location.replace("index.html"); };
  try { firebase.auth().signOut().then(go, go); } catch (e) { go(); }
};

// Role ko Firestore ke users/{uid} se sync karo (localStorage sirf UI hint hai)
window.sbSyncSession = async function (user) {
  var snap = await firebase.firestore().collection("users").doc(user.uid).get();
  var d = snap.exists ? snap.data() : null;
  if (!d || d.active !== true) throw new Error("NO_ACCESS");
  localStorage.setItem("loggedIn", "true");
  localStorage.setItem("userRole", d.role);
  localStorage.setItem("userUid", user.uid);
  if (d.role === "staff" && d.empId) {
    localStorage.setItem("staffId", d.empId);
    localStorage.setItem("staffName", d.name || "Staff");
  } else {
    localStorage.removeItem("staffId");
    localStorage.removeItem("staffName");
  }
  return d;
};

(function guard() {
  if (window.SB_PUBLIC_PAGE) return;
  // Fast gate: login hi nahi hua toh turant bhejo
  if (localStorage.getItem("loggedIn") !== "true") { window.location.replace("index.html"); return; }

  var tries = 0;
  (function waitForApp() {
    if (!(window.firebase && firebase.apps && firebase.apps.length && firebase.auth)) {
      if (++tries > 100) return;            // ~5 sec
      return setTimeout(waitForApp, 50);
    }
    firebase.auth().onAuthStateChanged(async function (user) {
      if (!user) { window.sbClearSession(); window.location.replace("index.html"); return; }
      try {
        var d = await window.sbSyncSession(user);
        var page = location.pathname.split("/").pop();
        if (d.role === "staff" && (page === "settings.html" || page === "employees.html")) {
          window.location.replace("dashboard.html");
        }
      } catch (e) {
        if (e && e.message === "NO_ACCESS") {
          window.sbClearSession();
          try { await firebase.auth().signOut(); } catch (_) {}
          window.location.replace("index.html");
        }
        // network error: offline me user ko mat nikalo
      }
    });
  })();
})();


/* ══ Shared business helpers ══ */
// Stock badhao/ghatao (naam se item dhundta hai). Offline me bhi chalta hai, kabhi 0 se neeche nahi jata.
window.sbAdjustStock = async function (lines, sign) {
  var db = firebase.firestore();
  for (var i = 0; i < (lines || []).length; i++) {
    var l = lines[i], qty = parseFloat(l && l.qty) || 0;
    if (!l || !l.name || qty <= 0) continue;
    try {
      var q = await db.collection("items").where("name", "==", l.name).limit(1).get();
      if (q.empty) continue;
      var cur = parseFloat(q.docs[0].data().stock);
      if (isNaN(cur)) continue;                       // stock track nahi hota
      await q.docs[0].ref.update({ stock: Math.max(0, cur + sign * qty) });
    } catch (e) { console.warn("stock update failed:", l.name, e); }
  }
};
window.sbDeductStock = function (lines) { return window.sbAdjustStock(lines, -1); };
window.sbRestoreStock = function (lines) { return window.sbAdjustStock(lines, +1); };

// Delivered bill save + stock ghatao (invoice/cart dono yahi use karte hain)
window.sbAddDeliveredOrder = async function (data) {
  data.stockDeducted = true;
  var ref = await firebase.firestore().collection("orders").add(data);
  window.sbDeductStock(data.items || []);
  window.sbPostOrderToLedger(ref.id, data).catch(function (e) { console.warn("ledger post failed:", e); });
  return ref;
};

// Invoice number: sab pages ek hi counter (settings/invoice_counter) se: SB/2026-27/0001
window.sbNextInvNo = function () {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1, s = m >= 4 ? y : y - 1;
  var fy = s + "-" + String((s + 1) % 100).padStart(2, "0");
  var db = firebase.firestore(), ref = db.collection("settings").doc("invoice_counter");
  return db.runTransaction(async function (t) {
    var doc = await t.get(ref), count = 1;
    if (doc.exists && doc.data().fy === fy) count = (doc.data().count || 0) + 1;
    t.set(ref, { fy: fy, count: count }, { merge: true });
    return "SB/" + fy + "/" + String(count).padStart(4, "0");
  });
};

// WhatsApp number: sirf digits, last 10 le kar 91 lagao (spaces, +91, 0 sab chalega)
window.sbWaPhone = function (p) {
  var d = String(p || "").replace(/\D/g, "");
  if (d.length > 10) d = d.slice(-10);
  return d.length === 10 ? "91" + d : d;
};

// ── Subscription helpers (UTC-safe dates; duplicate order se bachne ke liye transaction) ──
window.sbAddDays = function (iso, n) {
  var p = String(iso).split("-").map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
};
window.sbAddMonths = function (iso, n) {     // 31 Jan + 1 month = 28/29 Feb (3 Mar nahi)
  var p = String(iso).split("-").map(Number);
  var last = new Date(Date.UTC(p[0], p[1] - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(p[0], p[1] - 1 + n, Math.min(p[2], last))).toISOString().slice(0, 10);
};
// Subscription ko "aaj ke liye claim" karo: agar kisi aur ne pehle claim kar liya toh false
window.sbClaimSubscription = function (id, today, nextStr) {
  var db = firebase.firestore(), ref = db.collection("subscriptions").doc(id);
  return db.runTransaction(async function (t) {
    var d = await t.get(ref);
    if (!d.exists) return false;
    var nd = d.data().nextDate || today;
    if (nd > today) return false;
    t.update(ref, { nextDate: nextStr });
    return true;
  });
};

// Asli bikri = bill total - purana baaki (oldDue). Purana baaki pehle hi pichhle bill me gin chuka hota hai.
window.sbSaleValue = function (o) {
  return Math.max((parseFloat(o && o.total) || 0) - (parseFloat(o && o.oldDue) || 0), 0);
};

/* ══ Automatic customer ledger (udhaar) ══
   Bill se jo paisa baaki bacha woh customer ke ledger me apne aap chadh jata hai:
   ledger change = bikri (total - oldDue) - jitna paisa mila (paid, total tak).
   Isse ledger ka balance hamesha: purana balance + nayi bikri - mila hua paisa. */
window.sbIsWalkIn = function (name) { return !String(name || "").trim() || /^walk[\s-]?in/i.test(String(name).trim()); };

window.sbFindCustomer = async function (name, phone, create) {
  var db = firebase.firestore();
  var list = (await db.collection("customers").get()).docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
  var p = String(phone || "").replace(/\D/g, "").slice(-10), n = String(name || "").trim().toLowerCase(), m = null, ambiguous = false;
  if (p.length === 10) m = list.find(function (c) { return String(c.phone || "").replace(/\D/g, "").slice(-10) === p; }) || null;
  if (!m && n) {
    var same = list.filter(function (c) { return String(c.name || "").trim().toLowerCase() === n; });
    if (same.length === 1) m = same[0]; else if (same.length > 1) ambiguous = true;
  }
  if (m) return m;
  if (!create || ambiguous || !n) return null;
  var rec = { name: String(name).trim(), phone: String(phone || "").trim(), openingDue: 0, auto: true,
              createdAt: firebase.firestore.FieldValue.serverTimestamp() };
  var ref = await db.collection("customers").add(rec);
  return { id: ref.id, name: rec.name, phone: rec.phone };
};

// amount > 0 = customer ko dena hai (debit), amount < 0 = customer ne diya (credit)
window.sbLedgerPost = async function (cust, amount, note) {
  amount = Math.round((parseFloat(amount) || 0) * 100) / 100;
  if (!cust || Math.abs(amount) < 0.01) return;
  await firebase.firestore().collection("ledger").add({
    customerId: cust.id, customerName: cust.name || "", phone: cust.phone || "",
    type: amount > 0 ? "debit" : "credit", amount: Math.abs(amount), note: note || "", auto: true,
    date: new Date().toLocaleDateString("en-GB"),
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  });
  window.sbPublishPortal(cust.id, false).catch(function () {});   // link bana hua hai toh balance taaza karo
};

window.sbPostOrderToLedger = async function (orderId, o) {
  if (!o || o.ledgerPosted) return;
  // Naam khaali/Walk-in ho par phone kisi ledger customer se match kare to wahi customer maano
  // (warna invoice me purana baaki dikh jata tha par naya udhaar ledger me chadhta hi nahi tha)
  var walk = window.sbIsWalkIn(o.customer);
  if (walk) {
    var hit = String(o.phone || "").replace(/\D/g, "").length >= 10 ? await window.sbFindCustomer("", o.phone, false) : null;
    if (!hit) return;
    o = Object.assign({}, o, { customer: hit.name });
  }
  var total = parseFloat(o.total) || 0, paid = Math.min(parseFloat(o.paid) || 0, total);
  var net = Math.round((window.sbSaleValue(o) - paid) * 100) / 100;
  if (Math.abs(net) < 0.01) return;                        // poora paid -> ledger me kuch nahi
  var cust = await window.sbFindCustomer(o.customer, o.phone, net > 0);
  if (!cust) return;
  var ref = o.invNo ? o.invNo : "#" + String(orderId).slice(-6).toUpperCase();
  await window.sbLedgerPost(cust, net, net > 0 ? "Bill " + ref + " (baaki)" : "Bill " + ref + " (purana baaki jama)");
  await firebase.firestore().collection("orders").doc(orderId).update({ ledgerPosted: true, ledgerCustomerId: cust.id, ledgerNet: net });
};

// Bill delete/cancel: ledger me jo chadha tha woh wapas ulta
window.sbReverseOrderLedger = async function (o) {
  if (!o || !o.ledgerPosted || !o.ledgerNet || !o.ledgerCustomerId) return;
  var ref = o.invNo ? o.invNo : "bill";
  await window.sbLedgerPost({ id: o.ledgerCustomerId, name: o.customer, phone: o.phone }, -o.ledgerNet, "Bill " + ref + " cancel/delete");
};

// Customer ka abhi ka balance (invoice me purana baaki apne aap bharne ke liye)
window.sbCustomerBalance = async function (name, phone) {
  if (window.sbIsWalkIn(name) && !String(phone || "").trim()) return 0;
  var cust = await window.sbFindCustomer(name, phone, false);
  if (!cust) return 0;
  var snap = await firebase.firestore().collection("ledger").where("customerId", "==", cust.id).get();
  var bal = parseFloat(cust.openingDue) || 0;
  snap.docs.forEach(function (d) {
    var e = d.data(), amt = parseFloat(e.amount) || 0;
    if (e.type === "debit") bal += amt; else if (e.type === "credit") bal -= amt;
  });
  return Math.round(bal * 100) / 100;
};


/* ══ Firestore "client has already been terminated" fix ══
   iPhone/Safari (aur PWA) background me jaate hi IndexedDB connection band/evict kar deta hai.
   Multi-tab persistence (synchronizeTabs) us par Firestore client ko khud terminate kar deti hai,
   phir har save/print par "The client has already been terminated" aata hai.
   Fix: iOS/Safari par persistence band (memory cache), baaki browsers par chalu.
   Backup: agar phir bhi terminate ho jaye toh page ek baar apne aap reload hota hai. */
window.sbIsIOS = function () {
  var ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
};
window.sbEnablePersistence = function (db) {
  if (window.sbIsIOS()) return Promise.resolve();          // iOS: IndexedDB unreliable, skip
  try { return db.enablePersistence({ synchronizeTabs: true }); }
  catch (e) { return Promise.reject(e); }
};
(function terminatedRecovery() {
  function isTerminated(m) { return /already been terminated/i.test(String(m || "")); }
  function recover() {
    try {
      if (sessionStorage.getItem("sbTermReload") === "1") return;   // reload loop se bachao
      sessionStorage.setItem("sbTermReload", "1");
    } catch (e) {}
    location.reload();
  }
  window.addEventListener("unhandledrejection", function (ev) {
    if (isTerminated(ev && ev.reason && ev.reason.message)) recover();
  });
  window.addEventListener("error", function (ev) {
    if (isTerminated(ev && ev.message)) recover();
  });
  window.addEventListener("pageshow", function () { try { sessionStorage.removeItem("sbTermReload"); } catch (e) {} });
  // Save/print/WhatsApp ke catch blocks yahi helper use kar sakte hain
  window.sbHandleSaveError = function (e) {
    if (isTerminated(e && e.message)) {
      alert("Connection reset ho gaya tha. Page reload ho raha hai — cart dubara bharke Save karein.");
      location.reload();
      return true;
    }
    return false;
  };
})();


/* ══ Customer balance link (secure) ══
   Phone number se balance dekhna band hi rahega (koi bhi kisi ka dekh leta tha).
   Staff customer ko ek private link bhejta hai: customer_view.html?a=<random token>.
   portal/{token} me sirf naam + balance + last 20 entries ka snapshot rehta hai. */
window.sbPortalToken = function () {
  var b = new Uint8Array(12); crypto.getRandomValues(b);
  return Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
};
// create=true: token na ho toh banao. Return: token ya null
window.sbPublishPortal = async function (custId, create) {
  var db = firebase.firestore(), cref = db.collection("customers").doc(custId);
  var cs = await cref.get(); if (!cs.exists) return null;
  var c = cs.data(), token = c.portalToken;
  if (!token) { if (!create) return null; token = window.sbPortalToken(); await cref.update({ portalToken: token }); }
  var snap = await db.collection("ledger").where("customerId", "==", custId).get();
  var bal = parseFloat(c.openingDue) || 0;
  var rows = snap.docs.map(function (d) { return d.data(); });
  rows.forEach(function (e) { var m = parseFloat(e.amount) || 0; if (e.type === "debit") bal += m; else if (e.type === "credit") bal -= m; });
  rows.sort(function (x, y) { return ((y.timestamp && y.timestamp.seconds) || 9e9) - ((x.timestamp && x.timestamp.seconds) || 9e9); });
  var txns = rows.slice(0, 20).map(function (e) {
    return { type: e.type, amount: parseFloat(e.amount) || 0, date: e.date || "", note: String(e.note || e.description || "").slice(0, 80) };
  });
  await db.collection("portal").doc(token).set({
    name: c.name || "Customer", balance: Math.round(bal * 100) / 100, txns: txns,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedDate: new Date().toLocaleDateString("en-GB")
  });
  return token;
};
window.sbPortalLink = function (token) {
  return location.origin + location.pathname.replace(/[^\/]*$/, "") + "customer_view.html?a=" + token;
};
