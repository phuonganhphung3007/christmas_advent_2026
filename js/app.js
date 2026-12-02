(function () {
  "use strict";

  var app = document.getElementById("app");
  var YEAR = 2026;
  var PEOPLE = window.PEOPLE;
  var SENDER = window.SENDER;
  var TEST_MODE = window.TEST_MODE === true;

  // [day, x, y, w, h] from the Figma "play your prototype" frame (inside the building)
  var WINDOWS = [
    [15, 81, 41, 328, 172], [3, 429, 41, 154, 172],
    [9, 81, 233, 154, 172], [6, 255, 233, 154, 80], [19, 255, 325, 154, 80], [20, 429, 233, 154, 172],
    [24, 81, 425, 154, 172], [23, 255, 425, 328, 116],
    [17, 255, 561, 154, 230], [5, 81, 617, 154, 172], [7, 429, 559, 154, 110], [10, 429, 679, 154, 110],
    [12, 81, 809, 154, 172], [8, 255, 811, 154, 80], [21, 255, 901, 154, 80], [13, 429, 809, 154, 172],
    [14, 81, 1001, 328, 172], [1, 429, 1001, 154, 172],
    [4, 81, 1193, 154, 172], [11, 255, 1193, 328, 116],
    [18, 81, 1385, 154, 172], [2, 255, 1327, 154, 230], [16, 429, 1327, 154, 110], [22, 429, 1447, 154, 110]
  ];

  /* ---------- tiny helpers ---------- */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function personBySlug(slug) {
    for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].slug === slug) return PEOPLE[i];
    return null;
  }
  function currentPerson() { return personBySlug(store.get("advent.person")); }
  function currentTz() { return store.get("advent.tz") || browserTz(); }
  function browserTz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; }
  }

  /* ---------- real-time date in the chosen timezone ---------- */
  var DEV_HOSTS = ["localhost", "127.0.0.1", "[::1]", ""];
  function todayParts(tz) {
    // ?date=2026-12-05 only works on a local dev host, so friends can't peek.
    var q = new URLSearchParams(location.search).get("date");
    if (q && DEV_HOSTS.indexOf(location.hostname) !== -1) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(q);
      if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    }
    var parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day };
  }
  /** The one door that may be opened right now, or null. */
  function openDay(tz) {
    var t = todayParts(tz);
    return t.y === YEAR && t.m === 12 && t.d >= 1 && t.d <= 24 ? t.d : null;
  }
  function statusText(tz) {
    if (TEST_MODE) return "TEST MODE: all 24 windows are open. Set TEST_MODE = false in data/config.js before sharing.";
    var t = todayParts(tz);
    var key = t.y * 10000 + t.m * 100 + t.d;
    if (openDay(tz)) return "Today's window is glowing. Click it to read your message.";
    if (key < YEAR * 10000 + 1201) return "Your first window opens on 1 December " + YEAR + ".";
    if (key > YEAR * 10000 + 1224) return "All 24 windows have been opened. Merry Christmas!";
    return "Today is Christmas time, but there is no window for today. See you tomorrow!";
  }

  /* ---------- timezone list ---------- */
  var FALLBACK_TZ = ["Pacific/Honolulu", "America/Anchorage", "America/Los_Angeles", "America/Denver", "America/Chicago",
    "America/New_York", "America/Sao_Paulo", "UTC", "Europe/London", "Europe/Paris", "Europe/Moscow", "Asia/Dubai",
    "Asia/Kolkata", "Asia/Bangkok", "Asia/Ho_Chi_Minh", "Asia/Singapore", "Asia/Shanghai", "Asia/Tokyo",
    "Australia/Sydney", "Pacific/Auckland"];
  function timezones() {
    var list;
    try { list = Intl.supportedValuesOf("timeZone").slice(); } catch (e) { list = FALLBACK_TZ.slice(); }
    [browserTz(), "Asia/Ho_Chi_Minh"].forEach(function (z) { if (list.indexOf(z) === -1) list.push(z); });
    return list.sort();
  }
  function tzLabel(tz) {
    var off = "";
    try {
      var p = new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(new Date());
      p.forEach(function (x) { if (x.type === "timeZoneName") off = x.value; });
    } catch (e) { /* ignore */ }
    return tz.replace(/_/g, " ") + (off ? " (" + off.replace("GMT", "UTC") + ")" : "");
  }

  /* ---------- scene scaling ---------- */
  function sceneHtml(inner, height) {
    return '<div class="fit"><div class="fit-wrap" data-h="' + height + '">' +
      '<div class="fit-inner" style="width:802px;height:' + height + 'px">' + inner + "</div></div></div>";
  }
  function fitScene() {
    var wrap = app.querySelector(".fit-wrap");
    if (!wrap) return;
    var h = +wrap.getAttribute("data-h");
    var s = Math.min(1, (app.clientWidth - 32) / 802);
    wrap.style.width = 802 * s + "px";
    wrap.style.height = h * s + "px";
    wrap.firstChild.style.transform = "scale(" + s + ")";
  }
  window.addEventListener("resize", fitScene);

  var A = "assets/";
  function building(topY, h) {
    return '<div class="abs rooftop" style="top:' + topY + 'px"><img src="' + A + 'rooftop.svg" alt=""></div>' +
      '<div class="abs lobby" style="top:' + (topY + (h === 958 ? 1155 : 1850)) + 'px"><img src="' + A + 'lobby.svg" alt=""></div>';
  }
  var CHEVRON = '<svg class="chev" viewBox="0 0 48 48" fill="none" stroke="#84223b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 19l10 10 10-10"/></svg>';

  /* ---------- views ---------- */
  function renderIntro() {
    var saved = currentPerson();
    var tz = currentTz();
    var people = PEOPLE.map(function (p) {
      return '<option value="' + p.slug + '"' + (saved && saved.slug === p.slug ? " selected" : "") + ">" + esc(p.name) + "</option>";
    }).join("");
    var zoneList = timezones();
    var tzOptionsHtml = zoneList.map(function (z, i) {
      return '<li role="option" id="tz-opt-' + i + '" data-tz="' + esc(z) + '" class="tz-option">' + esc(tzLabel(z)) + "</li>";
    }).join("");

    var main =
      '<div class="abs building" style="left:28px;top:197px;width:751px;height:958px">' +
        '<div class="tag" style="left:95px;top:100px">' +
          '<img class="heart h1" src="' + A + 'heart.svg" alt="">' +
          '<span class="t top" style="left:66px">What is your name?</span>' +
          '<img class="heart h2" src="' + A + 'heart.svg" alt="">' +
          '<img class="lbl-from" src="' + A + 'from.svg" alt="from:">' +
          '<span class="t bottom" style="left:172px">' + esc(SENDER) + "</span>" +
        "</div>" +
        '<div class="field-select" style="top:323px"><select id="pick-person" aria-label="What is your name?">' +
          '<option value="" disabled' + (saved ? "" : " selected") + ">Choose your name</option>" + people + "</select>" + CHEVRON + "</div>" +
        '<span class="q" style="top:616px">What is your timezone?</span>' +
        '<div class="field-select combo" style="top:701px">' +
          '<input type="text" id="pick-tz" class="combo-input" autocomplete="off" ' +
            'role="combobox" aria-expanded="false" aria-autocomplete="list" aria-haspopup="listbox" ' +
            'aria-controls="tz-listbox" aria-label="What is your timezone?" value="' + esc(tzLabel(tz)) + '">' +
          CHEVRON +
          '<ul role="listbox" id="tz-listbox" class="tz-listbox" hidden>' + tzOptionsHtml +
            '<li class="tz-empty" role="presentation" hidden>No matching timezone</li>' +
          "</ul>" +
        "</div>" +
        '<button class="go" id="go" type="button"' + (saved ? "" : " disabled") + ">Open my calendar</button>" +
      "</div>";

    app.innerHTML = '<div class="view">' + sceneHtml(building(0, 958) + main, 1399) + "</div>";
    fitScene();

    var selP = document.getElementById("pick-person");
    var tzInput = document.getElementById("pick-tz");
    var tzListbox = document.getElementById("tz-listbox");
    var tzOptions = Array.prototype.slice.call(tzListbox.querySelectorAll(".tz-option"));
    var tzEmpty = tzListbox.querySelector(".tz-empty");
    var go = document.getElementById("go");
    var selectedTz = tz;
    var activeOption = null;

    function setActive(option) {
      if (activeOption) { activeOption.classList.remove("active"); activeOption.setAttribute("aria-selected", "false"); }
      activeOption = option;
      if (option) {
        option.classList.add("active");
        option.setAttribute("aria-selected", "true");
        option.scrollIntoView({ block: "nearest" });
        tzInput.setAttribute("aria-activedescendant", option.id);
      } else {
        tzInput.removeAttribute("aria-activedescendant");
      }
    }
    function visibleOptions() {
      return tzOptions.filter(function (o) { return !o.hidden; });
    }
    function filterList(q) {
      var query = q.trim().toLowerCase();
      tzOptions.forEach(function (o) {
        o.hidden = !(!query || o.textContent.toLowerCase().indexOf(query) !== -1);
      });
      tzEmpty.hidden = visibleOptions().length > 0;
    }
    function openList() {
      tzListbox.hidden = false;
      tzInput.setAttribute("aria-expanded", "true");
    }
    function closeList() {
      tzListbox.hidden = true;
      tzInput.setAttribute("aria-expanded", "false");
      setActive(null);
    }
    function choose(option) {
      selectedTz = option.getAttribute("data-tz");
      tzInput.value = option.textContent;
      closeList();
    }
    function revert() {
      var cur = tzOptions.filter(function (o) { return o.getAttribute("data-tz") === selectedTz; })[0];
      tzInput.value = cur ? cur.textContent : "";
      filterList("");
    }

    selP.addEventListener("change", function () { go.disabled = !selP.value; });
    tzInput.addEventListener("input", function () {
      filterList(tzInput.value);
      openList();
      setActive(visibleOptions()[0] || null);
    });
    tzInput.addEventListener("focus", function () {
      tzInput.select();
      filterList(tzInput.value);
      openList();
      var cur = tzOptions.filter(function (o) { return o.getAttribute("data-tz") === selectedTz; })[0];
      setActive(cur && !cur.hidden ? cur : (visibleOptions()[0] || null));
    });
    tzInput.addEventListener("blur", function () { closeList(); revert(); });
    tzInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (tzListbox.hidden) { filterList(tzInput.value); openList(); }
        var opts = visibleOptions();
        if (!opts.length) return;
        var idx = opts.indexOf(activeOption);
        idx = e.key === "ArrowDown" ? (idx < opts.length - 1 ? idx + 1 : 0) : (idx > 0 ? idx - 1 : opts.length - 1);
        setActive(opts[idx]);
      } else if (e.key === "Enter") {
        if (!tzListbox.hidden && activeOption) { e.preventDefault(); choose(activeOption); }
      } else if (e.key === "Escape") {
        if (!tzListbox.hidden) { e.preventDefault(); closeList(); revert(); }
      }
    });
    tzListbox.addEventListener("mousedown", function (e) {
      var opt = e.target.closest(".tz-option");
      if (opt) { e.preventDefault(); choose(opt); }
    });

    go.addEventListener("click", function () {
      if (!selP.value) return;
      store.set("advent.person", selP.value);
      store.set("advent.tz", selectedTz);
      location.hash = "#/calendar";
    });
  }

  function renderCalendar() {
    var person = currentPerson();
    if (!person) { location.hash = "#/"; return; }
    var tz = currentTz();
    var today = openDay(tz);

    var wins = WINDOWS.map(function (w) {
      var d = w[0], isToday = TEST_MODE || d === today;
      return '<button type="button" class="win ' + (isToday ? "today" : "locked") + '" data-day="' + d + '" ' +
        'style="left:' + w[1] + "px;top:" + w[2] + "px;width:" + w[3] + "px;height:" + w[4] + 'px" ' +
        'aria-label="Window ' + d + (isToday ? ", open today" : ", not available") + '">' +
        '<img src="' + A + "windows/" + d + '.svg" alt=""></button>';
    }).join("");

    var Y = 215; // room for the to/from tag above the rooftop
    var tag =
      '<div class="tag" style="left:124px;top:0">' +
        '<img class="heart h1" src="' + A + 'heart.svg" alt="">' +
        '<img class="lbl-to" src="' + A + 'to.svg" alt="to:">' +
        '<span class="t top name">' + esc(person.name) + "</span>" +
        '<img class="heart h2" src="' + A + 'heart.svg" alt="">' +
        '<img class="lbl-from" src="' + A + 'from.svg" alt="from:">' +
        '<span class="t bottom name">' + esc(SENDER) + "</span>" +
      "</div>";
    var main = '<div class="abs building" style="left:32px;top:' + (Y + 195) + 'px;width:749px;height:1660px">' + wins + "</div>";

    app.innerHTML = '<div class="view">' + sceneHtml(tag + building(Y, 1660) + main, Y + 1850 + 244) +
      '<p class="status">' + esc(statusText(tz)) + "</p>" +
      '<button class="link" id="switch" type="button">Not ' + esc(person.name) + "? Change name or timezone</button></div>";
    fitScene();

    app.querySelectorAll(".win").forEach(function (b) {
      b.addEventListener("click", function () { location.hash = "#/day/" + b.getAttribute("data-day"); });
    });
    document.getElementById("switch").addEventListener("click", function () { location.hash = "#/"; });
  }

  function renderError(msg) {
    app.innerHTML = '<div class="error"><h1 class="code">404</h1>' +
      "<p>" + esc(msg || "This window isn't open yet. Come back on its day!") + "</p>" +
      '<button class="link" id="back" type="button">Back to the calendar</button></div>';
    document.title = "Not available – Advent Calendar 2026";
    document.getElementById("back").addEventListener("click", function () { location.hash = "#/calendar"; });
  }

  var EXTS = ["jpg", "jpeg", "png", "webp"];
  function loadPhoto(slug, day, done) {
    var i = 0;
    (function next() {
      if (i >= EXTS.length) return done(null);
      var src = "photos/" + slug + "/" + day + "." + EXTS[i++];
      var img = new Image();
      img.onload = function () { done(img); };
      img.onerror = next;
      img.src = src;
    })();
  }

  // Classify the photo's own shape so its frame on the letter matches it,
  // rather than the layout slot the message happened to be shuffled into.
  function photoOrientation(img) {
    var ratio = img.naturalWidth / img.naturalHeight;
    if (ratio > 1.15) return "landscape";
    if (ratio < 0.87) return "portrait";
    return "square";
  }

  function renderLetter(day) {
    var person = currentPerson();
    if (!person) { location.hash = "#/"; return; }
    // The only door that opens is the real-time one for the chosen timezone.
    if (day < 1 || day > 24) { renderError(); return; }
    if (!TEST_MODE && day !== openDay(currentTz())) { renderError(); return; }

    var msg = window.buildCalendar(person)[day - 1];
    var long = msg.text.length > 34 ? " long" : "";
    app.innerHTML = '<div class="view"><div class="letter-wrap">' +
      '<article class="letter no-photo"><h1 class="title' + long + '">' + esc(msg.text) + "</h1>" +
      (msg.caption ? '<p class="caption">' + esc(msg.caption) + "</p>" : "") + "</article>" +
      '<p class="letter-meta">Day ' + day + " · " + (day === 1 ? "1 December" : day + " December") + " " + YEAR + ' · from ' + esc(SENDER) + "</p>" +
      '<div style="text-align:center"><button class="link" id="back" type="button">Back to the calendar</button></div></div></div>';
    document.title = "Day " + day + " – Advent Calendar 2026";
    document.getElementById("back").addEventListener("click", function () { location.hash = "#/calendar"; });

    // Every person has a photo for every day, so always try to show one.
    loadPhoto(person.slug, day, function (img) {
      if (!img) return;
      var card = app.querySelector(".letter");
      img.className = "photo"; img.alt = "";
      card.classList.add(photoOrientation(img));
      card.appendChild(img);
      card.classList.remove("no-photo");
    });
  }

  /* ---------- router ---------- */
  function route() {
    document.title = "Christmas Advent Calendar 2026";
    var h = location.hash.replace(/^#/, "");
    var m;
    if (h === "/calendar") return renderCalendar();
    if ((m = /^\/day\/(\d+)$/.exec(h))) return renderLetter(+m[1]);
    if (h === "" || h === "/") return renderIntro();
    renderError("This page doesn't exist.");
  }
  window.addEventListener("hashchange", route);
  route();
})();
