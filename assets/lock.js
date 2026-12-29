/* ============================================================
   LESSON LOCK. The real lessons are not on this website. They sit in a locked store, and its
   server checks the student's email and dates before it sends a page.
   - On a lesson page (an empty shell): signs the student in, fetches the lesson, shows it.
   - On login.html: MSLock.ask() is the sign-in form.
   Who has access comes from the Google Sheet (backend/mentorine-backend-Code.gs, pushAccess_).
   Include AFTER assets/app.js.
   ============================================================ */
window.MSLock = (function () {
  var WA = "https://wa.me/message/OF4HWNSJM6ZTK1";
  var ROOT = location.pathname.indexOf("/training/") !== -1 ? "../../" : "";
  function day(d) { return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }); }
  function el(tag, props, kids) {
    var e = Object.assign(document.createElement(tag), props || {});
    (kids || []).forEach(function (k) { e.append(k); }); return e;
  }
  /* Two steps in one box: email, then the 6-digit code. */
  function ask(box, done, startEmail) {
    var err = el("div", { className: "err" }); err.setAttribute("role", "alert");
    function say(t) { err.textContent = t; err.style.display = t ? "block" : "none"; }
    function form(label, input, button, submit, foot) {
      input.id = "lkIn"; input.required = true;
      var b = el("button", { className: "btn", type: "submit", textContent: button }); b.style.cssText = "width:100%;justify-content:center";
      var f = el("form", { noValidate: true }, [el("div", { className: "field" }, [el("label", { htmlFor: "lkIn", textContent: label }), input]), b]);
      f.onsubmit = function (e) {
        e.preventDefault(); say(""); b.disabled = true; b.textContent = "One moment…";
        submit(input.value.trim()).then(null, function () { say("We could not reach the school. Check your connection and try again."); })
          .then(function () { b.disabled = false; b.textContent = button; });
      };
      box.replaceChildren(err, f, foot); input.focus();
    }
    var WHY = {
      unknown: "We can't find a course for this email. If you paid with another email, use that one. Bank transfers open after we see the money.",
      wait: "We have just sent you a code. Check your inbox and your spam folder, or wait a few minutes to ask for another one.",
      busy: "Many students are signing in today. Please try again later, or chat with us on WhatsApp.",
      wrong: "That code is not right. Check the newest email from us.",
      expired: "That code is too old, or it was tried too many times. Ask for a new one."
    };
    function first(v) {
      var i = el("input", { type: "email", autocomplete: "email", placeholder: "you@example.com", value: v || "" });
      form("Your email", i, "Email me a code", function (email) {
        if (!/^\S+@\S+\.\S+$/.test(email)) { say("Please type your email."); return Promise.resolve(); }
        return MS.sendCode(email).then(function (r) {
          if (r && r.ok) return second(email);
          if (r && r.error === "wait") { second(email); return say(WHY.wait); }
          say(WHY[r && r.error] || "The code could not be sent. Please try again, or chat with us on WhatsApp.");
        });
      }, el("p", { className: "login-foot" }, ["New here? ", el("a", { className: "link-quiet", href: ROOT + "register.html", textContent: "Start free for 7 days" }),
        " · ", el("a", { className: "link-quiet", href: WA, target: "_blank", rel: "noopener", textContent: "WhatsApp us" })]));
    }
    function second(email) {
      var i = el("input", { type: "text", inputMode: "numeric", autocomplete: "one-time-code", maxLength: 9, placeholder: "123456", className: "code-input" });
      var back = el("button", { type: "button", className: "link-quiet", textContent: "Use another email or get a new code" });
      back.style.cssText = "background:none;border:0;padding:0;font:inherit;cursor:pointer;color:var(--accent)";
      back.onclick = function () { say(""); first(email); };
      form("The 6-digit code we sent to " + email, i, "Sign in", function (code) {
        return MS.signIn(email, code).then(function (r) { if (r.error) say(WHY[r.error] || WHY.expired); else done(r); });
      }, el("p", { className: "login-foot" }, ["The code works for 15 minutes. Check your spam folder too. ", back]));
    }
    first(startEmail);
  }

  /* ---- on a lesson page ---- */
  var at = location.pathname.split("/training/")[1];
  if (at === undefined || !window.MS_SHELL) return { ask: ask };
  var path = decodeURIComponent(at); if (!path || path.slice(-1) === "/") path += "index.html"; if (!/\.html$/.test(path)) path += ".html";

  function card(title, text, kids) {
    var h = el("h1", { textContent: title }), p = el("p", { className: "sub", textContent: text });
    var logo = el("img", { src: ROOT + "assets/logo.svg", alt: "The Mentorine School" }); logo.style.cssText = "height:44px;margin-bottom:1rem";
    document.getElementById("lock").replaceChildren(el("div", { className: "card login-card" }, [el("a", { href: ROOT + "index.html" }, [logo]), h, p].concat(kids)));
  }
  function signin() {
    var box = el("div"), s = MS.getStudent();
    card("Confirm your email.", "We send a 6-digit code to the email you registered or paid with. You do this once on each phone or computer.", [box]);
    ask(box, open, s && s.email);
  }
  function link(href, text) { var a = el("a", { className: "btn", href: href, textContent: text }); a.style.cssText = "width:100%;justify-content:center;margin-top:.7rem"; return a; }
  function closed(r) {
    MS.applyAccess(r.me);
    var mine = r.me.access.filter(function (a) { return a.course === "*" || a.course === r.course; }), now = Date.now();
    var later = mine.filter(function (a) { return Date.parse(a.starts) > now; })[0], over = mine[0];
    var t = MS.findTrack(r.course), other = r.me.access.filter(function (a) { return Date.parse(a.ends) > now && Date.parse(a.starts) <= now; })[0];
    var out = el("button", { type: "button", className: "link-quiet", textContent: "Sign in with another email" });
    out.style.cssText = "display:block;margin:1rem auto 0;background:none;border:0;font:inherit;cursor:pointer;color:var(--accent)"; out.onclick = function () { MS.logout(); signin(); };
    card(later ? "Your course opens on " + day(later.starts) + "." : over ? "Your time on this course is over." : "This course is not open for you yet.",
      "You are signed in as " + r.me.email + ". " + (later ? "Your seat is safe. Come back on that day." : over ? "It ended on " + day(over.ends) + ". Your progress is saved." : (t ? t.name + " is not" : "This is not") + " one of your courses."),
      [other ? link(ROOT + "dashboard.html", "Go to my course") : later ? "" : link(ROOT + "index.html#pricing", "See how to continue"), link(WA, "I have paid. WhatsApp us"), out]);
  }
  function show(r) {
    MS.applyAccess(r.me, r.course);
    var hash = location.hash;
    document.open(); document.write(r.body); document.close();
    if (hash.length > 1) setTimeout(function () { var x = document.getElementById(decodeURIComponent(hash.slice(1))); if (x) x.scrollIntoView(); }, 300);
  }
  function open() {
    MS.lesson(path).then(function (r) {
      if (r.error === "signin") return signin();
      if (r.error === "closed") return closed(r);
      if (r.error) return card("We can't find this lesson.", "The page may have moved.", [link(ROOT + "dashboard.html", "Go to my dashboard")]);
      show(r);
    }, function () {
      var b = link("", "Try again"); b.onclick = function (e) { e.preventDefault(); location.reload(); };
      card("We could not open the lesson.", "Lessons need the internet. Check your connection.", [b]);
    });
  }
  open();
  return { ask: ask };
})();
