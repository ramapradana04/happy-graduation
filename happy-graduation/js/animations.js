/* ==========================================================
   ANIMATIONS: everything GSAP-related lives here.
   Exposes a single global: window.Anim
   If GSAP fails to load (offline CDN), the site still works:
   content is simply shown without motion.
   ========================================================== */
(function () {
  "use strict";

  var hasGsap = typeof window.gsap !== "undefined";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  if (!hasGsap) document.documentElement.classList.add("no-gsap");

  // Shorter durations when the visitor prefers less motion
  function d(seconds) { return reduce ? 0.01 : seconds; }

  /* ---------- Word-by-word text split ---------- */
  var splitCache = new WeakMap();

  function splitWords(el) {
    if (splitCache.has(el)) return splitCache.get(el);
    var text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.textContent = "";
    var words = text.split(/\s+/);
    words.forEach(function (word, i) {
      var wrap = document.createElement("span");
      wrap.className = "w";
      wrap.setAttribute("aria-hidden", "true");
      var inner = document.createElement("span");
      inner.textContent = word;
      wrap.appendChild(inner);
      el.appendChild(wrap);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
    var spans = $$(".w > span", el);
    splitCache.set(el, spans);
    return spans;
  }

  function revealWords(el, delay) {
    var spans = splitWords(el);
    if (!hasGsap) return;
    gsap.fromTo(spans, { yPercent: 115 }, {
      yPercent: 0, duration: d(1), ease: "power3.out", stagger: reduce ? 0 : 0.08, delay: delay || 0
    });
  }

  function reveal(targets, opts) {
    var list = [].concat(targets).filter(Boolean);
    if (!hasGsap) { list.forEach(function (n) { n.style.opacity = 1; }); return; }
    opts = opts || {};
    gsap.fromTo(list, { opacity: 0, y: opts.y === undefined ? 22 : opts.y }, {
      opacity: 1, y: 0, duration: d(opts.duration || 1), ease: "power2.out",
      stagger: reduce ? 0 : (opts.stagger === undefined ? 0.14 : opts.stagger),
      delay: opts.delay || 0
    });
  }

  /* ---------- Floating flowers & sparkles ---------- */
  var floaters = [];

  function initFloaters(layer) {
    if (!hasGsap || reduce || floaters.length) return;
    var narrow = window.innerWidth < 640;
    var count = narrow ? 14 : 22;
    var NS = "http://www.w3.org/2000/svg";

    for (var i = 0; i < count; i++) {
      var isFlower = Math.random() < 0.38;
      var size = isFlower ? gsap.utils.random(22, 46) : gsap.utils.random(9, 20);
      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", isFlower ? "0 0 100 100" : "0 0 24 24");
      svg.setAttribute("class", "fx__item");
      svg.style.width = size + "px";
      svg.style.height = size + "px";
      svg.style.left = gsap.utils.random(2, 96) + "%";
      svg.style.top = gsap.utils.random(2, 94) + "%";
      var use = document.createElementNS(NS, "use");
      use.setAttribute("href", isFlower ? "#flower" : "#sparkle");
      svg.appendChild(use);
      layer.appendChild(svg);
      floaters.push({ el: svg, flower: isFlower });
    }
  }

  function startFloaters() {
    if (!hasGsap || reduce) return;
    floaters.forEach(function (f, i) {
      var peak = f.flower ? gsap.utils.random(0.28, 0.5) : gsap.utils.random(0.5, 0.9);
      gsap.to(f.el, { opacity: peak, duration: 1.6, delay: i * 0.12, ease: "power1.out" });
      gsap.to(f.el, {
        y: "random(-46, 46)", x: "random(-26, 26)", rotation: "random(-45, 45)",
        duration: "random(5, 9)", repeat: -1, yoyo: true, ease: "sine.inOut", delay: i * 0.1
      });
      if (!f.flower) {
        gsap.to(f.el, {
          scale: "random(0.5, 1.15)", duration: "random(1.6, 3)",
          repeat: -1, yoyo: true, ease: "sine.inOut"
        });
      }
    });
  }

  /* ---------- Confetti (lightweight canvas) ---------- */
  var confetti = (function () {
    var canvas, ctx, W, H, DPR, parts = [], running = false, rainUntil = 0;
    var colors = ["#C6A66B", "#D9B8B0", "#FFFEFA", "#75665C", "#E7CEC8", "#DCC38F"];

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function init(c) {
      canvas = c; ctx = c.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
    }
    function add(p) {
      p.r = Math.random() * 6.28;
      p.vr = (Math.random() - 0.5) * 0.3;
      p.c = colors[(Math.random() * colors.length) | 0];
      p.round = Math.random() < 0.3;
      parts.push(p);
    }
    function burst(x, y, n) {
      if (reduce || !ctx) return;
      var cap = window.innerWidth < 640 ? 0.6 : 1;
      n = Math.round(n * cap);
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
        var s = 6 + Math.random() * 10;
        add({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
              w: 6 + Math.random() * 6, h: 4 + Math.random() * 5 });
      }
      start();
    }
    function rain(ms) {
      if (reduce || !ctx) return;
      rainUntil = performance.now() + ms;
      start();
    }
    function start() {
      if (!running) { running = true; requestAnimationFrame(tick); }
    }
    function tick(now) {
      ctx.clearRect(0, 0, W, H);
      if (now < rainUntil) {
        var per = window.innerWidth < 640 ? 1 : 2;
        for (var k = 0; k < per; k++) {
          add({ x: Math.random() * W, y: -12, vx: (Math.random() - 0.5) * 2,
                vy: 1.5 + Math.random() * 2, w: 6 + Math.random() * 5, h: 4 + Math.random() * 4 });
        }
      }
      parts = parts.filter(function (p) { return p.y < H + 30; });
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.vy += 0.24; p.vy = Math.min(p.vy, 5.5);
        p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h / 1.6, 0, 6.28); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (parts.length || now < rainUntil) requestAnimationFrame(tick);
      else { running = false; ctx.clearRect(0, 0, W, H); }
    }
    function clear() { parts = []; rainUntil = 0; }
    return { init: init, burst: burst, rain: rain, clear: clear };
  })();

  /* ---------- Subtle scroll parallax ---------- */
  var parallaxEls = [];
  var parallaxTick = false;

  function initParallax() {
    if (!hasGsap || reduce) return;
    parallaxEls = $$("[data-parallax]");
    window.addEventListener("scroll", function () {
      if (parallaxTick) return;
      parallaxTick = true;
      requestAnimationFrame(function () {
        var mid = window.innerHeight / 2;
        parallaxEls.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
          var offset = (r.top + r.height / 2) - mid;
          gsap.set(el, { y: offset * parseFloat(el.dataset.parallax) });
        });
        parallaxTick = false;
      });
    }, { passive: true });
  }

  /* ---------- Welcome intro ---------- */
  function welcomeIntro() {
    var welcome = $("#welcome");
    var title = $("#welcomeTitle");
    var bits = $$("[data-intro]", welcome);
    if (!hasGsap) return;
    var tl = gsap.timeline({ defaults: { ease: "power2.out" } });
    var flower = $(".welcome__flower", welcome);
    tl.fromTo(flower, { opacity: 0, scale: 0.6, rotation: -40 }, { opacity: 1, scale: 1, rotation: 0, duration: d(1.2) }, 0);
    tl.fromTo(bits.filter(function (b) { return b !== flower && b.id !== "openBtn" && !b.classList.contains("lead"); }),
      { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: d(0.9) }, 0.2);
    tl.add(function () { revealWords(title, 0); }, 0.45);
    tl.fromTo($(".lead", welcome), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: d(1) }, reduce ? 0 : 1.5);
    tl.fromTo($("#openBtn"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: d(1) }, reduce ? 0 : 2.0);
  }

  /* ---------- Screen transitions ---------- */
  function showStory(onDone) {
    var welcome = $("#welcome");
    var story = $("#story");
    function swap() {
      welcome.hidden = true;
      story.hidden = false;
      document.documentElement.classList.remove("locked");
      window.scrollTo({ top: 0, behavior: "auto" });
      if (onDone) onDone();
    }
    if (!hasGsap) { swap(); return; }
    gsap.to(".welcome__inner", {
      opacity: 0, y: -24, duration: d(0.8), ease: "power2.in", onComplete: swap
    });
  }

  function showWelcome(onDone) {
    var welcome = $("#welcome");
    var story = $("#story");
    function swap() {
      story.hidden = true;
      welcome.hidden = false;
      document.documentElement.classList.add("locked");
      window.scrollTo({ top: 0, behavior: "auto" });
      resetAll();
      gsap.set(".welcome__inner", { opacity: 1, y: 0 });
      welcomeIntro();
      if (onDone) onDone();
    }
    if (!hasGsap) {
      story.hidden = true; welcome.hidden = false;
      document.documentElement.classList.add("locked");
      resetAll();
      if (onDone) onDone();
      return;
    }
    gsap.to(story, { opacity: 0, duration: d(0.8), ease: "power2.in", onComplete: function () {
      gsap.set(story, { opacity: 1 });
      swap();
    }});
  }

  /* ---------- Section reveals (each is safe to call once per run) ---------- */
  var sections = {
    celebrate: function () {
      var s = $("#celebrate");
      if (!hasGsap) return;
      var cap = $(".cap", s);
      gsap.fromTo(cap, { opacity: 0, y: 30, scale: 0.8, rotation: -8 },
        { opacity: 1, y: 0, scale: 1, rotation: 0, duration: d(1.3), ease: "back.out(1.5)" });
      revealWords($("#celebrateTitle"), 0.3);
      reveal($$(".lead, .highlight, .scroll-cue", s).filter(function (n) { return n.id !== "madeIt"; }).slice(0, 1), { delay: 1.1 });
      var made = $("#madeIt");
      gsap.fromTo(made, { opacity: 0, scale: 0.88, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: d(1.2), ease: "power3.out", delay: reduce ? 0 : 1.8,
          onStart: function () {
            var r = made.getBoundingClientRect();
            confetti.burst(r.left + r.width / 2, r.top + r.height / 2, 110);
            confetti.rain(2200);
          } });
      reveal($$(".lead", s).slice(1, 2), { delay: 2.7 });
      reveal($(".scroll-cue", s), { delay: 3.2, y: 0 });
    },

    photo: function () {
      var s = $("#photo");
      var stack = $("#stack");
      if (!hasGsap) return;
      gsap.set(stack, { opacity: 1 });
      if (stackCtl) stackCtl.intro(function () {
        if (reduce) return;
        gsap.to(stack, { y: -8, duration: 3.4, repeat: -1, yoyo: true, ease: "sine.inOut" });
      });
      revealWords($("#photoTitle"), 0.8);
      reveal($(".lead", s), { delay: 1.5 });
      reveal([$("#stackDots"), $(".stack-hint", s)], { delay: 1.9, y: 0 });
    },

    letter: function () {
      var s = $("#letter");
      if (!hasGsap) return;
      revealWords($("#letterTitle"), 0);
      reveal($(".lead", s), { delay: 0.5 });
      reveal($(".letter-stage", s), { delay: 0.9, y: 30 });
      reveal($("#letterHint"), { delay: 1.4, y: 0 });
    },


    thumbelina: function () {
      var s = $("#thumbelina");
      if (!s) return;

      if (window.ThumbelinaBouquet) {
        window.ThumbelinaBouquet.play();
      }

      if (!hasGsap) return;

      revealWords($("#thumbelinaTitle"), 0.25);
      reveal($$(".eyebrow, .lead, .bouquet-caption", s), {
        delay: 0.6,
        y: 18
      });
    },


    closing: function () {
      var s = $("#closing");
      if (!hasGsap) return;
      gsap.fromTo($(".closing__flower", s), { opacity: 0, scale: 0.2, rotation: -90 },
        { opacity: 1, scale: 1, rotation: 0, duration: d(1.6), ease: "back.out(1.6)" });
      revealWords($("#closingTitle"), 0.4);
      reveal($(".lead", s), { delay: 1.3 });
      reveal($("#replayBtn"), { delay: 1.9 });
      if (!reduce) {
        var r = $(".closing__flower", s).getBoundingClientRect();
        setTimeout(function () { confetti.burst(r.left + r.width / 2, r.top + r.height / 2, 60); }, 700);
      }
    }
  };

  /* ---------- Envelope + letter ---------- */
  function openLetter(done) {
    var env = $("#envelope"), flap = $("#envFlap"), seal = $("#envSeal");
    var paper = $("#letterPaper");
    var greeting = $("#letterGreeting"), paras = $$("#letterBody p"), sign = $("#letterSign"), close = $("#closeLetter");
    var inner = [greeting].concat(paras, [sign, close]);

    if (!hasGsap) {
      env.hidden = true; paper.hidden = false;
      if (done) done();
      return;
    }
    gsap.killTweensOf([env, flap, seal, paper].concat(inner));
    var tl = gsap.timeline({ onComplete: done });
    tl.to(seal, { opacity: 0, scale: 0.4, duration: d(0.3), ease: "power2.in" }, 0);
    tl.to(flap, { rotationX: 180, transformPerspective: 900, duration: d(0.8), ease: "power2.inOut" }, 0.1);
    tl.set(flap, { zIndex: 1 }, d(0.45));
    tl.to(env, { y: 24, opacity: 0, duration: d(0.6), ease: "power2.in" }, d(0.9));
    tl.add(function () {
      env.hidden = true;
      paper.hidden = false;
      gsap.set(inner, { opacity: 0, y: 8 });
    }, d(1.5));
    tl.fromTo(paper, { scaleY: 0.04, opacity: 0 }, { scaleY: 1, opacity: 1, duration: d(1), ease: "power3.out" }, d(1.5));
    tl.to(inner, { opacity: 1, y: 0, duration: d(0.7), stagger: reduce ? 0 : 0.2, ease: "power2.out" }, d(2.0));
  }

  function closeLetter(done) {
    var env = $("#envelope"), flap = $("#envFlap"), seal = $("#envSeal");
    var paper = $("#letterPaper");

    if (!hasGsap) {
      paper.hidden = true; env.hidden = false;
      if (done) done();
      return;
    }
    gsap.killTweensOf([env, flap, seal, paper]);
    var tl = gsap.timeline({ onComplete: done });
    tl.to(paper, { scaleY: 0.04, opacity: 0, duration: d(0.7), ease: "power3.in" }, 0);
    tl.add(function () {
      paper.hidden = true;
      env.hidden = false;
      gsap.set(env, { y: 24, opacity: 0 });
      gsap.set(flap, { zIndex: 1 });
    }, d(0.7));
    tl.to(env, { y: 0, opacity: 1, duration: d(0.6), ease: "power2.out" }, d(0.7));
    tl.to(flap, { rotationX: 0, duration: d(0.7), ease: "power2.inOut" }, d(1.1));
    tl.set(flap, { zIndex: 3 }, d(1.45));
    tl.to(seal, { opacity: 1, scale: 1, duration: d(0.4), ease: "back.out(2)" }, d(1.6));
  }

  /* ---------- Reset everything for "Replay" ---------- */
  function resetAll() {
    confetti.clear();

    if (window.ThumbelinaBouquet) {
      window.ThumbelinaBouquet.reset();
    }
    if (!hasGsap) return;
    gsap.killTweensOf("#stack");
    gsap.set("#story [data-anim]", { clearProps: "all" });
    gsap.set("#story [data-anim]", { opacity: 0 });
    if (stackCtl) stackCtl.reset();
    gsap.set(".cap", { clearProps: "all" });
    gsap.set(".cap", { opacity: 0 });
    gsap.set("[data-parallax]", { clearProps: "transform" });
    $$("#story [data-split] .w > span, #welcome [data-split] .w > span").forEach(function (s) {
      gsap.set(s, { yPercent: 115 });
    });
    gsap.set($("#openBtn"), { opacity: 0 });
    gsap.set($(".welcome .lead"), { opacity: 0 });
    gsap.set($$("[data-intro]", $("#welcome")), { opacity: 0 });

    // Letter back to the closed state
    var env = $("#envelope"), flap = $("#envFlap"), seal = $("#envSeal"), paper = $("#letterPaper");
    gsap.killTweensOf([env, flap, seal, paper]);
    gsap.set(env, { clearProps: "all" });
    gsap.set(flap, { clearProps: "all" });
    gsap.set(seal, { clearProps: "all" });
    gsap.set(paper, { clearProps: "all" });
    paper.hidden = true;
    env.hidden = false;
    env.setAttribute("aria-expanded", "false");
  }

  /* ---------- Swipeable polaroid stack ----------
     The top card can be dragged left/right (or tapped, or moved with the arrow keys).
     It flies off, then slides in behind the others. */
  var stackCtl = null;

  function initStack(container, onChange) {
    var cards = $$(".polaroid", container);
    var n = cards.length;
    if (!hasGsap || !n) return;

    var order = cards.map(function (c, i) { return i; }); // order[0] = card currently on top
    var BASE = [
      { x: 0,   y: 0,  r: -3, s: 1 },
      { x: 10,  y: 12, r: 4,  s: 0.965 },
      { x: -10, y: 22, r: -8, s: 0.93 }
    ];
    function pos(depth) { return BASE[Math.min(depth, BASE.length - 1)]; }
    function topCard() { return cards[order[0]]; }

    var busy = false;
    var drag = null;

    function layout(animate, skipIdx) {
      order.forEach(function (ci, depth) {
        if (ci === skipIdx) return;
        var p = pos(depth);
        var card = cards[ci];
        card.style.zIndex = n - depth;
        var vars = { x: p.x, y: p.y, rotation: p.r, scale: p.s, opacity: 1 };
        if (animate) gsap.to(card, Object.assign({ duration: d(0.6), ease: "power3.out", overwrite: "auto" }, vars));
        else gsap.set(card, vars);
      });
      if (onChange) onChange(order[0]);
    }

    function fling(dir) {
      if (busy || n < 2) return;
      busy = true;
      var ci = order[0];
      var card = cards[ci];
      order.push(order.shift());           // the top card goes to the back
      card.style.zIndex = n + 1;           // stays visually on top while it leaves
      layout(true, ci);                    // the rest move forward
      gsap.to(card, {
        x: dir * (container.offsetWidth * 1.1 + 60),
        y: "+=14",
        rotation: dir * 24,
        duration: d(0.45),
        ease: "power2.in",
        overwrite: "auto",
        onComplete: function () {
          var p = pos(n - 1);
          card.style.zIndex = 1;
          gsap.set(card, { x: p.x - dir * 36, y: p.y, rotation: p.r, scale: p.s, opacity: 0 });
          gsap.to(card, { x: p.x, opacity: 1, duration: d(0.55), ease: "power2.out" });
          busy = false;
        }
      });
    }

    function snapBack() {
      var card = topCard();
      var p = pos(0);
      gsap.to(card, { x: p.x, y: p.y, rotation: p.r, scale: p.s, duration: d(0.6), ease: "back.out(1.8)", overwrite: "auto" });
    }

    container.addEventListener("pointerdown", function (e) {
      if (busy || drag || n < 2) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (!topCard().contains(e.target)) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, vx: 0, lastX: e.clientX, lastT: performance.now(), moved: false };
      try { container.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      gsap.killTweensOf(topCard());
      container.classList.add("is-grabbing");
    });

    container.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0;
      var dy = e.clientY - drag.y0;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) drag.moved = true;
      var now = performance.now();
      var dt = Math.max(now - drag.lastT, 1);
      drag.vx = 0.8 * drag.vx + 0.2 * ((e.clientX - drag.lastX) / dt); // px per ms, smoothed
      drag.lastX = e.clientX; drag.lastT = now;
      drag.dx = dx;
      gsap.set(topCard(), { x: dx, y: dy * 0.35, rotation: pos(0).r + dx * 0.05 });
    });

    function release(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      var st = drag;
      drag = null;
      container.classList.remove("is-grabbing");
      try { container.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (cancelled) { snapBack(); return; }
      if (!st.moved) { fling(1); return; }                       // a plain tap also advances
      if (Math.abs(st.dx) > 70 || Math.abs(st.vx) > 0.5) fling((st.dx || st.vx) < 0 ? -1 : 1);
      else snapBack();
    }
    container.addEventListener("pointerup", function (e) { release(e, false); });
    container.addEventListener("pointercancel", function (e) { release(e, true); });

    container.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") { e.preventDefault(); fling(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); fling(-1); }
    });

    // Gentle lift on hover (mouse only)
    container.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || busy || drag) return;
      gsap.to(topCard(), { scale: 1.04, duration: 0.4, ease: "power2.out", overwrite: "auto" });
    });
    container.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse" || busy || drag) return;
      gsap.to(topCard(), { scale: 1, duration: 0.5, ease: "power2.out", overwrite: "auto" });
    });

    stackCtl = {
      // Fan the cards in, back to front
      intro: function (done) {
        order.slice().reverse().forEach(function (ci, i) {
          var depth = order.indexOf(ci);
          var p = pos(depth);
          gsap.fromTo(cards[ci], { y: p.y + 70, rotation: p.r - 14, opacity: 0, x: p.x, scale: p.s },
            { y: p.y, rotation: p.r, opacity: 1, duration: d(1.2), delay: reduce ? 0 : i * 0.18, ease: "power3.out",
              onComplete: i === n - 1 ? done : null });
        });
      },
      reset: function () {
        gsap.killTweensOf(cards);
        busy = false; drag = null;
        container.classList.remove("is-grabbing");
        order = cards.map(function (c, i) { return i; });
        layout(false);
        gsap.set(cards, { opacity: 0 }); // hidden until the section is revealed again
      }
    };
    layout(false);
    gsap.set(cards, { opacity: 0 });
  }

  window.Anim = {
    hasGsap: hasGsap,
    reduce: reduce,
    splitWords: splitWords,
    initFloaters: initFloaters,
    startFloaters: startFloaters,
    initParallax: initParallax,
    initStack: initStack,
    confetti: confetti,
    welcomeIntro: welcomeIntro,
    showStory: showStory,
    showWelcome: showWelcome,
    sections: sections,
    openLetter: openLetter,
    closeLetter: closeLetter,
    resetAll: resetAll
  };
})();
