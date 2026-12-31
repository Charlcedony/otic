/* Otic: book a real free time from the clinic's diary, without leaving the website.
   Add one line at the end of the home page (English and Arabic), after the page's own script:
     <script defer src="/assets/booking.js"></script>
   It improves the form that is already there (form#book). When the clinic's diary can't be reached, or online
   booking is switched off, the form goes on working as before: it opens WhatsApp with the request, to the clinic. */
(function () {
  "use strict";
  var me = document.currentScript, form = document.getElementById("book"), sel = document.getElementById("fSvc");
  if (!form || !sel || form.dataset.ob) return;
  form.dataset.ob = "1";
  var API = ((me && me.dataset.api) || "https://otic.clariford.com") + "/api/public/";
  var CLINIC_WA = "97317005525", ZONE = "Asia/Bahrain", PAGE = 7;

  /* the six services of this website, in its own order, and the visit each one is in the diary */
  var SERVICES = ["at_assess", "at_consult", "at_fitting", "at_repair", "at_impress", "at_tinnitus"];

  var TXT = {
    en: {
      day: "Choose a day", time: "Choose a time", more: "More days", earlier: "Back", full: "Full", taken: "taken",
      grey: "Times in grey are already taken.", zone: "Times are Bahrain time.", loading: "Looking for free times…",
      none: "No free times on these days.", failed: "We couldn't load the times.", retry: "Try again",
      book: "Book this visit", bookAt: function (w) { return "Book " + w; }, busy: "Booking…",
      fam: "Booking for someone else? Enter their name and your mobile number.", nameErr: "Please enter first and last name.",
      needTime: "Please choose a time.", needTick: "Please tick the box so we can keep your details.",
      gone: "Sorry, that time has just been taken. Please choose another one.",
      many: "There are already bookings for this number. Please message us and we will help.",
      wrong: "We couldn't book this. Please check your details, or message us.",
      unsure: "We lost the connection, so we don't know if your booking went through. Please message us to check.",
      ask: "Message us on WhatsApp",
      ok: function (n) { return "You're booked, " + n; },
      told: "We have sent your confirmation on WhatsApp. To change your visit, just reply to it.",
      get: "Your time is saved. Press the button to get your confirmation on WhatsApp.",
      saved: "Your time is saved. To change it, please call us.",
      btn: "Get my confirmation on WhatsApp", again: "Nothing arrived? Get it on WhatsApp", another: "Book another visit",
      where: "Shop 20, Building 1165, Road 1823, Block 718, Zayed Town",
      check: function (n, w) { return "Hello Otic, I tried to book " + w + " on the website. My name is " + n + ". Is it booked?"; }
    },
    ar: {
      day: "اختر اليوم", time: "اختر الوقت", more: "أيام أخرى", earlier: "رجوع", full: "محجوز", taken: "محجوز",
      grey: "الأوقات الرمادية محجوزة.", zone: "الأوقات بتوقيت البحرين.", loading: "نبحث عن الأوقات المتاحة…",
      none: "لا توجد أوقات متاحة في هذه الأيام.", failed: "تعذر تحميل الأوقات.", retry: "حاول مرة أخرى",
      book: "احجز الموعد", bookAt: function (w) { return "احجز " + w; }, busy: "جارٍ الحجز…",
      fam: "تحجز لشخص آخر؟ اكتب اسمه ورقم جوالك.", nameErr: "يرجى كتابة الاسم الأول واسم العائلة.",
      needTime: "يرجى اختيار الوقت.", needTick: "يرجى وضع علامة في المربع لنحتفظ ببياناتك.",
      gone: "عذراً، تم حجز هذا الوقت للتو. يرجى اختيار وقت آخر.",
      many: "توجد حجوزات سابقة بهذا الرقم. راسلنا وسنساعدك.",
      wrong: "تعذر إتمام الحجز. يرجى التأكد من بياناتك أو مراسلتنا.",
      unsure: "انقطع الاتصال، ولا نعرف إن كان الحجز قد تم. يرجى مراسلتنا للتأكد.",
      ask: "راسلنا على واتساب",
      ok: function (n) { return "تم حجز موعدك يا " + n; },
      told: "أرسلنا تأكيد الموعد إليك على واتساب. لتغيير الموعد، فقط رد على الرسالة.",
      get: "تم حفظ موعدك. اضغط الزر ليصلك التأكيد على واتساب.",
      saved: "تم حفظ موعدك. لتغييره يرجى الاتصال بنا.",
      btn: "أرسلوا لي التأكيد على واتساب", again: "لم تصلك الرسالة؟ اطلبها على واتساب", another: "حجز موعد آخر",
      where: "محل 20، مبنى 1165، طريق 1823، مجمع 718، مدينة زايد",
      check: function (n, w) { return "مرحباً أوتك، حاولت حجز " + w + " من الموقع. اسمي " + n + ". هل تم الحجز؟"; }
    }
  };

  var cfg = null;       /* what the clinic lets people book; null = the form stays as it was */
  var svc = sel.selectedIndex < 0 ? 0 : sel.selectedIndex;
  var days = null, from = 0, day = "", slot = "", state = "idle", msg = null, ask = null, sending = false, asked = 0, done = null;

  function $(s) { return document.querySelector(s); }
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }
  function lang() { return document.documentElement.lang === "ar" ? "ar" : "en"; }
  function t() { return TXT[lang()]; }
  function page(name) { try { return I[lang()][name]; } catch (e) { return undefined; } }
  function fmt(iso, o) { o.timeZone = ZONE; return new Intl.DateTimeFormat(lang() === "ar" ? "ar-BH-u-nu-latn" : "en-GB", o).format(new Date(iso)); }
  /* 10:30 AM in English, 10:30 ص in Arabic */
  function clock(iso) { return new Intl.DateTimeFormat(lang() === "ar" ? "ar-BH-u-nu-latn" : "en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: ZONE }).format(new Date(iso)); }
  function short(iso) { return fmt(iso, { weekday: "short", day: "numeric", month: "short" }).replace(",", "") + (lang() === "ar" ? "، " : ", ") + clock(iso); }
  function long(iso) { return fmt(iso, { weekday: "long", day: "numeric", month: "long" }).replace(",", "") + (lang() === "ar" ? "، " : ", ") + clock(iso); }
  function noon(d) { return d + "T09:00:00Z"; }
  function today() { return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date()); }
  function plus(d, n) { return new Date(Date.parse(noon(d)) + n * 864e5).toISOString().slice(0, 10); }
  function wa(text) { return "https://wa.me/" + CLINIC_WA + "?text=" + encodeURIComponent(text); }

  function call(path, body, ms) {
    var c = new AbortController(), timer = setTimeout(function () { c.abort(); }, ms);
    var o = { signal: c.signal, credentials: "omit" };
    if (body) { o.method = "POST"; o.headers = { "Content-Type": "application/json", "X-Auris": "1" }; o.body = JSON.stringify(body); }
    return fetch(API + path, o).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (r.ok && j) return j;
        var e = new Error("refused"); e.status = r.status; e.code = j && (j.code || (j.error && j.error.code) || j.error); e.text = j && (j.message || (j.error && j.error.message)); throw e;
      });
    }).finally(function () { clearTimeout(timer); });
  }

  /* requests that go through WhatsApp reach the clinic's own number */
  if (typeof window.fillConfirm === "function") {
    var fill = window.fillConfirm;
    window.fillConfirm = function () {
      var url = fill.apply(this, arguments).replace(/wa\.me\/\d+/, "wa.me/" + CLINIC_WA), a = $("#cWa");
      if (a) a.href = url;
      return url;
    };
  }

  /* ───────── what can be booked ───────── */
  function list() {
    var known = SERVICES.map(function (id) { return cfg.types.find(function (x) { return x.id === id; }) || null; });
    return known.concat(cfg.types.filter(function (x) { return SERVICES.indexOf(x.id) < 0; }));
  }
  function type() { return cfg ? list()[svc] || null : null; }
  function names() {
    var own = page("svcOpt") || [];
    return list().map(function (x, i) {
      if (i === 5 && x) return lang() === "ar" ? x.nameAr || x.name : x.name;
      return own[i] && i < 6 ? own[i] : x ? (lang() === "ar" && x.nameAr) || x.name : "";
    });
  }

  /* ───────── the page ───────── */
  var css = el("style");
  css.textContent =
    ".ob{margin-bottom:16px}.ob[hidden],.ob-ok[hidden]{display:none}.ob-l{display:block;font-size:13.5px;font-weight:700;margin:0 0 7px;color:var(--ink,#0E1A33)}" +
    ".ob-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px}" +
    ".ob-g button{font:inherit;min-height:48px;padding:5px 2px;border:1.5px solid var(--field-line,#8390A8);border-radius:var(--r-sm,10px);background:#fff;color:var(--ink,#0E1A33);cursor:pointer;line-height:1.25;font-size:14.5px;font-weight:700;transition:border-color .15s,background .15s}" +
    ".ob-g button small{display:block;font-size:13px;font-weight:600;color:var(--ink-2,#44506A)}" +
    ".ob-g button:hover:not(:disabled){border-color:var(--navy,#002B7C);background:var(--navy-50,#EEF3FC)}" +
    ".ob-g button[aria-pressed=true],.ob-g button[aria-pressed=true]:hover{background:var(--navy,#002B7C);border-color:var(--navy,#002B7C);color:#fff}.ob-g button[aria-pressed=true] small{color:#fff}" +
    ".ob-g button:disabled{background:#ECEEF2;border-color:#ECEEF2;color:#7A8395;cursor:not-allowed}.ob-g button:disabled small{color:#7A8395}" +
    ".ob-t button{white-space:nowrap;padding:5px 0;font-size:clamp(12.5px,3.5vw,14.5px)}.ob-t button:disabled{text-decoration:line-through}.ob-g button.ob-more{border-style:dashed;color:var(--navy,#002B7C);font-size:13.5px}" +
    ".ob-n{font-size:13.5px;color:var(--muted,#56617B);margin:-6px 0 12px}.ob-w{font-size:14.5px;color:var(--ink-2,#44506A);padding:14px 0;margin:0}" +
    ".ob-w button,.ob-e a{background:none;border:0;padding:0 4px;font:inherit;font-weight:700;color:var(--navy,#002B7C);text-decoration:underline;cursor:pointer}" +
    ".ob-c{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.5;color:var(--ink-2,#44506A);margin:0 0 14px;cursor:pointer}.ob-c input{flex:none;width:22px;height:22px;margin:0;accent-color:var(--navy,#002B7C)}" +
    ".ob-e{font-size:14px;color:var(--red-700,#B00100);background:var(--red-50,#FDECEC);border-radius:var(--r-sm,10px);padding:10px 12px;margin:0 0 12px}.ob-e[hidden]{display:none}" +
    ".ob-x{position:absolute;left:-9999px;top:0;height:1px;overflow:hidden}[dir=rtl] .ob-x{left:auto;right:-9999px}" +
    ".book.ob-done>*:not(.ob-ok){display:none!important}.ob-ok{text-align:center;padding:12px 4px;outline:0}.ob-ok .ok{width:64px;height:64px;border-radius:50%;background:#E7F6EE;display:grid;place-items:center;margin:0 auto 16px}" +
    ".ob-ok .ob-s{background:var(--navy-50,#EEF3FC);border-radius:var(--r-sm,10px);padding:14px;margin:14px 0;color:var(--ink,#0E1A33);font-size:15px}.ob-ok .ob-s b{display:block;font-size:17px;color:var(--navy-900,#001A4D)}" +
    ".ob-ok p{color:var(--ink-2,#44506A);margin-bottom:16px}.ob-ok .ob-again{display:block;font-size:14.5px;font-weight:700;color:var(--navy,#002B7C);text-decoration:underline;padding:12px 0}" +
    ".ob-ok .back{background:none;border:0;font:inherit;color:var(--navy,#002B7C);font-weight:700;text-decoration:underline;cursor:pointer;min-height:44px}" +
    "@media (max-width:360px){.ob-g{gap:6px}.ob-g:not(.ob-t) button{font-size:13.5px}}";
  document.head.appendChild(css);

  function box(node) { return node && (node.closest(".row2") || node.closest(".field")); }
  var old = [box($("#fDate")), $("#fFri")].filter(Boolean);
  var pick = el("div", "ob"); pick.hidden = true;
  (old[0] || sel.closest(".field")).insertAdjacentElement("afterend", pick);

  var submit = form.querySelector("button[type=submit]"), label = submit && (submit.querySelector("span") || submit);
  var consent = el("label", "ob-c"), tick = el("input"), agree = el("span");
  tick.type = "checkbox"; tick.id = "obTick"; consent.append(tick, agree); consent.hidden = true; consent.style.display = "none";
  var err = el("p", "ob-e"); err.setAttribute("role", "alert"); err.hidden = true;
  submit.before(consent, err);
  /* hidden from people; programs that fill in every box give themselves away */
  var trap = el("div", "ob-x"), company = el("input"); trap.setAttribute("aria-hidden", "true"); company.name = "company"; company.tabIndex = -1; company.autocomplete = "off"; trap.append(company); submit.before(trap);
  var ok = el("div", "ob-ok"); ok.tabIndex = -1; ok.hidden = true; form.append(ok);

  function shown() {
    if (!days) return [];
    /* closed days are left out; a day that is fully booked stays, in grey */
    return days.filter(function (d) { return d.slots.length || d.taken.length; });
  }

  function paint() {
    if (!cfg) return;
    var T = t(), online = !!type(), i;
    /* the services: the website's own words, then anything else the clinic lets people book */
    var n = names();
    if (sel.options.length !== n.length || n.some(function (x, k) { return sel.options[k].text !== x; })) {
      sel.innerHTML = "";
      for (i = 0; i < n.length; i++) sel.append(new Option(n[i]));
    }
    if (sel.selectedIndex !== svc) sel.selectedIndex = svc;
    old.forEach(function (x) { if (x.id !== "fFri") x.style.display = online ? "none" : ""; else if (online) x.hidden = true; });
    pick.hidden = !online;
    consent.style.display = online ? "" : "none"; consent.hidden = !online;
    agree.textContent = lang() === "ar" ? cfg.consentTextAr || cfg.consentText : cfg.consentText;
    var fam = form.querySelector(".fam"), en = $("#eName");
    if (fam) fam.textContent = online ? T.fam : page("bFam") || fam.textContent;
    if (en) en.textContent = online ? T.nameErr : page("eName") || en.textContent;
    label.textContent = !online ? page("bBtn") || label.textContent : sending ? T.busy : slot ? T.bookAt(short(slot)) : T.book;
    submit.disabled = sending;
    err.hidden = !msg || !online; err.textContent = "";
    if (msg) { err.append(T[msg]); if (ask) { var a = el("a", "", T.ask); a.href = ask; a.target = "_blank"; a.rel = "noopener"; err.append(" ", a); } }
    if (online) paintTimes(T);
    if (done) paintDone(T);
  }

  function paintTimes(T) {
    var keep = document.activeElement && pick.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    pick.innerHTML = "";
    if (state === "loading") { var w = el("p", "ob-w", T.loading); w.setAttribute("role", "status"); return void pick.append(w); }
    if (state === "failed") {
      var f = el("p", "ob-w", T.failed + " "), again = el("button", "", T.retry); again.type = "button"; again.onclick = load;
      f.append(again); return void pick.append(f);
    }
    var all = shown(), view = all.slice(from, from + PAGE), i;
    pick.append(el("span", "ob-l", T.day));
    if (!view.length) pick.append(el("p", "ob-w", T.none));
    var g = el("div", "ob-g"); g.setAttribute("role", "group"); g.setAttribute("aria-label", T.day);
    view.forEach(function (d) {
      var b = el("button"), free = d.slots.length;
      b.type = "button"; b.dataset.k = "d" + d.date; b.disabled = !free;
      b.append(el("small", "", fmt(noon(d.date), { weekday: "short" })), free ? fmt(noon(d.date), { day: "numeric", month: "short" }) : T.full);
      b.setAttribute("aria-pressed", String(d.date === day));
      b.setAttribute("aria-label", fmt(noon(d.date), { weekday: "long", day: "numeric", month: "long" }) + (free ? "" : ", " + T.full));
      b.onclick = function () { day = d.date; slot = ""; msg = ask = null; paint(); };
      g.append(b);
    });
    var more = all.length > from + PAGE || canMore();
    if (more || from) {
      var m = el("button", "ob-more", more ? T.more : T.earlier); m.type = "button"; m.dataset.k = "more";
      m.onclick = function () {
        if (!more) { from = 0; first(); return paint(); }
        /* a whole page of days at a time, so nothing jumps */
        if (all.length < from + 2 * PAGE && canMore()) return further(true);
        from += PAGE; first(); paint();
      };
      g.append(m);
    }
    pick.append(g);
    var d = view.find(function (x) { return x.date === day; });
    if (d) {
      pick.append(el("span", "ob-l", T.time));
      var tg = el("div", "ob-g ob-t"); tg.setAttribute("role", "group"); tg.setAttribute("aria-label", T.time);
      d.slots.map(function (s) { return [s.start, true]; }).concat(d.taken.map(function (s) { return [s, false]; })).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).forEach(function (s) {
        var b = el("button", "", clock(s[0])); b.type = "button"; b.dataset.k = "t" + s[0];
        b.setAttribute("aria-pressed", String(s[0] === slot));
        if (!s[1]) { b.disabled = true; b.setAttribute("aria-label", clock(s[0]) + ", " + T.taken); }
        else b.onclick = function () { slot = s[0]; msg = ask = null; paint(); };
        tg.append(b);
      });
      pick.append(tg);
      var away = new Date().getTimezoneOffset() !== -180;
      if (d.taken.length || away) pick.append(el("p", "ob-n", (d.taken.length ? T.grey : "") + (away ? " " + T.zone : "")));
    }
    if (keep) for (i = 0; i < pick.querySelectorAll("button").length; i++) { var k = pick.querySelectorAll("button")[i]; if (k.dataset.k === keep) { k.focus({ preventScroll: true }); break; } }
  }

  function paintDone(T) {
    ok.innerHTML = '<div class="ok" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0E7A40" stroke-width="3" stroke-linecap="round"><path d="M5 12l5 5 9-10"/></svg></div>';
    var s = el("div", "ob-s");
    s.append(el("b", "", long(done.start)), names()[done.svc], el("br"), T.where);
    ok.append(el("h2", "", T.ok(done.first)), s, el("p", "", !done.wa ? T.saved : done.wa.told ? T.told : T.get));
    if (done.wa && done.wa.link) {
      var a = el("a", done.wa.told ? "ob-again" : "btn btn-wa", done.wa.told ? T.again : T.btn);
      a.href = done.wa.link; a.target = "_blank"; a.rel = "noopener"; ok.append(a);
    }
    var b = el("button", "back", T.another); b.type = "button"; b.onclick = function () { leave(); load(); }; ok.append(b);
    ok.hidden = false; form.classList.add("ob-done");
  }
  function leave() { done = null; ok.hidden = true; form.classList.remove("ob-done"); slot = ""; msg = ask = null; tick.checked = false; }

  /* ───────── the diary ───────── */
  function first() {
    var view = shown().slice(from, from + PAGE), d = view.find(function (x) { return x.date === day && x.slots.length; }) || view.find(function (x) { return x.slots.length; });
    day = d ? d.date : "";
    if (!d || !d.slots.some(function (s) { return s.start === slot; })) slot = "";
  }
  function get(start) {
    return call("slots?typeId=" + encodeURIComponent(type().id) + "&staffId=any&from=" + start + "&days=14", null, 12000).then(function (r) {
      return r.days.map(function (d) { return { date: d.date, slots: d.slots, taken: d.taken || [] }; });
    });
  }
  function load() {
    if (!type()) return paint();
    var no = ++asked; state = "loading"; days = null; from = 0; paint();
    return get(today()).then(function (d) {
      if (no !== asked) return;
      days = d; state = "ready"; first();
      /* nothing free for two weeks: look further on, once */
      if (!day && canMore()) return further(); paint();
    }).catch(function () { if (no === asked) { state = "failed"; paint(); } });
  }
  function canMore() { return !!days && days.length > 0 && plus(days[days.length - 1].date, 1) <= plus(today(), cfg.maxDaysAhead || 60); }
  /* the next two weeks: for the next page of days, or to find the first free one */
  function further(step) {
    if (!canMore()) { state = "ready"; return paint(); }
    var no = ++asked; state = "loading"; paint();
    return get(plus(days[days.length - 1].date, 1)).then(function (d) {
      if (no !== asked) return;
      days = days.concat(d); state = "ready";
      var all = shown(), k = all.findIndex(function (x) { return x.slots.length; });
      if (step) { if (all.length > from + PAGE) from += PAGE; }
      else if (k >= 0) from = Math.floor(k / PAGE) * PAGE;
      else if (canMore()) return further();
      first(); paint();
    }).catch(function () { if (no === asked) { state = "failed"; paint(); } });
  }

  /* ───────── booking ───────── */
  function phone() {
    var v = $("#fPhone").value;
    if (typeof window.parsePhone === "function") { var p = window.parsePhone(v); return p ? "+" + (p.cc === "" ? p.full : p.cc + " " + p.d) : null; }
    var d = v.replace(/[^\d+]/g, ""); return d.replace(/\D/g, "").length >= 8 ? d : null;
  }
  function notes() {
    var out = [];
    try { if (pickedStyle) out.push(I.en.waStyle(pickedStyle)); } catch (e) { /* the page has no such choice */ }
    try { if (quizHigh !== null) out.push(typeof quizHigh === "object" ? I.en.waChk(quizHigh) : I.en.waQuiz(quizHigh)); } catch (e) { /* the page has no such check */ }
    return out.join(" ").slice(0, 400);
  }
  /* the page counts "booking_request" for the old form only: count a real booking the same way, once, with nothing about the person */
  function count() {
    try { window.dataLayer = window.dataLayer || []; (window.gtag || function () { window.dataLayer.push(arguments); })("event", "booking_request"); } catch (e) { /* counting never gets in the way of a booking */ }
  }
  function book() {
    var name = $("#fName"), ph = $("#fPhone"), words = name.value.trim().split(/\s+/).filter(Boolean), number = phone();
    var okN = words.length > 1, okP = !!number;
    name.setAttribute("aria-invalid", String(!okN)); ph.setAttribute("aria-invalid", String(!okP));
    msg = ask = null;
    if (!slot) { msg = "needTime"; paint(); pick.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    if (!okN) { paint(); return name.focus(); }
    if (!okP) { paint(); return ph.focus(); }
    if (!tick.checked) { msg = "needTick"; paint(); return tick.focus(); }
    sending = true; paint();
    var at = slot, which = svc;
    call("book", { typeId: type().id, staffId: "any", start: at, firstName: words[0], lastName: words.slice(1).join(" "), phone: number, consent: true, notes: notes(), language: lang(), company: company.value }, 25000).then(function (r) {
      sending = false; done = { start: r.booking.start, first: r.booking.firstName, svc: which, wa: r.whatsapp || null };
      count();
      paint(); ok.focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: "start", behavior: "smooth" });
    }).catch(function (e) {
      sending = false;
      if (e.code === "taken" || e.status === 409) { slot = ""; msg = "gone"; return load().then(function () { msg = "gone"; paint(); pick.scrollIntoView({ block: "center", behavior: "smooth" }); }); }
      /* no answer: it may or may not be in the diary, so nobody is told either */
      msg = !e.status ? "unsure" : e.status === 429 ? "many" : "wrong";
      ask = wa(t().check(words.join(" "), long(at))); paint();
    });
  }
  /* before the page's own handler, which opens WhatsApp */
  document.addEventListener("submit", function (e) {
    if (e.target !== form || !type()) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (!sending) book();
  }, true);

  sel.addEventListener("change", function () { if (!cfg) return; svc = sel.selectedIndex; slot = ""; msg = ask = null; load(); });

  /* ───────── start: only when the clinic takes online bookings ───────── */
  call("booking", null, 8000).then(function (c) {
    if (!c.enabled || !c.types || !c.types.length || form.classList.contains("done")) return;
    cfg = c; svc = Math.max(0, sel.selectedIndex);
    /* the page writes its texts again when the language changes, and picks the service when a card is pressed */
    new MutationObserver(function () { paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    var flashed = form.classList.contains("flash");
    new MutationObserver(function () {
      var f = form.classList.contains("flash");
      if (sel.selectedIndex !== svc && sel.selectedIndex >= 0 && f) { if (done) leave(); svc = sel.selectedIndex; slot = ""; load(); }
      else if (f && !flashed && done) { leave(); load(); }
      flashed = f;
    }).observe(form, { attributes: true, attributeFilter: ["class"] });
    load();
  }).catch(function () { /* the form stays as it was */ });
})();
