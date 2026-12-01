(function () {
  var scene = document.querySelector("[data-art-scene]");
  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  var reduceMotion = motionQuery.matches;

  function revealElements() {
    var elements = document.querySelectorAll(".reveal-on-scroll");

    if (reduceMotion || !("IntersectionObserver" in window)) {
      elements.forEach(function (element) {
        element.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var el = entry.target;
            el.classList.add("is-visible");
            window.setTimeout(function () {
              el.style.transitionDelay = "";
            }, 850);
            observer.unobserve(el);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -5% 0px",
      }
    );

    elements.forEach(function (element, index) {
      element.style.transitionDelay = Math.min((index % 4) * 55, 165) + "ms";
      observer.observe(element);
    });
  }

  function bindPublicationFilters() {
    var filterBar = document.querySelector("[data-pub-filters]");
    var grid = document.querySelector("[data-paper-grid]");
    if (!filterBar || !grid) {
      return;
    }

    var buttons = filterBar.querySelectorAll("[data-filter]");
    var cards = grid.querySelectorAll(".art-paper");

    filterBar.addEventListener("click", function (event) {
      var btn = event.target && event.target.closest ? event.target.closest("[data-filter]") : null;
      if (!btn) {
        return;
      }

      var filter = btn.getAttribute("data-filter") || "all";
      buttons.forEach(function (item) {
        var active = item === btn;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", active ? "true" : "false");
      });

      grid.classList.toggle("is-filtered", filter !== "all");

      cards.forEach(function (card) {
        var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
        var match = filter === "all" || tags.indexOf(filter) !== -1;
        card.classList.toggle("is-filtered-out", !match);
        if (match) {
          card.classList.add("is-visible");
          card.style.transitionDelay = "";
        }
      });
    });
  }

  function bindActiveSectionNav() {
    var navLinks = document.querySelectorAll('.greedy-nav a[href^="#"]');
    if (!navLinks.length || !("IntersectionObserver" in window)) {
      return;
    }

    var sectionIds = ["about-me", "publications", "honors-and-awards", "educations", "internships"];
    var sections = sectionIds
      .map(function (id) {
        return document.getElementById(id);
      })
      .filter(Boolean);

    function setActive(activeId) {
      navLinks.forEach(function (link) {
        var href = link.getAttribute("href");
        var isHomeItem = link.parentElement && link.parentElement.classList.contains("masthead__menu-home-item");
        if (isHomeItem) {
          return;
        }
        link.classList.toggle("is-active", href === "#" + activeId);
      });
    }

    function updateOnScroll() {
      var scrollY = window.scrollY || window.pageYOffset;
      if (scrollY < 180) {
        setActive("about-me");
        return;
      }
      var current = "about-me";
      var triggerLine = scrollY + window.innerHeight * 0.34;
      for (var i = 0; i < sections.length; i++) {
        var sec = sections[i];
        var top = sec.getBoundingClientRect().top + scrollY;
        if (top <= triggerLine) {
          current = sec.id;
        }
      }
      setActive(current);
    }

    window.addEventListener("scroll", updateOnScroll, { passive: true });
    updateOnScroll();
  }

  function bindInteractiveCursorAndParallax() {
    if (reduceMotion || !finePointerQuery.matches) {
      return;
    }

    var cursorGlow = document.querySelector("[data-cursor-glow]");
    var cursorRing = cursorGlow ? cursorGlow.querySelector(".art-cursor-glow__ring") : null;
    var cursorDot = cursorGlow ? cursorGlow.querySelector(".art-cursor-glow__dot") : null;
    var cursorAmbient = document.querySelector("[data-cursor-ambient]");
    var depthTargets = scene ? scene.querySelectorAll("[data-depth]") : [];
    var spotlightCards = document.querySelectorAll(".art-paper, .art-info-card");

    var hasMoved = false;
    var visible = false;
    var rafId = null;
    var lastTime = 0;

    var target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.35 };
    var dotPos = { x: target.x, y: target.y };
    var ringPos = { x: target.x, y: target.y };
    var ambientPos = { x: target.x, y: target.y };

    var heroTarget = { x: 0, y: 0 };
    var heroCurrent = { x: 0, y: 0 };

    function setVisibility(nextVisible) {
      if (visible === nextVisible) {
        return;
      }
      visible = nextVisible;
      var value = visible ? "1" : "0";
      if (cursorGlow) {
        cursorGlow.style.opacity = value;
      }
      if (cursorAmbient) {
        cursorAmbient.style.opacity = value;
      }
    }

    function step(now) {
      var dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;

      var dotAlpha = 1 - Math.exp(-38 * dt);
      var ringAlpha = 1 - Math.exp(-15 * dt);
      var ambientAlpha = 1 - Math.exp(-8 * dt);
      var heroAlpha = 1 - Math.exp(-9 * dt);

      dotPos.x += (target.x - dotPos.x) * dotAlpha;
      dotPos.y += (target.y - dotPos.y) * dotAlpha;

      ringPos.x += (target.x - ringPos.x) * ringAlpha;
      ringPos.y += (target.y - ringPos.y) * ringAlpha;

      ambientPos.x += (target.x - ambientPos.x) * ambientAlpha;
      ambientPos.y += (target.y - ambientPos.y) * ambientAlpha;

      heroCurrent.x += (heroTarget.x - heroCurrent.x) * heroAlpha;
      heroCurrent.y += (heroTarget.y - heroCurrent.y) * heroAlpha;

      if (cursorDot) {
        cursorDot.style.transform =
          "translate3d(" + dotPos.x.toFixed(2) + "px, " + dotPos.y.toFixed(2) + "px, 0)";
      }
      if (cursorRing) {
        cursorRing.style.transform =
          "translate3d(" + ringPos.x.toFixed(2) + "px, " + ringPos.y.toFixed(2) + "px, 0)";
      }
      if (cursorAmbient) {
        cursorAmbient.style.transform =
          "translate3d(" + ambientPos.x.toFixed(1) + "px, " + ambientPos.y.toFixed(1) + "px, 0)";
      }

      var isWideHero = window.innerWidth > 1120;
      for (var i = 0; i < depthTargets.length; i++) {
        var el = depthTargets[i];
        if (!isWideHero) {
          el.style.transform = "";
          continue;
        }
        var depth = Number(el.getAttribute("data-depth")) || 0;
        var px = heroCurrent.x * depth;
        var py = heroCurrent.y * depth;
        el.style.transform =
          "translate3d(" + px.toFixed(2) + "px, " + py.toFixed(2) + "px, 0)";
      }

      var cursorRemaining =
        Math.abs(target.x - ambientPos.x) +
        Math.abs(target.y - ambientPos.y) +
        Math.abs(target.x - ringPos.x) +
        Math.abs(target.y - ringPos.y);
      var heroRemaining =
        Math.abs(heroTarget.x - heroCurrent.x) + Math.abs(heroTarget.y - heroCurrent.y);

      if (cursorRemaining > 0.15 || heroRemaining > 0.002) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = null;
        lastTime = 0;
      }
    }

    function scheduleStep() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(step);
      }
    }

    window.addEventListener(
      "pointermove",
      function (event) {
        if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") {
          return;
        }

        target.x = event.clientX;
        target.y = event.clientY;

        if (!hasMoved) {
          hasMoved = true;
          dotPos.x = ringPos.x = ambientPos.x = target.x;
          dotPos.y = ringPos.y = ambientPos.y = target.y;
        }

        setVisibility(true);

        if (scene && window.innerWidth > 1120) {
          var rect = scene.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < window.innerHeight) {
            var nx = Math.max(-0.6, Math.min(0.6, (event.clientX - rect.left) / rect.width - 0.5));
            var ny = Math.max(-0.6, Math.min(0.6, (event.clientY - rect.top) / rect.height - 0.5));
            heroTarget.x = nx;
            heroTarget.y = ny;
          } else {
            heroTarget.x = 0;
            heroTarget.y = 0;
          }
        }

        if (cursorGlow && event.target && event.target.closest) {
          var interactive = event.target.closest("a, button, [role='button'], [role='tab']");
          cursorGlow.classList.toggle("is-interactive", Boolean(interactive));
        }

        scheduleStep();
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      function () {
        if (cursorGlow) {
          cursorGlow.classList.add("is-pressed");
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerup",
      function () {
        if (cursorGlow) {
          cursorGlow.classList.remove("is-pressed");
        }
      },
      { passive: true }
    );

    document.documentElement.addEventListener("pointerleave", function () {
      setVisibility(false);
      heroTarget.x = 0;
      heroTarget.y = 0;
      if (cursorGlow) {
        cursorGlow.classList.remove("is-interactive", "is-pressed");
      }
      scheduleStep();
    });

    window.addEventListener("blur", function () {
      setVisibility(false);
      if (cursorGlow) {
        cursorGlow.classList.remove("is-interactive", "is-pressed");
      }
    });

    spotlightCards.forEach(function (card) {
      card.addEventListener(
        "pointermove",
        function (event) {
          var rect = card.getBoundingClientRect();
          var x = event.clientX - rect.left;
          var y = event.clientY - rect.top;
          card.style.setProperty("--spot-x", x.toFixed(1) + "px");
          card.style.setProperty("--spot-y", y.toFixed(1) + "px");
        },
        { passive: true }
      );
    });
  }

  revealElements();
  bindPublicationFilters();
  bindActiveSectionNav();
  bindInteractiveCursorAndParallax();
})();
