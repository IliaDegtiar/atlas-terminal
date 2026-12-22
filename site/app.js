(function () {
  "use strict";
  var C = window.CONTENT, app = document.getElementById("app"), $ = function (s) { return document.querySelector(s); };
  var PH = ["Подъём", "Перегрев", "Стагфляция", "Охлаждение"], PC = { "Подъём": "#2D5A3F", "Перегрев": "#B07A1E", "Стагфляция": "#7D2B33", "Охлаждение": "#2B4369" };
  var MON = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var f1 = function (v, d, sg) { return v == null || isNaN(v) ? "—" : (sg && v > 0 ? "+" : "") + Number(v).toFixed(d == null ? 1 : d); };
  var ml = function (ym) { var p = String(ym).split("-"); return MON[+p[1] - 1] + " " + p[0].slice(2); };
  var dru = function (iso) { var p = iso.slice(0, 10).split("-"); return +p[2] + " " + ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"][+p[1] - 1] + " " + p[0]; };
  var cmap = {}; C.countries.forEach(function (c) { cmap[c.c] = c; });
  // поиск страны: русское и английское название, код, привычные варианты; без учёта регистра и значков над буквами (Türkiye = turkiye)
  var norm = function (x) { return String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  var ALT = { TR: "turkey турция", CZ: "czech czechia чехия", GB: "uk britain england англия британия", US: "usa united states america америка соединенные штаты", NL: "holland голландия", KR: "korea южная корея", AE: "uae оаэ", BY: "belorussia белоруссия", MD: "moldavia молдавия", KG: "киргизия", ZA: "south africa юар", EA: "eurozone euro area еврозона" };
  var hit = function (c, q) { var t = norm(q).trim(); return !t || c.c.toLowerCase() === t || norm(c.n + " " + (window.I18N ? I18N.en(c.n) : "") + " " + (ALT[c.c] || "")).indexOf(t) >= 0; };
  var noData = function (list) { return list.length ? '<p class="sm"><span>Нет данных по странам:</span> ' + list.map(function (c) { return '<a href="#/country/' + c.c + '">' + esc(c.n) + "</a>"; }).join(", ") + ".</p>" : ""; };
  var REGS = ["Северная Америка", "Европа", "Россия и СНГ", "Азия и Океания", "Ближний Восток и Африка", "Латинская Америка"];
  var pill = function (p) { return '<span class="pill" style="background:' + (PC[p] || "#555") + '">' + esc(p || "—") + "</span>"; };
  $("#asof").textContent = "Данные на " + dru(C.asof) + ".";

  // ---------- графики
  function bars(items, o) {   // items: [name, value, color]
    o = o || {}; var w = o.w || 640, row = 17, L = o.L || 130, vals = items.map(function (x) { return x[1]; }), lo = Math.min(0, Math.min.apply(0, vals)), hi = Math.max(0, Math.max.apply(0, vals)), sp = (hi - lo) || 1;
    var X = function (v) { return L + (w - L - 55) * (v - lo) / sp; }, fm = o.fmt || function (v) { return f1(v, 1); }, out = "";
    items.forEach(function (x, k) { var y = k * row, a = Math.min(X(0), X(x[1])), b = Math.max(X(0), X(x[1]));
      out += '<text x="' + (L - 6) + '" y="' + (y + 12.5) + '" text-anchor="end" font-size="11">' + esc(x[0]) + '</text><rect x="' + a + '" y="' + (y + 2.5) + '" width="' + Math.max(1, b - a) + '" height="11" fill="' + (x[2] || "#2B4369") + '" rx="1.5"/><text x="' + (x[1] >= 0 ? b + 5 : X(0) + 5) + '" y="' + (y + 12.5) + '" font-size="10.5" font-weight="700">' + fm(x[1]) + "</text>"; });
    out += '<line x1="' + X(0) + '" x2="' + X(0) + '" y1="0" y2="' + items.length * row + '" stroke="#444"/>';
    if (o.ref != null && o.ref >= lo && o.ref <= hi) out += '<line x1="' + X(o.ref) + '" x2="' + X(o.ref) + '" y1="0" y2="' + items.length * row + '" stroke="#D6201F" stroke-dasharray="4 3"/>';
    return '<svg viewBox="0 0 ' + w + " " + items.length * row + '" width="100%" style="max-width:820px">' + out + "</svg>";
  }
  function lab(k) { return /^\d{4}$/.test(k) ? k : (/^\d{4}-\d\d/.test(k) ? ml(k.slice(0, 7)) : k); }
  function recent(pts, yrs) { if (!pts || !pts.length) return []; var last = pts[pts.length - 1][0], y = +String(last).slice(0, 4) - yrs, cut = String(y) + String(last).slice(4); return pts.filter(function (p) { return p[0] >= cut; }); }
  function line(series, o) {   // series: [{n,c,pts:[[дата|метка,v]]}] — оси по объединению дат
    o = o || {}; var w = o.w || 640, h = o.h || 200, L = 40, R = 12, T = 10, B = 24, all = [], keys = {};
    series.forEach(function (s) { s.pts = s.pts.filter(function (p) { return p[1] != null; }); s.pts.forEach(function (p) { all.push(p[1]); keys[p[0]] = 1; }); });
    if (!all.length) return '<div class="sm">нет данных</div>';
    var ks = Object.keys(keys).sort(), ix = {}; ks.forEach(function (k, i) { ix[k] = i; });
    var lo = Math.min.apply(0, all), hi = Math.max.apply(0, all), pos = lo >= 0; if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } var pd = (hi - lo) * .1 || 1; lo -= pd; hi += pd; if (o.zero && pos) lo = 0; L = Math.max(L, 12 + 6.5 * f1(hi, o.d == null ? 1 : o.d).length);
    var n = ks.length, X = function (i) { return L + (w - L - R) * i / Math.max(1, n - 1); }, Y = function (v) { return T + (h - T - B) * (1 - (v - lo) / (hi - lo)); }, out = "", d1 = o.d == null ? 1 : o.d;
    for (var k = 0; k < 5; k++) { var v = lo + (hi - lo) * k / 4; out += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#fff" stroke-width="1.3"/><text x="' + (L - 5) + '" y="' + (Y(v) + 3.5) + '" text-anchor="end" font-size="10" fill="#555">' + f1(v, d1) + "</text>"; }
    if (o.zero) out += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#444"/>';
    series.forEach(function (s) { if (!s.pts.length) return; var d = s.pts.map(function (p, i) { return (i ? "L" : "M") + X(ix[p[0]]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join(" "), last = s.pts[s.pts.length - 1];
      out += '<path d="' + d + '" fill="none" stroke="' + s.c + '" stroke-width="2.2"/><circle cx="' + X(ix[last[0]]) + '" cy="' + Y(last[1]) + '" r="3" fill="' + s.c + '"/><text x="' + (X(ix[last[0]]) - 5) + '" y="' + (Y(last[1]) - 7) + '" text-anchor="end" font-size="11" font-weight="700" fill="' + s.c + '">' + f1(last[1], d1) + "</text>"; });
    var step = Math.max(1, Math.round(n / 6)); ks.forEach(function (k, i) { if (i % step === 0) out += '<text x="' + X(i) + '" y="' + (h - 6) + '" text-anchor="middle" font-size="10" fill="#555">' + esc(lab(k)) + "</text>"; });
    var lg = series.length > 1 ? '<div class="lgd">' + series.map(function (s) { return '<span class="lg"><i style="background:' + s.c + '"></i>' + esc(s.n) + "</span>"; }).join("") + "</div>" : "";
    return '<div class="chart"><svg viewBox="0 0 ' + w + " " + h + '" width="100%">' + out + "</svg>" + lg + "</div>";
  }
  function stack(parts) {
    var tot = parts.reduce(function (a, p) { return a + p[1]; }, 0) || 1, x = 0, out = "";
    parts.forEach(function (p) { var ww = 640 * p[1] / tot; if (ww > .5) { out += '<rect x="' + x + '" y="0" width="' + ww + '" height="34" fill="' + p[2] + '"/>'; if (ww > 46) out += '<text x="' + (x + ww / 2) + '" y="22" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">' + Math.round(p[1]) + " %</text>"; x += ww; } });
    return '<svg viewBox="0 0 640 34" width="100%">' + out + "</svg>" + '<div class="lgd">' + parts.map(function (p) { return '<span class="lg"><i style="background:' + p[2] + '"></i>' + esc(p[0]) + ": " + Math.round(p[1]) + " %</span>"; }).join("") + "</div>";
  }
  var fig = function (t, src, body) { return '<div class="fig"><div class="figt"><b>' + esc(t) + "</b></div>" + body + '<div class="figs">Источник: ' + esc(src) + ' <a class="png" data-png="1" title="Скачать график как картинку">⬇ PNG</a></div></div>'; };

  function spk(c) {
    var p = ((c.spark || {}).cpi_yoy || []).slice(-36); if (p.length < 3) return "";
    var v = p.map(function (x) { return x[1]; }), lo = Math.min.apply(0, v), hi = Math.max.apply(0, v), sp = (hi - lo) || 1;
    var d = v.map(function (y, i) { return (i ? "L" : "M") + (i * 88 / (v.length - 1)).toFixed(1) + "," + (20 - 18 * (y - lo) / sp).toFixed(1); }).join(" ");
    return '<svg class="spk" viewBox="0 0 90 22"><path d="' + d + '" fill="none" stroke="' + (v[v.length - 1] >= v[0] ? "#D6201F" : "#2D5A3F") + '" stroke-width="1.8"/></svg>';
  }
  var GL = { "Фаза": "Состояние экономики по росту и инфляции относительно нормы: Подъём, Перегрев, Стагфляция, Охлаждение.", "Стадия": "Направление движения внутри цикла: экспансия, пик, замедление, рецессия, дно, восстановление.",
    "Инфл., %": "Рост потребительских цен за год, %.", "Ставка, %": "Ключевая ставка центрального банка, %.", "Реальная, п.п.": "Реальная ставка: ключевая ставка минус инфляция. Отрицательная — политика мягкая.", "10 лет, %": "Доходность государственных облигаций на 10 лет.",
    "Безраб., %": "Доля безработных в рабочей силе.", "ВВП г/г, %": "Рост ВВП к тому же периоду прошлого года.", "Доля портф., %": "Доля страны в модельном портфеле Атласа.", "Δ маржи, п.п.": "Изменение операционной маржи за год в процентных пунктах.",
    "ROIC, %": "Отдача на вложенный капитал: прибыль после налогов к вложенному капиталу.", "Долг/капитал": "Отношение долга к собственному капиталу.", "Балл": "Сравнительная оценка здоровья отрасли или сектора по отчётности, 0–100.", "Выручка, % г/г": "Рост выручки к тому же кварталу прошлого года.", "Базовая доля, %": "Доля до поправки на фазу страны.", "Итоговая доля, %": "Доля после поправки на фазу и тренд." };
  var glossaryView = function () { return '<h1>Глоссарий</h1><div class="lead">Короткие определения терминов, которые встречаются в терминале.</div><table><tr><th>Термин</th><th>Что значит</th></tr>' + Object.keys(GL).concat(["8 из 10 исходов", "Индекс ставок", "Нагрузка иждивенцев", "Индексы управления (WGI)"]).map(function (k) { var t = GL[k] || { "8 из 10 исходов": "Диапазон, в который укладываются 8 из 10 исходов прогноза модели.", "Индекс ставок": "Доля центральных банков, снизивших ставку, минус доля повысивших, %.", "Нагрузка иждивенцев": "Число детей и пожилых на 100 человек рабочего возраста.", "Индексы управления (WGI)": "Оценки Всемирного банка от −2,5 до +2,5: контроль коррупции, эффективность власти, политическая стабильность, верховенство права." }[k]; return "<tr><td><b>" + esc(k) + "</b></td><td>" + esc(t) + "</td></tr>"; }).join("") + "</table>"; };
  // ---------- таблица с сортировкой
  function table(id, cols, rows, sortKey, desc) {
    var st = { k: sortKey, d: desc };
    function render() {
      var r = rows.slice().sort(function (a, b) { var x = a[st.k], y = b[st.k]; if (x == null) return 1; if (y == null) return -1; return (typeof x === "string" ? (isEn() ? I18N.en(x).localeCompare(I18N.en(y), "en") : x.localeCompare(y)) : x - y) * (st.d ? -1 : 1); });
      var h = "<table><tr>" + cols.map(function (c) { return '<th class="' + (c.n ? "n" : "") + '" data-k="' + c.k + '" title="' + esc(GL[c.t] || "") + '">' + esc(c.t) + (st.k === c.k ? (st.d ? " ▼" : " ▲") : "") + "</th>"; }).join("") + "</tr>" +
        r.map(function (x) { return "<tr>" + cols.map(function (c) { return '<td class="' + (c.n ? "n" : "") + '">' + (c.f ? c.f(x) : esc(x[c.k])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>";
      var box = document.getElementById(id); box.innerHTML = h;
      box.querySelectorAll("th").forEach(function (th) { th.onclick = function () { var k = th.dataset.k; if (st.k === k) st.d = !st.d; else { st.k = k; st.d = true; } render(); }; });
    }
    setTimeout(render, 0); return '<div id="' + id + '"></div>';
  }

  // ---------- экраны
  var favs = function () { try { return JSON.parse(localStorage.getItem("atlas.fav") || "[]"); } catch (e) { return []; } };
  var isFav = function (k) { return favs().indexOf(k) >= 0; };
  function toggleFav(k) { var a = favs(), i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else a.push(k); localStorage.setItem("atlas.fav", JSON.stringify(a)); }
  var star = function (k) { return '<button class="fav" data-fav="' + esc(k) + '">' + (isFav(k) ? "★ В избранном" : "☆ В избранное") + "</button>"; };
  var CSVH = { "Страна": "Country", "Регион": "Region", "Фаза": "Phase", "Стадия": "Stage", "Инфляция %": "Inflation %", "Ставка %": "Policy rate %", "Реальная ставка п.п.": "Real rate pp", "Доходность 10 лет %": "10-year yield %", "Безработица %": "Unemployment %", "Рост ВВП %": "GDP growth %", "Доля в портфеле %": "Portfolio share %",
    "Тикер": "Ticker", "Компания": "Company", "Сектор": "Sector", "Отрасль": "Industry", "Выручка % г/г": "Revenue % y/y", "Маржа %": "Margin %", "Δ маржи п.п.": "Margin change pp", "ROIC %": "ROIC %", "Долг/капитал": "Debt/equity" };
  var isEn = function () { return window.I18N && I18N.get() === "en"; };
  var csv = function (name, head, rows) { if (isEn()) { head = head.map(function (x) { return CSVH[x] || x; }); rows = rows.map(function (r) { return r.map(function (v) { return typeof v === "string" ? I18N.en(v) : v; }); }); } var t = "\ufeff" + [head].concat(rows).map(function (r) { return r.map(function (v) { v = v == null ? "" : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";"); }).join("\r\n"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/csv" })); a.download = name; a.click(); };
  var V = {}; V.glossary = glossaryView;
  var MODES = { phase: ["Фаза цикла", null], cpi_yoy: ["Инфляция", 1], real_rate: ["Реальная ставка", 1], unemp: ["Безработица", 1], gdp_yoy: ["Рост ВВП", 1], policy_rate: ["Ставка", 2] };
  function heat(v, k, vals) {   // цвет плитки по значению
    var lo = Math.min.apply(0, vals), hi = Math.max.apply(0, vals), t = (v - lo) / ((hi - lo) || 1);
    if (k === "gdp_yoy" || k === "real_rate") t = 1 - t;       // больше — лучше (зелёный)
    var r = Math.round(45 + 200 * t), g = Math.round(150 - 90 * t), bl = Math.round(95 - 40 * t);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }
  function pmap(mode) {
    var out = "", vals = [];
    if (mode !== "phase") C.countries.forEach(function (c) { if (c.c !== "EA" && c[mode] != null) vals.push(c[mode]); });
    REGS.forEach(function (r) {
      var cc = C.countries.filter(function (c) { return c.region === r && c.c !== "EA"; }); if (!cc.length) return;
      out += '<div class="rgt">' + esc(r) + '</div><div class="pm">' + cc.map(function (c) {
        var v = mode === "phase" ? null : c[mode], bg = mode === "phase" ? (PC[c.phase] || "#555") : (v == null ? "#555" : heat(v, mode, vals));
        return '<a class="pt" href="#/country/' + c.c + '" style="background:' + bg + '" title="' + esc(c.n) + (v != null ? ": " + f1(v, MODES[mode][1]) : ": " + esc(c.phase || "")) + '"><b>' + c.c + "</b><span>" + esc(c.n) + "</span>" + (mode !== "phase" ? "<i>" + f1(v, MODES[mode][1]) + "</i>" : "") + "</a>"; }).join("") + "</div>";
    });
    return out;
  }
  // ссылка на PDF по языку интерфейса: обе в разметке, лишнюю прячет CSS (язык переключается без перерисовки)
  function pdfPair(ru, en, mk) { return ru ? mk(ru, en ? " has-en" : "") + (en ? mk(en, " pdf-en") : "") : ""; }
  V.home = function () {
    var w = C.world.now, st = C.world.stages || {}, stc = { "Экспансия": "#2D5A3F", "Пик": "#B07A1E", "Замедление": "#8a6a3a", "Рецессия": "#7D2B33", "Дно": "#5b3a3f", "Восстановление": "#3d7f59" };
    var real = C.countries.filter(function (c) { return c.c !== "EA"; }), cnt = {}; PH.forEach(function (p) { cnt[p] = real.filter(function (c) { return c.phase === p; }).length; });
    var cpis = real.filter(function (c) { return c.cpi_yoy != null; }).sort(function (a, b) { return b.cpi_yoy - a.cpi_yoy; });
    var cover = '<div class="cov" style="background-image:url(img/cover.jpg)"><div class="kick" style="color:#fff">Макро-обзор · ' + dru(C.asof) + "</div><h1>Мир в разных фазах: " + real.length + " экономик, ставки, доллар и доли портфеля</h1><div class=\"lead\">Единого мирового цикла нет: " + cnt["Подъём"] + " экономик растут, " + cnt["Стагфляция"] + " страдают от высоких цен при слабом росте</div>" +
      '<div class="ctas"><a class="cta" href="#/countries">Открыть страны <i><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 11 3M5 3h6v6"/></svg></i></a><a class="cta ghost" href="#/compare">Сравнить страны <i><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 11 3M5 3h6v6"/></svg></i></a>' + pdfPair(C.pdf, C.pdf_en, function (u, cls) { return '<a class="cta ghost' + cls + '" href="' + u + '">Скачать PDF <i><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2v8m-3-3 3 3 3-3M2 12h10"/></svg></i></a>'; }) + '</div><div class="hk"><div><b>' + real.length + "</b><span>экономик в обзоре</span></div><div><b>" + cnt["Стагфляция"] + "</b><span>в стагфляции</span></div><div><b>" + f1(cpis[0].cpi_yoy) + " %</b><span>инфляция: " + esc(cpis[0].n) + "</span></div><div><b>" + C.cb.hike + " / " + C.cb.cut + "</b><span>банков повысили / снизили ставку</span></div></div></div>";
    var h = cover + '<h2 class="s" style="border:0;margin-top:0">Карта фаз</h2><div class="lead">Каждая плитка — страна. Выберите, чем её раскрасить; нажмите на плитку, чтобы открыть карточку.</div>' +
      '<div class="tabs" id="pmt">' + Object.keys(MODES).map(function (k) { return '<button data-m="' + k + '"' + (k === "phase" ? ' class="on"' : "") + ">" + MODES[k][0] + "</button>"; }).join("") + '</div><div id="pmap">' + pmap("phase") + "</div>" +
      '<div class="lgd">Фазы: ' + PH.map(function (p) { return '<span class="lg"><i style="background:' + PC[p] + '"></i>' + p + "</span>"; }).join("") + " · для показателей зелёный — лучше, красный — хуже</div>" +
      '<h2>Главное за месяц</h2><ul class="key">' + C.key.map(function (k) { return "<li>" + esc(k) + "</li>"; }).join("") + "</ul>" +
      fig("Доли мирового ВВП по фазам цикла, %", "расчёты Атласа", stack(PH.map(function (p) { return [p, w[p] || 0, PC[p]]; }))) +
      fig("Доли мирового ВВП по стадиям цикла, %", "расчёты Атласа", stack(Object.keys(st).map(function (k) { return [k, st[k], stc[k] || "#777"]; })));
    var hist = C.world.hist; if (hist && hist.length > 3) h += fig("Динамика долей мирового ВВП по фазам, %", "расчёты Атласа", line(PH.map(function (p) { return { n: p, c: PC[p], pts: hist.map(function (x) { return [x.m, x[p] || 0]; }) }; }), { d: 0 }));
    h += "<h2>Очерки</h2>" + essayCards(C.essays.slice(0, 3));
    return h;
  };
  var EIMG = { stag: "stag", dollar: "usd", sectors: "ind", companies: "ind", world: "cycle" };
  var EM = { stag: ["burg", "Очерки", "Очерк · цикл", "Чем стагфляция отличается от 1970-х"], dollar: ["navy", "Очерки", "Очерк · валюты", "Кто платит, когда дорожает доллар"], sectors: ["bottle", "США", "США · отрасли", "Где растёт выручка и падает маржа"],
    companies: ["ochre", "США", "США · компании", "Кто вырос быстрее всех, у кого давление на прибыль"], world: ["ink", "Мир", "Мир · цикл", "Доли мирового ВВП по фазам и стадиям"] };
  var ERUB = ["Очерки", "США", "Мир"];
  function efigs(e) { var d = document.createElement("div"); d.innerHTML = e.h; var o = []; d.querySelectorAll(".bn").forEach(function (b) { if (o.length < 3 && b.querySelector("b") && b.querySelector("span")) o.push([b.querySelector("b").textContent, b.querySelector("span").textContent]); }); return o; }
  function edek(e) { var d = document.createElement("div"); d.innerHTML = e.h; var l = d.querySelector(".lede"); return l ? l.textContent : (EM[e.id] || [])[3] || ""; }
  function dollarArt() {   // запасная картинка: индекс доллара ФРС (H.10)
    var d = C.dollar.filter(function (x) { return x.k === "US_DOLLAR_INDEX_BROAD"; })[0]; if (!d) return "";
    var v = d.pts.map(function (p) { return p[1]; }), lo = Math.min.apply(0, v), hi = Math.max.apply(0, v), sp = (hi - lo) || 1, n = v.length;
    var pts = v.map(function (y, i) { return (i * 300 / (n - 1)).toFixed(1) + "," + (170 - 150 * (y - lo) / sp).toFixed(1); }).join(" ");
    return '<svg viewBox="0 0 300 190" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><polygon points="0,190 ' + pts + ' 300,190" fill="#C9A465" opacity=".18"/><polyline points="' + pts + '" fill="none" stroke="#C9A465" stroke-width="3"/><text x="12" y="24" font-size="13" fill="#EDE4D2" font-family="Arial" font-weight="700">Индекс доллара ФРС: ' + f1(d.v) + " (" + f1(d.ch12m, 1, 1) + ' % за год)</text></svg>';
  }
  function poster(e, i, sm) {
    var m = EM[e.id] || ["navy", "Материал", "Материал", ""], fg = efigs(e);
    return '<a class="jp jt-' + m[0] + (sm ? " sm" : "") + '" data-eo="' + e.id + '"><div class="jp-in"><div class="jp-mast"><span class="jp-mk"></span><span class="jp-wm">ATLAS</span><span class="jp-sub">Макро-обзор<br>' + dru(C.asof) + '</span></div>' +
      '<div class="jp-kick">' + esc(m[2]) + '</div><h3 class="jp-h">' + esc(e.t) + '</h3><div class="jp-art"><img src="img/' + (EIMG[e.id] || "cover") + '.jpg" onerror="this.remove()" alt="">' + (e.id === "dollar" ? dollarArt() : "") + '</div><p class="jp-dek">' + esc(edek(e)) + "</p>" +
      (fg.length ? '<div class="jp-figs">' + fg.map(function (f) { return "<div><b>" + esc(f[0]) + "</b><span>" + esc(f[1]) + "</span></div>"; }).join("") + "</div>" : "") + '<div class="jp-no">МАТЕРИАЛ ' + (i + 1) + " · " + esc(m[1]) + "</div></div></a>";
  }
  function essayCards(list) { return '<div class="jgrid">' + list.map(function (e) { return poster(e, C.essays.indexOf(e), true); }).join("") + "</div>"; }
  function openEssay(id) {
    var i = C.essays.findIndex(function (x) { return x.id === id; }); if (i < 0) return; var e = C.essays[i], old = document.querySelector(".jov"); if (old) old.remove();
    var ov = document.createElement("div"); ov.className = "jov"; document.body.style.overflow = "hidden";
    ov.innerHTML = '<div class="pn"><div class="bar"><span class="sm">' + esc((EM[e.id] || [])[2] || "") + " · материал " + (i + 1) + " из " + C.essays.length + '</span><span style="display:flex;gap:8px">' + (i > 0 ? '<button data-n="-1">◀</button>' : "") + (i < C.essays.length - 1 ? '<button data-n="1">▶</button>' : "") + '<button data-n="0">✕ Закрыть</button></span></div><div class="essay">' + (e.id === "dollar" ? '<div class="dart">' + dollarArt() + "</div>" : "") + '<img class="ban" src="img/' + (EIMG[e.id] || "cover") + '.jpg" onerror="this.remove()" alt="">' + e.h + "</div></div>";
    document.body.appendChild(ov);
    function close() { ov.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", kd); }
    function go(n) { close(); openEssay(C.essays[i + n].id); }
    function kd(ev) { if (ev.key === "Escape") close(); else if (ev.key === "ArrowLeft" && i > 0) go(-1); else if (ev.key === "ArrowRight" && i < C.essays.length - 1) go(1); }
    document.addEventListener("keydown", kd);
    ov.onclick = function (ev) { if (ev.target === ov) close(); var b = ev.target.closest("button[data-n]"); if (!b) return; var n = +b.dataset.n; if (n) go(n); else close(); };
  }
  document.addEventListener("click", function (ev) { var a = ev.target.closest("[data-eo]"); if (a) { ev.preventDefault(); openEssay(a.dataset.eo); } });
  V.countries = function () {
    var regs = '<option value="">Все регионы</option>' + REGS.map(function (r) { return "<option>" + r + "</option>"; }).join(""), phs = '<option value="">Все фазы</option>' + PH.map(function (p) { return "<option>" + p + "</option>"; }).join("");
    var cols = [{ k: "n", t: "Страна", f: function (x) { return '<a href="#/country/' + x.c + '"><b>' + esc(x.n) + "</b></a>"; } }, { k: "phase", t: "Фаза", f: function (x) { return pill(x.phase); } }, { k: "stage", t: "Стадия" },
      { k: "cpi_yoy", t: "Инфл., %", n: 1, f: function (x) { return f1(x.cpi_yoy); } }, { k: "spark", t: "3 года", f: function (x) { return spk(x); } }, { k: "policy_rate", t: "Ставка, %", n: 1, f: function (x) { return f1(x.policy_rate, 2); } }, { k: "real_rate", t: "Реальная, п.п.", n: 1, f: function (x) { return f1(x.real_rate, 1, 1); } },
      { k: "y10", t: "10 лет, %", n: 1, f: function (x) { return f1(x.y10, 2); } }, { k: "unemp", t: "Безраб., %", n: 1, f: function (x) { return f1(x.unemp); } }, { k: "gdp_yoy", t: "ВВП г/г, %", n: 1, f: function (x) { return f1(x.gdp_yoy, 1, 1); } }, { k: "w", t: "Доля портф., %", n: 1, f: function (x) { return f1(x.w); } }];
    setTimeout(function () { var reg = $("#freg"), ph = $("#fph"), tx = $("#ftx"); function go() { var rows = C.countries.filter(function (c) { return (!reg.value || c.region === reg.value) && (!ph.value || c.phase === ph.value) && (!tx.value || hit(c, tx.value)); }); window._cRows = rows; $("#ctab").innerHTML = table("ct2", cols, rows, "n", false); }
      reg.onchange = ph.onchange = tx.oninput = go; go(); }, 0);
    return '<h1>Страны</h1><div class="lead">' + (C.countries.length - 1) + " экономик и еврозона: фаза цикла, инфляция, ставки, рынок труда, рост. Нажмите на заголовок столбца, чтобы отсортировать.</div>" +
      '<div class="tools"><select id="freg">' + regs + '</select><select id="fph">' + phs + '</select><input id="ftx" placeholder="Название страны"><button class="fav" data-csv="countries">⬇ CSV</button></div><div id="ctab"></div>';
  };
  // ---------- карточка страны: расширенная
  var WGI = { wgi_cc: "Контроль коррупции", wgi_ge: "Эффективность власти", wgi_pv: "Политическая стабильность", wgi_rl: "Верховенство права" };
  var RISK = { dep: ["низкий", "Проценты известны заранее; главный риск — банк и курс валюты", 0], bond: ["умеренный", "Цена облигации колеблется при смене ставок; до погашения доход известен", 0], eq: ["высокий", "Цены акций могут сильно падать; доход — рост и дивиденды", 1], fx: ["высокий", "Только курс валюты, процентов нет", 1] };
  function yoy(pts, n) { if (!pts || pts.length < n + 1) return null; var a = pts[pts.length - 1][1], b = pts[pts.length - 1 - n][1]; return b ? (a / b - 1) * 100 : null; }
  function mpBlock(c) {
    var M = c.mp; if (!M) return ""; var F = M.fx, D = M.dep, h = "<h2>Валюта и вклад</h2>" + '<div class="lead">Насколько крепка национальная валюта и что дал бы вклад в ней по сравнению с вкладом в долларах. Официальные данные BIS и центральных банков; описание, а не совет.</div>';
    if (F) {
      h += '<div class="bns"><div class="bn"><b>' + f1(F.now, F.now < 10 ? 3 : 2) + "</b><span>" + esc(M.ccy) + " за $1</span></div>" + (F.c1 != null ? '<div class="bn"><b>' + f1(F.c1, 1, 1) + "</b><span>изменение курса валюты к доллару за год, % (минус — валюта подешевела)</span></div>" : "") + (F.c5 != null ? '<div class="bn"><b>' + f1(F.c5, 1, 1) + "</b><span>за пять лет, %</span></div>" : "") + (F.reer_gap != null ? '<div class="bn"><b>' + f1(F.reer_gap, 1, 1) + "</b><span>реальный курс против своей средней за 10 лет, % (плюс — валюта дорогая, запас для падения)</span></div>" : "") + "</div>";
      if ((F.checks || []).length) h += '<div class="fig"><div class="figt"><b>Устойчивость валюты: ' + F.score + " из " + F.known + " признаков</b></div><ul class=key>" + F.checks.map(function (x) { return "<li><b>" + (x.ok ? "✓" : "✗") + "</b> " + esc(x.n) + " — " + esc(x.v) + "</li>"; }).join("") + '</ul><div class="figs">Описательная оценка по официальным данным, не прогноз курса.</div></div>';
      if ((F.hist || []).length > 12) h += fig("Курс: " + M.ccy + " за $1", "BIS", line([{ n: M.ccy, c: "#B07A1E", pts: F.hist }], { h: 200, w: 520, d: F.now < 10 ? 3 : 2 }));
    }
    if (D) {
      h += '<h3>Вклад в местной валюте и вклад в США</h3><table><thead><tr><th>Период</th><th class=n>Вклад в местной валюте в $, % в год</th><th class=n>Вклад в США, % в год</th></tr></thead><tbody>' + [["1 год", D.r1, D.us1], ["3 года", D.r3, D.us3], ["5 лет", D.r5, D.us5]].map(function (r) { return "<tr><td>" + r[0] + "</td><td class=n>" + f1(r[1], 1, 1) + "</td><td class=n>" + f1(r[2], 1, 1) + "</td></tr>"; }).join("") + "</tbody></table>";
      h += '<p class="sm">Ставка вклада ' + f1(D.rate, 2) + " % годовых" + (D.real != null ? ", после инфляции " + f1(D.real, 1, 1) + " п.п." : "") + (D.usd_est != null ? "; с учётом средней девальвации — около " + f1(D.usd_est, 1, 1) + " % в год в долларах." : ".") + "</p>";
    }
    return h;
  }
  function moneyBlock(c) {
    var M = c.money || {}, s = c.spark || {}, h = "", sl = c.y10 != null && c.policy_rate != null ? c.y10 - c.policy_rate : null;
    var any = M.dep || M.mort || M.house_real || sl != null; if (!any) return "";
    h += "<h2>Ставки, вклады и жильё</h2>" + '<div class="bns">';
    if (sl != null) h += '<div class="bn"><b>' + f1(sl, 2, 1) + '</b><span>наклон: доходность 10 лет минус ключевая ставка, п.п. ' + (sl < 0 ? "(кривая перевёрнута: рынок ждёт снижения ставок или спада)" : sl > 2 ? "(крутая кривая: долгие деньги дороже коротких)" : "") + "</span></div>";
    if (M.dep) { var d = M.dep.pts[M.dep.pts.length - 1]; h += '<div class="bn"><b>' + f1(d[1], 2) + '</b><span><span>вклад, % годовых</span> · <span>' + M.dep.kind + '</span>' + (c.cpi_yoy != null ? " · <span>с поправкой на инфляцию, п.п.</span>: " + f1(d[1] - c.cpi_yoy, 1, 1) : "") + "</span></div>"; }
    if (M.mort) { var m = M.mort.pts[M.mort.pts.length - 1]; h += '<div class="bn"><b>' + f1(m[1], 2) + '</b><span><span>ипотека, % годовых</span>' + (M.mort.kind ? " · <span>" + M.mort.kind + "</span>" : "") + '</span></div>'; }
    if (M.house_real) { var hy = yoy(M.house_real.pts, 4); h += '<div class="bn"><b>' + f1(hy, 1, 1) + '</b><span>реальные цены жилья за год, % (BIS)</span></div>'; }
    h += "</div>";
    var out = "";
    if (M.dep || M.mort) out += fig("Вклад и ипотека, % годовых", (M.dep || M.mort).src || "национальные банки", line([].concat(M.dep ? [{ n: "Вклад", c: "#2D5A3F", pts: M.dep.pts.slice(-60) }] : [], M.mort ? [{ n: "Ипотека", c: "#B07A1E", pts: M.mort.pts.slice(-60) }] : []), { h: 200, w: 520, d: 1 }));
    if (M.house_real) out += fig("Реальные цены жилья, индекс", M.house_real.src || "BIS", line([{ n: "Жильё", c: "#2B4369", pts: M.house_real.pts.slice(-60) }], { h: 200, w: 520, d: 0 }));
    if (s.y10 && s.policy_rate) out += fig("Доходность 10 лет и ключевая ставка, %", "центральный банк, ОЭСР", line([{ n: "Доходность 10 лет", c: "#7D2B33", pts: recent(s.y10, 4) }, { n: "Ключевая ставка", c: "#2B4369", pts: recent(s.policy_rate, 4) }], { h: 200, w: 520, d: 1 }));
    return h + '<div class="grid g3">' + out + "</div>";
  }
  var USI = { ch: [{ k: "dep", n: "Вклады и фонды денежного рынка США", how: "банк, брокерский счёт или фонд коротких трежерис", now: null }, { k: "bond", n: "Гособлигации США 10 лет", how: "напрямую или через фонд облигаций", now: null }, { k: "eq", n: "Акции США (широкий рынок)", how: "фонд на индекс S&P 500 или отдельные акции", now: null }, { k: "fx", n: "Доллар как валюта счёта", how: "наличные и счёт в долларах", now: null }],
    funds: [{ t: "SPY", n: "Широкий рынок акций США (индекс S&P 500)", role: "рискованная часть: ядро акций" }, { t: "LQD", n: "Корпоративные облигации США надёжного рейтинга", role: "промежуточный риск: доход выше трежерис, зависит от экономики" }, { t: "HYG", n: "Высокодоходные корпоративные облигации США", role: "рискованная часть: высокий купон, риск дефолтов" }, { t: "IEF", n: "Трежерис США 7–10 лет", role: "консервативная часть: чувствителен к ставкам" }, { t: "SHV", n: "Короткие трежерис США", role: "консервативная часть модели: деньги с минимальным колебанием" }], adr: [], local: [] };
  var RC = { eq: "#C8392E", bond: "#2B4369", dep: "#2D5A3F", usd: "#B07A1E" };
  var SC = [["слабо", "#A4332B"], ["средне", "#B07A1E"], ["хорошо", "#2D5A3F"]];
  var chips = function (c) { return '<div class="chips">' + (c.sc || []).map(function (x) { var k = x.s == null ? ["нет данных", "#555"] : SC[x.s]; return '<div class="chip" style="--k:' + k[1] + '"><span>' + esc(x.n) + "</span><b>" + k[0] + "</b></div>"; }).join("") + "</div>"; };
  var list = function (a, empty) { return a.length ? "<ul class=key>" + a.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : '<p class="sm">' + empty + "</p>"; };
  function ratioBlock(c) {
    var R = c.ratio; if (!R) return '<div class="box">Атлас считает соотношение только там, где есть фонд акций страны и история цен; для этой страны их нет.</div>';
    var h = '<div class="fig"><div class="figt"><b>Модельное соотношение для рынка страны</b></div><div class="ratio">' + R.map(function (x) { return '<div style="width:' + x.p + "%;background:" + RC[x.k] + '">' + (x.p >= 10 ? x.p + " %" : "") + "</div>"; }).join("") + "</div>" +
      '<table><thead><tr><th>Часть</th><th class=n>Доля, %</th><th>Почему так</th></tr></thead><tbody>' + R.map(function (x) { return '<tr><td><i class="dot" style="background:' + RC[x.k] + '"></i><b>' + esc(x.n) + "</b></td><td class=n><b>" + x.p + "</b></td><td>" + x.why.map(function (w) { return '<div class="sm">' + esc(w) + "</div>"; }).join("") + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<div class="figs">Правило модельного портфеля Атласа, одинаковое для всех читателей: не персональная инвестиционная рекомендация. Доли пересматриваются раз в месяц. Факторы из профиля риска в доли не входят.</div></div>';
    if (c.inst && c.inst.note) h += '<div class="box">Доступ иностранных инвесторов ограничен: соотношение описывает рынок для тех, кому он открыт.</div>';
    return h;
  }
  function instList(c) {
    var I = c.inst; if (c.c === "US" && (!I || !(I.ch || []).length)) { I = JSON.parse(JSON.stringify(USI)); I.ch[0].now = c.policy_rate; I.ch[0].u = "% годовых (ключевая ставка)"; I.ch[1].now = c.y10; I.ch[1].u = "% доходность"; }
    if (!I || !(I.ch || []).length) return '<div class="box">Данных о способах вложения нет.</div>';
    var rows = I.ch.map(function (x) { var r = RISK[x.k] || ["", "", 0]; return "<tr><td>" + esc(x.n) + '</td><td><span class="pill" style="background:' + (r[2] ? "var(--red)" : "#2B4369") + '">' + (r[2] ? "рискованный" : "консервативный") + ", риск " + r[0] + "</span></td><td>" + esc(x.how || "") + "<br><span class=sm>" + r[1] + "</span></td><td class=n>" + (x.now != null ? f1(x.now, 2) + " " + esc(x.u || "") : "—") + "</td></tr>"; }).join("");
    var h = "<h3>Способы вложиться</h3><table><thead><tr><th>Способ</th><th>Тип</th><th>Как получить</th><th class=n>Сейчас</th></tr></thead><tbody>" + rows + "</tbody></table>";
    var li = function (a) { return "<li>" + a + "</li>"; };
    var fl = (I.funds || []).map(function (x) { return li("<b>" + esc(x.t) + "</b> — " + esc(x.n) + (x.role ? ". Роль: " + esc(x.role) : "")); }).concat((I.adr || []).map(function (x) { return li("<b>" + esc(x.t) + "</b> — " + esc(x.n) + " (расписка на бирже США)"); }));
    if (fl.length) h += "<h3>Фонды и расписки, через которые доступен рынок</h3><ul class=key>" + fl.join("") + "</ul>";
    if ((I.local || []).length) h += "<h3>Крупнейшие компании местной биржи (для знакомства с рынком)</h3><ul class=key>" + I.local.map(function (x) { return li("<b>" + esc(x.n) + "</b> (" + esc(x.s) + ")" + (x.sec ? " — " + esc(x.sec) : "")); }).join("") + "</ul>";
    if (I.note) h += '<div class="box">' + esc(typeof I.note === "string" ? I.note : (I.note.text || I.note.note || "")) + "</div>";
    return h;
  }
  // таблица «сейчас / полгода назад / место»
  function keyTable(c) {
    var rk = function (k) { var a = C.countries.filter(function (x) { return x.c !== "EA" && x[k] != null; }).sort(function (x, y) { return y[k] - x[k]; }), i = a.findIndex(function (x) { return x.c === c.c; }); return i < 0 ? "—" : (i + 1) + " из " + a.length; };
    var M = [["cpi_yoy", "Инфляция, % г/г", 1, "cpi_yoy_ch6"], ["policy_rate", "Ключевая ставка, %", 2, "policy_rate_ch6"], ["real_rate", "Реальная ставка, п.п.", 1], ["y10", "Доходность 10 лет, %", 2, "y10_ch6"], ["unemp", "Безработица, %", 1, "unemp_ch6"], ["gdp_yoy", "Рост ВВП, % г/г", 1]];
    return '<table><thead><tr><th>Показатель</th><th class=n>Сейчас</th><th class=n>Полгода назад</th><th class=n>Место (от большего)</th><th class=n>Дата</th></tr></thead><tbody>' + M.map(function (m) { var v = c[m[0]], ch = m[3] ? c[m[3]] : null, d = c[m[0] + "_d"]; return "<tr><td><b>" + m[1] + "</b></td><td class=n><b>" + f1(v, m[2]) + "</b></td><td class=n>" + (v != null && ch != null ? f1(v - ch, m[2]) : "—") + "</td><td class=n>" + rk(m[0]) + "</td><td class=n>" + (d ? ml(d.slice(0, 7)) : "—") + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  var PMI = [["pmi_m", "PMI промышленности", "#C8392E"], ["pmi_s", "PMI услуг", "#4a6fa5"], ["pmi_c", "PMI сводный", "#B07A1E"]];
  function pmiBlock(c) {
    var P = c.pmi; if (!P) return "";
    var have = PMI.filter(function (m) { return P[m[0]] && P[m[0]].length; }); if (!have.length) return "";
    return '<h2>Деловая активность (PMI)</h2><div class="lead">Опрос менеджеров по закупкам: выше 50 — активность растёт, ниже 50 — снижается.</div>' + (c.pmi_mark === "подтверждает" || c.pmi_mark === "расходится" || c.pmi_mark === "нейтрально" ? '<div class="box">' + { "подтверждает": "Направление PMI за 3 месяца подтверждает фазу экономики.", "расходится": "Направление PMI за 3 месяца расходится с фазой экономики.", "нейтрально": "PMI за 3 месяца почти не изменился: фазу он не подтверждает и не опровергает." }[c.pmi_mark] + "</div>" : "") +
      '<table><thead><tr><th>Индекс</th><th class=n>Сейчас</th><th class=n>Месяц назад</th><th class=n>Год назад</th><th class=n>Дата</th></tr></thead><tbody>' + have.map(function (m) { var p = P[m[0]], n = p.length, v = function (i) { return n > i ? f1(p[n - 1 - i][1]) : "—"; }; return "<tr><td><b>" + m[1] + "</b></td><td class=n><b>" + v(0) + "</b></td><td class=n>" + v(1) + "</td><td class=n>" + v(12) + "</td><td class=n>" + ml(p[n - 1][0]) + "</td></tr>"; }).join("") + "</tbody></table>" +
      fig("PMI: выше 50 — рост", "S&P Global PMI", line(have.map(function (m) { return { n: m[1], c: m[2], pts: P[m[0]].slice() }; }), { h: 220, w: 640, d: 1 }));
  }
  var CT = [["", "Вывод"], ["economy", "Экономика"], ["money", "Деньги и ставки"], ["budget", "Госфинансы и торговля"], ["people", "Люди и управление"], ["invest", "Вложения"]];
  V.country = function (code, tab) {
    var c = cmap[code]; if (!c) return "<h1>Страна не найдена</h1>"; tab = tab || "";
    var s = c.spark || {}, fi = c.fiscal || {}, P = c.pass || {};
    var chart = function (k, t, src, col, zero) { return s[k] ? "<div>" + fig(t, src, line([{ n: k, c: col, pts: recent(s[k], 4) }], { h: 180, w: 520, zero: zero })) + "</div>" : ""; };
    var grid = function (x) { return x ? '<div class="grid g2">' + x + "</div>" : '<div class="box">По этому разделу официальных данных нет.</div>'; };
    var h = '<div class="chero" style="--pc:' + (PC[c.phase] || "#2B4369") + '"><a href="#/countries" class="sm">← Все страны</a><h1>' + esc(c.n) + "</h1><div>" + pill(c.phase) + ' <span class="sm">стадия: ' + esc(c.stage || "—") + " · " + esc(c.region) + "</span></div></div>" +
      '<div class="acts">' + star("c:" + code) + ' <a class="fav" href="#/compare/' + code + '">⇄ Сравнить</a> <a class="fav" onclick="window.print()">⎙ Печать / PDF</a></div>' +
      '<div class="ptabs">' + CT.map(function (t) { return '<a href="#/country/' + code + (t[0] ? "/" + t[0] : "") + '" class="' + (t[0] === tab ? "on" : "") + '">' + t[1] + "</a>"; }).join("") + "</div>";
    if (tab === "economy") {
      h += pmiBlock(c) + grid(chart("gdp_yoy", "Рост ВВП, % г/г", "национальная статистика, ОЭСР, МВФ", "#2D5A3F", true) + chart("cpi_yoy", "Инфляция, % г/г", "национальная статистика, ОЭСР, МВФ", "#C8392E") + chart("unemp", "Безработица, %", "национальная статистика, ОЭСР", "#B07A1E") + chart("ip", "Промышленное производство, % г/г", "национальная статистика, ОЭСР", "#4a6fa5", true) +
        chart("esi", "Экономические настроения (ESI)", "Европейская комиссия", "#B07A1E") + chart("biz", "Деловая активность (опрос бизнеса)", "национальные опросы", "#B07A1E") + chart("bci_ix", "Доверие бизнеса (BCI)", "ОЭСР", "#4a6fa5") +
        (c.profit && c.profit.pts && c.profit.pts.length ? "<div>" + fig("Прибыль компаний, % г/г", "национальная статистика", line([{ n: "прибыль", c: "#2D5A3F", pts: c.profit.pts }], { h: 180, w: 520, zero: true })) + "</div>" : ""));
    } else if (tab === "money") {
      h += grid(chart("policy_rate", "Ключевая ставка, %", "центральный банк", "#4a6fa5") + chart("y10", "Доходность 10 лет, %", "центральный банк, ОЭСР", "#C8392E")) + mpBlock(c) + moneyBlock(c);
    } else if (tab === "budget") {
      var fr = [["gov_debt", "Государственный долг, % ВВП"], ["gov_balance", "Баланс бюджета, % ВВП"], ["ca_gdp", "Счёт текущих операций, % ВВП"]].filter(function (k) { return fi[k[0]] && fi[k[0]].now != null; });
      if (fr.length) h += '<table><thead><tr><th>Показатель</th><th class=n>Сейчас</th><th class=n>Прогноз МВФ через 2 года</th></tr></thead><tbody>' + fr.map(function (k) { return "<tr><td><b>" + k[1] + "</b></td><td class=n><b>" + f1(fi[k[0]].now) + "</b></td><td class=n>" + f1(fi[k[0]].y2) + "</td></tr>"; }).join("") + "</tbody></table>";
      if (fi.gov_debt_hist) h += fig("Государственный долг, % ВВП", "МВФ (World Economic Outlook)", line([{ n: "долг", c: "#C8392E", pts: fi.gov_debt_hist.map(function (p) { return [String(p[0]), p[1]]; }) }], { h: 200, w: 640, d: 0 }));
      var ex = ["x_fuel", "x_metal", "x_food", "m_fuel"].filter(function (k) { return P[k]; }), XN = { x_fuel: "Экспорт топлива, % экспорта", x_metal: "Экспорт металлов и руд, % экспорта", x_food: "Экспорт продовольствия, % экспорта", m_fuel: "Импорт топлива, % импорта" };
      if (ex.length) h += fig("Сырьевая зависимость, %", "Всемирный банк, ООН (Comtrade)", bars(ex.map(function (k) { return [XN[k], P[k].v, "#4a6fa5"]; }), { L: 240 }));
      if (!fr.length && !ex.length) h += '<div class="box">По этому разделу официальных данных нет.</div>';
    } else if (tab === "people") {
      if (P.pop) h += '<div class="bns"><div class="bn"><b>' + f1(P.pop.v / 1e6, 1) + '</b><span>население, млн (место ' + (P.pop.r || "—") + " из " + (P.pop.of || "—") + ")</span></div>" + (P.pop_65 ? '<div class="bn"><b>' + f1(P.pop_65.v) + '</b><span>доля старше 65 лет, % (10 лет назад ' + f1(P.pop_65.v10) + ")</span></div>" : "") + (P.pop_dep ? '<div class="bn"><b>' + f1(P.pop_dep.v, 0) + '</b><span>иждивенцев на 100 человек рабочего возраста</span></div>' : "") + (P.pop_g ? '<div class="bn"><b>' + f1(P.pop_g.v, 2, 1) + '</b><span>прирост населения за год, %</span></div>' : "") + "</div>";
      if (P.pop_wa_f) h += '<p class="sm">Доля населения рабочего возраста: сейчас ' + f1(P.pop_wa && P.pop_wa.v) + " %, к 2035 году — " + f1(P.pop_wa_f.y2035) + " %" + (P.pop_wa_f.y2050 != null ? ", к 2050 — " + f1(P.pop_wa_f.y2050) + " %" : "") + " (прогноз ООН).</p>";
      var wg = Object.keys(WGI).filter(function (k) { return P[k]; });
      if (wg.length) h += fig("Индексы управления Всемирного банка (от −2,5 до +2,5)", "Всемирный банк (WGI)", bars(wg.map(function (k) { return [WGI[k] + (P[k].r ? " (место " + P[k].r + "/" + P[k].of + ")" : ""), P[k].v, P[k].v >= 0 ? "#2D5A3F" : "#A4332B"]; }), { L: 250, fmt: function (v) { return f1(v, 2, 1); } }));
      if (!P.pop && !wg.length) h += '<div class="box">По этому разделу официальных данных нет.</div>';
    } else if (tab === "invest") {
      var PF = C.portfolio || {}, row = (PF.rows || []).filter(function (r) { return r.c === c.c; })[0];
      h += ratioBlock(c) + '<p class="sm">' + (row ? "Доля страны в мировом модельном портфеле Атласа: " + f1(row.w) + " %." : "В мировой модельный портфель Атласа страна не входит.") + "</p>" + instList(c);
    } else {
      var rk = c.risk || { lab: "—", up: [], dn: [] }, chg = C.chg || {}, mine = [];
      (chg.phase || []).forEach(function (x) { if (x.c === code) mine.push("Сменилась фаза цикла"); });
      (chg.rate || []).forEach(function (x) { if (x.c === code) mine.push("Ключевая ставка: " + f1(x.a, 2) + " → " + f1(x.b, 2)); });
      (chg.cpi || []).forEach(function (x) { if (x.c === code) mine.push("Инфляция: " + f1(x.a) + " → " + f1(x.b)); });
      h += '<div class="verdict">' + (c.verdict || []).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div>" + chips(c) +
        (mine.length ? "<h3>Что изменилось с прошлого выпуска</h3>" + list(mine, "") : "") + "<h3>Главные показатели</h3>" + keyTable(c) +
        '<div class="fig"><div class="figt"><b>Профиль риска: ' + esc(rk.lab) + '</b></div><div class="grid g2"><div><div class="rgt">Что повышает риск</div>' + list(rk.up, "Явных факторов не выделено") + '</div><div><div class="rgt">Что снижает риск</div>' + list(rk.dn, "Явных факторов не выделено") + '</div></div><div class="figs">Описательная оценка по официальным данным; это не прогноз и не совет.</div></div>' +
        (c.ratio ? ratioBlock(c) : "");
      if ((c.similar || []).length) h += "<h3>Похожие страны</h3><p>" + c.similar.map(function (x) { return cmap[x.c] ? '<a class="pill" style="background:#2B4369;margin-right:6px;text-decoration:none" href="#/country/' + x.c + '">' + esc(cmap[x.c].n) + "</a>" : ""; }).join("") + "</p>";
    }
    return h;
  };

  // ---------- сравнение стран
  var CC = ["#D6201F", "#2B4369", "#B07A1E", "#2D5A3F"];
  V.compare = function (arg) {
    var sel = (arg || "").split(",").filter(function (x) { return cmap[x]; }).slice(0, 4);
    var opts = '<option value="">+ добавить страну…</option>' + C.countries.filter(function (c) { return sel.indexOf(c.c) < 0; }).map(function (c) { return '<option value="' + c.c + '">' + esc(c.n) + "</option>"; }).join("");
    setTimeout(function () { var s = document.getElementById("cadd"); if (s) s.onchange = function () { if (s.value) location.hash = "#/compare/" + sel.concat([s.value]).join(","); }; document.querySelectorAll("[data-rm]").forEach(function (b) { b.onclick = function () { location.hash = "#/compare/" + sel.filter(function (x) { return x !== b.dataset.rm; }).join(","); }; }); }, 0);
    var h = '<h1>Сравнение стран</h1><div class="lead">Выберите от двух до четырёх стран: показатели и графики пойдут рядом.</div><div class="tools">' + sel.map(function (x, i) { return '<span class="pill" style="background:' + CC[i] + ';font-size:13px;padding:5px 12px">' + esc(cmap[x].n) + ' <a data-rm="' + x + '" style="cursor:pointer">✕</a></span>'; }).join("") + (sel.length < 4 ? '<select id="cadd">' + opts + "</select>" : "") + "</div>";
    if (sel.length < 2) return h + '<div class="box">Добавьте ещё ' + (sel.length ? "одну страну" : "страны") + ". Быстрый старт: <a href='#/compare/PL,CZ,HU'>Польша, Чехия, Венгрия</a> · <a href='#/compare/RU,KZ,UZ'>Россия, Казахстан, Узбекистан</a> · <a href='#/compare/US,DE,JP'>США, Германия, Япония</a>.</div>";
    var cs = sel.map(function (x) { return cmap[x]; });
    var row = function (t, f, best) { var vals = cs.map(f), nums = vals.filter(function (v) { return typeof v === "number"; }), b = nums.length ? (best === "max" ? Math.max.apply(0, nums) : best === "min" ? Math.min.apply(0, nums) : null) : null;
      return "<tr><td><b>" + esc(t) + "</b></td>" + vals.map(function (v) { return '<td class="n"' + (b != null && v === b ? ' style="font-weight:700;color:var(--red)"' : "") + ">" + (typeof v === "number" ? f1(v, 1) : (v == null ? "—" : v)) + "</td>"; }).join("") + "</tr>"; };
    var fz = function (k) { return function (c) { return (c.fiscal && c.fiscal[k] && c.fiscal[k].now != null) ? c.fiscal[k].now : null; }; };
    h += "<table><tr><th></th>" + cs.map(function (c, i) { return '<th class="n" style="color:' + CC[i] + '">' + esc(c.n) + "</th>"; }).join("") + "</tr>" +
      row("Фаза", function (c) { return c.phase; }) + row("Стадия", function (c) { return c.stage; }) + row("Инфляция, % г/г", function (c) { return c.cpi_yoy; }, "min") + row("Ключевая ставка, %", function (c) { return c.policy_rate; }) + row("Реальная ставка, п.п.", function (c) { return c.real_rate; }, "max") +
      row("Доходность 10 лет, %", function (c) { return c.y10; }) + row("Безработица, %", function (c) { return c.unemp; }, "min") + row("Рост ВВП, % г/г", function (c) { return c.gdp_yoy; }, "max") + row("Госдолг, % ВВП", fz("gov_debt"), "min") + row("Бюджет, % ВВП", fz("gov_balance"), "max") + row("Счёт тек. операций, % ВВП", fz("ca_gdp"), "max") +
      row("Население, млн", function (c) { return c.pass && c.pass.pop ? c.pass.pop.v / 1e6 : null; }) + row("Доля 65+, %", function (c) { return c.pass && c.pass.pop_65 ? c.pass.pop_65.v : null; }, "min") + row("Верховенство права (WGI)", function (c) { return c.pass && c.pass.wgi_rl ? c.pass.wgi_rl.v : null; }, "max") + row("Доля в портфеле, %", function (c) { return c.w; }) + "</table>" + '<div class="note">Красным выделено лучшее значение среди выбранных (низкая инфляция, низкая безработица, высокий рост и т.д.).</div>';
    var chart = function (k, t, d, zero) { return "<div>" + fig(t, "официальные источники", line(cs.map(function (c, i) { return { n: c.n, c: CC[i], pts: recent((c.spark || {})[k], 4) }; }), { h: 200, w: 520, d: d, zero: zero })) + "</div>"; };
    return h + '<div class="grid g2">' + chart("cpi_yoy", "Инфляция, % г/г", 1) + chart("policy_rate", "Ключевая ставка, %", 1) + chart("unemp", "Безработица, %", 1) + chart("gdp_yoy", "Рост ВВП, % г/г", 1, true) + chart("y10", "Доходность 10 лет, %", 1) + "</div>";
  };

  // ---------- компания
  var med = function (a) { a = a.filter(function (x) { return x != null && !isNaN(x); }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : null; };
  var CO = [["", "Вывод"], ["statements", "Отчётность"], ["mult", "Мультипликаторы"], ["years", "Графики по годам"], ["quarters", "Графики по кварталам"], ["peers", "Против отрасли"]];
  V.company = function (t, tab) {
    var c = C.companies.filter(function (x) { return x.t === t; })[0]; if (!c) return "<h1>Компания не найдена</h1>"; tab = tab || "";
    var ind = C.companies.filter(function (x) { return x.industry === c.industry; }), sec = C.companies.filter(function (x) { return x.sector === c.sector; }), H = c.h || { y: [], q: [] };
    var rk = function (k) { var a = ind.filter(function (x) { return x[k] != null; }).sort(function (x, y) { return y[k] - x[k]; }), i = a.findIndex(function (x) { return x.t === t; }); return i < 0 ? "—" : (i + 1) + " из " + a.length; };
    var mm = function (v) { return v == null ? "—" : Math.round(v).toLocaleString("ru-RU").replace(/\s/g, " "); };
    var h = '<a href="#/us" class="sm">← США: отрасли и компании</a><div class="chero" style="--pc:#1E2A44"><div class="kick" style="color:#fff">' + esc(c.sector || "") + "</div><h1>" + esc(c.n) + " (" + esc(c.t) + ')</h1><div class="sm">' + esc(c.industry || "") + " · компаний в отрасли: " + ind.length + "</div></div>" +
      '<div class="acts">' + star("t:" + t) + ' <a class="fav" onclick="window.print()">⎙ Печать / PDF</a></div><div class="ptabs">' + CO.map(function (x) { return '<a href="#/company/' + encodeURIComponent(t) + (x[0] ? "/" + x[0] : "") + '" class="' + (x[0] === tab ? "on" : "") + '">' + x[1] + "</a>"; }).join("") + "</div>";
    var money = '<div class="note">Суммы в миллионах валюты отчёта: ' + esc(H.ccy || "—") + ". Источник: отчётность компании в SEC. Описание отчётности, а не рекомендация.</div>";
    var cmp = function (k, tt, d, zero) { var m1 = med(ind.map(function (x) { return x[k]; })), m2 = med(sec.map(function (x) { return x[k]; })); return fig(tt, "отчётность компаний (SEC); расчёты Атласа", bars([[c.t, c[k], "#C8392E"], ["Медиана отрасли", m1, "#4a6fa5"], ["Медиана сектора", m2, "#6b7a99"]].filter(function (x) { return x[1] != null; }), { w: 430, L: 120, fmt: function (v) { return f1(v, d, zero); } })); };
    if (tab === "statements" || tab === "mult") {
      h += EXT_API.fin ? EXT_API.fin(t, tab) : "";
    } else if (tab === "years") {
      if (!H.y.length) return h + '<div class="box">Годовой отчётности в базе нет.</div>';
      var ser = function (i, n, col) { return fig(n + ", млрд", "SEC", line([{ n: n, c: col, pts: H.y.map(function (r) { return [r[0].slice(0, 4), r[i] == null ? null : r[i] / 1000]; }) }], { h: 180, w: 520, d: 1, zero: true })); };
      h += '<div class="grid g2"><div>' + ser(1, "Выручка", "#4a6fa5") + "</div><div>" + ser(2, "Чистая прибыль", "#2D5A3F") + "</div><div>" + ser(3, "Свободный денежный поток", "#B07A1E") + "</div><div>" + ser(4, "Долг", "#C8392E") + "</div></div>" +
        '<table><thead><tr><th>Год (конец)</th><th class=n>Выручка</th><th class=n>Чистая прибыль</th><th class=n>Свободный денежный поток</th><th class=n>Долг</th><th class=n>Деньги</th><th class=n>Капитал</th></tr></thead><tbody>' + H.y.map(function (r) { return "<tr><td>" + ml(r[0]) + "</td>" + r.slice(1).map(function (v) { return "<td class=n>" + mm(v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" + money;
    } else if (tab === "quarters") {
      if (!H.q.length) return h + '<div class="box">Квартальной отчётности в машиночитаемом виде нет.</div>';
      var bn = function (x) { return x == null ? null : x / 1000; };
      h += fig("Выручка и чистая прибыль по кварталам, млрд", "SEC", line([{ n: "Выручка", c: "#4a6fa5", pts: H.q.map(function (r) { return [r[0], bn(r[1])]; }) }, { n: "Чистая прибыль", c: "#2D5A3F", pts: H.q.map(function (r) { return [r[0], bn(r[2])]; }) }], { h: 220, w: 640, d: 1, zero: true })) +
        '<table><thead><tr><th>Квартал (конец)</th><th class=n>Выручка</th><th class=n>Чистая прибыль</th><th class=n>Маржа по прибыли, %</th></tr></thead><tbody>' + H.q.slice().reverse().map(function (r) { return "<tr><td>" + ml(r[0]) + "</td><td class=n>" + mm(r[1]) + "</td><td class=n>" + mm(r[2]) + "</td><td class=n>" + (r[1] && r[2] != null ? f1(r[2] / r[1] * 100) : "—") + "</td></tr>"; }).join("") + "</tbody></table>" + money;
    } else if (tab === "peers") {
      var peers = ind.slice().sort(function (x, y) { return (y.g || -999) - (x.g || -999); }).slice(0, 15);
      h += '<div class="grid g2"><div>' + cmp("g", "Рост выручки, % г/г", 1, 1) + "</div><div>" + cmp("margin", "Операционная маржа, %", 1) + "</div><div>" + cmp("dm", "Изменение маржи, п.п.", 1, 1) + "</div><div>" + cmp("de", "Долг / капитал", 2) + "</div></div>" +
        '<h3>Компании той же отрасли</h3><table><tr><th>Тикер</th><th>Компания</th><th class="n">Выручка, % г/г</th><th class="n">Маржа, %</th><th class="n">Δ маржи, п.п.</th><th class="n">ROIC, %</th></tr>' + peers.map(function (x) { return "<tr" + (x.t === t ? ' style="outline:2px solid var(--red)"' : "") + '><td><a href="#/company/' + esc(x.t) + '"><b>' + esc(x.t) + "</b></a></td><td>" + esc(x.n) + '</td><td class="n">' + f1(x.g, 1, 1) + '</td><td class="n">' + f1(x.margin) + '</td><td class="n">' + f1(x.dm, 1, 1) + '</td><td class="n">' + f1(x.roic) + "</td></tr>"; }).join("") + "</table>";
    } else {
      var v = [], mg = med(ind.map(function (x) { return x.g; })), mr = med(ind.map(function (x) { return x.margin; }));
      if (c.g != null && mg != null) v.push(c.g > mg ? "Выручка растёт быстрее, чем у типичной компании отрасли." : "Выручка растёт медленнее, чем у типичной компании отрасли.");
      if (c.margin != null && mr != null) v.push(c.margin > mr ? "Операционная маржа выше отраслевой." : "Операционная маржа ниже отраслевой.");
      if (c.loss) v.push("В последней отчётности — убыток.");
      var q = H.q, chg = "";
      if (q.length >= 5) { var n = q[q.length - 1], o = q[q.length - 5], gap = (+n[0].slice(0, 4) * 12 + +n[0].slice(5)) - (+o[0].slice(0, 4) * 12 + +o[0].slice(5));
        if (gap === 12) chg = "<h3>Последний квартал против того же квартала год назад</h3><table><thead><tr><th>Показатель</th><th class=n>" + ml(o[0]) + "</th><th class=n>" + ml(n[0]) + "</th><th class=n>Изменение, %</th></tr></thead><tbody>" + [["Выручка", 1], ["Чистая прибыль", 2]].map(function (m) { var a = o[m[1]], b = n[m[1]]; return "<tr><td><b>" + m[0] + "</b></td><td class=n>" + mm(a) + "</td><td class=n>" + mm(b) + "</td><td class=n>" + (a > 0 && b != null ? f1((b / a - 1) * 100, 1, 1) : "—") + "</td></tr>"; }).join("") + "</tbody></table>"; }
      h += '<div class="verdict">' + v.map(function (x) { return "<p>" + x + "</p>"; }).join("") + '</div><div class="bns"><div class="bn"><b>' + f1(c.g, 1, 1) + '</b><span>выручка, % г/г (место в отрасли ' + rk("g") + ')</span></div><div class="bn"><b>' + f1(c.margin) + '</b><span>операционная маржа, % (место ' + rk("margin") + ')</span></div><div class="bn"><b>' + f1(c.dm, 1, 1) + '</b><span>изменение маржи за год, п.п.</span></div><div class="bn"><b>' + f1(c.roic) + "</b><span>ROIC, %</span></div></div>" + chg + (chg ? money : "");
    }
    return h;
  };

  // ---------- избранное
  V.fav = function () {
    var a = favs(), cs = a.filter(function (k) { return k.indexOf("c:") === 0 && cmap[k.slice(2)]; }).map(function (k) { return cmap[k.slice(2)]; }), co = a.filter(function (k) { return k.indexOf("t:") === 0; }).map(function (k) { return C.companies.filter(function (x) { return x.t === k.slice(2); })[0]; }).filter(Boolean);
    if (!cs.length && !co.length) return '<h1>Избранное</h1><div class="box">Пока пусто. Откройте страну или компанию и нажмите «☆ В избранное». Список хранится в вашем браузере.</div>';
    return "<h1>Избранное</h1>" + (cs.length ? '<h2>Страны</h2><div class="grid g3">' + cs.map(function (c) { return '<a class="card" href="#/country/' + c.c + '"><h3>' + esc(c.n) + "</h3>" + pill(c.phase) + '<div class="sm" style="margin-top:6px">инфляция ' + f1(c.cpi_yoy) + " % · ставка " + f1(c.policy_rate, 2) + " % · безработица " + f1(c.unemp) + " %</div>" + spk(c) + "</a>"; }).join("") + '</div><p><a class="fav" href="#/compare/' + cs.slice(0, 4).map(function (c) { return c.c; }).join(",") + '">⇄ Сравнить избранные</a></p>' : "") +
      (co.length ? '<h2>Компании</h2><div class="grid g3">' + co.map(function (c) { return '<a class="card" href="#/company/' + esc(c.t) + '"><h3>' + esc(c.t) + " — " + esc(c.n) + '</h3><div class="sm">' + esc(c.industry || "") + "<br>выручка " + f1(c.g, 1, 1) + " % · маржа " + f1(c.margin) + " %</div></a>"; }).join("") + "</div>" : "");
  };

  V.ranks = function () {
    var M = [["cpi_yoy", "Инфляция, % г/г", 1], ["policy_rate", "Ключевая ставка, %", 2], ["real_rate", "Реальная ставка, п.п.", 1], ["y10", "Доходность 10 лет, %", 2], ["unemp", "Безработица, %", 1], ["gdp_yoy", "Рост ВВП, % г/г", 1], ["w", "Доля в портфеле, %", 1]];
    setTimeout(function () { var sel = $("#rm"), reg = $("#rr"); function go() { var m = M[sel.selectedIndex], d = C.countries.filter(function (c) { return c.c !== "EA" && c[m[0]] != null && (!reg.value || c.region === reg.value); }).sort(function (a, b) { return b[m[0]] - a[m[0]]; });
      $("#rchart").innerHTML = fig(m[1], "официальные источники; расчёты Атласа", bars(d.map(function (c) { return [c.n, c[m[0]], PC[c.phase] || "#2B4369"]; }), { ref: m[0] === "cpi_yoy" ? 2 : null, fmt: function (v) { return f1(v, m[2]); } }) + '<div class="lgd">' + PH.map(function (p) { return '<span class="lg"><i style="background:' + PC[p] + '"></i>' + p + "</span>"; }).join("") + "</div>") + noData(C.countries.filter(function (c) { return c.c !== "EA" && c[m[0]] == null && (!reg.value || c.region === reg.value); })); }
      sel.onchange = reg.onchange = go; go(); }, 0);
    return '<h1>Рейтинги стран</h1><div class="lead">Выберите показатель и регион. Цвет столбца — фаза цикла страны.</div><div class="tools"><select id="rm">' + M.map(function (m) { return "<option>" + m[1] + "</option>"; }).join("") + '</select><select id="rr"><option value="">Все регионы</option>' + REGS.map(function (r) { return "<option>" + r + "</option>"; }).join("") + '</select></div><div id="rchart"></div>';
  };
  function mi(d) { return +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1); }
  function fanChart(f) {
    var W = 640, H = 250, L = 46, R = 18, T = 14, B = 26, pts = (f.pts || []).slice(-36), q = f.q || [], m0 = mi(f.d0), m1 = mi(f.d1), ms = pts.length ? mi(pts[0][0]) : m0 - 24;
    var vs = pts.map(function (p) { return p[1]; }).concat(q, [f.v0, f.v]), refs = (f.refs || []).filter(function (r) { return r[0] >= Math.min.apply(0, vs) - (Math.max.apply(0, vs) - Math.min.apply(0, vs)) * .15 && r[0] <= Math.max.apply(0, vs) + (Math.max.apply(0, vs) - Math.min.apply(0, vs)) * .15; });
    refs.forEach(function (r) { vs.push(r[0]); });
    var lo = Math.min.apply(0, vs), hi = Math.max.apply(0, vs), pad = (hi - lo) * .08 || 1; lo -= pad; hi += pad;
    var X = function (m) { return L + (m - ms) * (W - L - R) / Math.max(1, m1 - ms); }, Y = function (v) { return T + (hi - v) * (H - T - B) / (hi - lo); };
    var steps = 24, up1 = [], dn1 = [], up2 = [], dn2 = [], mid = [];
    for (var i = 0; i <= steps; i++) { var t = i / steps, s = Math.sqrt(t), m = m0 + (m1 - m0) * t; up1.push([m, f.v0 + (q[2] - f.v0) * s]); dn1.push([m, f.v0 + (q[1] - f.v0) * s]); up2.push([m, f.v0 + (q[3] - f.v0) * s]); dn2.push([m, f.v0 + (q[0] - f.v0) * s]); mid.push([m, f.v0 + (f.v - f.v0) * t]); }
    var poly = function (a, b) { return a.concat(b.slice().reverse()).map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join(" ") + "Z"; };
    var line_ = function (a) { return a.map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join(" "); };
    var g = "", ticks = 4;
    for (var k = 0; k <= ticks; k++) { var v = lo + (hi - lo) * k / ticks; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" style="stroke:var(--grid)"/><text x="' + (L - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end" font-size="10" style="fill:var(--txt2)">' + f1(v, hi - lo > 20 ? 0 : 1) + "</text>"; }
    var MN = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"], xa = "";
    for (var mm = ms; mm <= m1; mm += Math.max(3, Math.round((m1 - ms) / 6 / 3) * 3)) xa += '<text x="' + X(mm).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" style="fill:var(--txt2)">' + MN[mm % 12] + " " + String(Math.floor(mm / 12)).slice(2) + "</text>";
    var rf = refs.map(function (r) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(r[0]).toFixed(1) + '" y2="' + Y(r[0]).toFixed(1) + '" stroke="#E3BE82" stroke-dasharray="4 4" opacity=".7"/><text x="' + (L + 4) + '" y="' + (Y(r[0]) - 4).toFixed(1) + '" font-size="10" fill="#E3BE82">' + esc(r[1]) + "</text>"; }).join("");
    return '<svg viewBox="0 0 ' + W + " " + H + '" class="fan">' + g + xa + rf + '<line x1="' + X(m0).toFixed(1) + '" x2="' + X(m0).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '" style="stroke:var(--hair)"/>' + '<path d="' + poly(up2, dn2) + '" fill="#FFC857" opacity=".30"/><path d="' + poly(up1, dn1) + '" fill="#FFC857" opacity=".62"/>' + (pts.length ? '<path d="' + line_(pts.map(function (p) { return [mi(p[0]), p[1]]; })) + '" fill="none" style="stroke:var(--ink)" stroke-width="2"/>' : "") + '<path d="' + line_(mid) + '" fill="none" stroke="#FF6B5E" stroke-width="3" stroke-dasharray="5 4"/><circle cx="' + X(m0).toFixed(1) + '" cy="' + Y(f.v0).toFixed(1) + '" r="4" style="fill:var(--ink)"/><circle cx="' + X(m1).toFixed(1) + '" cy="' + Y(f.v).toFixed(1) + '" r="6" fill="#FF6B5E"/><text x="' + (X(m1) - 8).toFixed(1) + '" y="' + (Y(f.v) - 9).toFixed(1) + '" text-anchor="end" font-size="13" font-weight="700" fill="#FF8A7E">' + f1(f.v, 1) + "</text></svg>";
  }
  function fanCard(f) {
    var fm = function (v) { return f1(v, 1); }, ps = (f.p || []).map(function (q) { return "<li>" + esc(q[0]) + " — <b>" + q[1] + " %</b></li>"; }).join("");
    return '<div class="card fanc"><div class="kick">через ' + f.h + " мес.</div><h3>" + esc(f.short) + '</h3><div class="sm">' + esc(f.t) + "</div>" + fanChart(f) + '<div class="lgd"><span class="lg"><i style="background:var(--ink)"></i>история и сейчас ' + fm(f.v0) + '</span><span class="lg"><i style="background:#FF6B5E"></i>самый вероятный исход ' + fm(f.v) + '</span><span class="lg"><i style="background:#FFC857"></i>8 из 10 исходов: ' + fm(f.q[1]) + " … " + fm(f.q[2]) + '</span></div><ul class="key">' + ps + "</ul></div>";
  }
  var fcTabs = function () { return ""; };   // переключатель «Мир / США» теперь в подменю
  V.forecasts = function (arg) {
    if (arg === "us") return V.fcus();
    var h = fcTabs("w") + '<h1>Прогнозы и вероятности</h1><div class="lead">Не «что будет», а «насколько это вероятно»: самый вероятный исход, диапазон «8 из 10» и шансы сценариев. Это оценки модели, а не гарантии.</div><div class="fgrid">';
    C.fans.forEach(function (f) { h += fanCard(f); });
    return h + "</div>" + '<div class="box"><b>Как пользоваться.</b> Вероятность 68 % означает, что в 68 случаях из 100 при подобных условиях исход оказывался таким, в остальных 32 — другим. Смотрите на набор сценариев и ширину диапазона.</div>';
  };
  V.macro = function () {
    var d = C.dollar, cl = { "US_DOLLAR_INDEX_BROAD": ["Широкий", "#1E2A44"], "US_DOLLAR_INDEX_AFE": ["К развитым", "#B07A1E"], "US_DOLLAR_INDEX_EME": ["К развивающимся", "#7D2B33"] };
    var h = '<h1>Центральные банки и доллар</h1><div class="lead">Из ' + C.cb.n + " центральных банков за последний месяц " + C.cb.hike + " повысили ставку, " + C.cb.cut + " снизили, " + C.cb.hold + " оставили без изменений.</div>" +
      fig("Индекс ставок: доля снизивших минус доля повысивших, %", "центральные банки; расчёты Атласа", line([{ n: "Индекс", c: "#7D2B33", pts: C.cb.hist.slice(-24).map(function (x) { return [x[0], x[1]]; }) }], { zero: true, d: 0 }));
    h += fig("Индексы доллара США к валютам торговых партнёров", "Federal Reserve Board (H.10)", line(d.filter(function (x) { return cl[x.k]; }).map(function (x) { return { n: cl[x.k][0], c: cl[x.k][1], pts: x.pts.slice(-52).map(function (p) { return [p[0], p[1]]; }) }; }), { d: 0 }));
    h += "<table><tr><th>Индекс</th><th class=\"n\">Значение</th><th class=\"n\">1 нед., %</th><th class=\"n\">3 мес., %</th><th class=\"n\">12 мес., %</th></tr>" + d.filter(function (x) { return cl[x.k]; }).map(function (x) { return "<tr><td>" + cl[x.k][0] + '</td><td class="n">' + f1(x.v) + '</td><td class="n">' + f1(x.ch1w, 1, 1) + '</td><td class="n">' + f1(x.ch3m, 1, 1) + '</td><td class="n">' + f1(x.ch12m, 1, 1) + "</td></tr>"; }).join("") + "</table>";
    return h;
  };
  V.us = function () {
    var cols = [{ k: "name", t: "Сектор" }, { k: "n", t: "Компаний", n: 1 }, { k: "g", t: "Выручка, % г/г", n: 1, f: function (x) { return f1(x.g, 1, 1); } }, { k: "margin", t: "Маржа, %", n: 1, f: function (x) { return f1(x.margin); } }, { k: "dm", t: "Δ маржи, п.п.", n: 1, f: function (x) { return f1(x.dm, 1, 1); } }, { k: "roic", t: "ROIC, %", n: 1, f: function (x) { return f1(x.roic); } }, { k: "score", t: "Балл", n: 1, f: function (x) { return "<b>" + x.score + "</b> · " + esc(x.third || ""); } }];
    var icols = [{ k: "name", t: "Отрасль" }, { k: "sector", t: "Сектор" }, { k: "n", t: "Комп.", n: 1 }, { k: "g", t: "Выручка, % г/г", n: 1, f: function (x) { return f1(x.g, 1, 1); } }, { k: "margin", t: "Маржа, %", n: 1, f: function (x) { return f1(x.margin); } }, { k: "dm", t: "Δ маржи, п.п.", n: 1, f: function (x) { return f1(x.dm, 1, 1); } }, { k: "score", t: "Балл", n: 1 }];
    var ccols = [{ k: "t", t: "Тикер", f: function (x) { return '<a href="#/company/' + encodeURIComponent(x.t) + '"><b>' + esc(x.t) + "</b></a>"; } }, { k: "n", t: "Компания" }, { k: "industry", t: "Отрасль" }, { k: "g", t: "Выручка, % г/г", n: 1, f: function (x) { return f1(x.g, 1, 1); } }, { k: "margin", t: "Маржа, %", n: 1, f: function (x) { return f1(x.margin); } }, { k: "dm", t: "Δ маржи, п.п.", n: 1, f: function (x) { return f1(x.dm, 1, 1); } }, { k: "roic", t: "ROIC, %", n: 1, f: function (x) { return f1(x.roic); } }, { k: "de", t: "Долг/капитал", n: 1, f: function (x) { return f1(x.de, 2); } }];
    setTimeout(function () { var tx = $("#ctx"); function go() { var q = tx.value.toLowerCase(), r = C.companies.filter(function (c) { return !q || (c.t || "").toLowerCase().indexOf(q) >= 0 || (c.n || "").toLowerCase().indexOf(q) >= 0 || (c.industry || "").toLowerCase().indexOf(q) >= 0; }).slice(0, 400); window._coRows = r; $("#cotab").innerHTML = table("ct3", ccols, r, "g", true); } tx.oninput = go; go(); }, 0);
    return '<h1>США: отрасли и компании по отчётности</h1><div class="lead">Квартальная отчётность публичных компаний США (SEC). Описание отчётности, а не рекомендация покупать или продавать.</div>' +
      fig("Рост выручки по секторам, % г/г", "отчётность компаний (SEC); расчёты Атласа", bars(C.sectors.slice().sort(function (a, b) { return b.g - a.g; }).map(function (x) { return [x.name, x.g, x.g >= 0 ? "#2D5A3F" : "#7D2B33"]; }), { L: 210 })) +
      fig("Изменение маржи по секторам за год, п.п.", "отчётность компаний (SEC); расчёты Атласа", bars(C.sectors.slice().sort(function (a, b) { return b.dm - a.dm; }).map(function (x) { return [x.name, x.dm, x.dm >= 0 ? "#2D5A3F" : "#7D2B33"]; }), { L: 210 })) +
      "<h2>Секторы</h2>" + table("ct0", cols, C.sectors, "score", true) + "<h2>Отрасли</h2>" + table("ct1", icols, C.industries, "score", true) +
      '<h2>Компании</h2><div class="tools"><input id="ctx" placeholder="Тикер, название или отрасль" style="width:min(380px,100%)"><button class="fav" data-csv="companies">⬇ CSV</button></div><div id="cotab"></div><div class="note">Показаны первые 400 по запросу. Δ маржи — изменение операционной маржи за год; ROIC — отдача на вложенный капитал.</div>';
  };
  V.portfolio = function () {
    var P = C.portfolio, rows = P.rows.slice().sort(function (a, b) { return b.w - a.w; });
    return '<h1>Распределение портфеля по странам</h1><div class="lead">Модельный портфель в долларах по ' + rows.length + " странам; безопасная часть (короткие трежерис США) — " + f1(P.safe, 0) + " %. Информационная модель, не рекомендация.</div>" +
      fig("Модельные доли по странам, %", "расчёты Атласа", bars(rows.map(function (r) { return [r.n, r.w, PC[r.phase] || "#555"]; }), { fmt: function (v) { return f1(v) + " %"; } })) +
      "<table><tr><th>Страна</th><th>Фаза</th><th class=\"n\">Базовая доля, %</th><th class=\"n\">Итоговая доля, %</th></tr>" + rows.map(function (r) { return '<tr><td><a href="#/country/' + r.c + '">' + esc(r.n) + "</a></td><td>" + pill(r.phase) + '</td><td class="n">' + f1(r.core) + '</td><td class="n"><b>' + f1(r.w) + "</b></td></tr>"; }).join("") + "</table>";
  };
  V.essay = function (id) { setTimeout(function () { openEssay(id); }, 50); return V.essays(); };
  V.essays = function () {
    var grp = ERUB.map(function (r) { var xs = C.essays.filter(function (e) { return (EM[e.id] || [])[1] === r; }); return xs.length ? '<div class="grp"><div class="rgt">' + r + "</div>" + xs.map(function (e) { var i = C.essays.indexOf(e); return '<a class="it" data-eo="' + e.id + '"><span class="n">' + (i + 1) + "</span><b>" + esc(e.t) + "</b><span>" + esc(edek(e).slice(0, 110)) + "</span></a>"; }).join("") + "</div>" : ""; }).join("");
    var cv = '<a class="jp jt-navy" href="#/" style="cursor:pointer"><div class="jp-in"><div class="jp-mast"><span class="jp-mk"></span><span class="jp-wm">ATLAS</span><span class="jp-sub">Макро-обзор<br>' + dru(C.asof) + '</span></div><div class="jp-kick">Обложка выпуска</div><h3 class="jp-h">Мир в разных фазах</h3><div class="jp-art" style="background-image:url(img/cover.jpg)"></div><p class="jp-dek">Единого цикла нет: ' + C.countries.filter(function (c) { return c.phase === "Подъём" && c.c !== "EA"; }).length + " экономик растут, " + C.countries.filter(function (c) { return c.phase === "Стагфляция" && c.c !== "EA"; }).length + ' страдают от высоких цен при слабом росте</p></div></a>';
    return '<div class="kick">Очерки и разделы · выпуск на ' + dru(C.asof) + "</div><h1>Журнал выпуска</h1>" +
      '<div class="jtop"><div>' + cv + '</div><div class="jtoc"><div class="kick">В выпуске · ' + C.essays.length + ' материалов</div><h2>Что читать</h2><div class="sm">Нажмите на материал: он откроется поверх страницы (◀ ▶ листают, Esc закрывает).</div>' + grp + "</div></div>" +
      '<div class="tabs" id="ertab"><button data-r="" class="on">Все</button>' + ERUB.map(function (r) { return '<button data-r="' + r + '">' + r + "</button>"; }).join("") + '</div><div id="egrid">' + essayCards(C.essays) + "</div>";
  };
  V.issues = function () {
    var iss = window.ISSUES || [];
    return '<h1>Выпуски</h1><div class="lead">Архив ежемесячных обзоров. PDF содержит полную версию с карточками всех стран.</div>' + (iss.length ? iss.map(function (i) { return '<div class="card" style="margin:8px 0"><h3>Выпуск на ' + dru(i.d) + "</h3>" + pdfPair(i.pdf, i.pdf_en, function (u, cls) { return '<a class="' + cls + '" href="' + u + '">Скачать PDF</a>'; }) + '</div>'; }).join("") : "<p>Архивных выпусков пока нет.</p>") + pdfPair(C.pdf, C.pdf_en, function (u, cls) { return '<a class="' + cls + '" href="' + u + '">PDF последнего выпуска</a>'; });
  };

  V.rates = function () {
    var L = C.countries.filter(function (c) { return c.c !== "EA" && c.y10 != null && c.policy_rate != null; }).map(function (c) { return { c: c, sl: c.y10 - c.policy_rate }; }).sort(function (a, b) { return b.sl - a.sl; });
    var dp = C.countries.map(function (c) { var M = c.money || {}, last = function (x) { return x ? x.pts[x.pts.length - 1][1] : null; }, v = last(M.dep); return { n: c.n, cc: c.c, v: v, kind: M.dep ? M.dep.kind : "", r: v != null && c.cpi_yoy != null ? v - c.cpi_yoy : null, m: last(M.mort), mk: M.mort && M.mort.kind || "", h: M.house_real ? yoy(M.house_real.pts, 4) : null }; }).sort(function (a, b) { return (b.r == null ? -999 : b.r) - (a.r == null ? -999 : a.r) || a.n.localeCompare(b.n, "ru"); });
    var h = '<span class="kick">Ставки · кривая · жильё</span><h1>Ставки, кривая доходности и жильё</h1><div class="lead">Где деньги в банке реально растут, где долгие облигации платят больше коротких и куда идут цены на жильё. Официальные данные центральных банков, ОЭСР и BIS.</div>';
    h += fig("Наклон кривой: доходность 10 лет минус ключевая ставка, п.п.", "центральные банки, ОЭСР", bars(L.map(function (x) { return [x.c.n, x.sl, x.sl < 0 ? "#7D2B33" : "#2D5A3F"]; }), { w: 700, fmt: function (v) { return f1(v, 2, 1); } })) + noData(C.countries.filter(function (c) { return c.c !== "EA" && (c.y10 == null || c.policy_rate == null); })) + '<p class="sm">Отрицательное значение — «перевёрнутая» кривая: короткие деньги дороже долгих, так бывает перед замедлением или снижением ставок.</p>';
    h += "<h2>Вклады, ипотека и жильё по странам</h2><table><thead><tr><th>Страна</th><th class=n>Вклад, %</th><th>Какая ставка</th><th class=n>С поправкой на инфляцию, п.п.</th><th class=n>Ипотека, %</th><th class=n>Реальные цены жилья за год, %</th></tr></thead><tbody>" + dp.map(function (x) { return '<tr><td><a href="#/country/' + x.cc + '">' + esc(x.n) + "</a></td><td class=n>" + f1(x.v, 2) + "</td><td class=sm>" + x.kind + "</td><td class=n>" + f1(x.r, 1, 1) + "</td><td class=n>" + f1(x.m, 2) + (x.mk ? "<br><small class=sm>" + x.mk + "</small>" : "") + "</td><td class=n>" + f1(x.h, 1, 1) + "</td></tr>"; }).join("") + "</tbody></table>";
    return h + '<p class="sm">Прочерк — по стране нет свежего официального ряда. Виды ставок по вкладам и ипотеке у стран разные, поэтому сравнение между ними приблизительное.</p>';
  };
  V.calendar = function () {
    var ch = C.chg, h = '<span class="kick">Календарь · перемены</span><h1>Календарь и перемены</h1><div class="lead">Ближайшие заседания центробанков и публикации данных, а также что изменилось с прошлого выпуска.</div>';
    var ev = (C.cal || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    h += "<h2>Что изменилось с прошлого выпуска</h2>";
    if (!ch) h += '<div class="box">Это первый выпуск в архиве, сравнивать пока не с чем. Со следующего выпуска здесь появятся смены фаз цикла, решения по ставкам, скачки инфляции и изменения долей в модели.</div>';
    else {
      var blk = function (t, a, fm) { return a.length ? "<h3>" + t + "</h3><table><tbody>" + a.map(function (x) { return '<tr><td><a href="#/country/' + x.c + '">' + esc(x.n) + "</a></td><td class=n>" + fm(x.a) + " → " + fm(x.b) + "</td></tr>"; }).join("") + "</tbody></table>" : ""; };
      h += '<p class="sm">Сравнение с выпуском на ' + dru(ch.prev) + ".</p>" + blk("Сменили фазу цикла", ch.phase, esc) + blk("Изменилась ключевая ставка, %", ch.rate, function (v) { return f1(v, 2); }) + blk("Инфляция сдвинулась на полпункта и больше, %", ch.cpi, function (v) { return f1(v, 1); }) + blk("Изменилась доля в модели, %", ch.w, function (v) { return f1(v, 1); });
      if (!(ch.phase.length + ch.rate.length + ch.cpi.length + ch.w.length)) h += '<div class="box">Существенных изменений не было.</div>';
    }
    h += "<h2>Ближайшие события</h2>";
    h += ev.length ? "<table><thead><tr><th>Дата</th><th>Страна</th><th>Событие</th><th class=n>Последнее значение</th></tr></thead><tbody>" + ev.map(function (x) { var cn = x.c && cmap[x.c] ? cmap[x.c].n : (x.c === "EA" ? "Еврозона" : x.c || ""); return "<tr><td>" + dru(x.d) + "</td><td>" + esc(cn) + "</td><td>" + (x.k === "cb" ? '<span class="pill" style="background:var(--red)">центробанк</span> ' : "") + esc(x.t) + "</td><td class=n>" + (x.last && x.last.v != null ? f1(x.last.v, Math.abs(x.last.v) < 100 ? 2 : 0) + (x.last.prev != null ? " (было " + f1(x.last.prev, Math.abs(x.last.prev) < 100 ? 2 : 0) + ")" : "") : "—") + "</td></tr>"; }).join("") + "</tbody></table>" : '<div class="box">В календаре на ближайшие недели событий нет.</div>';
    return h;
  };
  V.fcus = function () {
    var U = C.usfc || {}, h = fcTabs("us") + '<span class="kick">США · прогнозы Атласа</span><h1>Прогнозы по США</h1><div class="lead">Оценки Атласа по инфляции, росту и фазе цикла США с диапазонами и вероятностями, а рядом — собственные проекции ФРС. Это оценки модели, а не гарантии.</div>', cp = U.cpi, g = U.gdpnow, ph = U.phase || {}, ld = U.lead || {};
    var cards = "";
    if (cp && cp.pred != null) cards += '<div class="card"><div class="kick">инфляция · ближайший месяц</div><h3>Месячный рост цен (CPI)</h3><div class="sm">Оценка за ' + esc((cp.month || "").slice(0, 7)) + '</div><div class="bns" style="grid-template-columns:1fr 1fr"><div class="bn"><b>' + f1(cp.pred, 2, 1) + '</b><span>самый вероятный исход, % за месяц</span></div><div class="bn"><b>' + f1(cp.yoy_est, 1) + '</b><span>годовая инфляция, % (последняя публикация ' + f1(cp.yoy_last, 1) + ')</span></div></div><p class="sm">С вероятностью 80 % месячный прирост цен окажется в диапазоне от ' + f1(cp.band80[0], 2, 1) + " до " + f1(cp.band80[1], 2, 1) + " %.</p></div>";
    if (g) cards += '<div class="card"><div class="kick">рост · текущий квартал</div><h3>Рост ВВП США, оценка рынка</h3><div class="sm">' + esc(g.q || "") + ' · Федеральный резервный банк Атланты (GDPNow)</div><div class="bns" style="grid-template-columns:1fr"><div class="bn"><b>' + f1(g.v, 1, 1) + '</b><span>% в годовом выражении</span></div></div></div>';
    if (ph.est) cards += '<div class="card"><div class="kick">цикл · ближайший квартал</div><h3>Фаза экономики США</h3><div class="sm">Сейчас: ' + esc(ph.now || "—") + '</div><div class="bns" style="grid-template-columns:1fr"><div class="bn"><b style="font-size:30px">' + esc(ph.est) + '</b><span>ожидаемое состояние' + (ph.phase ? " (фаза «" + esc(ph.phase) + "»)" : "") + "</span></div></div><p class=\"sm\">" + (ph.changes === false ? "Смены состояния Атлас не ожидает." : ph.changes ? "Атлас ожидает смену состояния." : "") + "</p></div>";
    h += '<div class="grid g3" style="margin-top:24px">' + cards + "</div>";
    if ((U.press || []).length) { var np_ = U.press.filter(function (x) { return x.dir < 0; }).length, nsu = U.press.filter(function (x) { return x.dir > 0; }).length;
      h += "<h2>Давление на рост США: кредит, финансовые условия, деньги</h2><div class=\"lead\">Четыре показателя смотрят на экономику США на полгода вперёд. Вместе они надёжнее, чем по отдельности, но основную информацию несут кредитные условия. Сейчас: давят на рост — <b>" + np_ + "</b>, поддерживают — <b>" + nsu + "</b>.</div><div class=\"grid g2\">" + U.press.map(function (x) { return '<div class="card"><div class="kick" style="color:' + (x.dir < 0 ? "#FF6B5E" : "#4CD9A0") + '">' + (x.dir < 0 ? "давит на рост" : "поддерживает рост") + "</div><h3>" + esc(x.n) + '</h3><div class="bn"><b>' + f1(x.v, 2) + "</b><span>" + esc(x.u) + "</span></div><div class=\"sm\">" + esc(x.read || "") + "</div></div>"; }).join("") + "</div>"; }
    if ((U.fans || []).length) h += "<h2>Веера Атласа: куда могут прийти показатели</h2><div class=\"lead\">Красная пунктирная линия — самый вероятный путь, золотая полоса — диапазон «8 из 10 исходов», бледная — крайние сценарии. Чем шире веер, тем меньше определённости.</div><div class=\"fgrid\">" + U.fans.map(fanCard).join("") + "</div>";
    if (U.steo) { var se = function (o, t, u, c) { var hp = o.h.slice(-36), fp = o.f; return fig(t, "EIA (Short-Term Energy Outlook)", line([{ n: "факт", c: "#9AA1B2", pts: hp }, { n: "прогноз EIA", c: c, pts: [hp[hp.length - 1]].concat(fp) }], { h: 200, w: 520, d: 1 })); }; h += "<h2>Прогноз Управления энергетической информации США (EIA)</h2><div class=\"lead\">Официальный краткосрочный прогноз цен на энергоносители. Это прогноз ведомства, а не Атласа.</div><div class=\"grid g2\">" + se(U.steo.wti, "Нефть WTI, $/барр.", "", "#FF5A4D") + se(U.steo.hh, "Газ Henry Hub, $/MMBtu", "", "#E3BE82") + "</div>"; }
    var dir = function (v, up, dn, fl) { return v > 0 ? up : v < 0 ? dn : fl; };
    if (ld.growth != null || ld.infl != null) h += '<div class="box"><b>Опережающие индикаторы.</b> ' + (ld.growth != null ? "Для роста: " + dir(ld.growth, "поддерживают", "давят", "нейтральны") + ". " : "") + (ld.infl != null ? "Для инфляции: " + dir(ld.infl, "толкают вверх", "толкают вниз", "нейтральны") + "." : "") + " Это сводное направление нескольких индикаторов с задержкой от трёх месяцев до года.</div>";
    var S = U.sep; if (S && S.tab) {
      var yrs = S.tab[0].hs.map(function (x) { return x.h; });
      h += "<h2>Проекции самого ФРС</h2><div class=\"lead\">Медианы прогнозов участников FOMC (Summary of Economic Projections) на " + (S.rel ? "заседание " + dru(S.rel) : "последнее заседание") + ". Это не прогноз Атласа: это ожидания самого центробанка.</div>";
      h += "<table><thead><tr><th>Показатель</th>" + yrs.map(function (y) { return "<th class=n>" + (y === "дальше" ? "Долгосрочно" : y) + "</th>"; }).join("") + "</tr></thead><tbody>" + S.tab.map(function (t) { return "<tr><td><b>" + esc(t.n) + '</b><div class="sm">' + esc(t.u) + "</div></td>" + t.hs.map(function (x) { return "<td class=n><b>" + f1(x.med, 1) + '</b><div class="sm">' + f1(x.rng[0], 1) + "–" + f1(x.rng[1], 1) + "</div></td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
      var fr = S.tab[0]; h += fig("Ставка ФРС: медиана проекций, % на конец года", "ФРС (SEP)", bars(fr.hs.map(function (x) { return [x.h === "дальше" ? "Долгосрочно" : String(x.h), x.med, "#2B4369"]; }), { w: 520, L: 90, fmt: function (v) { return f1(v, 1); } }));
      h += '<p class="sm">Под медианой — диапазон ответов участников (от самого низкого до самого высокого).</p>';
    }
    return h + '<div class="box"><b>Как читать.</b> Атлас даёт не точку, а вероятность и диапазон. Проекции ФРС — отдельный источник; расхождение между ними — не ошибка, а повод посмотреть, чему именно верит каждая сторона.</div>';
  };
  function spkv(v) {
    if (!v || v.length < 3) return ""; var lo = Math.min.apply(0, v), hi = Math.max.apply(0, v), sp = (hi - lo) || 1;
    var d = v.map(function (y, i) { return (i ? "L" : "M") + (i * 88 / (v.length - 1)).toFixed(1) + "," + (20 - 18 * (y - lo) / sp).toFixed(1); }).join(" ");
    return '<svg class="spk" viewBox="0 0 90 22"><path d="' + d + '" fill="none" stroke="#B07A1E" stroke-width="1.8"/></svg>';
  }
  V.usecon = function () {
    var U = C.usecon || {}, h = '<span class="kick">США · данные</span><h1>США: экономика</h1><div class="lead">Рост, потребитель, рынок труда, сырьё, жильё и цены на топливо: официальные ряды, собранные в Атласе. Описание состояния, а не прогноз.</div>';
    (U.secs || []).forEach(function (s) {
      h += "<h2>" + esc(s.t) + "</h2><table><thead><tr><th>Показатель</th><th class=n>Сейчас</th><th class=n>3 мес. назад</th><th class=n>Год назад</th><th>2 года</th></tr></thead><tbody>" + s.rows.map(function (r) { return "<tr><td><b>" + esc(r.n) + "</b>" + (r.note ? '<div class="sm">' + esc(r.note) + "</div>" : "") + "</td><td class=n><b>" + f1(r.v, Math.abs(r.v) < 100 ? 2 : 0) + "</b> " + esc(r.u || "") + "</td><td class=n>" + f1(r.p3, Math.abs(r.v) < 100 ? 2 : 0) + "</td><td class=n>" + f1(r.p12, Math.abs(r.v) < 100 ? 2 : 0) + "</td><td>" + spkv(r.spark) + "</td></tr>"; }).join("") + "</tbody></table>";
    });
    var H = U.housing; if (H) {
      h += "<h2>Жильё</h2>" + '<div class="bns"><div class="bn"><b style="font-size:26px">' + esc(H.label || "—") + "</b><span>строительство жилья</span></div>" + '<div class="bn"><b>' + f1(H.pm_yoy, 1, 1) + "</b><span>начатое строительство за год, %</span></div>" + '<div class="bn"><b>' + f1(H.mort, 2) + "</b><span>ставка по ипотеке, %</span></div>" + '<div class="bn"><b>' + f1(H.curve, 2, 1) + "</b><span>наклон кривой доходности, п.п.</span></div></div>";
      if ((H.pts || []).length > 12) h += fig("Начатое строительство жилья, % за год", "Бюро переписи США; расчёты Атласа", line([{ n: "за год", c: "#2B4369", pts: H.pts }], { h: 200, w: 640, d: 0 }));
    }
    if ((U.prices || []).length) h += "<h2>Топливо и энергия</h2><table><thead><tr><th>Цена</th><th class=n>Сейчас</th><th class=n>За месяц, %</th><th class=n>За год, %</th></tr></thead><tbody>" + U.prices.map(function (p) { return "<tr><td><b>" + esc(p.n) + "</b>" + (p.note ? '<div class="sm">' + esc(p.note) + "</div>" : "") + "</td><td class=n><b>" + f1(p.v, 2) + "</b> " + esc(p.u || "") + "</td><td class=n>" + f1(p.m1, 1, 1) + "</td><td class=n>" + f1(p.y1, 1, 1) + "</td></tr>"; }).join("") + "</tbody></table>";
    return h + '<p class="sm">Источники: BEA, BLS, ФРС, EIA, Бюро переписи США и др.; расчёты Атласа.</p>';
  };
  var NAV = [["Обзор", [["#/", "Главное"], ["#/calendar", "Календарь и перемены"]]], ["Страны", [["#/countries", "Все страны"], ["#/ranks", "Рейтинги"], ["#/compare", "Сравнение"], ["#/rates", "Ставки и жильё"]]],
    ["Прогнозы", [["#/forecasts", "Мир"], ["#/forecasts/us", "Прогнозы по США"], ["#/macro", "Банки и доллар"]]], ["США", [["#/us", "Отрасли и компании"], ["#/usecon", "Экономика"]]], ["Портфель", [["#/portfolio", "Доли по странам"]]],
    ["Материалы", [["#/essays", "Очерки"], ["#/issues", "Выпуски"], ["#/glossary", "Глоссарий"]]], ["Избранное", [["#/fav", "Моё избранное"]]]];
  var ALIAS = { country: "#/countries", company: "#/us", essay: "#/essays" };
  // расширения (лаборатория, разбор ISM) добавляют свои экраны и пункты меню
  var EXT_API = { C: C, V: V, esc: esc, f1: f1, ml: ml, line: line, bars: bars, fig: fig, reroute: function () { var y = window.scrollY; route(); after(); window.scrollTo(0, y); },
    nav: function (group, items, after_) { var g = NAV.filter(function (x) { return x[0] === group; })[0]; if (g) { g[1] = g[1].concat(items); return; } var i = NAV.map(function (x) { return x[0]; }).indexOf(after_); NAV.splice(i < 0 ? NAV.length : i + 1, 0, [group, items]); } };
  (window.ATLAS_EXT || []).forEach(function (f) { f(EXT_API); });
  function route() {
    var h = location.hash || "#/", p = h.split("/"), r = p[1] || "", arg = p[2], sub = p[3], html;
    var key = r === "" ? "home" : r;
    if (key === "country") html = V.country(arg, sub); else if (key === "essay") html = V.essay(arg); else if (key === "compare") html = V.compare(arg); else if (key === "company") html = V.company(decodeURIComponent(arg || ""), sub); else html = (V[key] || V.home)(arg);
    app.innerHTML = html;
    if (!(sub && key === "ism" || sub || (route.last && route.last[0] === r && route.last[1] === arg && (key === "country" || key === "company")))) window.scrollTo(0, 0);
    route.last = [r, arg];
    var cur = ALIAS[r] || (r === "forecasts" && arg === "us" ? "#/forecasts/us" : r === "lab" && arg ? "#/lab/" + arg : r === "usdeep" ? "#/usdeep/" + (arg || "surveys") : "#/" + r), grp = NAV[0];
    NAV.forEach(function (g) { if (g[1].some(function (x) { return x[0] === cur; })) grp = g; });
    $("#nav").innerHTML = NAV.map(function (g) { return '<a href="' + g[1][0][0] + '" class="' + (g === grp ? "on" : "") + '">' + g[0] + "</a>"; }).join("");
    $("#sub").innerHTML = grp[1].length > 1 ? grp[1].map(function (x) { return '<a href="' + x[0] + '" class="' + (x[0] === cur ? "on" : "") + '">' + x[1] + "</a>"; }).join("") : "";
  }
  function after() {
    var et = document.getElementById("ertab"); if (et) et.onclick = function (e) { var b = e.target.closest("button"); if (!b) return; et.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); document.getElementById("egrid").innerHTML = essayCards(C.essays.filter(function (x) { return !b.dataset.r || (EM[x.id] || [])[1] === b.dataset.r; })); };
    var pt = document.getElementById("pmt"); if (pt) pt.onclick = function (e) { var b = e.target.closest("button"); if (!b) return; pt.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); document.getElementById("pmap").innerHTML = pmap(b.dataset.m); };
  }
  var tk = [], re = C.countries.filter(function (c) { return c.c !== "EA"; });
  re.filter(function (c) { return c.cpi_yoy != null; }).sort(function (a, b) { return b.cpi_yoy - a.cpi_yoy; }).slice(0, 6).forEach(function (c) { tk.push("<span><i>▲</i> " + esc(c.n) + " инфляция " + f1(c.cpi_yoy) + " %</span>"); });
  re.filter(function (c) { return c.policy_rate != null; }).sort(function (a, b) { return b.policy_rate - a.policy_rate; }).slice(0, 4).forEach(function (c) { tk.push("<span>" + esc(c.n) + " ставка " + f1(c.policy_rate, 2) + " %</span>"); });
  re.filter(function (c) { return c.gdp_yoy != null; }).sort(function (a, b) { return b.gdp_yoy - a.gdp_yoy; }).slice(0, 4).forEach(function (c) { tk.push("<span><i>▲</i> " + esc(c.n) + " рост ВВП " + f1(c.gdp_yoy, 1, 1) + " %</span>"); });
  var dl = C.dollar.filter(function (x) { return x.k === "US_DOLLAR_INDEX_BROAD"; })[0]; if (dl) tk.push("<span>Индекс доллара ФРС " + f1(dl.v) + " (" + f1(dl.ch3m, 1, 1) + " % за 3 мес.)</span>");
  tk.push("<span>Банки: " + C.cb.hike + " повысили, " + C.cb.cut + " снизили ставку</span>");
  var tkh = tk.join(""); document.getElementById("tick").innerHTML = "<div>" + tkh + tkh + "</div>";
  var th = document.getElementById("th"), thSet = function (v) { document.documentElement.dataset.t = v; localStorage.setItem("atlas.t", v); th.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === v); b.setAttribute("aria-pressed", b.dataset.v === v); }); };
  th.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) thSet(b.dataset.v); }); thSet(document.documentElement.dataset.t);
  function svgPng(svg, name) {
    var c = svg.cloneNode(true), w = svg.viewBox.baseVal.width, h = svg.viewBox.baseVal.height, bg = getComputedStyle(svg).backgroundColor, src = svg.querySelectorAll("*"), dst = c.querySelectorAll("*");
    src.forEach(function (n, i) { var s = getComputedStyle(n), d = dst[i]; if (!d) return; if (n.tagName === "text") { d.setAttribute("fill", s.fill); d.setAttribute("font-family", s.fontFamily); } if (n.tagName === "line" || n.tagName === "path" || n.tagName === "polyline") d.setAttribute("stroke", s.stroke); d.removeAttribute("style"); });
    c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", w * 2); c.setAttribute("height", h * 2);
    var img = new Image(); img.onload = function () { var cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2 + 40; var x = cv.getContext("2d"); x.fillStyle = bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0); x.fillStyle = "#888"; x.font = "20px Arial"; x.fillText(isEn() ? "Atlas · " + C.asof : "Атлас · " + dru(C.asof), 12, h * 2 + 28); var a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = name + ".png"; a.click(); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c));
  }
  document.addEventListener("click", function (e) {
    var f = e.target.closest("[data-fav]"); if (f) { e.preventDefault(); toggleFav(f.dataset.fav); f.textContent = isFav(f.dataset.fav) ? "★ В избранном" : "☆ В избранное"; return; }
    var cs = e.target.closest("[data-csv]"); if (cs) { if (cs.dataset.csv === "countries") csv("atlas_countries_" + C.asof + ".csv", ["Страна", "Регион", "Фаза", "Стадия", "Инфляция %", "Ставка %", "Реальная ставка п.п.", "Доходность 10 лет %", "Безработица %", "Рост ВВП %", "Доля в портфеле %"], (window._cRows || C.countries).map(function (c) { return [c.n, c.region, c.phase, c.stage, c.cpi_yoy, c.policy_rate, c.real_rate, c.y10, c.unemp, c.gdp_yoy, c.w]; })); else csv("atlas_companies_" + C.asof + ".csv", ["Тикер", "Компания", "Сектор", "Отрасль", "Выручка % г/г", "Маржа %", "Δ маржи п.п.", "ROIC %", "Долг/капитал"], (window._coRows || C.companies).map(function (c) { return [c.t, c.n, c.sector, c.industry, c.g, c.margin, c.dm, c.roic, c.de]; })); return; }
    var pg = e.target.closest("[data-png]"); if (pg) { e.preventDefault(); var fg = pg.closest(".fig"), sv = fg && fg.querySelector("svg"); if (sv) svgPng(sv, "atlas_" + ((fg.querySelector(".figt") || {}).textContent || "chart").replace(/[^\wа-яА-Я]+/g, "_").slice(0, 40)); }
  });
  var burger = document.getElementById("bg"); burger.onclick = function () { document.body.classList.toggle("nopen"); };
  document.getElementById("nav").addEventListener("click", function (e) { if (e.target.closest("a")) document.body.classList.remove("nopen"); });
  if (/[?&]embed=1/.test(location.search) && window.parent !== window) {
    var postH = function () { window.parent.postMessage({ atlas: "height", h: document.documentElement.scrollHeight }, "*"); };
    new MutationObserver(postH).observe(document.body, { childList: true, subtree: true }); window.addEventListener("load", postH); window.addEventListener("resize", postH); setInterval(postH, 1500);
  }
  window.addEventListener("hashchange", function () { route(); after(); }); route(); after();

  // ---------- поиск
  var q = $("#q"), qr = $("#qres");
  window.addEventListener("hashchange", function () { qr.style.display = "none"; });
  q.addEventListener("keydown", function (e) { if (e.key === "Enter") { var f = qr.querySelector("a[href]"); if (f) { location.hash = f.getAttribute("href"); qr.style.display = "none"; q.blur(); } } });
  q.addEventListener("input", function () {
    var t = q.value.trim().toLowerCase(); if (t.length < 2) { qr.style.display = "none"; return; }
    var a = C.countries.filter(function (c) { return hit(c, t); }).slice(0, 8).map(function (c) { return '<a href="#/country/' + c.c + '">' + esc(c.n) + " <small><span>страна</span> · <span>" + esc(c.phase || "") + "</span></small></a>"; });
    var b = C.companies.filter(function (c) { return (c.t || "").toLowerCase().indexOf(t) === 0 || (c.n || "").toLowerCase().indexOf(t) >= 0; }).slice(0, 8).map(function (c) { return '<a href="#/company/' + encodeURIComponent(c.t) + '">' + esc(c.t) + " — " + esc(c.n) + " <small><span>компания · выручка</span> " + f1(c.g, 0, 1) + " %</small></a>"; });
    qr.innerHTML = a.concat(b).join("") || '<a>Ничего не найдено</a>'; qr.style.display = "block";
    var wide = window.innerWidth > 820; qr.style.left = wide ? q.offsetLeft + "px" : ""; qr.style.right = wide ? "auto" : ""; qr.style.top = q.offsetTop + q.offsetHeight + 8 + "px";   // список — прямо под строкой
  });
  document.addEventListener("click", function (e) { if (!qr.contains(e.target) && e.target !== q) qr.style.display = "none"; else if (qr.contains(e.target)) qr.style.display = "none"; });
})();
