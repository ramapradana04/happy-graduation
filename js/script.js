/* ==========================================================
   SCRIPT: wires the config to the page and handles interactions.
   Animations themselves live in animations.js.
   ========================================================== */
(function () {
  "use strict";

  var C = window.SURPRISE_CONFIG || {};
  var A = window.Anim;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  var state = { opened: false, letterOpen: false, letterBusy: false };

  /* ---------- 1. Fill the page from config ---------- */
  function get(path) {
    return path.split(".").reduce(function (o, k) { return o && o[k]; }, C);
  }

  // Soft pink gradient with a small flower, used if the photo file is missing
  var PLACEHOLDER = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#E7CEC8"/><stop offset="1" stop-color="#D9B8B0"/></linearGradient></defs>' +
    '<rect width="800" height="1000" fill="url(#g)"/>' +
    '<g transform="translate(400 470)" fill="#FFFEFA" fill-opacity="0.85">' +
    '<ellipse cy="-70" rx="46" ry="76"/><ellipse cy="-70" rx="46" ry="76" transform="rotate(72)"/>' +
    '<ellipse cy="-70" rx="46" ry="76" transform="rotate(144)"/><ellipse cy="-70" rx="46" ry="76" transform="rotate(216)"/>' +
    '<ellipse cy="-70" rx="46" ry="76" transform="rotate(288)"/></g>' +
    '<circle cx="400" cy="470" r="32" fill="#C6A66B"/></svg>'
  );

  function applyConfig() {
    $$("[data-text]").forEach(function (el) {
      var value = get(el.getAttribute("data-text"));
      if (typeof value === "string") el.textContent = value;
    });

    // Photo stack with graceful fallback for each image
    var images = (C.images && C.images.length) ? C.images : [{}];
    var stack = $("#stack");
    var dots = $("#stackDots");
    stack.textContent = "";
    dots.textContent = "";
    images.forEach(function (im) {
      var fig = document.createElement("figure");
      fig.className = "polaroid";
      var tape = document.createElement("span");
      tape.className = "polaroid__tape";
      tape.setAttribute("aria-hidden", "true");
      var img = document.createElement("img");
      img.width = 800; img.height = 1000;
      img.decoding = "async";
      img.draggable = false;
      img.alt = im.alt || "";
      img.onerror = function () { img.onerror = null; img.src = PLACEHOLDER; };
      img.src = im.src || PLACEHOLDER;
      var cap = document.createElement("figcaption");
      cap.textContent = im.caption || "";
      fig.appendChild(tape); fig.appendChild(img); fig.appendChild(cap);
      stack.appendChild(fig);
      dots.appendChild(document.createElement("span"));
    });
    if (images.length < 2) { dots.hidden = true; $(".stack-hint").hidden = true; }

    // Letter
    var L = C.letter || {};
    $("#letterGreeting").textContent = L.greeting || "";
    $("#letterSign").textContent = L.signature || "";
    $("#closeLetter").textContent = L.closeLabel || "Close";
    var body = $("#letterBody");
    body.textContent = "";
    (L.paragraphs || []).forEach(function (text) {
      var p = document.createElement("p");
      p.textContent = text;
      body.appendChild(p);
    });
  }

  /* ---------- 2. Music (optional, never required) ---------- */
  var musicBtn = $("#musicBtn");
  var audio = null;
  var wasPlayingBeforeHide = false;

  function setPlayingUI(on) {
    musicBtn.classList.toggle("is-playing", on);
    musicBtn.setAttribute("aria-pressed", on ? "true" : "false");
    musicBtn.setAttribute("aria-label", on ? "Jeda musik" : "Putar musik");
  }

  function playMusic() {
    if (!audio) return;
    var promise = audio.play();
    if (promise && promise.then) {
      promise.then(function () {
        musicBtn.hidden = false;
        setPlayingUI(true);
      }).catch(function (err) {
        // Autoplay blocked: show the button so the visitor can start it manually.
        // Any other error (e.g. file missing): keep the button hidden.
        if (err && err.name === "NotAllowedError") {
          musicBtn.hidden = false;
          setPlayingUI(false);
        } else {
          musicBtn.hidden = true;
        }
      });
    }
  }

  function initMusic() {
    var M = C.music;
    if (!M || !M.src) return;
    audio = new Audio();
    audio.loop = true;
    audio.preload = "none";
    audio.volume = typeof M.volume === "number" ? M.volume : 0.4;
    audio.addEventListener("error", function () {
      musicBtn.hidden = true;
      audio = null;
    });

    musicBtn.addEventListener("click", function () {
      if (!audio) return;
      if (audio.paused) playMusic();
      else { audio.pause(); setPlayingUI(false); }
    });

    // Be polite: pause when the tab is hidden, resume when it's back
    document.addEventListener("visibilitychange", function () {
      if (!audio) return;
      if (document.hidden) {
        wasPlayingBeforeHide = !audio.paused;
        audio.pause();
      } else if (wasPlayingBeforeHide && state.opened) {
        audio.play().catch(function () { setPlayingUI(false); });
      }
    });
  }

  function startMusic() {
    if (!audio) return;
    if (!audio.getAttribute("src")) audio.src = C.music.src; // loads only after the click
    playMusic();
  }

  function stopMusic() {
    if (!audio) return;
    audio.pause();
    try { audio.currentTime = 0; } catch (e) { /* not seekable yet */ }
    setPlayingUI(false);
    musicBtn.hidden = true;
  }

  /* ---------- 3. Reveal sections as the visitor scrolls ---------- */
  var observer = null;
  var revealed = {};
  var SECTION_IDS = ["celebrate", "photo", "letter", "thumbelina", "closing"];

  function armObserver() {
    revealed = {};
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        observer.unobserve(entry.target);
        if (revealed[id]) return;
        revealed[id] = true;
        if (A.sections[id]) A.sections[id]();
      });
    }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
    SECTION_IDS.forEach(function (id) { observer.observe(document.getElementById(id)); });
  }

  /* ---------- 4. Open the surprise / replay ---------- */
  function openSurprise() {
    if (state.opened) return;
    state.opened = true;
    $("#openBtn").disabled = true;
    startMusic(); // must run inside the click so mobile browsers allow audio
    A.showStory(function () {
      armObserver();
    });
  }

  function replay() {
    if (!state.opened) return;
    var wait = A.reduce ? 0 : 900;
    window.scrollTo({ top: 0, behavior: A.reduce ? "auto" : "smooth" });
    setTimeout(function () {
      stopMusic();
      if (observer) observer.disconnect();
      A.showWelcome(function () {
        state.opened = false;
        state.letterOpen = false;
        state.letterBusy = false;
        $("#letterHint").hidden = false;
        $("#openBtn").disabled = false;
      });
    }, wait);
  }

  /* ---------- 5. Letter ---------- */
  function initLetter() {
    var env = $("#envelope");
    var paper = $("#letterPaper");
    var hint = $("#letterHint");

    env.addEventListener("click", function () {
      if (state.letterBusy || state.letterOpen) return;
      state.letterBusy = true;
      hint.hidden = true; // the "tap the envelope" hint isn't needed while the letter is open
      env.setAttribute("aria-expanded", "true");
      A.openLetter(function () {
        state.letterBusy = false;
        state.letterOpen = true;
        paper.focus({ preventScroll: true });
        paper.scrollIntoView({ behavior: A.reduce ? "auto" : "smooth", block: "center" });
      });
    });

    $("#closeLetter").addEventListener("click", function () {
      if (state.letterBusy || !state.letterOpen) return;
      state.letterBusy = true;
      A.closeLetter(function () {
        state.letterBusy = false;
        state.letterOpen = false;
        hint.hidden = false;
        env.setAttribute("aria-expanded", "false");
        env.focus({ preventScroll: true });
      });
    });
  }

  /* ---------- 6. Loading screen, then begin ---------- */
  function begin() {
    A.initFloaters($("#fx"));
    A.startFloaters();
    A.welcomeIntro();
  }

  function hideLoader() {
    var loader = $("#loader");
    function done() { loader.remove(); begin(); }
    if (A.hasGsap) {
      gsap.to(loader, { opacity: 0, duration: A.reduce ? 0.01 : 0.9, ease: "power2.inOut", onComplete: done });
    } else {
      done();
    }
  }

  function init() {
    applyConfig();

    // Split headings into words and park them out of view until revealed
    $$("[data-split]").forEach(function (el) {
      var words = A.splitWords(el);
      if (A.hasGsap) gsap.set(words, { yPercent: 115 });
    });

    A.confetti.init($("#confetti"));
    A.initParallax();
    A.initStack($("#stack"), function (topIndex) {
      $$("#stackDots span").forEach(function (dot, i) { dot.classList.toggle("is-active", i === topIndex); });
    });
    initMusic();
    initLetter();

    $("#openBtn").addEventListener("click", openSurprise);
    $("#replayBtn").addEventListener("click", replay);

    // Wait for the page, fonts (max 2.5s) and a short minimum so the loader doesn't flash
    var loaded = new Promise(function (resolve) {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", resolve);
    });
    var fonts = (document.fonts && document.fonts.ready)
      ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 2500); })])
      : Promise.resolve();
    var minimum = new Promise(function (r) { setTimeout(r, A.reduce ? 0 : 900); });

    Promise.all([loaded, fonts, minimum]).then(hideLoader);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
