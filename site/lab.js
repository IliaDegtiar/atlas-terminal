/* Атлас · лаборатория: свои индикаторы, свои мультипликаторы и фильтр компаний, свой CSV.
   Всё считается в браузере; загруженный файл и формулы никуда не отправляются (хранятся в localStorage этого устройства). */
(window.ATLAS_EXT = window.ATLAS_EXT || []).push(function (A) {
  "use strict";
  var C = A.C, V = A.V, esc = A.esc, f1 = A.f1, $ = function (s) { return document.querySelector(s); };
  var load = function (k, d) { try { return JSON.parse(localStorage.getItem("atlas." + k)) || d; } catch (e) { return d; } };
  var save = function (k, v) { try { localStorage.setItem("atlas." + k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  // ---------- разбор формулы (без eval): числа, переменные, + − * / ( ), сравнения, «и», «или», abs/min/max
  function compile(src) {
    var tk = [], re = /\s*(>=|<=|!=|[-+*\/()<>=,]|\d+(?:\.\d+)?|[A-Za-zА-Яа-яЁё_][A-Za-zА-Яа-яЁё0-9_]*)\s*/y, m, s = String(src).replace(/−/g, "-").replace(/(\d),(\d)/g, "$1.$2"), i = 0;
    while (i < s.length) { re.lastIndex = i; m = re.exec(s); if (!m) throw new Error("не понимаю символ: " + s.slice(i, i + 8)); tk.push(m[1]); i = re.lastIndex; }
    var p = 0, vars = [];
    var peek = function () { return (tk[p] || "").toLowerCase(); }, eat = function (x) { if (peek() !== x) throw new Error("ожидалось «" + x + "»"); p++; };
    function or() { var a = and(); while (peek() === "или" || peek() === "or") { p++; a = bin(a, and(), function (x, y) { return x || y ? 1 : 0; }); } return a; }
    function and() { var a = cmp(); while (peek() === "и" || peek() === "and") { p++; a = bin(a, cmp(), function (x, y) { return x && y ? 1 : 0; }); } return a; }
    var OPS = { ">": function (x, y) { return +(x > y); }, "<": function (x, y) { return +(x < y); }, ">=": function (x, y) { return +(x >= y); }, "<=": function (x, y) { return +(x <= y); }, "=": function (x, y) { return +(x === y); }, "!=": function (x, y) { return +(x !== y); } };
    function cmp() { var a = add(); if (OPS[peek()]) { var op = tk[p++]; a = bin(a, add(), OPS[op]); } return a; }
    function add() { var a = mul(); while (peek() === "+" || peek() === "-") { var op = tk[p++]; a = bin(a, mul(), op === "+" ? function (x, y) { return x + y; } : function (x, y) { return x - y; }); } return a; }
    function mul() { var a = un(); while (peek() === "*" || peek() === "/") { var op = tk[p++]; a = bin(a, un(), op === "*" ? function (x, y) { return x * y; } : function (x, y) { return y === 0 ? null : x / y; }); } return a; }
    function un() { if (peek() === "-") { p++; var a = un(); return function (e) { var v = a(e); return v == null ? null : -v; }; } return atom(); }
    function atom() {
      var t = tk[p];
      if (t === undefined) throw new Error("формула обрывается");
      if (t === "(") { p++; var a = or(); eat(")"); return a; }
      if (/^\d/.test(t)) { p++; var n = +t; return function () { return n; }; }
      if (/^[A-Za-zА-Яа-яЁё_]/.test(t)) {
        p++; var name = t.toLowerCase();
        if (tk[p] === "(") {
          var F = { abs: Math.abs, min: Math.min, max: Math.max }[name]; if (!F) throw new Error("нет функции " + name);
          p++; var args = [or()]; while (tk[p] === ",") { p++; args.push(or()); } eat(")");
          return function (e) { var v = args.map(function (g) { return g(e); }); return v.indexOf(null) >= 0 ? null : F.apply(null, v); };
        }
        vars.push(name); return function (e) { var v = e[name]; return v == null || isNaN(v) ? null : v; };
      }
      throw new Error("не ожидалось «" + t + "»");
    }
    function bin(a, b, f) { return function (e) { var x = a(e), y = b(e); if (x == null || y == null) return null; var r = f(x, y); return r == null || !isFinite(r) ? null : r; }; }
    var fn = or(); if (p < tk.length) throw new Error("лишнее после формулы: " + tk.slice(p).join(" "));
    return { fn: fn, vars: vars };
  }
  var check = function (f, known) { var c = compile(f), bad = c.vars.filter(function (v) { return known.indexOf(v) < 0; }); if (bad.length) throw new Error("неизвестные переменные: " + bad.join(", ")); return c; };
  var varTable = function (list) { return '<details class="box"><summary>Переменные и примеры</summary><table><tbody>' + list.map(function (x) { return "<tr><td><code>" + x[0] + "</code></td><td>" + esc(x[1]) + "</td></tr>"; }).join("") + "</tbody></table></details>"; };
  var tabs = function (on) { return '<div class="ptabs">' + [["", "Индикаторы стран"], ["companies", "Мультипликаторы компаний"], ["data", "Мои данные"]].map(function (t) { return '<a href="#/lab' + (t[0] ? "/" + t[0] : "") + '" class="' + (t[0] === on ? "on" : "") + '">' + t[1] + "</a>"; }).join("") + "</div>"; };
  var head = function (on, lead) { return '<span class="kick">Лаборатория</span><h1>Своя аналитика</h1><div class="lead">' + lead + "</div>" + tabs(on); };
  var saved = function (key, cur) { var a = load(key, []); return a.length ? '<div class="tabs">' + a.map(function (x, i) { return '<button data-use="' + i + '" class="' + (x.f === cur ? "on" : "") + '">' + esc(x.n) + "</button><button data-del=\"" + i + '" title="Удалить">✕</button>'; }).join("") + "</div>" : ""; };

  // ---------- свои ряды пользователя
  var mine = function () { return load("mydata", []); };
  function parseCsv(text) {
    var lines = text.replace(/^\ufeff/, "").split(/\r?\n/).filter(function (l) { return l.trim(); }); if (lines.length < 3) throw new Error("в файле меньше трёх строк");
    var sep = [";", "\t", ","].filter(function (d) { return lines[0].indexOf(d) >= 0 || lines[1].indexOf(d) >= 0; })[0]; if (!sep) throw new Error("не найден разделитель столбцов (; , или табуляция)");
    var rows = lines.map(function (l) { return l.split(sep).map(function (x) { return x.trim().replace(/^"|"$/g, ""); }); });
    var date = function (s) { var m; if ((m = s.match(/^(\d{4})-(\d\d)/))) return m[1] + "-" + m[2]; if ((m = s.match(/^(\d\d)\.(\d\d)\.(\d{4})/))) return m[3] + "-" + m[2]; if ((m = s.match(/^(\d\d)\.(\d{4})$/))) return m[2] + "-" + m[1]; if ((m = s.match(/^(19|20)\d\d$/))) return s + "-12"; return null; };
    var names = date(rows[0][0]) ? null : rows.shift(), out = [];
    var width = Math.max.apply(0, rows.map(function (r) { return r.length; }));
    for (var j = 1; j < width; j++) {
      var pts = {}; rows.forEach(function (r) { var d = date(r[0] || ""), v = parseFloat(String(r[j] || "").replace(/\s/g, "").replace(",", ".")); if (d && isFinite(v)) pts[d] = v; });
      var a = Object.keys(pts).sort().map(function (d) { return [d, pts[d]]; }); if (a.length >= 2) out.push({ n: (names && names[j]) || "Ряд " + j, pts: a.slice(-600) });
    }
    if (!out.length) throw new Error("не нашлось ни одного числового ряда: первый столбец — дата, дальше числа");
    return out;
  }

  // ---------- индикаторы стран
  var SV = ["cpi_yoy", "policy_rate", "y10", "unemp", "gdp_yoy", "pmi_m", "pmi_s"];
  var CV = [["cpi_yoy", "инфляция, % г/г"], ["policy_rate", "ключевая ставка, %"], ["y10", "доходность 10 лет, %"], ["unemp", "безработица, %"], ["gdp_yoy", "рост ВВП, % г/г"], ["pmi_m", "PMI промышленности"], ["pmi_s", "PMI услуг"],
    ["real_rate", "реальная ставка, п.п. (только сейчас)"], ["cpi_gap", "инфляция минус цель, п.п. (только сейчас)"], ["debt", "госдолг, % ВВП (только сейчас)"], ["balance", "баланс бюджета, % ВВП (только сейчас)"], ["ca", "счёт текущих операций, % ВВП (только сейчас)"]];
  var myVars = function () { return mine().map(function (s, i) { return ["my" + (i + 1), "ваш ряд: " + s.n]; }); };
  var series = function (c, k) { return k.indexOf("pmi_") === 0 ? (c.pmi || {})[k] : (c.spark || {})[k]; };
  function now(c) {
    var e = {}; SV.forEach(function (k) { if (c[k] != null) e[k] = c[k]; else { var s = series(c, k); if (s && s.length) e[k] = s[s.length - 1][1]; } });
    var fi = c.fiscal || {}; e.real_rate = c.real_rate; e.cpi_gap = c.cpi_gap; e.debt = fi.gov_debt && fi.gov_debt.now; e.balance = fi.gov_balance && fi.gov_balance.now; e.ca = fi.ca_gdp && fi.ca_gdp.now;
    mine().forEach(function (s, i) { e["my" + (i + 1)] = s.pts[s.pts.length - 1][1]; });
    return e;
  }
  function history(c, comp) {   // по месяцам; пропуски заполняются последним известным значением не дольше 3 месяцев
    var src = {}, months = {}, mi = function (d) { return +d.slice(0, 4) * 12 + +d.slice(5, 7); };
    var vars = comp.vars.filter(function (v, i, a) { return a.indexOf(v) === i; });
    for (var k = 0; k < vars.length; k++) {
      var v = vars[k], s = /^my\d+$/.test(v) ? (mine()[+v.slice(2) - 1] || {}).pts : series(c, v); if (!s || !s.length) return [];
      src[v] = {}; s.forEach(function (p) { src[v][mi(p[0])] = p[1]; months[mi(p[0])] = p[0].slice(0, 7); });
    }
    return Object.keys(months).map(Number).sort(function (a, b) { return a - b; }).map(function (m) {
      var e = {}; vars.forEach(function (v) { for (var b = 0; b <= 3; b++) if (src[v][m - b] != null) { e[v] = src[v][m - b]; return; } });
      return [months[m], comp.fn(e)];
    }).filter(function (p) { return p[1] != null; }).slice(-60);
  }
  var IND0 = [{ n: "Реальная доходность 10 лет", f: "y10 - cpi_yoy" }, { n: "Индекс бедности (инфляция + безработица)", f: "cpi_yoy + unemp" }, { n: "Деловая активность", f: "(pmi_m + pmi_s) / 2" }];
  var indState = { f: "y10 - cpi_yoy", cc: "US" };
  function labIndicators() {
    var vars = CV.concat(myVars()), known = vars.map(function (x) { return x[0]; });
    setTimeout(function () {
      var inp = $("#lf"), cc = $("#lcc"), out = $("#lout");
      function run() {
        indState.f = inp.value; indState.cc = cc.value;
        try {
          var comp = check(inp.value, known);
          var rows = C.countries.filter(function (c) { return c.c !== "EA"; }).map(function (c) { return { c: c, v: comp.fn(now(c)) }; }).filter(function (x) { return x.v != null; }).sort(function (a, b) { return b.v - a.v; });
          if (!rows.length) throw new Error("ни по одной стране не хватает данных для этой формулы");
          var miss = C.countries.filter(function (c) { return c.c !== "EA" && !rows.some(function (r) { return r.c === c; }); });
          var c = C.countries.filter(function (x) { return x.c === cc.value; })[0], h = c ? history(c, comp) : [];
          out.innerHTML = (h.length > 2 ? A.fig("Ваш индикатор: " + c.n, "расчёт по вашей формуле", A.line([{ n: "индикатор", c: "#C8392E", pts: h }], { h: 220, w: 640, d: 2 })) : '<div class="box">Для выбранной страны истории по этой формуле нет (часть переменных есть только «сейчас»).</div>') +
            A.fig("Рейтинг стран по вашему индикатору", "расчёт по вашей формуле", A.bars(rows.map(function (x) { return [x.c.n, x.v, x.v >= 0 ? "#2D5A3F" : "#A4332B"]; }), { fmt: function (v) { return f1(v, 2); } })) +
            (miss.length ? '<p class="sm"><span>Нет данных по странам:</span> ' + miss.map(function (x) { return '<a href="#/country/' + x.c + '">' + esc(x.n) + "</a>"; }).join(", ") + ".</p>" : "");
        } catch (e) { out.innerHTML = '<div class="box">' + esc(e.message) + "</div>"; }
      }
      $("#lrun").onclick = run; inp.onkeydown = function (e) { if (e.key === "Enter") run(); }; cc.onchange = run;
      $("#lsave").onclick = function () { var n = $("#lname").value.trim() || inp.value, a = load("ind", []); a.push({ n: n.slice(0, 40), f: inp.value }); save("ind", a.slice(-20)); indState.f = inp.value; A.reroute(); };
      bindSaved("ind", function (x) { inp.value = x.f; run(); }); run();
    }, 0);
    if (!load("ind", null)) save("ind", IND0);
    return head("", "Задайте формулу — Атлас посчитает рейтинг стран и историю по выбранной стране. Индикатор сохраняется на этом устройстве.") + saved("ind", indState.f) +
      '<div class="tools"><input id="lf" style="width:min(460px,100%)" value="' + esc(indState.f) + '" placeholder="например: y10 - cpi_yoy"><button class="fav" id="lrun">Посчитать</button></div><div class="tools"><select id="lcc">' + C.countries.map(function (c) { return '<option value="' + c.c + '"' + (c.c === indState.cc ? " selected" : "") + ">" + esc(c.n) + "</option>"; }).join("") + '</select><input id="lname" placeholder="Название индикатора"><button class="fav" id="lsave">Сохранить</button></div>' +
      varTable(vars) + '<div id="lout"></div>';
  }
  function bindSaved(key, use) {
    document.querySelectorAll("[data-use]").forEach(function (b) { b.onclick = function () { use(load(key, [])[+b.dataset.use]); }; });
    document.querySelectorAll("[data-del]").forEach(function (b) { b.onclick = function () { var a = load(key, []); a.splice(+b.dataset.del, 1); save(key, a); A.reroute(); }; });
  }

  // ---------- мультипликаторы и фильтр компаний
  var MV = [["rev", "выручка за последний год, млн"], ["ni", "чистая прибыль, млн"], ["fcf", "свободный денежный поток, млн"], ["debt", "долг, млн"], ["cash", "деньги, млн"], ["equity", "капитал, млн"],
    ["growth", "рост выручки, % г/г"], ["margin", "операционная маржа, %"], ["dmargin", "изменение маржи, п.п."], ["roic", "ROIC, %"], ["de", "долг / капитал"], ["cap", "капитализация, млн — вводите сами (в валюте отчёта)"]];
  var MUL0 = [{ n: "Чистый долг к потоку", f: "(debt - cash) / fcf", w: "" }, { n: "Рентабельность капитала, %", f: "ni / equity * 100", w: "equity > 0" }, { n: "Растут и зарабатывают", f: "margin", w: "growth > 15 и margin > 15" }];
  var mulState = { f: "(debt - cash) / fcf", w: "fcf > 0", sec: "", asc: false };
  function coEnv(c) {
    var y = c.h && c.h.y && c.h.y.length ? c.h.y[c.h.y.length - 1] : [];
    return { rev: y[1], ni: y[2], fcf: y[3], debt: y[4], cash: y[5], equity: y[6], growth: c.g, margin: c.margin, dmargin: c.dm, roic: c.roic, de: c.de, cap: load("caps", {})[c.t] };
  }
  function labCompanies() {
    var known = MV.map(function (x) { return x[0]; }), secs = C.companies.map(function (c) { return c.sector; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
    setTimeout(function () {
      var fi = $("#mf"), wi = $("#mw"), si = $("#ms"), oi = $("#mo"), out = $("#mout");
      function run() {
        mulState = { f: fi.value, w: wi.value, sec: si.value, asc: oi.value === "asc" };
        try {
          var F = check(fi.value, known), W = wi.value.trim() ? check(wi.value, known) : null;
          var rows = [];
          C.companies.forEach(function (c) { if (si.value && c.sector !== si.value) return; var e = coEnv(c); if (W && !W.fn(e)) return; var v = F.fn(e); if (v != null) rows.push({ c: c, v: v }); });
          rows.sort(function (a, b) { return mulState.asc ? a.v - b.v : b.v - a.v; });
          var needCap = F.vars.concat(W ? W.vars : []).indexOf("cap") >= 0;
          window._labRows = rows;
          out.innerHTML = (needCap ? '<div class="box">В формуле есть капитализация: впишите её у нужных компаний ниже. Цены акций Атлас не публикует.' + capForm() + "</div>" : "") +
            '<p class="sm">Подходит компаний: ' + rows.length + '</p><table><thead><tr><th>Тикер</th><th>Компания</th><th>Отрасль</th><th class=n>Значение</th></tr></thead><tbody>' + rows.slice(0, 100).map(function (x) { return '<tr><td><a href="#/company/' + encodeURIComponent(x.c.t) + '"><b>' + esc(x.c.t) + "</b></a></td><td>" + esc(x.c.n) + "</td><td>" + esc(x.c.industry || "") + "</td><td class=n><b>" + f1(x.v, 2) + "</b></td></tr>"; }).join("") + '</tbody></table><div class="note">Показаны первые 100. Расчёт по годовой отчётности SEC; не рекомендация.</div>';
          if (needCap) bindCaps(run);
        } catch (e) { out.innerHTML = '<div class="box">' + esc(e.message) + "</div>"; }
      }
      $("#mrun").onclick = run; si.onchange = oi.onchange = run; fi.onkeydown = wi.onkeydown = function (e) { if (e.key === "Enter") run(); };
      $("#msave").onclick = function () { var a = load("mul", []); a.push({ n: ($("#mname").value.trim() || fi.value).slice(0, 40), f: fi.value, w: wi.value }); save("mul", a.slice(-20)); mulState.f = fi.value; mulState.w = wi.value; A.reroute(); };
      bindSaved("mul", function (x) { fi.value = x.f; wi.value = x.w || ""; run(); }); run();
    }, 0);
    if (!load("mul", null)) save("mul", MUL0);
    return head("companies", "Свой мультипликатор и свой фильтр по отчётности " + C.companies.length + " компаний.") + saved("mul", mulState.f) +
      '<div class="tools"><input id="mf" style="width:min(380px,100%)" value="' + esc(mulState.f) + '" placeholder="Мультипликатор: (debt - cash) / fcf"><input id="mw" style="width:min(320px,100%)" value="' + esc(mulState.w) + '" placeholder="Фильтр: margin > 15 и growth > 10"></div>' +
      '<div class="tools"><select id="ms"><option value="">Все секторы</option>' + secs.map(function (s) { return "<option" + (s === mulState.sec ? " selected" : "") + ">" + esc(s) + "</option>"; }).join("") + '</select><select id="mo"><option value="desc">Сначала большие</option><option value="asc"' + (mulState.asc ? " selected" : "") + '>Сначала малые</option></select><button class="fav" id="mrun">Посчитать</button><input id="mname" placeholder="Название"><button class="fav" id="msave">Сохранить</button></div>' +
      varTable(MV) + '<div id="mout"></div>';
  }
  var capForm = function () { var a = load("caps", {}); return '<div class="tools"><input id="ct" placeholder="Тикер" style="width:110px"><input id="cv" placeholder="Капитализация, млн" style="width:200px"><button class="fav" id="cadd2">Записать</button></div><p class="sm">' + Object.keys(a).map(function (k) { return esc(k) + ": " + a[k]; }).join(" · ") + "</p>"; };
  function bindCaps(run) { var b = $("#cadd2"); if (!b) return; b.onclick = function () { var t = $("#ct").value.trim().toUpperCase(), v = parseFloat($("#cv").value.replace(/\s/g, "").replace(",", ".")); if (!t || !isFinite(v)) return; var a = load("caps", {}); a[t] = v; save("caps", a); run(); }; }

  // ---------- свои данные
  function labData() {
    setTimeout(function () {
      var fi = $("#upf"); if (fi) fi.onchange = function () {
        var f = fi.files[0]; if (!f) return; if (f.size > 2e6) { $("#upmsg").textContent = "Файл больше 2 МБ."; return; }
        var r = new FileReader(); r.onload = function () { try { var a = mine().concat(parseCsv(String(r.result))).slice(-12); if (!save("mydata", a)) throw new Error("в браузере не хватило места"); A.reroute(); } catch (e) { $("#upmsg").textContent = e.message; } }; r.readAsText(f);
      };
      document.querySelectorAll("[data-rmd]").forEach(function (b) { b.onclick = function () { var a = mine(); a.splice(+b.dataset.rmd, 1); save("mydata", a); A.reroute(); }; });
    }, 0);
    var a = mine();
    return head("data", "Загрузите CSV: первый столбец — дата (2026-11, 30.11.2026 или год), дальше числа. Файл читается только в вашем браузере и никуда не отправляется.") +
      '<div class="tools"><input type="file" id="upf" accept=".csv,.txt,.tsv"></div><p class="sm" id="upmsg"></p>' +
      (a.length ? a.map(function (s, i) { return A.fig("my" + (i + 1) + " · " + s.n, "ваш файл", A.line([{ n: s.n, c: "#4a6fa5", pts: s.pts.slice() }], { h: 200, w: 640, d: 2 })) + '<p><button class="fav" data-rmd="' + i + '">Удалить ряд</button></p>'; }).join("") + '<div class="note">Свои ряды доступны в формулах индикаторов как my1, my2 и так далее.</div>' : '<div class="box">Пока своих рядов нет.</div>');
  }

  V.lab = function (arg) { return arg === "companies" ? labCompanies() : arg === "data" ? labData() : labIndicators(); };
  A.nav("Лаборатория", [["#/lab", "Индикаторы стран"], ["#/lab/companies", "Мультипликаторы компаний"], ["#/lab/data", "Мои данные"]], "Портфель");
});
