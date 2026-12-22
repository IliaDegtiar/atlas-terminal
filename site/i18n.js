/* Атлас · терминал: слой перевода (RU → EN). Тексты экрана строятся по-русски, затем подменяются по словарю шаблонов:
   числа, латинские названия, страны/отрасли (термины) и даты вынимаются в {1},{2}…; шаблон ищется в EN.tpl. */
(function (root) {
  var MON = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  var MEN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var SHORT = { "янв": "Jan", "фев": "Feb", "мар": "Mar", "апр": "Apr", "май": "May", "июн": "Jun", "июл": "Jul", "авг": "Aug", "сен": "Sep", "окт": "Oct", "ноя": "Nov", "дек": "Dec" };
  var CYR = "А-Яа-яЁё";
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function compile(terms) {
    var ks = Object.keys(terms).concat(Object.keys(SHORT)).sort(function (a, b) { return b.length - a.length; });
    var alt = ks.map(esc).join("|");
    var LT = "\\^?[0-9]*[A-Za-z][A-Za-z0-9.&'’^/\\-]*";
    return new RegExp("(\\d{1,2} (?:" + MON.join("|") + ") \\d{4})|((?<![" + CYR + "])(?:" + alt + ")(?![" + CYR + "]))|(" + LT + "(?: " + LT + ")*)|((?:(?<=^|[\\s(])[+\\-\u2212])?\\d+(?:[.,]\\d+)?)", "g");
  }
  function mask(t, re) {
    var vals = [];
    var key = t.replace(re, function (m, d, tm, lt, nu) { vals.push({ k: d ? "d" : tm ? "t" : lt ? "l" : "n", v: m }); return "{" + vals.length + "}"; });
    return { key: key, vals: vals };
  }
  function fill(tpl, m, terms) {
    return tpl.replace(/\{(\d+)\}/g, function (x, i) {
      var v = m.vals[i - 1]; if (!v) return x;
      if (v.k === "t") return terms[v.v] != null ? terms[v.v] : (SHORT[v.v] || v.v);
      if (v.k === "d") { var p = v.v.split(" "); return MEN[MON.indexOf(p[1])] + " " + p[0] + ", " + p[2]; }
      return v.v;
    });
  }
  var api = { mask: mask, compile: compile, fill: fill, SHORT: SHORT };
  if (typeof module !== "undefined") module.exports = api;
  if (typeof window === "undefined") return;
  var EN = window.EN || { terms: {}, tpl: {} }, re = compile(EN.terms), lang = "ru", miss = {};
  var HAS = /[А-Яа-яЁё]/, seen = new WeakMap();
  function tr(s) {
    var m = mask(s, re), e = EN.tpl[m.key];
    if (e == null && !HAS.test(m.key.replace(/\{\d+\}/g, "")) && m.vals.some(function (v) { return v.k === "t" || v.k === "d"; })) e = m.key;
    if (e == null) { e = EN.tpl[s]; if (e == null) { if (HAS.test(m.key.replace(/\{\d+\}/g, ""))) miss[m.key] = 1; return null; } return e; }
    return fill(e, m, EN.terms);
  }
  function node(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode; if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName)) return;
      var cur = n.nodeValue, o;
      if (n.__en !== undefined && cur === n.__en) o = seen.get(n); else { o = cur; seen.set(n, o); n.__en = undefined; }
      if (lang === "ru") { if (cur !== o) { n.nodeValue = o; } n.__en = undefined; return; }
      var t = o.replace(/\s+/g, " ").trim(); if (!t || !HAS.test(t)) return;
      var r = tr(t); if (r == null) return;
      var v = (/^\s/.test(o) ? " " : "") + r + (/\s$/.test(o) ? " " : "");
      if (v !== cur) n.nodeValue = v; n.__en = v;
    } else if (n.nodeType === 1) {
      ["title", "placeholder", "aria-label"].forEach(function (a) {
        if (!n.hasAttribute(a)) return; var cur = n.getAttribute(a), K = "__o_" + a, E = "__e_" + a, o;
        if (n[E] !== undefined && cur === n[E]) o = n[K]; else { o = cur; n[K] = o; n[E] = undefined; }
        if (lang === "ru") { if (cur !== o) n.setAttribute(a, o); n[E] = undefined; return; }
        if (!HAS.test(o)) return; var r = tr(o.trim()); if (r == null) return;
        if (r !== cur) n.setAttribute(a, r); n[E] = r;
      });
    }
  }
  function walk(root_) {
    if (!root_) return; node(root_);
    var w = document.createTreeWalker(root_, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), x; while ((x = w.nextNode())) node(x);
  }
  var busy = false, timer = 0;
  function run() { busy = true; try { walk(document.body); document.title = lang === "en" ? "Atlas — analytics terminal" : "Атлас — аналитический терминал"; document.documentElement.lang = lang; } finally { busy = false; } }
  var NUM = /^[\s\d.,:%+\-\u2212\u2013\u2014\/]*$/;
  new MutationObserver(function (recs) {
    if (busy) return;
    if (lang !== "en") { clearTimeout(timer); timer = setTimeout(run, 30); return; }
    busy = true;
    try {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i], t = r.target;
        if (r.type === "childList") { for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]); }
        else if (r.type === "characterData") { if (!NUM.test(t.nodeValue || "")) node(t); }   // бегущие счётчики (только цифры) не трогаем
        else if (r.type === "attributes") node(t);
      }
    } finally { busy = false; }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["title", "placeholder"] });
  window.I18N = { set: function (l) { lang = l; try { localStorage.setItem("atlas.lang", l); } catch (e) {} run(); }, get: function () { return lang; }, miss: function () { return Object.keys(miss); }, en: function (s) { return EN.terms[s] || s; }, tr: tr };
  var saved = ""; try { saved = localStorage.getItem("atlas.lang") || ""; } catch (e) {}
  var nav = ((navigator.languages && navigator.languages[0]) || navigator.language || "ru").toLowerCase();
  lang = saved === "en" || saved === "ru" ? saved : (/^(ru|be|uk|kk|ky|uz|tg|hy|az)/.test(nav) ? "ru" : "en");   // без выбора — по языку браузера
  function init() { var s = document.getElementById("lg"); if (s) { var mark = function () { s.dataset.v = lang; s.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === lang); b.setAttribute("aria-pressed", b.dataset.v === lang); }); }; mark(); s.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; window.I18N.set(b.dataset.v); mark(); }); } if (lang === "en") { run(); setTimeout(run, 200); } }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(this);
