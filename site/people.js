/* Атлас · США: паспорта фондов (SEC 13F) и политиков (отчёты о сделках). Паспорт грузится файлом pp/. */
(window.ATLAS_EXT = window.ATLAS_EXT || []).push(function (A) {
  "use strict";
  var C = A.C, V = A.V, esc = A.esc, f1 = A.f1, ml = A.ml, L = window.PPL || { funds: [], pols: [] };
  var have = {}; C.companies.forEach(function (c) { have[c.t] = 1; });
  A.nav("США", [["#/funds", "Фонды"], ["#/pols", "Политики"]]);
  var num = function (v) { return Math.round(v).toLocaleString("ru-RU").replace(/\s/g, " "); };
  var money = function (v) { if (v == null) return "—"; var a = Math.abs(v), m = v < 0 ? "−" : ""; if (a < 500) return "—";
    return m + (a >= 1e9 ? f1(a / 1e9, 1) + " млрд $" : a >= 1e6 ? f1(a / 1e6, 1) + " млн $" : num(a / 1e3) + " тыс. $"); };
  var day = function (d) { return d ? d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4) : "—"; };
  var co = function (t, n) { return (t ? (have[t] ? '<a href="#/company/' + encodeURIComponent(t) + '"><b>' + esc(t) + "</b></a> " : "<b>" + esc(t) + "</b> ") : "") + '<span class="sm">' + esc((n || "").slice(0, 34)) + "</span>"; };
  var tbl = function (head, rows) { return '<div class="tw"><table><thead><tr>' + head + "</tr></thead><tbody>" + rows + "</tbody></table></div>"; };
  var th = function (a) { return a.map(function (x) { return x[0] === ">" ? "<th class=n>" + x.slice(1) + "</th>" : "<th>" + x + "</th>"; }).join(""); };
  var tile = function (b, s) { return '<div class="bn"><b>' + b + "</b><span>" + s + "</span></div>"; };
  var ST = { new: "новая", add: "увеличил", cut: "сократил" }, OWN = { self: "свои", SP: "супруг(а)", JT: "совместные", DC: "детей" };
  var head = function (kick, name, sub) { return '<div class="chero" style="--pc:#1E2A44"><div class="kick" style="color:#fff">' + kick + "</div><h1>" + name + "</h1><p>" + sub + "</p></div>"; };
  var picker = function (kind, list, cur) { return '<div class="tools"><select id="ppsel" data-kind="' + kind + '"><option value="">' + (kind === "funds" ? "Выбрать фонд…" : "Выбрать политика…") + "</option>" +
    list.map(function (x) { var id = x.cik || x.id; return '<option value="' + id + '"' + (id === cur ? " selected" : "") + ">" + esc(x.n && x.cik ? x.n : x.m) + "</option>"; }).join("") + "</select></div>"; };

  var load = function (key, draw) {
    setTimeout(function () {
      var go = function () { var box = document.getElementById("ppbox"); if (!box || box.dataset.k !== key) return; var D = (window.PP || {})[key]; box.innerHTML = D && !D.none ? draw(D) : '<div class="box">Паспорт не найден.</div>'; };
      if ((window.PP || {})[key]) return go();
      var s = document.createElement("script"); s.src = "pp/" + key + ".js"; s.onload = s.onerror = go; document.head.appendChild(s);
    }, 0);
    return '<div id="ppbox" data-k="' + esc(key) + '"><div class="box">Загружаю паспорт…</div></div>';
  };

  var fundPass = function (D) {
    var h = '<div class="bns">' + tile(money(D.tot), "Акции в отчёте") + tile(D.npos, "Позиций") + tile(f1(D.top10, 0) + " %", "Десять крупнейших") + tile(D.p0 ? D.n_new + " / " + D.n_closed : "—", "Новых / закрытых позиций") + "</div>";
    h += "<h3>Отрасли</h3>" + tbl(th(["Сектор", ">Доля, %", ">Кварталом раньше"]), D.sec.map(function (r) { return "<tr><td>" + esc(r.s) + "</td><td class=n><b>" + f1(r.w) + "</b></td><td class=n>" + (r.w0 == null ? "—" : f1(r.w0)) + "</td></tr>"; }).join(""));
    h += "<h3>Текущий портфель</h3>" + (D.npos > D.pos.length ? '<p class="sm">Показаны ' + D.pos.length + " крупнейших позиций из " + D.npos + ".</p>" : "") +
      tbl(th(["Бумага", "Сектор", ">Доля, %", ">Стоимость", ">Акций", ">Изменение, %", "За квартал"]), D.pos.map(function (r) { return "<tr><td>" + co(r.t, r.n) + "</td><td>" + esc(r.s) + "</td><td class=n><b>" + f1(r.w) + "</b></td><td class=n>" + money(r.v) + "</td><td class=n>" + num(r.sh) + "</td><td class=n>" + (r.chg == null ? "—" : f1(r.chg, 0)) + "</td><td>" + (ST[r.st] || "") + "</td></tr>"; }).join(""));
    if (D.closed.length) h += "<h3>Продано полностью за квартал</h3>" + tbl(th(["Бумага", "Сектор", ">Доля кварталом раньше, %"]), D.closed.map(function (r) { return "<tr><td>" + co(r.t, r.n) + "</td><td>" + esc(r.s) + "</td><td class=n>" + f1(r.w) + "</td></tr>"; }).join(""));
    if (D.opts.length) h += "<h3>Опционы в отчёте</h3>" + tbl(th(["Бумага", "Вид", ">Стоимость базовых акций"]), D.opts.map(function (r) { return "<tr><td>" + co(r.t, r.n) + "</td><td>" + (r.pc === "PUT" ? "пут" : "колл") + "</td><td class=n>" + money(r.v) + "</td></tr>"; }).join(""));
    return h + '<div class="note">Отчёт 13F подаётся раз в квартал, не позже 45 дней после его конца. В нём только акции и опционы на бумаги США: без коротких позиций, облигаций, иностранных бумаг и наличных. Управляющий мог уже изменить портфель. Описание, не рекомендация.</div>';
  };

  var polPass = function (D) {
    var own = Object.keys(D.own).map(function (k) { return "<span>" + (OWN[k] || esc(k)) + "</span>: " + D.own[k]; }).join(", ");
    var h = '<div class="bns">' + tile(D.n_y, "Сделок за 12 месяцев") + tile(money(D.buy_y), "Покупки за 12 месяцев") + tile(money(D.sell_y), "Продажи за 12 месяцев") + tile(D.tickers, "Разных бумаг с тикером") + "</div>" +
      '<p class="sm"><span>Чьи сделки:</span> ' + own + "</p>";
    h += "<h3>Оценка портфеля по сделкам</h3><p class=\"sm\">Покупки минус продажи за 5 лет по серединам диапазонов на дату сделки. Это не реальные остатки: то, что было куплено раньше и не продавалось, в отчётах о сделках не видно.</p>" +
      (D.held.length ? tbl(th(["Бумага", "Сектор", ">Чистые покупки", ">Покупок", ">Продаж", "Последняя сделка"]), D.held.map(function (r) { return "<tr><td>" + co(r.t, r.n || r.k) + "</td><td>" + esc(r.s) + "</td><td class=n><b>" + money(r.net) + "</b></td><td class=n>" + r.nb + "</td><td class=n>" + r.ns + "</td><td>" + day(r.last) + "</td></tr>"; }).join("")) : '<div class="box">Чистых покупок нет.</div>');
    h += "<h3>Отрасли</h3>" + tbl(th(["Сектор", ">Покупки", ">Продажи", ">Сделок"]), D.sec.map(function (r) { return "<tr><td>" + esc(r.s) + "</td><td class=n>" + money(r.b) + "</td><td class=n>" + money(r.sl) + "</td><td class=n>" + r.n + "</td></tr>"; }).join(""));
    h += "<h3>Самые крупные по сумме</h3>" + tbl(th(["Бумага", "Сектор", ">Покупки", ">Продажи", "Первая", "Последняя"]), D.top.map(function (r) { return "<tr><td>" + co(r.t, r.n || r.k) + "</td><td>" + esc(r.s) + "</td><td class=n>" + money(r.b) + "</td><td class=n>" + money(r.sl) + "</td><td>" + ml(r.first.slice(0, 7)) + "</td><td>" + ml(r.last.slice(0, 7)) + "</td></tr>"; }).join(""));
    h += "<h3>Последние сделки</h3>" + tbl(th(["Подано", "Дата сделки", "Бумага", "Вид", "Чьи", ">Сумма"]), D.trades.map(function (r) { return "<tr><td>" + day(r.dn) + "</td><td>" + day(r.d) + "</td><td>" + co(r.t, r.n) + "</td><td>" + (r.tx === "buy" ? "покупка" : "продажа") + "</td><td>" + (r.own && r.own !== "self" ? OWN[r.own] || esc(r.own) : "свои") + "</td><td class=n>" + (r.lo == null ? "—" : "$" + num(r.lo) + (r.hi && r.hi !== r.lo ? "–" + num(r.hi) : "")) + "</td></tr>"; }).join(""));
    return h + '<div class="note">Сделки раскрываются с задержкой до 45 дней, суммы указаны диапазонами. Счетами часто управляет брокер или доверительный управляющий. Описание, не рекомендация.</div>';
  };

  V.funds = function (cik) {
    if (cik) { var f = L.funds.filter(function (x) { return x.cik === cik; })[0]; if (!f) return "<h1>Паспорт не найден.</h1>";
      return '<a href="#/funds" class="sm">← Все фонды</a>' + head("Фонд · отчёт 13F", esc(f.n), "<span>" + esc(f.style || "") + "</span> · <span>отчёт на " + day(f.p1) + "</span>") + picker("funds", L.funds, cik) + load("f_" + cik, fundPass); }
    return '<div class="kick">США</div><h1>Фонды и управляющие</h1><p class="lead">Что держат известные управляющие по их квартальным отчётам в SEC. Выберите фонд, чтобы открыть паспорт и портфель.</p>' + picker("funds", L.funds) +
      tbl(th(["Управляющий", "Стиль", ">Акции в отчёте", ">Позиций", "Крупнейший сектор", "Отчёт на"]), L.funds.map(function (f) { return '<tr><td><a href="#/funds/' + f.cik + '"><b>' + esc(f.n) + "</b></a></td><td>" + esc(f.style || "") + "</td><td class=n>" + money(f.tot) + "</td><td class=n>" + f.npos + "</td><td>" + esc(f.sec || "") + "</td><td>" + day(f.p1) + "</td></tr>"; }).join(""));
  };
  V.pols = function (id) {
    if (id) { var p = L.pols.filter(function (x) { return x.id === id; })[0]; if (!p) return "<h1>Паспорт не найден.</h1>";
      return '<a href="#/pols" class="sm">← Все политики</a>' + head(p.ex ? "Администрация США" : "Палата представителей", esc(p.m), "<span>" + esc(p.sd || "") + "</span> · <span>последняя сделка " + day(p.last) + "</span>") + picker("pols", L.pols, id) + load("p_" + id, polPass); }
    return '<div class="kick">США</div><h1>Сделки политиков</h1><p class="lead">Члены Палаты представителей и администрация США раскрывают свои сделки. Выберите человека, чтобы открыть паспорт и оценку портфеля. Сенаторов в базе нет.</p>' + picker("pols", L.pols) +
      tbl(th(["Кто", "Округ или должность", ">Сделок за 12 месяцев", ">Покупки", ">Продажи", "Последняя сделка"]), L.pols.map(function (p) { return '<tr><td><a href="#/pols/' + p.id + '"><b>' + esc(p.m) + "</b></a></td><td>" + esc(p.sd || "") + "</td><td class=n>" + p.n_y + "</td><td class=n>" + money(p.b) + "</td><td class=n>" + money(p.s) + "</td><td>" + day(p.last) + "</td></tr>"; }).join(""));
  };
  document.addEventListener("change", function (e) { if (e.target.id === "ppsel" && e.target.value) location.hash = "#/" + e.target.dataset.kind + "/" + e.target.value; });
});
