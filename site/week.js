/* Атлас · первый экран: что изменилось за неделю и свежие значения месяца. */
(window.ATLAS_EXT = window.ATLAS_EXT || []).push(function (A) {
  "use strict";
  var C = A.C, V = A.V, esc = A.esc, f1 = A.f1, ml = A.ml, base = V.home;
  var real = C.countries.filter(function (c) { return c.c !== "EA"; });
  var mi = function (d) { return +d.slice(0, 4) * 12 + +d.slice(5, 7); }, nowM = mi(C.asof);
  var link = function (c, n) { return '<a href="#/country/' + c + '">' + esc(n) + "</a>"; };
  var tbl = function (h, rows) { return '<div class="tw"><table><thead><tr>' + h + "</tr></thead><tbody>" + rows + "</tbody></table></div>"; };
  function fresh(key, test, limit) {   // последнее значение не старше двух месяцев и заметное отличие от предыдущего
    var out = [];
    real.forEach(function (c) {
      var s = key === "pmi_m" ? (c.pmi || {}).pmi_m : (c.spark || {})[key]; if (!s || s.length < 2) return;
      var a = s[s.length - 2], b = s[s.length - 1]; if (nowM - mi(b[0]) > 2 || mi(b[0]) - mi(a[0]) > 1 || !test(a[1], b[1])) return;
      out.push({ c: c.c, n: c.n, a: a[1], b: b[1], m: b[0] });
    });
    return out.sort(function (x, y) { return Math.abs(y.b - y.a) - Math.abs(x.b - x.a); }).slice(0, limit);
  }
  function block(title, list, d) {
    if (!list.length) return "";
    return '<div class="card"><h3>' + title + "</h3>" + tbl("<th>Страна</th><th class=n>Было</th><th class=n>Стало</th><th class=n>Месяц</th>", list.map(function (x) { return "<tr><td>" + link(x.c, x.n) + "</td><td class=n>" + f1(x.a, d) + '</td><td class=n><b style="color:' + (x.b > x.a ? "#3d9b6a" : "#c65348") + '">' + f1(x.b, d) + "</b></td><td class=n>" + ml(x.m) + "</td></tr>"; }).join("")) + "</div>";
  }
  function week() {
    var W = C.week || {}, h = '<h2 class="s" style="border:0;margin-top:0">Что изменилось</h2>';
    if (W.since) {
      var val = function (v) { return typeof v === "number" ? f1(v) : esc(v); };
      h += '<p class="sm">Сравнение с состоянием на <span>' + W.since.split("-").reverse().join(".") + "</span>.</p>" + (W.rows.length ? tbl("<th>Страна</th><th>Показатель</th><th class=n>Было</th><th class=n>Стало</th>", W.rows.slice(0, 40).map(function (x) { return "<tr><td>" + link(x.c, x.n) + "</td><td>" + esc(x.k) + "</td><td class=n>" + val(x.a) + "</td><td class=n><b>" + val(x.b) + "</b></td></tr>"; }).join("")) : '<div class="box">За это время значения по странам не менялись.</div>');
    }
    return h + '<div class="lead">Свежие значения: самые заметные изменения за последний опубликованный месяц.</div><div class="grid g2">' +
      block("Ставки центробанков, %", fresh("policy_rate", function (a, b) { return a !== b; }, 8), 2) +
      block("Инфляция, % г/г", fresh("cpi_yoy", function (a, b) { return Math.abs(b - a) >= 0.3; }, 8), 1) +
      block("PMI промышленности: переход через 50", fresh("pmi_m", function (a, b) { return (a < 50) !== (b < 50); }, 8), 1) +
      block("PMI промышленности: резкие изменения", fresh("pmi_m", function (a, b) { return Math.abs(b - a) >= 1.5; }, 8), 1) + "</div>";
  }
  V.home = function () { var h = base.apply(this, arguments), at = h.indexOf('<h2 class="s"'); return at < 0 ? h + week() : h.slice(0, at) + week() + h.slice(at); };
});
