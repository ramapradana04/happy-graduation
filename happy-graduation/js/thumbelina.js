/* ==========================================================
   THUMBELINA BOUQUET
   SVG bouquet builder + bloom animation

   Public API (unchanged): ThumbelinaBouquet.init / play / reset
   Expects: #bouquetArtwork (where the SVG is inserted) and
            #bouquetStage   (wrapper that gets a gentle "breathing" scale)
   ========================================================== */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Colours: edit here ---------- */
  var COLORS = {
    stem: "#6b8266",
    leaf: "#7a9072",
    leafStroke: "#5a7256",
    wrapStroke: "#c9a39a",
    petals: ["#f3b6c5", "#fff0e6", "#ed9eb4", "#e9b9c2", "#f4d9dc"]
  };

  var stage = null;
  var svg = null;
  var built = false;
  var ready = false;          // true once the bloom has finished (enables tap petals)
  var timeline = null;
  var idle = [];              // looping tweens (sway, ambient petals)
  var burstCount = 0;

  function el(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    if (parent) parent.appendChild(node);
    return node;
  }

  function rand(min, max) { return min + Math.random() * (max - min); }

  /* ---------- Transform helper ----------
     Flowers and leaves keep their position/rotation/size in node._t and are
     animated through a small proxy object that rewrites the transform
     attribute. This way GSAP never has to "parse" the SVG transform, which
     previously made every flower and leaf end at scale 1 instead of its
     own size. */
  function setTransform(node, rot, scale) {
    var t = node._t;
    node.setAttribute("transform",
      "translate(" + t.x + " " + t.y + ") rotate(" + rot + ") scale(" + scale + ")");
  }

  function flower(parent, x, y, scale, color, type, rotation) {
    var group = el("g", {
      class: "bouquet-flower flower-" + type,
      opacity: "0"
    }, parent);
    group._t = { x: x, y: y, rot: rotation || 0, scale: scale };
    setTransform(group, group._t.rot, group._t.scale);

    var petals = type === "lily" ? 6 : type === "rose" ? 18 :
      type === "gerbera" ? 14 : 12;

    for (var i = 0; i < petals; i++) {
      var angle = (360 / petals) * i;
      if (type === "lily") {
        el("ellipse", {
          cx: 0, cy: -22, rx: 10, ry: 25,
          transform: "rotate(" + angle + ")",
          fill: color, stroke: "#fff8f2", "stroke-width": 0.7,
          "fill-opacity": 0.94
        }, group);
      } else if (type === "rose") {
        el("ellipse", {
          cx: 0, cy: -13, rx: 9, ry: 17,
          transform: "rotate(" + angle + ")",
          fill: color, stroke: "#fff8f2", "stroke-width": 0.5
        }, group);
      } else {
        el("ellipse", {
          cx: 0, cy: -20, rx: type === "gerbera" ? 5.5 : 7,
          ry: type === "gerbera" ? 13 : 16,
          transform: "rotate(" + angle + ")",
          fill: color, stroke: "#fffaf5", "stroke-width": 0.6
        }, group);
      }
    }

    if (type === "rose") {
      el("circle", { cx: 0, cy: 0, r: 9, fill: "#c96e83" }, group);
      el("path", {
        d: "M-5 1 C-7 -7 4 -10 7 -3 C10 4 0 8 -4 4",
        fill: "none", stroke: "#f5b9c4", "stroke-width": 2
      }, group);
    } else {
      el("circle", {
        cx: 0, cy: 0, r: type === "lily" ? 5 : 7,
        fill: type === "lily" ? "#d6a34e" : "#d9ad59"
      }, group);
      if (type === "lily") {
        for (var j = 0; j < 3; j++) {
          el("path", {
            d: "M0 0 Q" + (j * 3 - 3) + " -17 " + (j * 5 - 5) + " -25",
            fill: "none", stroke: "#9e694d", "stroke-width": 1.2
          }, group);
        }
      }
    }
    return group;
  }

  function leaf(parent, x, y, rotation, scale) {
    var node = el("path", {
      class: "bouquet-leaf",
      d: "M0 0 C-22 -28 -20 -48 0 -54 C20 -42 19 -19 0 0Z",
      fill: COLORS.leaf,
      stroke: COLORS.leafStroke,
      "stroke-width": 1,
      opacity: 0
    }, parent);
    node._t = { x: x, y: y, rot: rotation, scale: scale };
    setTransform(node, rotation, scale);
    return node;
  }

  function stem(parent, d, width) {
    return el("path", {
      class: "bouquet-stem",
      d: d,
      fill: "none",
      stroke: COLORS.stem,
      "stroke-width": width || 3,
      "stroke-linecap": "round",
      opacity: 0
    }, parent);
  }

  function petalShape(parent, color) {
    return el("path", {
      d: "M0 0 C-6 -8 -5 -17 0 -22 C5 -17 6 -8 0 0Z",
      fill: color, opacity: 0
    }, parent);
  }

  /* ---------- Build the SVG ---------- */
  function build() {
    if (built) return;
    stage = document.getElementById("bouquetArtwork");
    if (!stage) return;

    svg = el("svg", {
      viewBox: "0 0 600 620",
      class: "bouquet-svg",
      xmlns: NS,
      "aria-hidden": "true"
    });
    svg.style.cursor = "pointer";
    svg.style.touchAction = "manipulation";
    stage.appendChild(svg);

    var defs = el("defs", {}, svg);
    var wrapGradient = el("linearGradient", {
      id: "wrapGradient", x1: "0", y1: "0", x2: "1", y2: "1"
    }, defs);
    el("stop", { offset: "0%", "stop-color": "#fffaf7", "stop-opacity": ".88" }, wrapGradient);
    el("stop", { offset: "100%", "stop-color": "#e7c7c5", "stop-opacity": ".62" }, wrapGradient);

    var ribbonGradient = el("linearGradient", {
      id: "ribbonGradient", x1: "0", y1: "0", x2: "1", y2: "1"
    }, defs);
    el("stop", { offset: "0%", "stop-color": "#e9b9c2" }, ribbonGradient);
    el("stop", { offset: "100%", "stop-color": "#b96f83" }, ribbonGradient);

    // Soft shadow so the wrapping paper separates from the background
    var shadow = el("filter", {
      id: "wrapShadow", x: "-20%", y: "-15%", width: "140%", height: "145%"
    }, defs);
    el("feDropShadow", {
      dx: 0, dy: 9, stdDeviation: 9,
      "flood-color": "#75665C", "flood-opacity": ".2"
    }, shadow);

    // Everything that sways together lives in this group
    var sway = el("g", { class: "bouquet-sway" }, svg);

    var stems = el("g", { class: "bouquet-stems" }, sway);
    [
      "M300 390 Q280 290 190 150",
      "M300 390 Q300 270 300 115",
      "M300 390 Q330 270 410 155",
      "M300 390 Q245 300 120 225",
      "M300 390 Q355 300 485 220",
      "M300 390 Q275 270 235 205",
      "M300 390 Q335 280 365 205"
    ].forEach(function (d) { stem(stems, d, 3.2); });

    var leaves = el("g", { class: "bouquet-leaves" }, sway);
    [
      [225, 300, -65, 1.0], [365, 300, 65, 1.0],
      [185, 255, -75, .95], [420, 255, 75, .95],
      [260, 340, -45, .9], [340, 340, 45, .9],
      [150, 300, -85, .85], [455, 300, 85, .85],
      [280, 230, -35, .8], [330, 235, 35, .8]
    ].forEach(function (v) { leaf(leaves, v[0], v[1], v[2], v[3]); });

    var flowers = el("g", { class: "bouquet-flowers" }, sway);
    [
      [190, 150, 1.15, "#f3b6c5", "lily", -12],
      [300, 115, 1.1, "#fff0e6", "lily", 8],
      [410, 155, 1.1, "#ed9eb4", "lily", 15],
      [120, 225, 1.0, "#e99aae", "gerbera", -10],
      [485, 220, 1.0, "#f4c7d0", "gerbera", 12],
      [235, 205, 1.0, "#d98b9e", "rose", -8],
      [365, 205, 1.05, "#f1c3c7", "rose", 10],
      [255, 275, .9, "#fff8ed", "daisy", -8],
      [345, 270, .95, "#e7a4b4", "daisy", 8],
      [175, 285, .85, "#f8d6dc", "mums", -10],
      [425, 285, .85, "#fff0e5", "mums", 12]
    ].forEach(function (v) {
      flower(flowers, v[0], v[1], v[2], v[3], v[4], v[5]);
    });

    var fillers = el("g", { class: "bouquet-fillers" }, sway);
    for (var i = 0; i < 28; i++) {
      var x = 145 + (i * 37) % 310;
      var y = 175 + (i * 29) % 125;
      el("circle", {
        class: "bouquet-baby",
        cx: x, cy: y, r: 3.2 + (i % 3),
        fill: i % 2 ? "#fffaf2" : "#f4d9dc",
        opacity: 0
      }, fillers);
    }

    var wrap = el("g", { class: "bouquet-wrap", opacity: 0 }, sway);
    el("path", {
      d: "M105 285 Q180 350 300 385 Q420 350 495 285 L410 510 Q300 555 190 510Z",
      fill: "url(#wrapGradient)",
      stroke: COLORS.wrapStroke,
      "stroke-width": 2.4,
      "stroke-linejoin": "round",
      filter: "url(#wrapShadow)"
    }, wrap);
    el("path", {
      d: "M105 285 Q190 390 300 385 Q410 390 495 285",
      fill: "none", stroke: "#fff", "stroke-opacity": ".85",
      "stroke-width": 3
    }, wrap);
    el("path", {
      d: "M155 330 Q205 420 225 520 M445 330 Q395 420 375 520",
      fill: "none", stroke: "#fff", "stroke-opacity": ".7",
      "stroke-width": 2
    }, wrap);

    var ribbon = el("g", { class: "bouquet-ribbon", opacity: 0 }, sway);
    el("path", {
      d: "M270 410 C215 365 190 405 245 430 C265 440 280 430 300 420 C325 430 340 440 360 430 C415 405 385 365 330 410 L300 430Z",
      fill: "url(#ribbonGradient)",
      stroke: "#b96f83",
      "stroke-width": 1.5
    }, ribbon);
    el("path", {
      d: "M285 425 Q255 490 235 515 L290 485 L300 430Z",
      fill: "#d58fa0", stroke: "#b96f83", "stroke-width": 1
    }, ribbon);
    el("path", {
      d: "M315 425 Q350 490 370 515 L310 485 L300 430Z",
      fill: "#e8b2bd", stroke: "#b96f83", "stroke-width": 1
    }, ribbon);
    el("circle", { cx: 300, cy: 423, r: 10, fill: "#b96f83" }, ribbon);

    // Layers for tap petals and drifting petals (above the bouquet)
    el("g", { class: "bouquet-ambient" }, svg);
    el("g", { class: "bouquet-burst" }, svg);

    svg.addEventListener("pointerdown", onTap);
    built = true;
  }

  /* ---------- Tap: a little spray of petals ---------- */
  function onTap(e) {
    if (!ready || reduceMotion || !window.gsap || burstCount > 60) return;
    var ctm = svg.getScreenCTM();
    if (!ctm) return;
    var pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    var p = pt.matrixTransform(ctm.inverse());
    var layer = svg.querySelector(".bouquet-burst");

    for (var i = 0; i < 12; i++) {
      (function () {
        burstCount++;
        var petal = petalShape(layer, COLORS.petals[(Math.random() * COLORS.petals.length) | 0]);
        var angle = rand(-Math.PI * 0.95, -Math.PI * 0.05);   // mostly upward
        var dist = rand(50, 120);
        gsap.set(petal, { x: p.x, y: p.y, rotation: rand(0, 360), scale: rand(0.6, 1.1), opacity: 1 });
        gsap.to(petal, {
          x: p.x + Math.cos(angle) * dist,
          y: p.y + Math.sin(angle) * dist,
          rotation: "+=" + rand(-160, 160),
          duration: rand(0.55, 0.9), ease: "power2.out"
        });
        gsap.to(petal, {
          y: "+=" + rand(110, 190),
          x: "+=" + rand(-30, 30),
          opacity: 0,
          duration: rand(1.1, 1.6), delay: 0.5, ease: "sine.in",
          onComplete: function () {
            if (petal.parentNode) petal.parentNode.removeChild(petal);
            burstCount--;
          }
        });
      })();
    }
  }

  /* ---------- Idle motion after the bloom ---------- */
  function startIdle() {
    if (reduceMotion || !window.gsap || !svg) return;
    var narrow = window.innerWidth < 640;

    // Gentle breathing of the whole stage (kept very small)
    idle.push(gsap.to("#bouquetStage", {
      scale: 1.015, duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut"
    }));

    idle.push(gsap.fromTo(svg.querySelector(".bouquet-sway"),
      { rotation: -1.3, svgOrigin: "300 540" },
      { rotation: 1.3, svgOrigin: "300 540", duration: 4.4, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    idle.push(gsap.fromTo(svg.querySelector(".bouquet-flowers"),
      { rotation: -1.1, svgOrigin: "300 390" },
      { rotation: 1.1, svgOrigin: "300 390", duration: 3.3, yoyo: true, repeat: -1, ease: "sine.inOut" }));

    // A few petals drifting down around the bouquet
    var layer = svg.querySelector(".bouquet-ambient");
    var count = narrow ? 5 : 8;
    for (var i = 0; i < count; i++) {
      var petal = petalShape(layer, COLORS.petals[i % COLORS.petals.length]);
      var startX = rand(40, 560);
      gsap.set(petal, { x: startX, y: -30, rotation: rand(0, 360), scale: rand(0.6, 1), opacity: 0.55 });
      idle.push(gsap.to(petal, {
        y: 650, duration: rand(9, 15), ease: "none", repeat: -1, delay: -rand(0, 12)
      }));
      idle.push(gsap.to(petal, {
        x: startX + rand(-60, 60), duration: rand(2.5, 4), ease: "sine.inOut", yoyo: true, repeat: -1
      }));
      idle.push(gsap.to(petal, {
        rotation: "+=" + rand(120, 300), duration: rand(4, 7), ease: "sine.inOut", yoyo: true, repeat: -1
      }));
    }
  }

  function stopIdle() {
    idle.forEach(function (t) { t.kill(); });
    idle = [];
  }

  /* ---------- Bloom animation ---------- */
  function showAll() {
    svg.querySelectorAll(".bouquet-stem, .bouquet-leaf, .bouquet-flower, .bouquet-baby, .bouquet-wrap, .bouquet-ribbon")
      .forEach(function (node) { node.setAttribute("opacity", 1); });
    ready = true;
  }

  // Animate a flower/leaf: scale + rotation + fade, ending at its own size
  function grow(tl, node, at, duration, spin, ease) {
    var t = node._t;
    var p = { s: t.scale * 0.12, r: t.rot + spin, o: 0 };
    function apply() {
      setTransform(node, p.r, p.s);
      node.style.opacity = Math.min(1, p.o);
    }
    apply();
    tl.to(p, {
      s: t.scale, r: t.rot, o: 1,
      duration: duration, ease: ease, onUpdate: apply
    }, at);
  }

  function play() {
    // Always start from a clean, freshly built bouquet (safe for replays)
    teardown();
    build();
    if (!svg) return;

    if (reduceMotion || typeof window.gsap === "undefined") {
      showAll();
      return;
    }

    var tl = gsap.timeline();
    timeline = tl;

    // 1. Stems draw upward from the base
    svg.querySelectorAll(".bouquet-stem").forEach(function (node, i) {
      var len = 0;
      try { len = node.getTotalLength(); } catch (err) { len = 0; }
      node.style.opacity = 1;
      if (len > 0) {
        node.style.strokeDasharray = len;
        node.style.strokeDashoffset = len;
        tl.to(node, { strokeDashoffset: 0, duration: 0.9, ease: "power2.out" }, i * 0.08);
      } else {
        node.style.opacity = 0;
        tl.to(node, { opacity: 1, duration: 0.6 }, i * 0.08);
      }
    });

    // 2. Leaves unfold
    svg.querySelectorAll(".bouquet-leaf").forEach(function (node, i) {
      grow(tl, node, 0.55 + i * 0.05, 0.6, -25, "back.out(1.6)");
    });

    // 3. Flowers open from the middle outwards
    var flowers = Array.prototype.slice.call(svg.querySelectorAll(".bouquet-flower"));
    flowers.sort(function (a, b) {
      var da = Math.hypot(a._t.x - 300, a._t.y - 215);
      var db = Math.hypot(b._t.x - 300, b._t.y - 215);
      return da - db;
    });
    flowers.forEach(function (node, i) {
      grow(tl, node, 0.95 + i * 0.11, 0.9, -38, "back.out(1.5)");
    });

    // 4. Baby's breath sprinkled in
    tl.fromTo(svg.querySelectorAll(".bouquet-baby"),
      { opacity: 0, scale: 0, transformOrigin: "center" },
      { opacity: 0.95, scale: 1, duration: 0.35, stagger: 0.025, ease: "back.out(2)" }, 1.9);

    // 5. Wrapping paper rises, then the ribbon pops on
    tl.fromTo(svg.querySelector(".bouquet-wrap"),
      { opacity: 0, y: 35 },
      { opacity: 1, y: 0, duration: 1, ease: "power3.out" }, 2.25);
    tl.fromTo(svg.querySelector(".bouquet-ribbon"),
      { opacity: 0, y: 35 },
      { opacity: 1, y: 0, duration: 0.8, ease: "back.out(1.8)" }, 2.75);

    // When the bloom is done: enable tap petals and start the idle motion.
    // (Looping tweens must not live inside this timeline, or it would never finish.)
    tl.add(function () {
      ready = true;
      startIdle();
    }, ">+0.2");
  }

  /* ---------- Cleanup / reset ---------- */
  function teardown() {
    ready = false;
    burstCount = 0;
    stopIdle();
    if (timeline) { timeline.kill(); timeline = null; }
    if (window.gsap) {
      gsap.killTweensOf("#bouquetStage");
      var s = document.getElementById("bouquetStage");
      if (s) gsap.set(s, { clearProps: "transform" });
    }
    if (svg && svg.parentNode) svg.parentNode.removeChild(svg);
    svg = null;
    built = false;
  }

  function reset() {
    teardown();
    build();   // rebuild hidden, so the layout keeps its height
  }

  window.ThumbelinaBouquet = {
    init: build,
    play: play,
    reset: reset
  };
})();