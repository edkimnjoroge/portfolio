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



  /* ---------- Round 8 micro-transitions ---------- */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* 1+4 Squash press + sliding pill for EN/DE and Dark/Light */
  function syncSegPill(switcher) {
    if (!switcher) return;
    var pill = switcher.querySelector(".seg-pill");
    if (!pill) {
      pill = document.createElement("span");
      pill.className = "seg-pill";
      pill.setAttribute("aria-hidden", "true");
      switcher.insertBefore(pill, switcher.firstChild);
    }
    var active = switcher.querySelector(".active");
    if (!active) return;
    pill.style.width = active.offsetWidth + "px";
    pill.style.transform = "translateX(" + active.offsetLeft + "px)";
    if (!pill.classList.contains("is-ready")) pill.classList.add("is-ready");
  }
  function syncAllSegPills() {
    syncSegPill(document.getElementById("site-language-switcher"));
    syncSegPill(document.getElementById("site-theme-switcher"));
  }
  function initSegmented() {
    document.addEventListener("pointerdown", function (e) {
      var btn = e.target.closest && e.target.closest(".lang-btn,.theme-btn");
      if (!btn || reduced) return;
      btn.classList.remove("is-squash");
      void btn.offsetWidth;
      btn.classList.add("is-squash");
      btn.addEventListener("animationend", function () { btn.classList.remove("is-squash"); }, { once: true });
    });
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".lang-btn,.theme-btn")) {
        requestAnimationFrame(syncAllSegPills);
        setTimeout(syncAllSegPills, 80);
      }
    });
    if ("MutationObserver" in window) {
      /* Round 9: NEVER let this observer retrigger itself. syncSegPill
         mutates the DOM (creates .seg-pill, adds .is-ready); observing
         body subtree+class unfiltered made each sync schedule another,
         locking the main thread. Defences: (1) is-ready add is guarded
         in syncSegPill/syncTabPill, (2) mutations whose target is a pill
         are ignored here, (3) syncs are coalesced to one per frame. */
      var segSyncQueued = false;
      new MutationObserver(function (mutations) {
        var relevant = mutations.some(function (m) {
          var t = m.target;
          return !(t && t.classList &&
            (t.classList.contains("seg-pill") || t.classList.contains("tab-pill")));
        });
        if (!relevant || segSyncQueued) return;
        segSyncQueued = true;
        requestAnimationFrame(function () { segSyncQueued = false; syncAllSegPills(); });
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }
    window.addEventListener("resize", syncAllSegPills);
    syncAllSegPills();
    setTimeout(syncAllSegPills, 300);
  }

  /* 4b Tabs gliding underline pill */
  function syncTabPill() {
    var ul = document.querySelector(".resumo_fn_tabs .tab_header ul");
    if (!ul) return;
    var pill = ul.querySelector(".tab-pill");
    if (!pill) {
      pill = document.createElement("span");
      pill.className = "tab-pill";
      pill.setAttribute("aria-hidden", "true");
      ul.appendChild(pill);
    }
    var active = ul.querySelector("li.active a");
    if (!active) return;
    pill.style.width = active.offsetWidth + "px";
    pill.style.transform = "translate(" + active.offsetLeft + "px," +
      (active.offsetTop + active.offsetHeight + 2) + "px)";
    if (!pill.classList.contains("is-ready")) pill.classList.add("is-ready");
  }
  function initTabPill() {
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".resumo_fn_tabs .tab_header a,.lang-btn")) {
        requestAnimationFrame(syncTabPill);
        setTimeout(syncTabPill, 90);
      }
    });
    window.addEventListener("resize", syncTabPill);
    syncTabPill();
    setTimeout(syncTabPill, 350);
  }

  /* 3 Magnetic primary CTAs: gentle pull, max ~6px, spring back.
     Fine pointers only; touch and reduced-motion never see it. */
  function initMagnetic() {
    if (reduced || !finePointer) return;
    var targets = document.querySelectorAll(
      ".resumo_fn_cv_btn a, #send_message, .resumo_fn_right .right_bottom a");
    targets.forEach(function (el) {
      el.classList.add("magnetic");
      var raf = null;
      el.addEventListener("pointermove", function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          var r = el.getBoundingClientRect();
          var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
          var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
          var clamp = function (v) { return Math.max(-6, Math.min(6, v)); };
          el.classList.remove("is-returning");
          el.style.transform = "translate(" + clamp(dx * 6) + "px," + clamp(dy * 4) + "px)";
        });
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.classList.add("is-returning");
        el.style.transform = "";
      });
    });
  }

  /* 6 Button to progress. Contact form has NO backend: existing handler
     (init.js) opens the visitor's mail client via mailto and shows
     "Your email client should open...". This only mirrors that honestly:
     progress -> "Email app opening...", never "sent". Empty fields ->
     error state; the existing empty notice still shows. */
  function progressButton(el, doneText, restoreText) {
    if (!el || el._progressBusy) return;
    el._progressBusy = true;
    var bar = document.createElement("span");
    bar.className = "btn-progress";
    bar.setAttribute("aria-hidden", "true");
    el.appendChild(bar);
    el.classList.remove("is-done", "is-error");
    requestAnimationFrame(function () { el.classList.add("is-progress"); });
    setTimeout(function () {
      el.classList.remove("is-progress");
      el.classList.add("is-done");
      setButtonLabel(el, doneText);
      setTimeout(function () {
        el.classList.remove("is-done");
        if (bar.parentNode) bar.parentNode.removeChild(bar);
        setButtonLabel(el, restoreText());
        el._progressBusy = false;
      }, reduced ? 400 : 2000);
    }, reduced ? 60 : 900);
  }
  function setButtonLabel(el, text) {
    var span = el.querySelector("span:not(.icon):not(.btn-progress)");
    if (span) { span.textContent = text; return; }
    var node = null;
    el.childNodes.forEach(function (n) { if (n.nodeType === 3 && n.textContent.trim()) node = n; });
    if (node) node.textContent = text;
    else el.insertBefore(document.createTextNode(text), el.firstChild);
  }
  function initProgressButtons() {
    var send = document.getElementById("send_message");
    if (send) {
      send.addEventListener("click", function () {
        var de = currentLang() === "de";
        var name = (document.getElementById("name") || {}).value || "";
        var email = (document.getElementById("email") || {}).value || "";
        var message = (document.getElementById("message") || {}).value || "";
        if (!name.trim() || !email.trim() || !message.trim()) {
          if (send._progressBusy) return;
          send._progressBusy = true;
          var bar = document.createElement("span");
          bar.className = "btn-progress";
          bar.setAttribute("aria-hidden", "true");
          send.appendChild(bar);
          requestAnimationFrame(function () { send.classList.add("is-error"); });
          setTimeout(function () {
            send.classList.remove("is-error");
            if (bar.parentNode) bar.parentNode.removeChild(bar);
            send._progressBusy = false;
          }, 1600);
          return;
        }
        progressButton(send,
          de ? "E-Mail-App wird geöffnet…" : "Email app opening…",
          function () {
            var c = window.siteContent && window.siteContent[currentLang()];
            return (c && c.contact && c.contact.submitButton) || "Email Edwin";
          });
      });
    }
    var cv = document.querySelector(".resumo_fn_cv_btn a");
    if (cv) {
      cv.addEventListener("click", function () {
        var de = currentLang() === "de";
        progressButton(cv,
          de ? "Download gestartet" : "Download started",
          function () {
            var c = window.siteContent && window.siteContent[currentLang()];
            return (c && c.home && c.home.ctas && c.home.ctas.primary) || "Download CV";
          });
      });
    }
  }

  /* 8 Search expand/collapse chrome (filtering itself lives in app.js) */
  function initSearchExpand() {
    var wrap = document.getElementById("portfolio-search-wrap");
    var toggle = document.getElementById("portfolio-search-toggle");
    var input = document.getElementById("portfolio-search-input");
    if (!wrap || !toggle || !input) return;
    function setExpanded(open) {
      wrap.classList.toggle("is-expanded", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    toggle.addEventListener("click", function () {
      var open = !wrap.classList.contains("is-expanded");
      setExpanded(open);
      if (open) input.focus();
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        setExpanded(false);
        toggle.focus();
      }
    });
    input.addEventListener("blur", function () {
      if (!input.value) setTimeout(function () { setExpanded(false); }, 150);
    });
    if (input.value) setExpanded(true);
  }

  /* 5b Gallery images already cached: mark loaded immediately */
  function initGalleryFade() {
    /* Round 9 audit: observes childList only (no attributes), so the
       is-loaded class adds below cannot retrigger it. Safe. */
    if (!("MutationObserver" in window)) return;
    new MutationObserver(function () {
      document.querySelectorAll(".portfolio_gallery_image_button img:not(.is-loaded)")
        .forEach(function (img) { if (img.complete) img.classList.add("is-loaded"); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  function init() { initReveal(); initNavHighlight(); initBackToTop(); initTyping(); initHero();
    initSegmented(); initTabPill(); initMagnetic(); initProgressButtons(); initSearchExpand(); initGalleryFade(); }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
})();
