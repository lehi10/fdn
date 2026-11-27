// Prepárate: qué esperar y qué hacer en cada zona, con su fuente oficial.
(function () {
  "use strict";
  var F = window.FDN, $ = F.$, esc = F.esc, CIUDADES = F.CIUDADES, ZONAS = F.ZONAS;

  // Cada consejo cita su documento oficial (FUENTES). Revisado el 22 de octubre de 2026.
  var FUENTES = {
    indeci: ["INDECI", "Preparados ante el Fenómeno El Niño", "https://www.gob.pe/institucion/indeci/campa%C3%B1as/143492-preparados-ante-el-fenomeno-el-nino"],
    plan: ["INDECI", "Cómo elaborar tu Plan Familiar de Emergencia", "https://www.gob.pe/institucion/indeci/pages/10165-como-elaborar-tu-plan-familiar-de-emergencia"],
    combo: ["INDECI", "Combo de supervivencia", "https://www.indeci.gob.pe/preparacion/combo-de-supervivencia/"],
    senamhi: ["SENAMHI", "Informe Técnico N.° 54-2026: El Niño y sus efectos en las temperaturas y precipitaciones en el Perú", "https://www.gob.pe/institucion/senamhi/informes-publicaciones/8212944-el-nino-y-sus-efectos-en-las-temperaturas-y-precipitaciones-en-el-peru-analisis-y-recomendaciones"],
    dengue: ["Minsa", "Prevención y control del dengue", "https://www.gob.pe/institucion/minsa/campa%C3%B1as/8255-prevencion-y-control-del-dengue"],
    huaicos: ["Minsa", "Medidas de preparación en casos de inundación por lluvias y huaicos", "https://www.gob.pe/44122-medidas-de-preparacion-en-casos-de-inundacion-por-lluvias-y-huaicos"],
    calor: ["Minsa", "Golpe de calor: medidas para prevenir un shock térmico durante el verano", "https://www.gob.pe/institucion/minsa/noticias/1329637-golpe-de-calor-medidas-para-prevenir-un-shock-termico-durante-el-verano"],
    telefonos: ["PCM", "Teléfonos de emergencia", "https://www.gob.pe/547-telefonos-de-emergencia"]
  };
  function cita(k) { var f = FUENTES[k]; return "<a class='src' href='" + f[2] + "' target='_blank' rel='noopener' title='" + esc(f[1]) + "'>" + f[0] + "</a>"; }

  var TAREAS = {
    historial: ["Averigua si en tu zona ya hubo inundaciones o huaicos", "Si ya pasó, puede volver a pasar. No vivas ni construyas en cauces ni en zonas que se inundan. Mira qué pasó en tu ciudad en la sección Historia.", "indeci"],
    techo: ["Refuerza y limpia el techo", "Tapa los huecos y limpia canaletas y desagües. Si el techo es de estera, protégelo y dale pendiente para que corra el agua.", "indeci"],
    sacos: ["Si vives cerca de un río o canal, prepara sacos de arena", "Ponlos como barrera y organízate con tus vecinos para limpiar drenes, canales y basura.", "indeci"],
    zonaSegura: ["Ubica la zona segura y la ruta para llegar", "Pregunta en Defensa Civil de tu municipalidad. Deben ser zonas altas y señalizadas.", "indeci"],
    mochila: ["Arma tu mochila de emergencia", "Agua, alimentos que no se malogren, linterna, radio a pilas, botiquín, una manta y copias de tus documentos en una bolsa cerrada.", "combo"],
    plan: ["Haz tu plan familiar de emergencia", "Decidan juntos a dónde ir, por qué ruta y quién lleva la mochila. Practíquenlo una vez y midan cuánto demoran.", "plan"],
    cables: ["Protege los cables de la luz", "Pasa los cables expuestos por tubos o canaletas y, si puedes, instala una llave diferencial en el tablero.", "indeci"],
    dengue: ["Elimina los criaderos del zancudo", "Lava, escobilla y tapa los recipientes con agua; cambia el agua de los floreros por arena húmeda; bota llantas, latas y botellas que junten lluvia.", "dengue"],
    calor: ["Cuídate del calor", "Toma agua aunque no tengas sed y evita el sol directo entre las 10 a. m. y las 4 p. m., sobre todo niños y adultos mayores.", "calor"],
    quebrada: ["No te quedes en el cauce de una quebrada", "Aunque esté seca, puede bajar un huaico si llueve fuerte más arriba. Cuando llueve, no te detengas ni la cruces.", "indeci"],
    laderas: ["Fíjate en las señales de deslizamiento", "Grietas en el suelo o en paredes, árboles o postes inclinados, tuberías rotas o ruidos fuertes. Si las ves, avisa a las autoridades y a tus vecinos.", "indeci"],
    rayos: ["En una tormenta eléctrica, busca refugio", "Aléjate de campos abiertos, árboles y postes. No uses objetos de metal ni equipos electrónicos a la intemperie.", "indeci"],
    fuentesAgua: ["Identifica de dónde sacarás agua", "Ubica las fuentes de agua de tu localidad por si baja el caudal o se corta el servicio.", "indeci"],
    guardarAgua: ["Guarda agua para tomar", "En recipientes limpios y bien tapados. Tapados, además, no crían el zancudo del dengue.", "indeci"],
    usoAgua: ["Cuida el agua de tu casa y tu comunidad", "Prioriza el agua para tomar y cocinar, y protege las fuentes de agua. Si tienes chacra o animales, sigue los avisos de SENAMHI para planificar.", "senamhi"],
    quemas: ["No hagas quemas", "Con menos lluvia, una quema de chacra o de basura puede convertirse en un incendio forestal.", "senamhi"],
    avisos: ["Sigue solo los avisos oficiales", "SENAMHI, INDECI y tu municipalidad. Una alerta avisa que algo puede pasar; una alarma, que debes evacuar ya.", "indeci"]
  };
  var FASES = {
    alarma: ["Si suena la alarma", [
      ["Lleva tu mochila y sal por la ruta que ya conoces hacia la zona segura.", "indeci"],
      ["Gana altura. No cruces ríos, quebradas ni calles inundadas, ni a pie ni en vehículo.", "indeci"],
      ["Si ya no hay tiempo de salir, sube a la parte más alta de tu casa.", "indeci"],
      ["Corta la luz de tu casa y no toques cables ni aparatos mojados.", "indeci"],
      ["Ayuda a niños, embarazadas, adultos mayores y personas con discapacidad.", "huaicos"],
      ["No te detengas a grabar: tu vida está en riesgo.", "indeci"]
    ]],
    despues: ["Después de una inundación o un huaico", [
      ["Vuelve a tu casa solo cuando las autoridades digan que es seguro.", "indeci"],
      ["Revisa el agua, el desagüe, la luz y el gas antes de usarlos.", "indeci"],
      ["No tomes agua ni comas alimentos que hayan tocado el agua de la inundación.", "indeci"],
      ["No camines descalzo en el lodo, y no dejes que los niños jueguen en él ni en agua estancada.", "huaicos"],
      ["Si alguien tiene fiebre, diarrea o problemas en la piel, ve al centro de salud o llama al 113.", "huaicos"]
    ]],
    sequia: ["Si empieza a faltar el agua", [
      ["Usa el agua primero para tomar, cocinar y la higiene básica.", "indeci"],
      ["Usa solo la que necesitas y evita desperdiciarla.", "indeci"],
      ["Infórmate por fuentes oficiales de las medidas que se tomen en tu zona.", "indeci"],
      ["Mantén el ahorro hasta que el servicio vuelva a la normalidad.", "indeci"]
    ]]
  };
  var ICONOS = {
    lluvia: "M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 17.6 9 3.5 3.5 0 0 1 17 15H7zM8 18l-1 3M12 18l-1 3M16 18l-1 3",
    inundacion: "M3 9c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 14c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0",
    huaico: "M2 20l7-12 4 6 3-4 6 10zM12 17h.01M16 18h.01",
    deslizamiento: "M3 20h18L8 6zM12 15l3 1M15 18l2-1",
    rayos: "M13 2L4 14h7l-1 8 9-12h-7z",
    calor: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
    dengue: "M9 9a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM12 6V3M9 12H5M19 12h-4M9 16l-3 2M15 16l3 2M9 9L6 7M15 9l3-2",
    sequia: "M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11zM4 4l16 16",
    incendio: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"
  };
  var RIESGOS = { lluvia: "Lluvias intensas", inundacion: "Inundaciones", huaico: "Huaicos", deslizamiento: "Deslizamientos", rayos: "Tormentas eléctricas", calor: "Calor", dengue: "Dengue", sequia: "Falta de agua", incendio: "Incendios forestales" };

  var sel = F.ciudad(), wx = null, prepGeo = null;
  var guardada = F.store("zona"), zonaSel = null; // null: sigue a la ciudad elegida en Inicio
  ZONAS.forEach(function (z, i) { if (z.id === guardada) zonaSel = i; });

  F.getJSON("/peru.json").then(function (g) { prepGeo = g; render(); }).catch(function () {});
  F.clima().then(function (r) { wx = r.wx; render(); }).catch(function () {});

  function mapita(z) {
    if (!prepGeo) return "";
    var X = function (lon) { return ((lon + 81.6) * 10).toFixed(1); }, Y = function (lat) { return ((0.2 - lat) * 10).toFixed(1); };
    var d = "";
    prepGeo.peru.forEach(function (poly) { poly.forEach(function (ring) { d += ring.map(function (p, i) { return (i ? "L" : "M") + X(p[0]) + " " + Y(p[1]); }).join("") + "Z"; }); });
    var dots = CIUDADES.map(function (c) {
      var on = z.ciudades.indexOf(c.n) >= 0;
      return "<circle cx='" + X(c.lon) + "' cy='" + Y(c.lat) + "' r='" + (on ? 4.2 : 2.6) + "' class='" + (on ? "on" : "") + "'><title>" + c.n + "</title></circle>";
    }).join("");
    return "<svg viewBox='0 0 140 190' role='img' aria-label='Ciudades de la zona " + z.nombre + " en el mapa del Perú'><path d='" + d + "'/>" + dots + "</svg>";
  }

  function render() {
    var c = CIUDADES[sel], suya = F.zonaDe(c.n), zi = zonaSel == null ? suya : zonaSel, z = ZONAS[zi];
    $("zonas").innerHTML = ZONAS.map(function (o, i) {
      return "<button type='button' role='tab' data-z='" + i + "' aria-selected='" + (i === zi) + "'>" + o.nombre + (i === suya ? "<small> · " + esc(c.n) + "</small>" : "") + "</button>";
    }).join("");
    [].forEach.call($("zonas").children, function (b) {
      b.onclick = function () {
        zonaSel = +b.getAttribute("data-z"); F.store("zona", ZONAS[zonaSel].id); render();
        b = $("zonas").children[zonaSel];
        if (b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "center" });
      };
    });
    var w = wx && wx[sel], aviso = "";
    if (w && zi === suya && w.level >= 1) {
      var r = F.resumen(w);
      aviso = "<div class='znow'><b>" + esc(c.n) + ": " + r.headline.charAt(0).toLowerCase() + r.headline.slice(1) + ".</b> Hasta " + Math.round(w.peak) + " mm en un día según el pronóstico. Empieza por las tareas de la lista.</div>";
    }
    var tareas = z.tareas.map(function (k) {
      var t = TAREAS[k], on = F.store("tarea-" + k) === "1";
      return "<li><label><input type='checkbox' data-k='" + k + "'" + (on ? " checked" : "") + "><div><b>" + t[0] + "</b><span>" + t[1] + " " + cita(t[2]) + "</span></div></label></li>";
    }).join("");
    var fases = z.fases.map(function (f) {
      var X = FASES[f];
      return "<details class='acc fase'><summary>" + X[0] + "</summary><div class='accb'><ul>" + X[1].map(function (x) { return "<li>" + x[0] + " " + cita(x[1]) + "</li>"; }).join("") + "</ul></div></details>";
    }).join("");
    $("zona").innerHTML =
      "<div class='zgrid'>" +
        "<div class='zinfo'>" +
          "<div class='zdeps'>" + z.deps + "</div>" +
          "<h2 class='zh'>" + z.titulo + "</h2>" +
          "<p>" + z.texto + " " + cita(z.fuente) + "</p>" +
          "<ul class='riesgos' aria-label='Riesgos principales'>" + z.riesgos.map(function (k) {
            return "<li><svg viewBox='0 0 24 24' aria-hidden='true'><path d='" + ICONOS[k] + "'/></svg>" + RIESGOS[k] + "</li>";
          }).join("") + "</ul>" +
          "<div class='zmapa'>" + mapita(z) + "</div>" +
        "</div>" +
        "<div class='ztodo'>" + aviso +
          "<h3>Qué hacer desde ahora</h3><p class='zsub'>Marca lo que ya hiciste. Se guarda en este teléfono.</p>" +
          "<div class='progress' id='progress'></div>" +
          "<ul class='check' id='todo'>" + tareas + "</ul>" +
          "<div style='margin-top:18px'>" + fases + "</div>" +
        "</div>" +
      "</div>";
    function prog() {
      var all = $("todo").querySelectorAll("input").length, done = $("todo").querySelectorAll("input:checked").length;
      $("progress").innerHTML = (done === all ? "Listo: completaste todo." : "Llevas " + done + " de " + all + ".") +
        "<i><u style='width:" + Math.round(100 * done / all) + "%'></u></i>";
    }
    [].forEach.call($("todo").querySelectorAll("input"), function (inp) {
      inp.onchange = function () { F.store("tarea-" + inp.getAttribute("data-k"), inp.checked ? "1" : "0"); prog(); };
    });
    prog();
  }
  render();

  $("docs").innerHTML = Object.keys(FUENTES).map(function (k) {
    var f = FUENTES[k];
    return "<li><b>" + f[0] + ":</b> <a href='" + f[2] + "' target='_blank' rel='noopener'>" + f[1] + "</a></li>";
  }).join("");

  F.textoCompartir = function () {
    var c = CIUDADES[sel], z = ZONAS[zonaSel == null ? F.zonaDe(c.n) : zonaSel];
    return "Cómo prepararse para El Niño en la " + z.nombre.toLowerCase() + " (" + z.titulo.toLowerCase() + "), con las indicaciones de INDECI, SENAMHI y el Minsa:";
  };
})();
