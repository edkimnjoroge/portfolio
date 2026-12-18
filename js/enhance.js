/* Round 2 enhancements: reveal, nav highlight, typing rotator, Three.js hero.
   Everything degrades gracefully: no WebGL / no CDN / reduced motion = plain site. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    if (reduced || !("IntersectionObserver" in window)) return;
    var targets = document.querySelectorAll(
      "#about .resumo_fn_main_title, #about .resumo_fn_tabs, #portfolio .resumo_fn_main_title, #contact .resumo_fn_main_title, #contact .contact_form"
    );
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (t) { t.classList.add("reveal"); io.observe(t); });
  }

  /* ---------- Active nav highlight ---------- */
  function initNavHighlight() {
    if (!("IntersectionObserver" in window)) return;
    var links = {};
    document.querySelectorAll("#nav ul li a[href^='#']").forEach(function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.toggle("active", k === e.target.id); });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    ["home", "about", "portfolio", "contact"].forEach(function (id) {
      var s = document.getElementById(id);
      if (s) io.observe(s);
    });
  }

  /* ---------- Back to top ---------- */
  function initBackToTop() {
    var btn = document.getElementById("back-to-top");
    if (!btn) return;
    btn.hidden = false;
    window.addEventListener("scroll", function () {
      btn.classList.toggle("is-visible", window.scrollY > 600);
    }, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  }

  /* ---------- Typing rotator (replaces old typed.js capture; follows language) ---------- */
  function currentLang() {
    try { return window.localStorage.getItem("edkimnjoroge-language") === "de" ? "de" : "en"; }
    catch (e) { return "en"; }
  }
  function phrases() {
    var lang = currentLang();
    var c = window.siteContent && (window.siteContent[lang] || window.siteContent.en);
    return (c && c.home && c.home.typedPhrases) || ["Edwin Njoroge", "Full-Stack Developer"];
  }
  function initTyping() {
    var host = document.querySelector(".animated_title");
    if (!host) return;
    var out = document.createElement("span");
    out.className = "typed-out";
    var cursor = document.createElement("span");
    cursor.className = "typed-cursor";
    cursor.setAttribute("aria-hidden", "true");
    host.appendChild(out);
    host.appendChild(cursor);
    var list = phrases(), idx = 0, timer = null;
    function showStatic() { out.textContent = list[1] || list[0]; }
    function type() {
      var text = list[idx % list.length], i = 0;
      (function step() {
        out.textContent = text.slice(0, ++i);
        if (i < text.length) { timer = setTimeout(step, 45); }
        else {
          timer = setTimeout(function erase() {
            out.textContent = text.slice(0, --i);
            if (i > 0) { timer = setTimeout(erase, 22); }
            else { idx++; timer = setTimeout(type, 250); }
          }, 2400);
        }
      })();
    }
    function restart() {
      clearTimeout(timer);
      list = phrases(); idx = 0;
      if (reduced) { showStatic(); } else { type(); }
    }
    restart();
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".lang-btn")) setTimeout(restart, 60);
    });
  }

  /* ---------- Three.js hero: particle network, palette colours only ---------- */
  function initHero() {
    var canvas = document.getElementById("hero-canvas");
    var section = document.getElementById("home");
    if (!canvas || !section || typeof window.THREE === "undefined") return;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false });
    } catch (e) { return; }
    var isMobile = window.innerWidth < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = 14;

    var count = isMobile ? 70 : 140;
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    /* Light theme needs darker, more opaque marks to read on white; dark
       theme keeps the softer gold/teal. Recolour live on theme toggle. */
    var pointMat = new THREE.PointsMaterial({ transparent: true });
    var wireMat = new THREE.LineBasicMaterial({ transparent: true });
    function applyTheme() {
      var light = document.body.classList.contains("light");
      pointMat.color.setHex(light ? 0x8a6420 : 0xc9a86a);
      pointMat.size = light ? 0.13 : 0.09;
      pointMat.opacity = light ? 0.95 : 0.85;
      wireMat.color.setHex(light ? 0x0f4353 : 0x3f7d8c);
      wireMat.opacity = light ? 0.55 : 0.35;
    }
    applyTheme();
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".theme-btn")) setTimeout(applyTheme, 60);
    });
    var points = new THREE.Points(geo, pointMat);
    scene.add(points);

    var wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(4.6, 1)),
      wireMat
    );
    wire.position.set(6.5, 1.5, -2);
    scene.add(wire);

    var mouseX = 0, mouseY = 0;
    section.addEventListener("pointermove", function (e) {
      var r = section.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouseY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });

    function resize() {
      var w = section.clientWidth, h = section.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize);

    var running = true, raf = null;
    function frame(t) {
      if (!running) return;
      points.rotation.y = t * 0.00003;
      points.rotation.x = mouseY * 0.08;
      wire.rotation.y = t * 0.00012;
      wire.rotation.x = t * 0.00007;
      camera.position.x += (mouseX * 1.2 - camera.position.x) * 0.04;
      camera.position.y += (-mouseY * 0.8 - camera.position.y) * 0.04;
      camera.lookAt(scene.position);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && running) raf = requestAnimationFrame(frame); }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; }

    if (reduced) { renderer.render(scene, camera); return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting && !document.hidden;
        if (running) start(); else stop();
      }).observe(section);
    }
    document.addEventListener("visibilitychange", function () {
      running = !document.hidden;
      if (running) start(); else stop();
    });
    start();
  }


  /* ---------- Carousel width refresh on layout shift ----------
     Body.scrolled widens the left column (56% -> 68%) with a .5s transition;
     Owl caches stage width at init, leaving a stale-width peek/clip. Refresh
     after the transition whenever the class toggles. */
  function initCarouselRefresh() {
    if (!window.jQuery || !("MutationObserver" in window)) return;
    var timer = null, wasScrolled = document.body.classList.contains("scrolled");
    new MutationObserver(function () {
      var isScrolled = document.body.classList.contains("scrolled");
      if (isScrolled === wasScrolled) return;
      wasScrolled = isScrolled;
      clearTimeout(timer);
      timer = setTimeout(function () {
        var $c = window.jQuery("#portfolio-carousel");
        if ($c.hasClass("owl-loaded")) $c.trigger("refresh.owl.carousel");
      }, 560);
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  function init() { initCarouselRefresh(); initReveal(); initNavHighlight(); initBackToTop(); initTyping(); initHero(); }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
})();
