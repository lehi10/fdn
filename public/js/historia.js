// Historia: los Niños anteriores por ciudad (impactos.json) y el mar comparado con 1982-83 y 1997-98.
(function () {
  "use strict";
  var F = window.FDN, $ = F.$, esc = F.esc, ns = F.ns, fmt = F.fmt;

  /* ===== Niños anteriores, por ciudad y por año (datos en /impactos.json) ===== */
  (function () {
    var D = null, lugar = null, anio = F.store("antes-anio") || "todos";
    // miles con espacio fino desde 10 000, como recomienda la RAE
    function nf(v) { return typeof v === "number" ? (v >= 10000 ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : String(v)) : esc(v); }
    function fuentes(ids) {
      return "<div class='srcs'>Fuente" + (ids.length > 1 ? "s" : "") + ": " + ids.map(function (k) {
        var f = D.fuentes[k]; return "<a href='" + f[2] + "' target='_blank' rel='noopener' title='" + esc(f[1]) + "'>" + esc(f[0]) + "</a>";
      }).join(", ") + "</div>";
    }
    function nums(c) {
      return c && c.length ? "<div class='nums'>" + c.map(function (x) { return "<div><b>" + nf(x[1]) + "</b><span>" + x[0] + "</span></div>"; }).join("") + "</div>" : "";
    }
    // miniatura con su crédito; solo si hay una foto libre de ese lugar y año
    function foto(e) {
      var f = e && e.img;
      if (!f) return "";
      return "<figure class='tlimg'><a href='" + f.url + "' target='_blank' rel='noopener' aria-label='Ver la foto original y su licencia'>" +
        "<img src='" + f.src + "' alt='" + esc(f.alt) + "' loading='lazy'></a>" +
        "<figcaption><span class='cap'>" + esc(f.cap) + ". </span>Foto: " + esc(f.autor) + ", <a href='" + f.url + "' target='_blank' rel='noopener'>" + esc(f.lic) + "</a>.</figcaption></figure>";
    }
    function cuerpo(e, vacio) {
      if (!e) return "<p class='vacio'>" + vacio + "</p>";
      return "<div class='tlb" + (e.img ? " conimg" : "") + "'>" + (e.img ? "" : "<div>") + (e.img ? foto(e) + "<div>" : "") +
        "<p>" + esc(e.t) + "</p>" + nums(e.c) + (e.n ? "<p class='nn'>" + e.n + ".</p>" : "") + fuentes(e.f) + "</div></div>";
    }
    function L(id) { for (var i = 0; i < D.lugares.length; i++) if (D.lugares[i].id === id) return D.lugares[i]; return D.lugares[0]; }
    function dam(e) { var v = 0; (e.c || []).forEach(function (x) { if (x[0] === "Damnificados" && typeof x[1] === "number") v = x[1]; }); return v; }

    function pintar() {
      F.store("antes-lugar", lugar); F.store("antes-anio", anio);
      $("antesLugar").value = lugar;
      [].forEach.call($("antesAnio").children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-a") === anio); });
      var l = L(lugar), html = "";
      if (anio === "todos") {
        // la línea de tiempo de una ciudad
        html = "<ul class='tl1'>" + D.eventos.map(function (ev) {
          var e = l.e[ev.id];
          return "<li><div class='yr'>" + ev.nombre + "<small>" + ev.fechas + "</small><span class='lvl2'>" + ev.nivel + "</span></div><div>" +
            cuerpo(e, "No encontramos registros de daños importantes en " + esc(l.nombre) + " en las fuentes oficiales revisadas.") + "</div></li>";
        }).join("") + "</ul>";
      } else {
        // un año: balance nacional, la ciudad elegida y el resto de zonas, de más a menos damnificados
        var ev = D.eventos.filter(function (x) { return x.id === anio; })[0], e = l.e[anio];
        html = "<div class='nacional'><h3>El Niño de " + ev.nombre + " en todo el Perú</h3><div class='fx'>" + ev.fechas + " · " + ev.nivel + "</div>" +
          "<p>" + esc(ev.texto) + "</p>" + nums(ev.cifras) + (ev.nota ? "<p class='nn'>" + ev.nota + "</p>" : "") + fuentes(ev.f) + "</div>";
        html += "<ul class='tl1'><li><div class='yr'>" + esc(l.nombre) + "<small>" + l.ciudades.join(", ") + "</small></div><div>" +
          cuerpo(e, "No encontramos registros de daños importantes en " + esc(l.nombre) + " en " + ev.nombre + " en las fuentes oficiales revisadas.") + "</div></li></ul>";
        var otros = D.lugares.filter(function (x) { return x.id !== lugar && x.e[anio]; })
          .sort(function (a, b) { return dam(b.e[anio]) - dam(a.e[anio]); });
        if (otros.length) {
          html += "<h3 class='otrosh'>Otras zonas en " + ev.nombre + "</h3><ul class='otros'>" + otros.map(function (x) {
            var e2 = x.e[anio], d = dam(e2);
            return "<li><button type='button' data-l='" + x.id + "'><span class='on1'>" + (e2.img ? "<img src='" + e2.img.src + "' alt='' loading='lazy'>" : "") + esc(x.nombre) + "<small>" + x.ciudades.slice(0, 2).join(", ") + "</small></span>" +
              "<span class='tx'>" + esc(e2.t) + "</span><span class='dm'>" + (d ? nf(d) + "<small>damnificados</small>" : "") + "</span></button></li>";
          }).join("") + "</ul>";
        }
      }
      $("antes1").innerHTML = html;
      [].forEach.call($("antes1").querySelectorAll("[data-l]"), function (b) {
        b.onclick = function () { lugar = b.getAttribute("data-l"); pintar(); document.querySelector(".tabs").scrollIntoView({ behavior: "smooth", block: "start" }); };
      });
    }

    F.getJSON("/impactos.json").then(function (d) {
      D = d;
      var guardado = F.store("antes-lugar");
      lugar = guardado && d.lugares.some(function (x) { return x.id === guardado; }) ? guardado : (d.ciudad[F.CIUDADES[F.ciudad()].n] || "piura");
      // /historia?ciudad=Piura (desde la página de una ciudad) abre en esa ciudad
      var pedida = new URLSearchParams(location.search).get("ciudad");
      if (pedida && d.ciudad[pedida]) lugar = d.ciudad[pedida];
      $("antesLugar").innerHTML = d.lugares.map(function (x) { return "<option value='" + x.id + "'>" + esc(x.nombre) + " (" + esc(x.ciudades.join(", ")) + ")</option>"; }).join("");
      $("antesLugar").onchange = function () { lugar = this.value; pintar(); };
      $("antesAnio").innerHTML = [["todos", "Todos"]].concat(d.eventos.map(function (e) { return [e.id, e.nombre]; })).map(function (a) {
        return "<button type='button' data-a='" + a[0] + "'>" + a[1] + "</button>";
      }).join("");
      [].forEach.call($("antesAnio").children, function (b) { b.onclick = function () { anio = b.getAttribute("data-a"); pintar(); }; });
      if (anio !== "todos" && !d.eventos.some(function (e) { return e.id === anio; })) anio = "todos";
      pintar();
    }).catch(function () {
      $("antes1").innerHTML = "<p class='loading'>No pudimos cargar el historial.</p>";
    });

    F.textoCompartir = function () {
      return D && lugar ? "Lo que dejaron los Niños de 1983, 1998, 2017 y 2023 en " + L(lugar).nombre + ", según INDECI y SENAMHI:" : null;
    };
  })();

  /* ===== Gráficos del mar ===== */
  // Se dibujan al ancho real de la pantalla, para que el texto se lea igual en el celular.
  function drawLine(svg, d, color, width, animate) {
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", color);
    p.setAttribute("stroke-width", width); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("stroke-linecap", "round");
    svg.appendChild(p);
    if (animate) {
      var len = p.getTotalLength();
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      p.getBoundingClientRect();
      p.style.transition = "stroke-dashoffset 1.6s ease-out"; p.style.strokeDashoffset = 0;
      // si la animación no corre (pestaña oculta, etc.), la línea igual queda completa
      setTimeout(function () { p.style.transition = "none"; p.style.strokeDasharray = "none"; }, 1800);
    }
    return p;
  }

  function hover(svg, W, H, L, R, T, B, n, x, info, tip) {
    function el(tag, attrs) { var e = document.createElementNS(ns, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; }
    var cross = el("line", { y1: T, y2: H - B, stroke: "var(--faint)", "stroke-width": 1, visibility: "hidden" });
    var marks = [];
    var hit = el("rect", { x: L, y: 0, width: W - L - R, height: H, fill: "transparent" });
    function show(evt) {
      var box = svg.getBoundingClientRect();
      var pxl = (evt.clientX - box.left) * W / box.width;
      var i = Math.max(0, Math.min(n - 1, Math.round((pxl - L) * (n - 1) / (W - L - R))));
      var inf = info(i);
      if (!inf) return;
      cross.setAttribute("visibility", "visible"); cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
      marks.forEach(function (m) { m.remove(); }); marks = [];
      inf.pts.forEach(function (p) {
        var c = document.createElementNS(ns, "circle");
        c.setAttribute("cx", x(i)); c.setAttribute("cy", p[0]); c.setAttribute("r", 5); c.setAttribute("fill", p[1]);
        c.setAttribute("stroke", "var(--bg)"); c.setAttribute("stroke-width", 2); c.style.pointerEvents = "none";
        svg.insertBefore(c, hit); marks.push(c);
      });
      tip.innerHTML = inf.html; tip.style.display = "block";
      var sx = x(i) * box.width / W, left = sx + 14;
      if (left + tip.offsetWidth > box.width) left = sx - tip.offsetWidth - 14;
      tip.style.left = Math.max(0, left) + "px"; tip.style.top = "8px";
    }
    function hide() { cross.setAttribute("visibility", "hidden"); marks.forEach(function (m) { m.remove(); }); marks = []; tip.style.display = "none"; }
    hit.addEventListener("pointermove", show);
    hit.addEventListener("pointerdown", show);
    hit.addEventListener("pointerleave", hide);
  }

  // Semanal, dos años
  function chart(D) {
    var box = $("chart"), W = Math.max(300, box.clientWidth || 1000), chico = W < 600;
    var H = chico ? 230 : 280, L = 36, R = chico ? 48 : 60, T = 12, B = 28;
    var vals = D.reduce(function (a, r) { return a.concat([r.n12, r.n34]); }, []);
    var lo = Math.min(-1, Math.floor(Math.min.apply(null, vals))), hi = Math.max(2, Math.ceil(Math.max.apply(null, vals)));
    function x(i) { return L + i * (W - L - R) / (D.length - 1); }
    function y(v) { return T + (hi - v) * (H - T - B) / (hi - lo); }
    var svg = document.createElementNS(ns, "svg");
    function el(tag, attrs) { var e = document.createElementNS(ns, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; }
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Temperatura del mar sobre lo normal, semana a semana, en los últimos dos años");
    box.prepend(svg);
    el("rect", { x: L, y: y(0.5), width: W - L - R, height: y(-0.5) - y(0.5), fill: "var(--soft)" });
    for (var g = lo; g <= hi; g++) {
      el("line", { x1: L, x2: W - R, y1: y(g), y2: y(g), stroke: g === 0 ? "var(--faint)" : "var(--line)", "stroke-width": 1 });
      el("text", { x: L - 8, y: y(g) + 4, "text-anchor": "end" }).textContent = (g > 0 ? "+" : g < 0 ? "−" : "") + Math.abs(g) + "°";
    }
    D.forEach(function (r, i) {
      var f = F.parse(r.d);
      if ((f.m === 0 || (!chico && f.m === 6)) && f.d <= 7) el("text", { x: x(i), y: H - 8, "text-anchor": "middle" }).textContent = F.mes[f.m] + " " + f.y;
    });
    function pts(key) { return D.map(function (r, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(r[key]).toFixed(1); }).join(""); }
    drawLine(svg, pts("n34"), "var(--s1)", 2.25, true);
    drawLine(svg, pts("n12"), "var(--s2)", 2.25, true);
    var lr = D[D.length - 1], xe = x(D.length - 1);
    el("circle", { cx: xe, cy: y(lr.n12), r: 4.5, fill: "var(--s2)", stroke: "var(--bg)", "stroke-width": 2 });
    el("circle", { cx: xe, cy: y(lr.n34), r: 4.5, fill: "var(--s1)", stroke: "var(--bg)", "stroke-width": 2 });
    el("text", { x: xe + 8, y: y(lr.n12) + 4, style: "font-family:var(--mono);font-weight:600;fill:var(--text)" }).textContent = fmt(lr.n12).replace(" °C", "°");
    el("text", { x: xe + 8, y: y(lr.n34) + 4, style: "font-family:var(--mono);font-weight:600;fill:var(--text)" }).textContent = fmt(lr.n34).replace(" °C", "°");
    hover(svg, W, H, L, R, T, B, D.length, x, function (i) {
      var r = D[i];
      return { pts: [[y(r.n12), "var(--s2)"], [y(r.n34), "var(--s1)"]],
        html: "<div>Semana del " + F.corta(r.d) + "</div><div><i class='sw' style='background:var(--s2)'></i> Frente al Perú <b class='mono'>" + fmt(r.n12) + "</b></div><div><i class='sw' style='background:var(--s1)'></i> Pacífico central <b class='mono'>" + fmt(r.n34) + "</b></div>" };
    }, $("tip"));
    var rows = "<tr><th>Semana</th><th>Frente al Perú</th><th>Pacífico central</th></tr>";
    D.slice().reverse().forEach(function (r) { rows += "<tr><td>" + F.corta(r.d) + "</td><td>" + fmt(r.n12) + "</td><td>" + fmt(r.n34) + "</td></tr>"; });
    $("table").innerHTML = rows;
    $("marAside").textContent = "Última semana: " + F.fecha(lr.d) + ".";
  }

  // Histórico: grandes Niños vs. el actual
  function historico(H) {
    var box = $("hchart"), W = Math.max(300, box.clientWidth || 1000), chico = W < 600;
    var series = H.eventos.concat([H.actual]);
    var HH = chico ? 300 : 380, L = 34, R = chico ? 124 : 150, T = 14, B = 30, N = 18;
    var all = []; series.forEach(function (s) { s.valores.forEach(function (v) { if (v != null) all.push(v); }); });
    var lo = Math.min(-1, Math.floor(Math.min.apply(null, all))), hi = Math.ceil(Math.max.apply(null, all));
    function x(i) { return L + i * (W - L - R) / (N - 1); }
    function y(v) { return T + (hi - v) * (HH - T - B) / (hi - lo); }
    var svg = document.createElementNS(ns, "svg");
    function el(tag, attrs) { var e = document.createElementNS(ns, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; }
    svg.setAttribute("viewBox", "0 0 " + W + " " + HH);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Comparación mes a mes de la temperatura del mar frente al Perú en los Niños de 1982, 1997, 2017, 2023 y el actual");
    box.prepend(svg);
    for (var g = lo; g <= hi; g++) {
      el("line", { x1: L, x2: W - R, y1: y(g), y2: y(g), stroke: g === 0 ? "var(--faint)" : "var(--line)", "stroke-width": 1 });
      el("text", { x: L - 8, y: y(g) + 4, "text-anchor": "end" }).textContent = (g > 0 ? "+" : g < 0 ? "−" : "") + Math.abs(g) + "°";
    }
    var mlbl = ["ene", "abr", "jul", "oct", "ene", "abr"];
    [0, 3, 6, 9, 12, 15].forEach(function (i, k) {
      el("text", { x: x(i), y: HH - 10, "text-anchor": "middle" }).textContent = mlbl[k] + (i >= 12 && !chico ? " (año sig.)" : "");
    });
    function pathOf(vals) {
      var d = "", pen = false;
      vals.forEach(function (v, i) { if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); pen = true; });
      return d;
    }
    function lastIdx(vals) { for (var i = vals.length - 1; i >= 0; i--) if (vals[i] != null) return i; return -1; }
    var labels = [];
    H.eventos.forEach(function (s) {
      drawLine(svg, pathOf(s.valores), "var(--hist)", 1.5, false);
      var li = lastIdx(s.valores); labels.push({ y: y(s.valores[li]), x: x(li), t: s.nombre, c: "var(--muted)", w: 400 });
    });
    drawLine(svg, pathOf(H.actual.valores), "var(--accent)", 3, true);
    var ai = lastIdx(H.actual.valores), av = H.actual.valores[ai];
    el("circle", { cx: x(ai), cy: y(av), r: 5.5, fill: "var(--accent)", stroke: "var(--bg)", "stroke-width": 2 });
    labels.push({ y: y(av), x: x(ai), t: "Este año " + fmt(av).replace(" °C", "°"), c: "var(--accent)", w: 700 });
    // etiquetas directas, separadas para que no se encimen
    labels.sort(function (a, b) { return a.y - b.y; });
    for (var k = 1; k < labels.length; k++) if (labels[k].y - labels[k - 1].y < 15) labels[k].y = labels[k - 1].y + 15;
    labels.forEach(function (l) {
      el("text", { x: l.x + 9, y: l.y + 4, style: "fill:" + l.c + ";font-weight:" + l.w + ";font-size:12.5px" }).textContent = l.t;
    });
    hover(svg, W, HH, L, R, T, B, N, x, function (i) {
      var pts = [], html = "<div><b>" + F.meses[i % 12].replace(/^./, function (c) { return c.toUpperCase(); }) + (i >= 12 ? " del año siguiente" : "") + "</b></div>";
      series.forEach(function (s) {
        var v = s.valores[i]; if (v == null) return;
        var isNow = s.id === "actual";
        pts.push([y(v), isNow ? "var(--accent)" : "var(--hist)"]);
        html += "<div" + (isNow ? " style='color:var(--accent);font-weight:600'" : "") + ">" + s.nombre + " <b class='mono'>" + fmt(v) + "</b></div>";
      });
      return { pts: pts, html: html };
    }, $("htip"));

    var picos = H.eventos.map(function (s) { var v = s.valores.filter(function (x) { return x != null; }); return { n: s.nombre, v: Math.max.apply(null, v) }; });
    picos.sort(function (a, b) { return b.v - a.v; });
    var rec = picos[0];
    var actualEstimado = H.estimados.indexOf(H.ultimo) >= 0;
    $("pull").innerHTML = av > rec.v
      ? "El mar frente al Perú ya está <span class='mono'>" + fmt(av) + "</span> sobre lo normal" + (actualEstimado ? " según los datos semanales" : "") + ". Supera el pico de " + rec.n + " (<span class='mono'>" + fmt(rec.v) + "</span>), el mayor registro mensual desde 1950."
      : "El mar frente al Perú está <span class='mono'>" + fmt(av) + "</span> sobre lo normal. El mayor registro mensual desde 1950 es el de " + rec.n + ": <span class='mono'>" + fmt(rec.v) + "</span>.";
    $("peaks").innerHTML = "<tr class='now'><td>Este año (hasta " + F.meses[+H.ultimo.slice(5) - 1] + ")</td><td>" + fmt(av) + "</td></tr>" +
      picos.map(function (p) { return "<tr><td>Pico de " + p.n + "</td><td>" + fmt(p.v) + "</td></tr>"; }).join("");
    var recientes = H.estimados.filter(function (k) { return +k.slice(0, 4) >= H.actual.inicio; });
    if (recientes.length) {
      $("hsource").innerHTML += " Desde " + F.meses[+recientes[0].slice(5) - 1] + " de " + recientes[0].slice(0, 4) + " usamos el promedio de los datos semanales (OISST), porque NOAA aún no publica el dato mensual oficial. Puede variar un poco cuando salga.";
    }
    var rows = "<tr><th>Mes</th>" + series.map(function (s) { return "<th>" + s.nombre.replace(" (actual)", "") + "</th>"; }).join("") + "</tr>";
    for (var i = 0; i < N; i++) {
      rows += "<tr><td>" + F.mes[i % 12] + (i >= 12 ? " (sig.)" : "") + "</td>" + series.map(function (s) { var v = s.valores[i]; return "<td>" + (v == null ? "—" : fmt(v).replace(" °C", "")) + "</td>"; }).join("") + "</tr>";
    }
    $("htable").innerHTML = rows;
  }

  var dibujado = false;
  function graficos() {
    if (dibujado) return;
    dibujado = true;
    F.getJSON("/api/historia", 360).then(historico).catch(function () {
      $("pull").textContent = "No pudimos cargar la comparación histórica ahora.";
    });
    F.getJSON("/api/nino", 180).then(chart).catch(function () {});
  }

  F.pestanas(function (id) { if (id === "mar") graficos(); });
})();
