/* Атлас · паспорт компании: полная отчётность и мультипликаторы. Данные компании грузятся файлом co/t_ТИКЕР.js. */
(window.ATLAS_EXT = window.ATLAS_EXT || []).push(function (A) {
  "use strict";
  var C = A.C, esc = A.esc, f1 = A.f1, ml = A.ml;
  var G = [["Прибыли и убытки", ["rev", "cogs", "gp", "sga", "rnd", "da", "ebit", "intexp", "pretax", "tax", "ni", "eps", "shd"]],
    ["Денежные потоки", ["cfo", "capex", "fcf", "div", "buyback", "sbc"]],
    ["Баланс", ["assets", "ca", "cash", "ar", "inv", "ppe", "liab", "cl", "ap", "std", "ltd", "eq", "re", "rpo"]]];
  var N = { rev: "Выручка", cogs: "Себестоимость", gp: "Валовая прибыль", sga: "Коммерческие и управленческие расходы", rnd: "Исследования и разработки", da: "Амортизация", ebit: "Операционная прибыль", intexp: "Процентные расходы", pretax: "Прибыль до налога", tax: "Налог на прибыль", ni: "Чистая прибыль", eps: "Прибыль на акцию (разводнённая)", shd: "Акций (разводнённых, млн)", cfo: "Операционный денежный поток", capex: "Капитальные затраты", fcf: "Свободный денежный поток", div: "Выплачено дивидендов", buyback: "Выкуп акций", sbc: "Выплаты сотрудникам акциями", assets: "Активы", ca: "Оборотные активы", cash: "Деньги и эквиваленты", ar: "Дебиторская задолженность", inv: "Запасы", ppe: "Основные средства", liab: "Обязательства", cl: "Краткосрочные обязательства", ap: "Кредиторская задолженность", std: "Краткосрочный долг", ltd: "Долгосрочный долг", eq: "Собственный капитал", re: "Нераспределённая прибыль", rpo: "Портфель заказов (RPO)" };
  var R = [["Прибыльность, %", [["gm", "Валовая маржа"], ["om", "Операционная маржа"], ["nm", "Маржа по чистой прибыли"], ["fcfm", "Маржа по свободному потоку"], ["roe", "Отдача на капитал (ROE)"], ["roa", "Отдача на активы (ROA)"], ["roic", "Отдача на вложенный капитал (ROIC)"], ["turn", "Оборачиваемость активов, раз"]]],
    ["Рост за год, %", [["g", "Выручка"], ["ng", "Чистая прибыль"], ["eg", "Прибыль на акцию"], ["fg", "Свободный денежный поток"]]],
    ["Долг и ликвидность, раз", [["de", "Долг к капиталу"], ["nde", "Чистый долг к EBITDA"], ["cover", "Покрытие процентов прибылью"], ["cur", "Текущая ликвидность"], ["quick", "Быстрая ликвидность"]]],
    ["Качество и распределение, %", [["conv", "Свободный поток к чистой прибыли"], ["capx", "Капитальные затраты к выручке"], ["rnd", "Расходы на разработки к выручке"], ["sbc", "Выплаты акциями к выручке"], ["dil", "Изменение числа акций за год"], ["payout", "Дивиденды и выкуп к свободному потоку"]]]];
  var fname = function (t) { return "t_" + t.replace(/[^A-Za-z0-9]/g, "_"); };
  var num = function (v, d) { return v == null ? "—" : Number(v).toLocaleString("ru-RU", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d || 0 }).replace(/\s/g, " "); };
  var tbl = function (head, rows) { return '<div class="tw fin"><table><thead><tr>' + head + "</tr></thead><tbody>" + rows + "</tbody></table></div>"; };
  var state = { kind: "y" };
  var caps = function () { try { return JSON.parse(localStorage.getItem("atlas.caps")) || {}; } catch (e) { return {}; } };

  function statements(t, D, box) {
    var T = D[state.kind], n = state.kind === "y" ? 10 : 12, from = Math.max(0, T.cols.length - n);
    var cols = T.cols.slice(from).reverse();
    var h = '<div class="tabs"><button data-k="y"' + (state.kind === "y" ? ' class="on"' : "") + '>По годам</button><button data-k="q"' + (state.kind === "q" ? ' class="on"' : "") + '>По кварталам</button><button data-csv="1">⬇ CSV</button></div><p class="sm">Суммы в миллионах валюты отчёта: ' + esc(D.ccy || "—") + ". Источник: отчётность компании в SEC.</p>";
    if (!cols.length) h += '<div class="box">Квартальной отчётности в машиночитаемом виде нет.</div>';
    else G.forEach(function (g) {
      var rows = g[1].filter(function (k) { return T.rows[k]; }).map(function (k) { var v = T.rows[k].slice(from).reverse(); return "<tr><td>" + N[k] + "</td>" + v.map(function (x) { return "<td class=n>" + num(x, k === "eps" ? 2 : 0) + "</td>"; }).join("") + "</tr>"; }).join("");
      if (rows) h += "<h3>" + g[0] + "</h3>" + tbl("<th>Статья</th>" + cols.map(function (d) { return "<th class=n>" + (state.kind === "y" ? d.slice(0, 4) : ml(d.slice(0, 7))) + "</th>"; }).join(""), rows);
    });
    box.innerHTML = h;
    box.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { state.kind = b.dataset.k; statements(t, D, box); }; });
    box.querySelector("[data-csv]").onclick = function () {
      var lines = [["item"].concat(T.cols).join(";")].concat(Object.keys(T.rows).map(function (k) { return [N[k]].concat(T.rows[k].map(function (v) { return v == null ? "" : String(v).replace(".", ","); })).join(";"); }));
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv" })); a.download = t + "_" + state.kind + ".csv"; a.click();
    };
  }

  function mult(t, D, box) {
    var x = D.ttm, cap = caps()[t], div = function (a, b) { return a == null || b == null || b <= 0 ? null : a / b; };
    var ev = cap == null ? null : cap + (x.debt || 0) - (x.cash || 0);
    var P = [["Цена к прибыли (P/E)", div(cap, x.ni), 1], ["Цена к выручке (P/S)", div(cap, x.rev), 2], ["Цена к капиталу (P/B)", div(cap, x.eq), 2], ["Цена к свободному потоку (P/FCF)", div(cap, x.fcf), 1],
      ["Стоимость компании к EBITDA (EV/EBITDA)", div(ev, x.ebitda), 1], ["Стоимость компании к выручке (EV/S)", div(ev, x.rev), 2],
      ["Доходность по свободному потоку, %", cap && x.fcf != null ? x.fcf / cap * 100 : null, 1], ["Дивидендная доходность, %", cap && x.div != null ? x.div / cap * 100 : null, 2], ["Доходность выкупа акций, %", cap && x.buyback != null ? x.buyback / cap * 100 : null, 2]];
    var byPrice = !D.foreign && D.shares;
    var h = "<h3>Оценка по цене</h3><p class=\"sm\">Атлас не публикует цены акций. " + (byPrice ? "Впишите цену одной акции — мультипликаторы посчитаются по отчётности за 12 месяцев." : "Впишите капитализацию в миллионах валюты отчёта: для иностранной компании цена расписки с отчётностью напрямую не сопоставима.") + '</p><div class="tools">' +
      (byPrice ? '<input id="fpr" placeholder="Цена акции" inputmode="decimal" style="width:160px" value="' + (cap == null ? "" : +(cap / D.shares).toFixed(2)) + '">' : '<input id="fcap" placeholder="Капитализация, млн" inputmode="decimal" style="width:220px" value="' + (cap == null ? "" : cap) + '">') + '<button class="fav" id="fgo">Посчитать</button></div>' +
      (cap == null ? "" : '<div class="bns">' + P.map(function (p) { return '<div class="bn"><b>' + (p[1] == null ? "—" : f1(p[1], p[2])) + "</b><span>" + p[0] + "</span></div>"; }).join("") + '</div><p class="sm">Капитализация: <span>' + num(cap) + "</span> млн. Прочерк — показатель не считается (убыток или нет данных).</p>");
    h += '<p class="sm">Последняя отчётность в расчёте: <span>' + ml(D.asof) + "</span>.</p>";
    var ys = D.ry.slice(-6), off = D.ry.length - ys.length;
    R.forEach(function (g) {
      var rows = g[1].filter(function (m) { return (D.r[m[0]] || []).some(function (v) { return v != null; }); }).map(function (m) { var k = m[0], d = /^(turn|de|nde|cover|cur|quick)$/.test(k) ? 2 : 1;
        return "<tr><td>" + m[1] + '</td><td class=n><b>' + (D.now[k] == null ? "—" : f1(D.now[k], d)) + "</b></td><td class=n>" + (D.med[k] == null ? "—" : f1(D.med[k], d)) + "</td>" + D.r[k].slice(off).map(function (v) { return "<td class=n>" + (v == null ? "—" : f1(v, d)) + "</td>"; }).join("") + "</tr>"; }).join("");
      if (rows) h += "<h3>" + g[0] + "</h3>" + tbl("<th>Показатель</th><th class=n>Сейчас</th><th class=n>" + (D.by === "sector" ? "Медиана сектора" : "Медиана отрасли") + "</th>" + ys.map(function (y) { return "<th class=n>" + y + "</th>"; }).join(""), rows);
    });
    h += '<div class="note">«Сейчас» — за 12 месяцев на дату последней отчётности (темпы роста — за последний полный год). Расчёт Атласа по отчётности; описание, а не рекомендация.</div>';
    box.innerHTML = h;
    var go = function () {
      var i = box.querySelector("#fpr") || box.querySelector("#fcap"), v = parseFloat(i.value.replace(/\s/g, "").replace(",", ".")), a = caps();
      if (isFinite(v) && v > 0) a[t] = byPrice ? Math.round(v * D.shares * 10) / 10 : v; else delete a[t];
      try { localStorage.setItem("atlas.caps", JSON.stringify(a)); } catch (e) {}
      mult(t, D, box);
    };
    box.querySelector("#fgo").onclick = go; (box.querySelector("#fpr") || box.querySelector("#fcap")).onkeydown = function (e) { if (e.key === "Enter") go(); };
  }

  A.fin = function (t, tab) {
    var draw = function () { var box = document.getElementById("finbox"); if (!box || box.dataset.t !== t) return; var D = (window.FIN || {})[t];
      if (!D) { box.innerHTML = '<div class="box">Годовой отчётности SEC по этой компании в базе нет.</div>'; return; }
      (tab === "mult" ? mult : statements)(t, D, box); };
    setTimeout(function () {
      if ((window.FIN || {})[t]) return draw();
      var s = document.createElement("script"); s.src = "co/" + fname(t) + ".js"; s.onload = s.onerror = draw; document.head.appendChild(s);
    }, 0);
    return '<div id="finbox" data-t="' + esc(t) + '"><div class="box">Загружаю отчётность…</div></div>';
  };
});
