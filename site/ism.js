/* Атлас · США: подробный разбор деловой активности ISM (промышленность и услуги) — тот же расчёт, что в большом Атласе (atlas/ism_deep.py).
   Цитаты респондентов, описания из курсов, связи с ценами акций и номера проверок не публикуются. */
(window.ATLAS_EXT = window.ATLAS_EXT || []).push(function (A) {
  "use strict";
  var C = A.C, V = A.V, esc = A.esc, f1 = A.f1, ml = A.ml, D0 = window.ISM;
  if (!D0 || !D0.man) return;
  var UP = "#3d9b6a", DN = "#c65348", MID = "#8b93a5";
  var tone = function (t) { return t === "bull" ? UP : t === "bear" ? DN : MID; };
  var col = function (D, k) { var j = D.keys.indexOf(k) + 1; return D.hist.filter(function (r) { return r[j] != null; }).map(function (r) { return [r[0], r[j]]; }); };
  var sp = function (t) { return "<span>" + esc(t) + "</span>"; };
  var head = function (rt, sec) {
    var card = function (k, n) { var D = D0[k], a = col(D, D.head), v = a[a.length - 1][1], ch = a.length > 1 ? v - a[a.length - 2][1] : null;
      return '<a class="card" style="text-decoration:none;' + (k === rt ? "box-shadow:0 0 0 2px var(--red)" : "") + '" href="#/ism/' + k + "/" + sec + '"><div class="rgt">' + n + " · " + ml(a[a.length - 1][0]) + '</div><div class="bn" style="box-shadow:none;margin:0;padding:0"><b style="color:' + (v >= 50 ? UP : DN) + '">' + f1(v) + "</b><span>" + (v >= 50 ? "рост" : "сокращение") + " · за месяц " + f1(ch, 1, 1) + "</span></div></a>"; };
    var S = [["sum", "Сводка"], ["sub", "Подиндексы"], ["ind", "Отрасли"], ["months", "Отрасли по месяцам"], ["pairs", "Пары подиндексов"], ["concl", "Вывод по отраслям"]].concat(rt === "man" ? [["stage", "Стадия цикла"]] : []).concat([["ms", "Промышленность и услуги"]]);
    return '<span class="kick">США · деловая активность</span><h1>Индексы ISM: разбор по частям</h1><div class="lead">Опрос менеджеров по закупкам: выше 50 — рост, ниже 50 — сокращение. Описание состояния, не сигнал к сделке.</div><div class="grid g2">' + card("man", "Промышленность (PMI)") + card("svc", "Услуги") + '</div><div class="ptabs">' + S.map(function (x) { return '<a href="#/ism/' + rt + "/" + x[0] + '" class="' + (x[0] === sec ? "on" : "") + '">' + x[1] + "</a>"; }).join("") + "</div>";
  };
  var chart = function (title, series) { return A.fig(title, "Institute for Supply Management (ISM)", A.line(series, { h: 220, w: 640, d: 1 })); };
  var table = function (head_, rows) { return '<div class="tw"><table><thead><tr>' + head_ + "</tr></thead><tbody>" + rows + "</tbody></table></div>"; };
  function sum(D, rt) {
    var rows = D.fields.map(function (f) { var a = col(D, f.k); if (!a.length) return ""; var n = a.length, v = a[n - 1][1], m1 = n > 1 ? v - a[n - 2][1] : null, m3 = n > 3 ? v - a[n - 4][1] : null, p = Math.round(a.filter(function (x) { return x[1] < v; }).length / n * 100), L = D.levels.filter(function (x) { return x.k === f.k; })[0];
      return '<tr><td><a href="#/ism/' + rt + "/sub/" + f.k + '">' + esc(f.n) + '</a></td><td class=n><b style="color:' + (v >= 50 ? UP : DN) + '">' + f1(v) + "</b></td><td class=n>" + f1(m1, 1, 1) + "</td><td class=n>" + f1(m3, 1, 1) + "</td><td class=n>" + p + " %</td><td class=n>" + (L && (L.hi_ind.length || L.lo_ind.length) ? L.hi_ind.length + " · " + L.lo_ind.length : "—") + "</td></tr>"; }).join("");
    return table("<th>Подиндекс</th><th class=n>Сейчас</th><th class=n>За месяц</th><th class=n>За 3 мес.</th><th class=n>Выше, чем в % месяцев</th><th class=n>Отраслей: рост · спад</th>", rows) + chart(D.fields[0].n, [{ n: D.fields[0].n, c: "#C8392E", pts: col(D, D.head).slice(-240) }]);
  }
  function sub(D, rt, k) {
    var f = D.fields.filter(function (x) { return x.k === k; })[0] || D.fields[0], a = col(D, f.k), L = D.levels.filter(function (x) { return x.k === f.k; })[0];
    var chips = '<div class="tabs">' + D.fields.map(function (x) { return '<button onclick="location.hash=\'#/ism/' + rt + "/sub/" + x.k + '\'" class="' + (x.k === f.k ? "on" : "") + '">' + esc(x.n) + "</button>"; }).join("") + "</div>";
    var y = a.slice(-13).map(function (r) { return "<tr><td>" + ml(r[0]) + '</td><td class=n style="color:' + (r[1] >= 50 ? UP : DN) + '">' + f1(r[1]) + "</td></tr>"; }).reverse().join("");
    var list = function (t, x, c) { return '<div><div class="rgt" style="color:' + c + '"><span>' + esc(t) + "</span> — " + x.length + "</div>" + x.map(function (i) { return "<div>" + (i[1] ? i[1] + ". " : "") + "<span>" + esc(i[0]) + "</span></div>"; }).join("") + "</div>"; };
    return chips + "<h2>" + esc(f.n) + "</h2>" + chart(f.n, [{ n: f.n, c: "#4a6fa5", pts: a.slice(-240) }]) + (L && (L.hi_ind.length || L.lo_ind.length) ? '<div class="grid g2">' + list(L.hi || "рост", L.hi_ind, UP) + list(L.lo || "сокращение", L.lo_ind, DN) + "</div>" : "") + "<h3>Последние 13 месяцев</h3>" + table("<th>Месяц</th><th class=n>Значение</th>", y);
  }
  var cell = function (s, r, title) { return !s ? '<td class=n style="opacity:.35">·</td>' : '<td class=n style="background:' + (s > 0 ? UP : DN) + '44" title="' + esc(title) + '">' + (s > 0 ? "▲" : "▼") + (r || "") + "</td>"; };
  function ind(D) {
    var L = D.levels.filter(function (l) { return l.hi_ind.length || l.lo_ind.length; }), all = {};
    L.forEach(function (l) { l.hi_ind.forEach(function (i) { (all[i[0]] = all[i[0]] || {})[l.k] = [1, i[1]]; }); l.lo_ind.forEach(function (i) { (all[i[0]] = all[i[0]] || {})[l.k] = [-1, i[1]]; }); });
    var sc = function (n) { return L.reduce(function (s, l) { return s + ((all[n][l.k] || [0])[0]); }, 0); };
    var rows = Object.keys(all).sort(function (a, b) { return sc(b) - sc(a); }).map(function (n) { var s = sc(n); return "<tr><td>" + esc(n) + "</td>" + L.map(function (l) { var c = all[n][l.k]; return c ? cell(c[0], c[1], l.n) : cell(0); }).join("") + '<td class=n><b style="color:' + (s > 0 ? UP : s < 0 ? DN : MID) + '">' + f1(s, 0, 1) + "</b></td></tr>"; }).join("");
    return '<p class="sm">▲ — рост, ▼ — сокращение, число — место отрасли в списке отчёта. Для поставок ▲ означает «медленнее», для запасов у клиентов — «слишком много», для цен — «растут».</p>' + table("<th>Отрасль</th>" + L.map(function (l) { return '<th class=n title="' + esc(l.n) + '">' + esc(l.n) + "</th>"; }).join("") + "<th class=n>Итог</th>", rows);
  }
  function months(D, rt, k) {
    var H = D.ih || {}, keys = Object.keys(H); if (!keys.length) return '<div class="box">Истории по отраслям нет.</div>';
    k = H[k] ? k : (H.overall ? "overall" : keys[0]);
    var nm = function (q) { var f = D.fields.filter(function (x) { return x.k === q; })[0]; return q === "overall" ? "Отрасль в целом" : f ? f.n : q; };
    var h = H[k], n = Math.min(18, h.p.length), off = h.p.length - n, P = h.p.slice(off);
    var rows = Object.keys(h.ind).map(function (i) { var v = h.ind[i].slice(off); return [i, v, v.reduce(function (s, x) { return s + (x > 0 ? 1 : x < 0 ? -1 : 0); }, 0)]; }).sort(function (a, b) { return b[2] - a[2]; });
    return '<div class="tabs">' + keys.map(function (q) { return '<button onclick="location.hash=\'#/ism/' + rt + "/months/" + q + '\'" class="' + (q === k ? "on" : "") + '">' + esc(nm(q)) + "</button>"; }).join("") + "</div>" +
      table("<th>Отрасль</th>" + P.map(function (p) { return "<th class=n>" + ml(p) + "</th>"; }).join("") + "<th class=n>Итог</th>", rows.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td>" + r[1].map(function (v) { return cell(v > 0 ? 1 : v < 0 ? -1 : 0, Math.abs(v), ""); }).join("") + "<td class=n><b>" + f1(r[2], 0, 1) + "</b></td></tr>"; }).join("")) +
      chart("Сколько отраслей растёт и сокращается", [{ n: "Растут", c: UP, pts: h.br.map(function (r) { return [r[0], r[1]]; }) }, { n: "Сокращаются", c: DN, pts: h.br.map(function (r) { return [r[0], r[2]]; }) }]);
  }
  function pairs(D, rt, k) {
    var i = +k || 0, P = D.spreads[i] || D.spreads[0]; if (!P) return '<div class="box">Нет данных.</div>';
    var g = {}; P.ind.forEach(function (x) { (g[x.p] = g[x.p] || []).push(x); });
    return '<p class="sm">По каждой отрасли сравниваются направления двух подиндексов.</p><div class="tabs">' + D.spreads.map(function (s, j) { return '<button onclick="location.hash=\'#/ism/' + rt + "/pairs/" + j + '\'" class="' + (s === P ? "on" : "") + '">' + esc(s.n) + "</button>"; }).join("") + "</div>" +
      Object.keys(g).sort(function (a, b) { return g[b].length - g[a].length; }).map(function (p) { return '<h3><span class="dot" style="background:' + tone(g[p][0].tone) + '"></span>' + esc(p) + " — " + g[p].length + "</h3>" + table("<th>Отрасль</th><th>" + esc(P.a) + "</th><th>" + esc(P.b) + "</th>", g[p].map(function (x) { return "<tr><td>" + esc(x.n) + "</td><td>" + esc(x.a || "—") + "</td><td>" + esc(x.b || "—") + "</td></tr>"; }).join("")); }).join("");
  }
  function concl(D) {
    return '<div class="grid g3">' + D.ia.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0); }).map(function (x) { return '<div class="card" style="border-left:4px solid ' + tone(x.tone) + '"><h3>' + esc(x.n) + ' <span style="color:' + tone(x.tone) + '">' + f1(x.score, 0, 1) + "</span></h3><div>" + esc(x.verdict || "") + "</div>" + (x.up.length ? '<div class="sm">▲ ' + x.up.map(sp).join(", ") + "</div>" : "") + (x.dn.length ? '<div class="sm">▼ ' + x.dn.map(sp).join(", ") + "</div>" : "") + "</div>"; }).join("") + "</div>";
  }
  function stage(D) {
    var S = D.stage; if (!S) return '<div class="box">Нет данных.</div>';
    return '<div class="bns"><div class="bn"><b style="font-size:30px">' + esc(S.now) + "</b><span>стадия сейчас, месяцев подряд: " + S.run + '</span></div><div class="bn"><b>' + f1(S.lvl) + "</b><span>ISM, среднее за 3 месяца</span></div></div>" +
      table("<th>Стадия</th><th class=n>Доля месяцев, %</th><th class=n>Средняя длина, мес.</th><th class=n>Из них в рецессии, %</th>", S.tab.map(function (r) { return "<tr" + (r.s === S.now ? ' style="outline:2px solid var(--red)"' : "") + "><td>" + esc(r.s) + "</td><td class=n>" + r.share + "</td><td class=n>" + f1(r.dur) + "</td><td class=n>" + (r.rec == null ? "—" : r.rec) + "</td></tr>"; }).join("")) +
      '<p class="sm">Рецессии — по официальной датировке NBER. История с ' + esc(S.since) + " года. Стадии сменяются быстро, это описание, а не сигнал.</p>";
  }
  function ms(D) {
    var S = D.ms; if (!S) return '<div class="box">Нет данных.</div>';
    return '<div class="bns"><div class="bn"><b>' + f1(S.now, 1, 1) + "</b><span>промышленность минус услуги, пунктов</span></div><div class=\"bn\"><b>" + f1(S.avg, 1, 1) + "</b><span>обычная разница</span></div></div>" + chart("Промышленность и услуги", [{ n: "Промышленность", c: "#C8392E", pts: S.pts_m }, { n: "Услуги", c: "#4a6fa5", pts: S.pts_s }]);
  }
  V.ism = function (rt) {
    var p = (location.hash || "").split("/"), sec = p[3] || "sum", k = p[4];
    rt = rt === "svc" ? "svc" : "man"; var D = D0[rt];
    var body = sec === "sub" ? sub(D, rt, k) : sec === "ind" ? ind(D) : sec === "months" ? months(D, rt, k) : sec === "pairs" ? pairs(D, rt, k) : sec === "concl" ? concl(D) : sec === "stage" && D.stage ? stage(D) : sec === "ms" ? ms(D) : sum(D, rt);
    return head(rt, sec) + body;
  };
  A.nav("США", [["#/ism", "Деловая активность (ISM)"]]);
});
