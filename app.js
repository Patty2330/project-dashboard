/*
 * Project Dashboard: static, vanilla JS.
 * Reads data/waiting.json and data/projects.json and renders them.
 * All data text is inserted with textContent (never innerHTML), so it is escaped.
 * No login, analytics, tracking, or saving. Display only.
 */
(function () {
  "use strict";

  var TZ = "America/Chicago";
  var PAGE_TIME = new Date();
  var app = document.getElementById("app");
  var footer = document.getElementById("footer");
  var state = { waiting: null, projects: null };

  // ---------- helpers ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function str(v) { return typeof v === "string" ? v : ""; }
  function list(v) { return Array.isArray(v) ? v : null; }

  var fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, weekday: "short", month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short"
  });
  function parseTime(s) {
    if (typeof s !== "string" || !s) return null;
    var d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }
  function ct(d) { return d ? fmt.format(d) : "unknown"; }
  function age(d) {
    var ms = PAGE_TIME.getTime() - d.getTime();
    var h = Math.floor(ms / 3600000);
    if (h < 1) return Math.max(1, Math.floor(ms / 60000)) + " min";
    if (h < 48) return h + " h";
    return Math.floor(h / 24) + " days";
  }
  function isStale(d) { return !!d && d.getTime() < PAGE_TIME.getTime(); }

  function safeHref(u) {
    if (typeof u !== "string") return null;
    try {
      var url = new URL(u);
      return url.protocol === "https:" ? url.href : null;
    } catch (e) { return null; }
  }

  // Status pill tone
  function statusPill(status) {
    var s = str(status).trim().toLowerCase();
    var tone = {
      "done": "tone-done",
      "in progress": "tone-accent",
      "review": "tone-accent",
      "planning": "tone-neutral",
      "paused": "tone-paused",
      "blocked": "tone-blocked"
    }[s];
    if (!s) return el("span", "pill tone-none", "No status yet");
    return el("span", "pill " + (tone || "tone-neutral"), str(status));
  }

  function legalPill(legal) {
    var l = str(legal).trim().toUpperCase();
    if (!l) return null;
    var cls = { RED: "legal-red", YELLOW: "legal-yellow", GREEN: "legal-green" }[l] || "tone-neutral";
    var label = l.charAt(0) + l.slice(1).toLowerCase();
    var p = el("span", "pill " + cls, "Legal Review: " + label);
    p.title = "Legal Review";
    return p;
  }

  function urgencyPill(u) {
    var now = str(u).trim().toLowerCase() === "blocking now";
    return el("span", "pill " + (now ? "urg-now" : "urg-later"), str(u) || "No urgency given");
  }

  function asOfLine(label, d) {
    var wrap = el("div");
    wrap.appendChild(el("div", "asof", label + ": " + ct(d) + " (Central Time)"));
    if (isStale(d)) {
      wrap.appendChild(el("div", "stale-flag",
        "Not live: as of " + age(d) + " before this page was generated."));
    }
    return wrap;
  }

  // Waiting item -> project card matching: exact name, else same text before " / ".
  function head(name) { return str(name).split(" / ")[0].trim().toLowerCase(); }
  function itemsForProject(p) {
    var items = (state.waiting && list(state.waiting.items)) || [];
    var name = str(p.name).trim().toLowerCase();
    return items.filter(function (it) {
      var ip = str(it.project).trim().toLowerCase();
      return ip === name || (ip && head(ip) === head(name));
    });
  }

  function sortByUrgency(items) {
    var now = [], later = [];
    items.forEach(function (it) {
      (str(it.urgency).trim().toLowerCase() === "blocking now" ? now : later).push(it);
    });
    return { now: now, later: later };
  }

  function waitingItem(it, showProject) {
    var li = el("li", "witem");
    li.appendChild(urgencyPill(it.urgency));
    if (showProject) li.appendChild(el("div", "wproj", str(it.project) || "Unnamed project"));
    li.appendChild(el("div", "wtext", str(it.text)));
    if (str(it.note)) li.appendChild(el("div", "wnote", "Note: " + str(it.note)));
    return li;
  }

  function waitingGroups(items, showProject, parent) {
    var g = sortByUrgency(items);
    [["Blocking now", g.now], ["Can wait", g.later]].forEach(function (pair) {
      if (!pair[1].length) return;
      var sec = el("section", "waiting-group");
      sec.appendChild(el("h3", null, pair[0] + " (" + pair[1].length + ")"));
      var ul = el("ul", "wlist");
      pair[1].forEach(function (it) { ul.appendChild(waitingItem(it, showProject)); });
      sec.appendChild(ul);
      parent.appendChild(sec);
    });
  }

  // ---------- views ----------
  function renderHome() {
    app.textContent = "";
    var w = state.waiting || {};
    var items = list(w.items) || [];

    var panel = el("section", "panel");
    panel.appendChild(el("h2", null, "Waiting on you (" + items.length + ")"));
    panel.appendChild(asOfLine("As of", parseTime(w.asOf)));
    if (str(w.notes)) panel.appendChild(el("p", "muted", str(w.notes)));
    if (!items.length) panel.appendChild(el("p", "muted", "No waiting items in data/waiting.json."));
    waitingGroups(items, true, panel);
    app.appendChild(panel);

    var projects = (state.projects && list(state.projects.projects)) || [];
    var h = el("h2", null, "Projects (" + projects.length + ")");
    app.appendChild(h);
    if (str(state.projects && state.projects.asOfWarning)) {
      app.appendChild(el("p", "muted", str(state.projects.asOfWarning)));
    }
    var grid = el("div", "grid");
    projects.forEach(function (p, i) { grid.appendChild(card(p, i)); });
    app.appendChild(grid);
  }

  function card(p, i) {
    var d = parseTime(p.asOf);
    var c = el("button", "card" + (isStale(d) ? " is-stale" : ""));
    c.type = "button";
    c.setAttribute("aria-label", "Open details for " + (str(p.name) || "project"));
    c.addEventListener("click", function () { location.hash = "#project-" + i; });

    c.appendChild(el("h3", null, str(p.name) || "Unnamed project"));
    var pills = el("div", "pills");
    pills.appendChild(statusPill(p.status));
    var lp = legalPill(p.legal);
    if (lp) pills.appendChild(lp);
    c.appendChild(pills);
    c.appendChild(asOfLine("Facts as of", d));
    if (str(p.owner)) c.appendChild(el("div", "meta", "Owner: " + str(p.owner)));
    if (str(p.summary)) c.appendChild(el("p", null, str(p.summary)));
    if (str(p.next)) {
      var n = el("p", "next");
      n.appendChild(el("strong", null, "Next: "));
      n.appendChild(document.createTextNode(str(p.next)));
      c.appendChild(n);
    }

    var counts = [];
    var w = itemsForProject(p);
    if (w.length) counts.push(w.length + " waiting on you");
    var done = list(p.done);
    if (done) counts.push(done.length + " done");
    if (counts.length) c.appendChild(el("div", "counts", counts.join(" · ")));

    var href = safeHref(p.link);
    if (href) {
      var a = el("a", null, "Open link");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.addEventListener("click", function (e) { e.stopPropagation(); });
      c.appendChild(a);
    }
    return c;
  }

  function renderDetail(i) {
    var projects = (state.projects && list(state.projects.projects)) || [];
    var p = projects[i];
    if (!p) { location.hash = ""; return; }
    app.textContent = "";
    var wrap = el("section", "panel detail");

    var back = el("button", "back", "← Back");
    back.type = "button";
    back.addEventListener("click", function () { location.hash = ""; });
    wrap.appendChild(back);

    wrap.appendChild(el("h2", null, str(p.name) || "Unnamed project"));
    var pills = el("div", "pills");
    pills.appendChild(statusPill(p.status));
    var lp = legalPill(p.legal);
    if (lp) pills.appendChild(lp);
    wrap.appendChild(pills);
    wrap.appendChild(asOfLine("Facts as of", parseTime(p.asOf)));
    if (str(p.owner)) wrap.appendChild(el("div", "meta", "Owner: " + str(p.owner)));
    if (str(p.summary)) wrap.appendChild(el("p", null, str(p.summary)));
    if (str(p.next)) {
      var n = el("p", "next");
      n.appendChild(el("strong", null, "Next: "));
      n.appendChild(document.createTextNode(str(p.next)));
      wrap.appendChild(n);
    }

    var w = itemsForProject(p);
    wrap.appendChild(el("h3", null, "Waiting on you (" + w.length + ")"));
    if (w.length) {
      waitingGroups(w, true, wrap);
    } else {
      wrap.appendChild(el("p", "muted", "No waiting items for this project in data/waiting.json."));
    }

    var done = list(p.done);
    if (done) {
      wrap.appendChild(el("h3", null, "Done (" + done.length + ")"));
      var ul = el("ul", "plain");
      done.forEach(function (x) {
        var t = typeof x === "string" ? x : str(x && x.text);
        var at = x && typeof x === "object" ? parseTime(x.at) : null;
        ul.appendChild(el("li", null, at ? t + " (" + ct(at) + ")" : t));
      });
      wrap.appendChild(ul);
    }

    var updates = list(p.updates);
    if (updates) {
      wrap.appendChild(el("h3", null, "Updates (" + updates.length + ")"));
      var uu = el("ul", "plain");
      updates.forEach(function (x) {
        var t = typeof x === "string" ? x : str(x && (x.text || x.summary));
        var at = x && typeof x === "object" ? parseTime(x.at || x.asOf) : null;
        uu.appendChild(el("li", null, at ? ct(at) + ": " + t : t));
      });
      wrap.appendChild(uu);
    }

    var href = safeHref(p.link);
    if (href) {
      var a = el("a", null, "Open link");
      a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
      var pl = el("p"); pl.appendChild(a); wrap.appendChild(pl);
    }

    wrap.appendChild(el("p", "meta", "Source: " + (str(p.source) || "not given")));
    app.appendChild(wrap);
    window.scrollTo(0, 0);
  }

  function renderFooter() {
    footer.textContent = "";
    footer.appendChild(el("div", null, "Page generated: " + ct(PAGE_TIME) + " (Central Time). Display only; nothing on this page is saved."));
    var ul = el("ul");
    ul.appendChild(el("li", null, "Waiting on you: " + (str(state.waiting && state.waiting.source) || "not given") + " (data/waiting.json)"));
    ul.appendChild(el("li", null, "Projects: " + (str(state.projects && state.projects.source) || "not given") + " (data/projects.json)"));
    footer.appendChild(el("div", null, "Sources:"));
    footer.appendChild(ul);
    document.getElementById("pageStamp").textContent =
      "Generated " + ct(PAGE_TIME) + ". Card facts are as of the times shown on each card.";
  }

  function route() {
    var m = /^#project-(\d+)$/.exec(location.hash);
    if (m) renderDetail(parseInt(m[1], 10)); else renderHome();
  }

  function load(path) {
    return fetch(path, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(path + ": HTTP " + r.status);
      return r.json();
    });
  }

  Promise.all([load("data/waiting.json"), load("data/projects.json")])
    .then(function (res) {
      state.waiting = res[0];
      state.projects = res[1];
      renderFooter();
      route();
      window.addEventListener("hashchange", route);
    })
    .catch(function (e) {
      app.textContent = "";
      app.appendChild(el("p", "err", "Could not load data. " + e.message +
        ". Serve this folder over HTTP (opening the file directly will not work)."));
    });
})();
