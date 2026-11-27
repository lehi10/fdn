// Página de una ciudad (/lima, /arequipa, /piura): cortes de agua y luz, lluvia, noticias y cómo prepararse.
// Los datos vienen de /api/region?c=<ciudad>; la parte fija (enlaces y teléfonos) ya está en el HTML.
(function () {
  "use strict";
  var F = window.FDN, $ = F.$, esc = F.esc;
  var id = document.body.getAttribute("data-hub"), sel = F.ciudad(), nombre = F.CIUDADES[sel].n;
  var D = null, wx = null;

  var INST = {
    sedapal: "SEDAPAL", sedapar: "SEDAPAR", epssgrau: "EPS Grau", enosa: "Enosa", seal: "SEAL",
    munilima: "Municipalidad de Lima", regionarequipa: "Gobierno Regional de Arequipa", muniarequipa: "Municipalidad de Arequipa",
    regionpiura: "Gobierno Regional de Piura", munipiura: "Municipalidad de Piura",
    indeci: "INDECI", senamhi: "SENAMHI", osinergmin: "Osinergmin", sunass: "Sunass", minsa: "Minsa"
  };
  var VISIBLES = 8; // cortes que se ven antes de "Ver todos"

  /* ===== Fechas y horas en hora de Lima ===== */
  var DIA = { year: "numeric", month: "2-digit", day: "2-digit" };
  function diaDe(iso) { return F.lima(iso, DIA); }
  function hhmm(iso) { return F.lima(iso, { hour: "2-digit", minute: "2-digit", hour12: false }); }
  function nombreDia(iso) {
    var d = diaDe(iso), hoy = diaDe(new Date().toISOString()), man = diaDe(new Date(Date.now() + 864e5).toISOString());
    var largo = F.lima(iso, { weekday: "long", day: "numeric", month: "long" });
    return d === hoy ? "Hoy, " + largo : d === man ? "Mañana, " + largo : largo.charAt(0).toUpperCase() + largo.slice(1);
  }
  function estado(c) {
    var t = Date.now();
    if (new Date(c.inicio) <= t && t < new Date(c.fin)) return "ahora";
    return new Date(c.fin) <= t ? "fin" : "luego";
  }

  /* ===== Un corte ===== */
  function corte(c, pasado) {
    var e = estado(c);
    var chip = e === "ahora" ? "<span class='estado ahora'>Ahora</span>" : !c.programado ? "<span class='estado imprev'>Imprevisto</span>" : "";
    var cuando = pasado
      ? "Del " + F.lima(c.inicio, { day: "numeric", month: "short" }) + ", " + hhmm(c.inicio) + " a " + hhmm(c.fin)
      : hhmm(c.inicio) + " a " + hhmm(c.fin);
    var extra = [c.motivo, c.circuito ? "Circuito " + c.circuito : ""].filter(Boolean).join(". ");
    return "<li class='corte " + e + "'>" +
      "<div class='ch'><span class='hr'>" + cuando + "</span>" + chip + "</div>" +
      "<b class='lg'>" + esc(c.lugar || c.titulo) + "</b>" +
      (extra ? "<p class='mt'>" + esc(extra) + "</p>" : "") +
      (c.zonas ? "<p class='zn'>" + esc(c.zonas) + "</p>" : "") +
      "<a class='fte ext' href='" + esc(c.link) + "' target='_blank' rel='noopener'>" + (c.codigo ? esc(c.codigo) : "Ver el aviso oficial") + "</a></li>";
  }

  /* ===== Bloque de una empresa ===== */
  function servicio(k, s) {
    var el = $("srv" + k);
    if (!el) return;
    var key = "distrito-" + id + "-" + k, lugar = F.store(key) || "";
    var lugares = s.cortes.map(function (c) { return c.lugar; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
    if (lugares.indexOf(lugar) < 0) lugar = "";
    var lista = s.cortes.filter(function (c) { return !lugar || c.lugar === lugar; });
    var h = "";

    if (s.fallo && !s.cortes.length) {
      h += "<p class='srvvacio'>No pudimos leer la información de " + esc(s.empresa) + " ahora. Usa los enlaces de abajo para revisarla en su página.</p>";
    } else if (s.lista) {
      if (lugares.length > 2) {
        h += "<label class='srvfil'><span>Tu distrito</span><select data-k='" + k + "'><option value=''>Todos (" + s.cortes.length + ")</option>" +
          lugares.map(function (x) {
            var n = s.cortes.filter(function (c) { return c.lugar === x; }).length;
            return "<option" + (x === lugar ? " selected" : "") + " value='" + esc(x) + "'>" + esc(x) + " (" + n + ")</option>";
          }).join("") + "</select></label>";
      }
      if (!lista.length) {
        h += "<p class='srvvacio ok'>" + (lugar ? "No hay cortes anunciados en " + esc(lugar) + "." : esc(s.empresa) + " no tiene cortes anunciados para hoy ni los próximos días.") + "</p>";
      } else {
        var dia = null, n = 0;
        h += "<ol class='cortes'>";
        lista.forEach(function (c) {
          var d = diaDe(c.inicio);
          if (d !== dia) { dia = d; h += "<li class='dia" + (n >= VISIBLES ? " mas" : "") + "'>" + nombreDia(c.inicio) + "</li>"; }
          h += corte(c).replace("<li class='corte", "<li class='" + (n >= VISIBLES ? "mas " : "") + "corte");
          n++;
        });
        h += "</ol>";
        if (lista.length > VISIBLES) h += "<button class='btn vermas' type='button'>Ver los " + lista.length + " cortes</button>";
      }
      if (s.recientes.length) {
        h += "<details class='acc'><summary>Cortes que ya terminaron (" + s.recientes.length + ")</summary><div class='accb'><ol class='cortes'>" +
          s.recientes.map(function (c) { return corte(c, true); }).join("") + "</ol></div></details>";
      }
    }
    if (s.avisos.length) {
      h += "<h3 class='srvh'>Avisos de " + esc(s.empresa) + "</h3><ul class='list'>" + s.avisos.map(function (a) {
        return "<li><a href='" + esc(a.link) + "' target='_blank' rel='noopener'>" + esc(a.titulo) + "</a><small>" + F.corta(a.fecha) + "</small></li>";
      }).join("") + "</ul>";
    } else if (!s.lista && !s.fallo) {
      h += "<p class='srvvacio'>" + esc(s.empresa) + " no ha publicado avisos sobre el servicio en los últimos días.</p>";
    }
    // la misma línea de fuente en cada bloque: de dónde sale y cuándo lo revisamos
    h += "<p class='source'>Fuente: " + esc(s.empresa) + (s.lista ? ", cortes publicados por la empresa" : ", avisos publicados en gob.pe") +
      ". Revisado " + F.etiqueta(D.actualizado).replace(/^Hoy/, "hoy").replace(/^Ayer/, "ayer") + ".</p>";
    el.innerHTML = h;

    var sl = el.querySelector("select");
    if (sl) sl.onchange = function () { F.store(key, sl.value); servicio(k, s); };
    var vm = el.querySelector(".vermas");
    if (vm) vm.onclick = function () { el.querySelector(".cortes").classList.add("todos"); vm.remove(); };
  }

  // cortes de hoy o en curso, por tipo de servicio
  function deHoy(tipo) {
    var hoy = diaDe(new Date().toISOString());
    return D.servicios.filter(function (s) { return s.servicio === tipo; }).reduce(function (n, s) {
      return n + s.cortes.filter(function (c) { return estado(c) === "ahora" || (diaDe(c.inicio) === hoy && estado(c) !== "fin"); }).length;
    }, 0);
  }
  function proximos(tipo) {
    return D.servicios.filter(function (s) { return s.servicio === tipo; }).reduce(function (n, s) { return n + s.cortes.filter(function (c) { return estado(c) !== "fin"; }).length; }, 0);
  }
  function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }

  function resumen() {
    if (!D) return;
    var a = deHoy("agua"), l = deHoy("luz"), partes = [];
    if (a) partes.push(plural(a, "corte de agua", "cortes de agua"));
    if (l) partes.push(plural(l, "corte de luz", "cortes de luz"));
    var conLista = D.servicios.filter(function (s) { return s.lista; }).map(function (s) { return s.empresa; });
    var t = partes.length ? "<b>Hoy: " + F.lista(partes) + "</b> anunciado" + (a + l > 1 ? "s" : "") + " por " + F.lista(conLista) + "."
      : conLista.length ? "<b>Hoy no hay cortes anunciados</b> por " + F.lista(conLista) + "."
      : "<b>Las empresas de agua y luz de " + esc(nombre) + " no publican una lista de cortes:</b> te mostramos sus avisos.";
    if (wx) t += " " + F.resumen(wx[sel]).headline + ".";
    $("hoy").innerHTML = t;
    ["agua", "luz"].forEach(function (x) { var n = proximos(x); $("n-" + x).textContent = n ? n : ""; });
  }

  F.textoCompartir = function () {
    if (!D) return null;
    var a = proximos("agua"), l = proximos("luz");
    return nombre + ": " + (a || l ? F.lista([a ? plural(a, "corte de agua", "cortes de agua") : "", l ? plural(l, "corte de luz", "cortes de luz") : ""].filter(Boolean)) + " anunciados por las empresas"
      : "sin cortes de agua ni luz anunciados") + ". Horarios, zonas y pronóstico de lluvia:";
  };

  /* ===== Noticias ===== */
  function noticias() {
    $("oficiales").innerHTML = D.oficiales.length ? D.oficiales.map(function (n) {
      return "<li><a href='" + esc(n.link) + "' target='_blank' rel='noopener'>" + esc(n.titulo) + "</a><small>" + esc(INST[n.fuente] || n.fuente) + " · " + F.corta(n.fecha) + "</small></li>";
    }).join("") : "<li class='loading'>Sin notas oficiales sobre " + esc(nombre) + " en el último mes.</li>";
    $("medios").innerHTML = D.noticias.length ? D.noticias.map(function (n) {
      return "<li><a href='" + esc(n.link) + "' target='_blank' rel='noopener'>" + esc(n.titulo) + "</a><small>" + esc(n.fuente || "") + " · " + F.hace(n.fecha) + "</small></li>";
    }).join("") : "<li class='loading'>Sin noticias de " + esc(nombre) + " esta semana.</li>";
  }

  /* ===== Últimos 30 días (historial guardado en el servidor) ===== */
  function historial(tipo) {
    var H = D.historial && D.historial[tipo], panel = document.querySelector("[data-panel='" + tipo + "']");
    var viejo = $("hist-" + tipo);
    if (viejo) viejo.remove();
    if (!H || !panel) return;
    var empresas = F.lista(D.servicios.filter(function (s) { return s.servicio === tipo && s.lista; }).map(function (s) { return s.empresa; }));
    var desde = D.historial.desde, que = tipo === "agua" ? "cortes de agua" : "cortes de luz";
    var h = "<h2 class='bh'>" + (Date.now() - new Date(desde) < 29 * 864e5 ? "Desde el " + F.lima(desde, { day: "numeric", month: "long" }) : "En los últimos 30 días") + "</h2>" +
      "<div class='hnums'>" +
        "<div><b>" + H.total + "</b><span>" + que + "</span></div>" +
        (H.horasTipicas ? "<div><b>" + F.num(H.horasTipicas, H.horasTipicas % 1 ? 1 : 0) + " h</b><span>duración típica</span></div>" : "") +
        "<div><b>" + H.imprevistos + "</b><span>" + (H.imprevistos === 1 ? "fue imprevisto" : "fueron imprevistos") + "</span></div>" +
      "</div>";
    if (H.lugares.length) {
      var max = H.lugares[0].n;
      h += "<h3 class='srvh'>Dónde hubo más cortes</h3><ul class='hbars'>" + H.lugares.map(function (l) {
        return "<li><span class='hl'>" + esc(l.lugar) + "</span><span class='hb'><i style='width:" + Math.max(4, Math.round(100 * l.n / max)) + "%'></i></span><b>" + l.n + "</b></li>";
      }).join("") + "</ul>";
    }
    // semanas desde que empezamos a registrar (las anteriores no se cuentan como cero)
    var sem = H.semanas.filter(function (w) { return new Date(w.desde).getTime() + 7 * 864e5 > new Date(desde).getTime(); });
    if (sem.length >= 2) {
      var mx = Math.max.apply(null, sem.map(function (w) { return w.n; })) || 1;
      h += "<h3 class='srvh'>Por semana</h3><div class='hweeks'>" + sem.map(function (w, i) {
        var ini = new Date(new Date(w.desde).getTime() + 864e5), fin = new Date(new Date(w.desde).getTime() + 7 * 864e5);
        var et = i === sem.length - 1 ? "Esta semana" : ini.getDate() + "–" + fin.getDate() + " " + F.mes[fin.getMonth()];
        return "<div title='" + w.n + " " + que + "'><b>" + w.n + "</b><i style='height:" + Math.max(3, Math.round(70 * w.n / mx)) + "px'></i><span>" + et + "</span></div>";
      }).join("") + "</div>";
    }
    h += "<p class='source'>Contamos los cortes publicados por " + empresas + " desde el " + F.lima(desde, { day: "numeric", month: "long", year: "numeric" }) +
      ", el más antiguo que tenemos guardado. Un corte que afecta varias zonas a la vez puede contar más de una vez.</p>";
    var sec = document.createElement("section");
    sec.className = "hist30"; sec.id = "hist-" + tipo; sec.innerHTML = h;
    panel.appendChild(sec);
  }

  F.getJSON("/api/region?c=" + id, 20).then(function (d) {
    D = d;
    d.servicios.forEach(function (s, k) { servicio(k, s); });
    historial("agua"); historial("luz");
    noticias();
    resumen();
  }).catch(function () {
    [].forEach.call(document.querySelectorAll(".srvlive"), function (el) {
      el.innerHTML = "<p class='srvvacio'>No pudimos cargar los cortes ahora. Usa los enlaces de abajo para revisarlos en la página de cada empresa.</p>";
    });
    $("oficiales").innerHTML = $("medios").innerHTML = "<li class='loading'>No pudimos cargar las noticias.</li>";
  });

  /* ===== Lluvia y cómo prepararse ===== */
  $("zonacta").innerHTML = F.zonaCTA(sel, false);
  var dibujado = false;
  F.clima().then(function (r) {
    wx = r.wx;
    $("zonacta").innerHTML = F.zonaCTA(sel, wx[sel].level >= 2);
    $("cityBody").innerHTML = F.pronostico(sel, wx, r.sea);
    if (!$("cityBody").closest("[hidden]")) { F.animarLluvia(); dibujado = true; }
    resumen();
  }).catch(function () {
    $("cityBody").innerHTML = "<p class='loading'>No pudimos cargar el pronóstico. Vuelve a intentar en unos minutos.</p>";
  });

  // las zonas largas se recortan a 3 líneas; al tocarlas se ven completas
  document.addEventListener("click", function (e) {
    if (e.target.classList && e.target.classList.contains("zn")) e.target.classList.toggle("abierto");
  });

  F.pestanas(function (tab) {
    if (tab === "clima" && wx && !dibujado) { F.animarLluvia(); dibujado = true; }
  });
})();
