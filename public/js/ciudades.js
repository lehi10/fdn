// Ciudades: lista de las 19 ciudades con la lluvia de la semana y mapa del Perú.
(function () {
  "use strict";
  var F = window.FDN, $ = F.$, CIUDADES = F.CIUDADES, LLUVIA = F.LLUVIA, ns = F.ns;
  var wx = null, sea = {}, sel = F.ciudad(), filtro = F.store("region") || "Todas";
  if (F.REGIONES.indexOf(filtro) < 0) filtro = "Todas";

  F.REGIONES.forEach(function (r) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = r;
    b.onclick = function () { filtro = r; F.store("region", r); renderGrid(); };
    $("filters").appendChild(b);
  });

  // al tocar una ciudad, se guarda y vamos a su pronóstico en Inicio
  function abrir(i) { F.ciudad(i); location.href = F.hubDe(i) ? "/" + F.hubDe(i) : "/#pronostico"; }

  var mapReady = F.getJSON("/peru.json").then(drawMap).catch(function () {});
  F.clima().then(function (r) {
    wx = r.wx; sea = r.sea;
    renderGrid();
    mapReady.then(colorMap);
  }).catch(function () {
    $("grid").innerHTML = "<p class='loading'>No pudimos cargar el pronóstico. Vuelve a intentar en unos minutos.</p>";
  });

  function renderGrid() {
    [].forEach.call($("filters").children, function (b) { b.setAttribute("aria-pressed", b.textContent === filtro); });
    if (!wx) return;
    var maxRain = 20;
    wx.forEach(function (w) { if (w.peak > maxRain) maxRain = w.peak; });
    var html = "<ul class='clist'><li class='head' aria-hidden='true'><span>Ciudad</span><span>Ahora</span><span>Lluvia en 7 días</span><span>Nivel</span></li>";
    CIUDADES.forEach(function (c, i) {
      if (filtro !== "Todas" && c.r !== filtro) return;
      var w = wx[i], d = w.daily, L = LLUVIA[w.level], s = sea[c.n];
      var bars = d.precipitation_sum.map(function (v, k) {
        var h = v >= 0.5 ? Math.max(3, Math.round(22 * v / maxRain)) : 2;
        return "<i class='" + (v >= 0.5 ? "" : "z") + "' style='height:" + h + "px' title='" + F.dias[F.weekday(d.time[k])] + ": " + F.num(v || 0, 1) + " mm'></i>";
      }).join("");
      html += "<li><button type='button' data-i='" + i + "'" + (i === sel ? " aria-current='true'" : "") + ">" +
        "<span class='cn'><b>" + c.n + "</b><small>" + c.r + (s != null ? " · mar a " + F.num(s, 1) + " °C" : "") + "</small></span>" +
        "<span class='ct'>" + F.icono(w.current.weather_code, !w.current.is_day) + Math.round(w.current.temperature_2m) + "°</span>" +
        "<span class='cr'><span class='bars' aria-hidden='true'>" + bars + "</span>" + Math.round(w.total) + " mm</span>" +
        "<span class='cl'><i class='sw' style='background:" + L.c + "'></i>" + L.name + "</span></button></li>";
    });
    $("grid").innerHTML = html + "</ul>";
    [].forEach.call($("grid").querySelectorAll("button[data-i]"), function (b) {
      b.onclick = function () { abrir(+b.getAttribute("data-i")); };
    });
  }

  /* ===== Mapa ===== */
  var BOX = { w: -81.8, e: -68.3, n: 0.4, s: -18.7 }, K = 26;
  var MW = (BOX.e - BOX.w) * K, MH = (BOX.n - BOX.s) * K;
  function px(lon) { return (lon - BOX.w) * K; }
  function py(lat) { return (BOX.n - lat) * K; }
  var dots = [];

  function drawMap(geo) {
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + MW.toFixed(0) + " " + MH.toFixed(0));
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Mapa del Perú con la lluvia esperada por ciudad");
    function el(tag, attrs, parent) { var e = document.createElementNS(ns, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }
    function path(polys) {
      return polys.map(function (poly) {
        return poly.map(function (ring) {
          return ring.map(function (p, i) { return (i ? "L" : "M") + px(p[0]).toFixed(1) + " " + py(p[1]).toFixed(1); }).join("") + "Z";
        }).join("");
      }).join("");
    }
    el("rect", { width: MW, height: MH, fill: "var(--sea)" });
    ["ec", "co", "br", "bo", "cl"].forEach(function (k) {
      if (geo[k]) el("path", { d: path(geo[k]), fill: "var(--land-other)", stroke: "var(--border)", "stroke-width": .6 });
    });
    el("path", { d: path(geo.peru), fill: "var(--land)", stroke: "var(--text)", "stroke-width": 1.1, "stroke-opacity": .55 });
    var ox = px(-81.2), oy = py(-15.2);
    el("text", { x: ox, y: oy, fill: "var(--faint)", "font-size": 12, "font-style": "italic", "font-family": "Newsreader, Georgia, serif", transform: "rotate(-62 " + ox + " " + oy + ")" }).textContent = "Océano Pacífico";
    [["Ecuador", -78.6, -1.6], ["Colombia", -72.6, -1.0], ["Brasil", -69.6, -8.6]].forEach(function (t) {
      el("text", { x: px(t[1]), y: py(t[2]), fill: "var(--faint)", "font-size": 11.5, "font-style": "italic", "font-family": "Newsreader, Georgia, serif", "text-anchor": "middle" }).textContent = t[0];
    });
    CIUDADES.forEach(function (c, i) {
      var g = el("g", { style: "cursor:pointer" });
      var dot = el("circle", { cx: px(c.lon), cy: py(c.lat), r: 7, fill: "var(--lv0)", stroke: "var(--land)", "stroke-width": 2.5 }, g);
      var left = c.lon > -71;
      var lbl = el("text", { class: "lbl", x: px(c.lon) + (left ? -11 : 11), y: py(c.lat) + 4, "text-anchor": left ? "end" : "start" }, g);
      lbl.textContent = c.n;
      el("circle", { cx: px(c.lon), cy: py(c.lat), r: 16, fill: "transparent" }, g);
      g.addEventListener("click", function () { abrir(i); });
      g.addEventListener("pointerenter", function (e) { tipMap(i, e); });
      g.addEventListener("pointermove", function (e) { tipMap(i, e); });
      g.addEventListener("pointerleave", function () { $("maptip").style.display = "none"; });
      dots.push({ dot: dot, lbl: lbl });
    });
    $("map").prepend(svg);
  }
  function tipMap(i, e) {
    if (!wx) return;
    var w = wx[i], L = LLUVIA[w.level], t = $("maptip"), box = $("map").getBoundingClientRect();
    t.innerHTML = "<b>" + CIUDADES[i].n + "</b> · " + Math.round(w.current.temperature_2m) + "°<br>" +
      "<span style='display:inline-flex;align-items:center;gap:6px'><i class='sw' style='background:" + L.c + "'></i>Lluvia " + L.name.toLowerCase() + "</span><br>" +
      "<span class='muted'>" + Math.round(w.total) + " mm en 7 días</span>";
    t.style.display = "block";
    var x = e.clientX - box.left + 14, y = e.clientY - box.top + 14;
    if (x + t.offsetWidth > box.width) x = e.clientX - box.left - t.offsetWidth - 14;
    t.style.left = x + "px"; t.style.top = y + "px";
  }
  function colorMap() {
    if (!wx || !dots.length) return;
    dots.forEach(function (d, i) {
      d.dot.setAttribute("fill", LLUVIA[wx[i].level].c);
      d.dot.setAttribute("r", i === sel ? 10 : 7);
      d.dot.setAttribute("stroke", i === sel ? "var(--text)" : "var(--land)");
      d.lbl.style.display = (i === sel || wx[i].level >= 2) ? "" : "none";
    });
  }
})();
