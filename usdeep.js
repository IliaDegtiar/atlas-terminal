/* Атлас · США подробно: опросы федеральных резервных банков и заказы, инфляция по частям, ФРС, деньги и кредит.
   Только официальные ряды; оценки внутренних правил и проверки на истории не публикуются. */
(window.ATLAS_EXT = window.ATLAS_EXT || []).push(function (A) {
  "use strict";
  var V = A.V, esc = A.esc, f1 = A.f1, ml = A.ml, U = window.USD;
  if (!U) return;
  var head = function (on, title, lead) { return '<span class="kick">США</span><h1>' + title + '</h1><div class="lead">' + lead + '</div><div class="ptabs">' + [["surveys", "Опросы и заказы"], ["inflation", "Инфляция по частям"], ["fed", "ФРС, деньги, кредит"]].map(function (t) { return '<a href="#/usdeep/' + t[0] + '" class="' + (t[0] === on ? "on" : "") + '">' + t[1] + "</a>"; }).join("") + "</div>"; };
  var tbl = function (h, rows) { return '<div class="tw"><table><thead><tr>' + h + "</tr></thead><tbody>" + rows + "</tbody></table></div>"; };
  var chart = function (title, src, pts, d) { return pts && pts.length > 2 ? A.fig(title, src, A.line([{ n: title, c: "#4a6fa5", pts: pts }], { h: 190, w: 640, d: d == null ? 1 : d })) : ""; };
  var rows = function (list) { return tbl("<th>Показатель</th><th class=n>Сейчас</th><th class=n>Изменение за 3 мес.</th><th class=n>Дата</th>", list.map(function (r) { return "<tr><td><b>" + esc(r.n) + "</b>" + (r.note ? '<div class="sm">' + esc(r.note) + "</div>" : "") + "</td><td class=n><b>" + f1(r.v, 1) + "</b>" + (r.u ? " " + esc(r.u) : "") + "</td><td class=n>" + f1(r.ch3, 1, 1) + "</td><td class=n>" + ml(r.d) + "</td></tr>"; }).join("")); };
  function surveys() {
    return head("surveys", "Опросы и заказы", "Региональные опросы федеральных резервных банков выходят раньше ISM и дополняют его; заказы показывают, что компании собираются производить и покупать. Выше нуля — больше компаний видят рост, чем спад.") +
      rows(U.surveys) + '<div class="grid g2">' + U.surveys.map(function (r) { return chart(r.n, "ФРС, Census", r.pts); }).join("") + "</div>" + (U.stress.length ? "<h2>Финансовый стресс</h2>" + rows(U.stress) : "");
  }
  function inflation() {
    var I = U.infl;
    return head("inflation", "Инфляция по частям", "Что именно дорожает и чего ждут рынок и люди. Все значения — за 12 месяцев, в процентах.") +
      tbl("<th>Показатель</th><th class=n>Сейчас, % г/г</th><th class=n>За 3 мес. в годовом темпе, %</th><th class=n>Изменение за 12 мес., п.п.</th><th class=n>Дата</th>", I.act.map(function (r) { return "<tr><td>" + esc(r.n) + "</td><td class=n><b>" + f1(r.v, 1) + "</b></td><td class=n>" + f1(r.ann3, 1) + "</td><td class=n>" + f1(r.ch12, 1, 1) + "</td><td class=n>" + ml(r.d) + "</td></tr>"; }).join("")) +
      I.lines.map(function (l) { return chart(l.n, "BLS, BEA", l.pts); }).join("") + "<h2>Ожидания инфляции</h2>" +
      tbl("<th>Кто ждёт</th><th class=n>Сейчас, %</th><th class=n>Изменение за 3 мес.</th><th class=n>Дата</th>", I.exp.map(function (r) { return "<tr><td>" + esc(r.n) + "</td><td class=n><b>" + f1(r.v, 2) + "</b></td><td class=n>" + f1(r.ch3, 2, 1) + "</td><td class=n>" + ml(r.d) + "</td></tr>"; }).join(""));
  }
  function fed() {
    var F = U.fed, R = F.rate;
    return head("fed", "ФРС, деньги, кредит", "Сколько стоят деньги, сколько их в системе и охотно ли банки кредитуют.") +
      '<div class="bns"><div class="bn"><b>' + f1(R.lo, 2) + "–" + f1(R.up, 2) + '</b><span>ставка ФРС, %</span></div><div class="bn"><b>' + f1(R.y2, 2) + '</b><span>доходность двухлетних облигаций, %</span></div><div class="bn"><b>' + f1(F.m2.yoy, 1, 1) + "</b><span>денежная масса M2 за год, %</span></div></div>" +
      chart("Ставка ФРС", "ФРС", R.lines.ff, 2) + chart("Доходность двухлетних облигаций", "Министерство финансов США", R.lines.y2, 2) +
      F.balance.map(function (b) { return chart(b.n + ", трлн $", "ФРС", b.pts, 2); }).join("") + chart("Денежная масса M2 за год, %", "ФРС", F.m2.pts) +
      "<h2>Финансовые условия и банковское кредитование</h2>" + F.cond.map(function (c) { return '<p class="sm">' + esc(c.t || "") + "</p>" + chart(c.n, "федеральные резервные банки", c.pts, 2); }).join("") +
      '<p class="sm">Опрос старших кредитных специалистов ФРС: доля банков, ужесточивших условия, минус доля смягчивших.</p>' + F.sloos.map(function (s) { return chart(s.n, "ФРС", s.pts); }).join("");
  }
  V.usdeep = function (a) { return a === "inflation" ? inflation() : a === "fed" ? fed() : surveys(); };
  A.nav("США", [["#/usdeep/surveys", "Опросы и заказы"], ["#/usdeep/inflation", "Инфляция по частям"], ["#/usdeep/fed", "ФРС, деньги, кредит"]]);
});
