(function () {
  var C = CONTENT, N = C.notes, main = document.getElementById("main"), MIN_SEARCH = N.searchAfter || 6;
  // Keep the view fitted: after something opens, scroll just enough that it is fully visible
  // (or, if it is taller than the screen, line its top up under the header).
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function headerH() { var h = document.querySelector(".nav"); return h ? h.getBoundingClientRect().height : 0; }
  function scrollBy(dy) { if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: reduced ? "auto" : "smooth" }); }
  function fit(node) {
    var r = node.getBoundingClientRect(), top = headerH() + 12, bottom = window.innerHeight - 12;
    if (r.height > bottom - top) scrollBy(r.top - top);
    else if (r.bottom > bottom) scrollBy(r.bottom - bottom);
    else if (r.top < top) scrollBy(r.top - top);
  }
  function showTop(node) { var r = node.getBoundingClientRect(), top = headerH() + 8; if (r.top < top || r.top > window.innerHeight * 0.6) scrollBy(r.top - top); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function safe(u) { return /^(https?:\/\/|mailto:|[\w\/.#-]+$)/i.test(u || "") ? u : ""; }
  function tags(l) { var u = el("ul", "tags"); (l || []).forEach(function (t) { u.appendChild(el("li", "", t)); }); return u; }

  document.title = N.title + " | " + C.name;
  main.appendChild(el("h1", "", N.title));
  if (N.intro) main.appendChild(el("p", "intro", N.intro));

  var bar = el("div", "tabs"), tabs = [], panels = [];
  bar.setAttribute("role", "tablist"); main.appendChild(bar);

  N.tracks.forEach(function (t) {
    var tab = el("button", "tab", t.title); tab.type = "button"; tab.id = "tab-" + t.id;
    tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", "panel-" + t.id);
    var panel = el("section", "panel"); panel.id = "panel-" + t.id; panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", tab.id);
    if (t.intro) panel.appendChild(el("p", "panel-intro", t.intro));

    var total = t.topics.reduce(function (n, x) { return n + x.entries.length; }, 0), state = { topic: "all", q: "" }, refs = [];
    var filters = el("div", "filters"), chipRow = null, search = null;

    // Topic chips (shown when there is more than one topic)
    if (t.topics.length > 1) {
      chipRow = el("div", "chips"); chipRow.setAttribute("role", "group"); chipRow.setAttribute("aria-label", t.title + " topics");
      [["all", "All"]].concat(t.topics.map(function (x) { return [x.name, x.name]; })).forEach(function (c) {
        var b = el("button", "chip", c[1]); b.type = "button"; b.setAttribute("aria-pressed", String(c[0] === "all")); b.dataset.topic = c[0];
        b.addEventListener("click", function () {
          state.topic = c[0]; chipRow.querySelectorAll(".chip").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.topic === c[0])); }); apply();
          if (c[0] !== "all") requestAnimationFrame(function () { var f = refs.filter(function (r) { return !r.d.hidden && r.d.open; })[0]; if (f) fit(f.d); });
        });
        chipRow.appendChild(b);
      });
      filters.appendChild(chipRow);
    }
    // Search box (appears once a section has enough entries to need it)
    if (total >= MIN_SEARCH) {
      search = el("input", "search"); search.type = "search"; search.placeholder = "Search " + t.title.toLowerCase() + "…"; search.setAttribute("aria-label", "Search " + t.title);
      search.addEventListener("input", function () { state.q = search.value.trim().toLowerCase(); apply(); });
      filters.insertBefore(search, filters.firstChild);
    }
    if (filters.children.length) panel.appendChild(filters);

    var opened = false;
    t.topics.forEach(function (topic) {
      var d = el("details", "topic"), sm = el("summary"), n = topic.entries.length, ref = { name: topic.name, d: d, items: [], soon: null };
      sm.appendChild(el("span", "", topic.name)); sm.appendChild(el("span", "count", n ? n + (n === 1 ? " entry" : " entries") : "coming soon"));
      d.appendChild(sm);
      sm.addEventListener("click", function () { requestAnimationFrame(function () { if (d.open) fit(d); }); });
      if (n) {
        if (!opened) { d.open = true; opened = true; }
        topic.entries.forEach(function (e) {
          var it = el("div", "entry"); it.appendChild(el("h3", "", e.title)); if (e.summary) it.appendChild(el("p", "", e.summary)); it.appendChild(tags(e.tags));
          if (e.link) { var a = el("a", "", "Read more →"); a.href = safe(e.link); it.appendChild(a); }
          d.appendChild(it); ref.items.push({ el: it, text: (e.title + " " + (e.summary || "") + " " + (e.tags || []).join(" ")).toLowerCase() });
        });
      } else { ref.soon = el("p", "soon", "Nothing here yet. The first one is on its way."); d.appendChild(ref.soon); }
      panel.appendChild(d); refs.push(ref);
    });

    var none = el("p", "nores", "Nothing matches that. Try another word or topic."); none.hidden = true; panel.appendChild(none);
    function apply() {
      var any = false;
      refs.forEach(function (r) {
        var topicOk = state.topic === "all" || state.topic === r.name, shown = 0;
        r.items.forEach(function (it) { var ok = !state.q || it.text.indexOf(state.q) > -1; it.el.hidden = !ok; if (ok) shown++; });
        var vis = topicOk && (!state.q || shown > 0); r.d.hidden = !vis; if (vis) any = true;
        if (r.soon) r.soon.hidden = !!state.q;
        if (vis && r.items.length && (state.q || state.topic !== "all")) r.d.open = true;
      });
      none.hidden = any;
    }

    tab.addEventListener("click", function () { select(t.id, true); requestAnimationFrame(function () { showTop(bar); }); });
    bar.appendChild(tab); main.appendChild(panel); tabs.push([t.id, tab]); panels.push([t.id, panel]);
  });

  function select(id, push) {
    if (!tabs.some(function (x) { return x[0] === id; })) id = tabs[0][0];
    tabs.forEach(function (x) { var on = x[0] === id; x[1].setAttribute("aria-selected", on); x[1].tabIndex = on ? 0 : -1; });
    panels.forEach(function (x) { x[1].hidden = x[0] !== id; });
    if (push) { try { history.replaceState(null, "", "#" + id); } catch (e) {} }
  }
  select(location.hash.slice(1));
  window.addEventListener("hashchange", function () { select(location.hash.slice(1)); });
})();
