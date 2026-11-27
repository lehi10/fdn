// Inicio: estado de El Niño, pronóstico de tu ciudad, comunicados y noticias.
(function () {
  "use strict";
  var F = window.FDN, $ = F.$, esc = F.esc, CIUDADES = F.CIUDADES;

  // enlaces antiguos de la página única (/#mapa, /#antes…) llevan a su nueva página
  var ANTES = { ciudades: "/ciudades", preparate: "/prepararte", oficial: "/noticias", mapa: "/mapas", mar: "/mapas#satelite",
    historia: "/historia#mar", antes: "/historia", metodologia: "/acerca#metodologia" };
  if (ANTES[location.hash.slice(1)]) { location.replace(ANTES[location.hash.slice(1)]); return; }

  var ayer = new Date(Date.now() - 864e5);
  $("sstdate").textContent = ayer.getDate() + " de " + F.meses[ayer.getMonth()];
  var bg = new Image();
  bg.onload = function () { $("bgimg").classList.add("on"); };
  bg.src = "/api/imagen?id=sst";

  /* ===== Banner ===== */
  var NIVELES = [
    { min: -99, name: "normal" }, { min: 0.4, name: "débil" }, { min: 1.0, name: "moderado" },
    { min: 1.7, name: "fuerte" }, { min: 3.0, name: "extraordinario" }
  ];
  function nivel(v) { for (var i = NIVELES.length - 1; i >= 0; i--) if (v >= NIVELES[i].min) return i; return 0; }
  function nivel34(v) {
    if (v <= -0.5) return "La Niña";
    if (v < 0.5) return "neutral";
    if (v < 1.0) return "débil";
    if (v < 1.5) return "moderado";
    if (v < 2.0) return "fuerte";
    return "muy fuerte";
  }
  var TITULARES = [
    "El mar frente al Perú está en su temperatura normal",
    "El mar frente al Perú empieza a calentarse",
    "El Niño Costero llega a nivel moderado",
    "El Niño Costero se mantiene fuerte",
    "El mar frente al Perú, en nivel extraordinario"
  ];
  var mar = null, wx = null, sea = {}, sel = F.ciudad();

  F.getJSON("/api/nino", 180).then(function (D) {
    var last = D[D.length - 1], i = nivel(last.n12);
    mar = last;
    var hay = last.n12 >= 0.4 || last.n34 >= 0.5;
    $("yes").textContent = hay ? "Sí, hay Fenómeno del Niño." : "No hay Fenómeno del Niño.";
    $("kick").textContent = "Semana del " + F.fecha(last.d) + ".";
    $("titular").textContent = TITULARES[i];
    dek();
    $("f12").textContent = F.fmt(last.n12);
    $("f12n").textContent = NIVELES[i].name;
    $("f34").textContent = F.fmt(last.n34);
    $("f34n").textContent = nivel34(last.n34);
  }).catch(function () {
    $("titular").textContent = "El Niño en el Perú, al día";
    $("dek").textContent = "No pudimos leer los datos del mar ahora. Vuelve a intentar en unos minutos.";
  });

  function dek() {
    if (!mar) return;
    var t = mar.n12 >= 0.4
      ? "El agua frente a nuestra costa está <b>" + F.num(mar.n12, 1) + " grados más caliente</b> de lo normal para esta época."
      : "El agua frente a nuestra costa está en su temperatura de siempre.";
    if (wx) {
      var fuertes = CIUDADES.filter(function (c, i) { return wx[i].level >= 2; }).map(function (c) { return c.n; });
      t += fuertes.length
        ? " Esta semana se pronostica lluvia fuerte en " + F.lista(fuertes.slice(0, 4)) + (fuertes.length > 4 ? ", entre otras" : "") + "."
        : " No se pronostica lluvia fuerte en las principales ciudades esta semana.";
    }
    $("dek").innerHTML = t;
  }

  /* ===== Pronóstico de tu ciudad ===== */
  CIUDADES.forEach(function (c, i) {
    var o = document.createElement("option"); o.value = i; o.textContent = c.n; $("citySelect").appendChild(o);
  });
  $("citySelect").value = sel;
  $("citySelect").onchange = function () { select(+this.value); };

  F.clima().then(function (r) {
    wx = r.wx; sea = r.sea;
    $("fllu").textContent = wx.filter(function (w) { return w.level >= 2; }).length + " de " + wx.length;
    dek();
    select(sel);
  }).catch(function () {
    $("cityBody").innerHTML = "<p class='loading'>No pudimos cargar el pronóstico. Vuelve a intentar en unos minutos.</p>";
    zona();
  });

  function select(i) {
    sel = F.ciudad(i); $("citySelect").value = i; F.mia();
    zona();
    if (wx) renderCity();
  }

  F.textoCompartir = function () {
    if (!wx) return null;
    var c = CIUDADES[sel], w = wx[sel], r = F.resumen(w);
    return c.n + ": " + r.headline.charAt(0).toLowerCase() + r.headline.slice(1) + " (" + Math.round(w.total) + " mm en la semana). Pronóstico de 7 días y estado de El Niño:";
  };

  function renderCity() {
    $("cityBody").innerHTML = F.pronostico(sel, wx, sea);
    F.animarLluvia();
  }

  function zona() {
    var hub = F.hubDe(sel);
    $("zonacta").innerHTML = (hub ? "<a class='todo-cta hubcta' href='/" + hub + "'><div><b>Agua, luz y avisos de " + esc(CIUDADES[sel].n) + "</b>" +
      "<span id='hubhoy'>Cortes de agua y luz anunciados por las empresas, y noticias oficiales de tu ciudad.</span></div>" +
      "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M9 5l7 7-7 7'/></svg></a>" : "") +
      F.zonaCTA(sel, wx && wx[sel].level >= 2);
    if (hub) F.getJSON("/api/region?c=" + hub, 20).then(function (d) {
      // cuántos cortes hay hoy (o en curso) según las empresas que publican sus cortes
      var dia = { year: "numeric", month: "2-digit", day: "2-digit" }, hoy = F.lima(new Date().toISOString(), dia), t = Date.now(), n = { agua: 0, luz: 0 };
      var conLista = d.servicios.filter(function (s) { return s.lista; });
      conLista.forEach(function (s) {
        n[s.servicio] += s.cortes.filter(function (c) { return new Date(c.fin) > t && (new Date(c.inicio) <= t || F.lima(c.inicio, dia) === hoy); }).length;
      });
      var partes = [];
      if (n.agua) partes.push(n.agua + (n.agua === 1 ? " corte de agua" : " cortes de agua"));
      if (n.luz) partes.push(n.luz + (n.luz === 1 ? " corte de luz" : " cortes de luz"));
      var el = $("hubhoy");
      if (el && conLista.length) el.textContent = partes.length ? "Hoy: " + F.lista(partes) + " anunciados. Revisa horarios y zonas."
        : "Hoy no hay cortes anunciados por " + F.lista(conLista.map(function (s) { return s.empresa; })) + ".";
    }).catch(function () {});
  }

  $("locate").onclick = function () {
    var label = this.querySelector("span");
    if (!navigator.geolocation) { label.textContent = "No disponible"; return; }
    label.textContent = "Buscando…";
    navigator.geolocation.getCurrentPosition(function (p) {
      label.textContent = "Mi ubicación";
      select(F.cercana(p.coords.latitude, p.coords.longitude));
    }, function () { label.textContent = "No pudimos ubicarte"; }, { timeout: 8000 });
  };

  /* ===== ENFEN ===== */
  var DOC = '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M1.5 1.5h14l7 7v20h-21z" fill="var(--paper)" stroke="var(--border)"/><path d="M15.5 1.5v7h7" fill="none" stroke="var(--border)"/><rect x="4" y="17" width="16" height="7" rx="1" fill="#b3261e"/><text x="12" y="22.6" text-anchor="middle" font-size="5.6" font-weight="700" fill="#fff" font-family="IBM Plex Sans,sans-serif">PDF</text></svg>';
  F.getJSON("/api/enfen", 60).then(function (data) {
    if (data.estado) {
      // el estado ya está en la barra de arriba; aquí va el comunicado más reciente
      var ult = data.comunicados[0], num = ult && ult.title.match(/N[°º]\s*([\d-]+)/);
      $("fenf").innerHTML = ult ? "<a href='" + esc(ult.link) + "' target='_blank' rel='noopener'><span class='mono'>N.° " + esc(num ? num[1] : "") + "</span>Leer el PDF</a>"
        : "<a href='" + esc(data.estado.link) + "' target='_blank' rel='noopener'>" + esc(data.estado.texto) + "</a>";
    } else {
      $("fenf").textContent = "Sin datos";
    }
    $("comunicados").innerHTML = data.comunicados.slice(0, 3).map(function (c) {
      return "<li><div class='doc'>" + DOC + "<div><a href='" + esc(c.link) + "' target='_blank' rel='noopener'>" + esc(c.title.replace(/Enfen/i, "ENFEN")) + "</a><small>Documento oficial en PDF</small></div></div></li>";
    }).join("") || "<li class='loading'>Sin comunicados recientes.</li>";
  }).catch(function () {
    $("fenf").textContent = "No disponible";
    $("comunicados").innerHTML = "<li><a href='https://enfen.imarpe.gob.pe/comunicados/' target='_blank' rel='noopener'>Ver los comunicados en la web del ENFEN</a></li>";
  });

  /* ===== Noticias ===== */
  function foto(n) {
    // si la imagen del medio no carga, se oculta sin romper el diseño
    return n.image
      ? "<img src='" + esc(n.image) + "' alt='' loading='lazy' referrerpolicy='no-referrer' onerror=\"this.outerHTML='<div class=noimg></div>'\">"
      : "<div class='noimg'></div>";
  }
  F.getJSON("/api/noticias", 30).then(function (items) {
    if (!items.length) { $("noticias").innerHTML = "<li class='loading'>Sin noticias esta semana.</li>"; return; }
    $("noticias").innerHTML = items.slice(0, 4).map(function (n) {
      return "<li><a href='" + esc(n.link) + "' target='_blank' rel='noopener'>" + foto(n) +
        "<div><span class='t'>" + esc(n.title) + "</span><div class='news-meta'><b>" + esc(n.source) + "</b> · " + F.hace(n.date) + "</div></div></a></li>";
    }).join("");
  }).catch(function () {
    $("noticias").innerHTML = "<li class='loading'>No pudimos cargar las noticias.</li>";
  });
})();
