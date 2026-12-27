/* ==========================================================================
   BUKVA ZAKONA — Shared Client-Side Controller (Pure Vanilla JS)
   Zero i18n.js dependency: language is native in static HTML (<html lang>).
   Works seamlessly on both the flagship homepage and every service page.
   ========================================================================== */

(() => {
  "use strict";

  const WA_NUMBER = "77780044040";
  const EMAIL_ADDR = "bukvazakona2019@bk.ru";
  const MRP_2026 = 4325;

  const isKZ = document.documentElement.lang.toLowerCase().startsWith("kk");
  const UI = isKZ
    ? {
        mrp: "АЕК",
        capNone: "Бекітілген сома",
        capInd: "43 250 000 ₸ (10 000 АЕК)",
        capCo: "86 500 000 ₸ (20 000 АЕК)",
        copiedOk: "Мәтін алмасу буферіне көшірілді.",
        copiedFail: "Автоматты көшіру мүмкін болмады — мәтінді жоғарыдан белгілеңіз.",
        msgHead: "Сәлеметсіз бе! BUKVA ZAKONA сайтынан өтініш:",
        msgLabels: { name: "Аты", phone: "Телефон", topic: "Тақырып", desc: "Мәселе" },
        calcTopic: "Сотта өкілдік ету",
        calcNote: (s) => `Мемлекеттік баж есебі: ${s}. Іс бойынша кеңес алғым келеді.`,
      }
    : {
        mrp: "МРП",
        capNone: "Фиксированная сумма",
        capInd: "43 250 000 ₸ (10 000 МРП)",
        capCo: "86 500 000 ₸ (20 000 МРП)",
        copiedOk: "Текст скопирован в буфер обмена.",
        copiedFail: "Не удалось скопировать автоматически — выделите текст выше.",
        msgHead: "Здравствуйте! Обращение с сайта BUKVA ZAKONA:",
        msgLabels: { name: "Имя", phone: "Телефон", topic: "Задача", desc: "Ситуация" },
        calcTopic: "Представительство в суде",
        calcNote: (s) => `Предварительный расчёт госпошлины: ${s}. Нужна оценка перспектив иска.`,
      };

  let lastCalcSummary = "";
  let preparedMessageText = "";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const formatKZT = (num) => {
    const rounded = Math.round(num);
    return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₸`;
  };

  /* ------------------------------------------------------------------------
     1. Responsive Header Width Measurement (no hard-coded breakpoint)
     ------------------------------------------------------------------------ */
  function initNavbar() {
    const header = $(".site-header");
    const inner = $(".header-inner");
    const menu = $("#site-menu");
    if (!header || !inner || !menu) return;

    let wasCollapsedWidth = 0;

    const syncLayout = () => {
      const wasOpen =
        menu.hasAttribute("popover") &&
        (() => {
          try {
            return menu.matches(":popover-open");
          } catch {
            return false;
          }
        })();

      header.classList.add("is-measuring", "is-wide");
      menu.removeAttribute("popover");

      const fits = inner.scrollWidth <= inner.clientWidth + 1;

      if (!fits) {
        header.classList.remove("is-wide");
        menu.setAttribute("popover", "auto");
        wasCollapsedWidth = header.getBoundingClientRect().width;
        if (wasOpen && typeof menu.showPopover === "function") {
          try {
            menu.showPopover();
          } catch {
            /* ignore */
          }
        }
      }

      requestAnimationFrame(() => header.classList.remove("is-measuring"));
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (header.classList.contains("is-wide") || w > wasCollapsedWidth + 8 || w === 0) {
          syncLayout();
        }
      }
    });

    ro.observe(header);
    ro.observe(menu);

    menu.addEventListener("click", (e) => {
      const link = e.target.closest("a");
      if (link && menu.hasAttribute("popover") && typeof menu.hidePopover === "function") {
        try {
          menu.hidePopover();
        } catch {
          /* ignore */
        }
      }
    });

    document.fonts?.ready.then(syncLayout);
    syncLayout();
  }

  /* ------------------------------------------------------------------------
     2. Active Anchor Indicator on Homepage Scroll
     ------------------------------------------------------------------------ */
  function initScrollSpy() {
    const links = $$('#site-menu a[href^="#"]');
    if (!links.length) return;
    const sections = links
      .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
      .filter(Boolean);
    if (!("IntersectionObserver" in window) || !sections.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          links.forEach((a) => {
            if (a.getAttribute("href") === `#${id}`) a.setAttribute("aria-current", "page");
            else a.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-25% 0px -60% 0px" }
    );

    sections.forEach((sec) => io.observe(sec));
  }

  /* ------------------------------------------------------------------------
     3. Accessible Practice Tabs (Selection follows focus + hidden="until-found")
     ------------------------------------------------------------------------ */
  function initTabs() {
    const tablist = $("#segment-tablist");
    if (!tablist) return;
    const tabs = $$('[role="tab"]', tablist);
    const panels = $$('[role="tabpanel"]', $("#tasks"));

    const selectTab = (tab, moveFocus = false) => {
      tabs.forEach((t) => {
        const isSel = t === tab;
        t.setAttribute("aria-selected", isSel ? "true" : "false");
        t.tabIndex = isSel ? 0 : -1;
      });
      panels.forEach((p) => {
        if (p.getAttribute("aria-labelledby") === tab.id) p.removeAttribute("hidden");
        else p.setAttribute("hidden", "until-found");
      });
      if (moveFocus) tab.focus();
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight") next = tabs[(idx + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(idx - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          selectTab(next, true);
        }
      });
    });

    panels.forEach((panel) => {
      panel.addEventListener("beforematch", () => {
        const tab = document.getElementById(panel.getAttribute("aria-labelledby"));
        if (tab) selectTab(tab);
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Case Filters & Native Light-Dismiss <dialog> (reads data attributes)
     ------------------------------------------------------------------------ */
  function initCasesAndDialog() {
    const buttons = $$(".filter-chip");
    const items = $$("#cases-list .case-item");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;
        buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        items.forEach((item) => {
          item.hidden = filter !== "all" && item.dataset.filter !== filter;
        });
      });
    });

    const dialog = $("#case-dialog");
    if (!dialog) return;

    $$("[data-open-case]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const article = trigger.closest(".case-item");
        if (!article) return;

        $("#dialog-tag").textContent = article.dataset.tag || "";
        $("#dialog-title").textContent = article.dataset.title || "";
        $("#dialog-summary").textContent = article.dataset.summary || "";
        $("#dialog-note").textContent = article.dataset.note || "";

        const stepsList = $("#dialog-steps");
        stepsList.innerHTML = "";
        (article.dataset.steps || "")
          .split("|")
          .filter(Boolean)
          .forEach((st) => {
            const li = document.createElement("li");
            li.textContent = st;
            stepsList.append(li);
          });

        const askBtn = $("#dialog-ask-btn");
        if (askBtn) {
          askBtn.onclick = () => {
            dialog.close();
            jumpToRequest(article.dataset.category || "", article.dataset.title || "");
          };
        }

        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      });
    });

    ["#dialog-close-x", "#dialog-close-btn"].forEach((s) =>
      $(s)?.addEventListener("click", () => dialog.close())
    );

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Quick Jump-to-Form Buttons (data-jump-topic)
     ------------------------------------------------------------------------ */
  function jumpToRequest(topicHint, prefillMessage = "") {
    const section = $("#contacts");
    if (!section) return;
    const select = $("#req-topic");
    const msg = $("#req-message");

    if (select && topicHint) {
      const lower = topicHint.toLowerCase();
      const firstWord = lower.split(" ")[0];
      const match = Array.from(select.options).find(
        (opt) =>
          opt.textContent.toLowerCase().includes(firstWord) ||
          lower.includes(opt.textContent.toLowerCase().split(" ")[0])
      );
      if (match) select.value = match.value;
    }

    if (msg && prefillMessage) {
      msg.value = prefillMessage;
      msg.dispatchEvent(new Event("input", { bubbles: true }));
    }

    section.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    setTimeout(() => $("#req-name")?.focus({ preventScroll: true }), 420);
  }

  function initJumpButtons() {
    $$("[data-jump-topic]").forEach((btn) => {
      btn.addEventListener("click", () => jumpToRequest(btn.dataset.jumpTopic || ""));
    });
    $("#mobile-ask-btn")?.addEventListener("click", () => jumpToRequest(""));
  }

  /* ------------------------------------------------------------------------
     6. Live Court Fee Calculator (Tax Code of RK 2026, Art. 665)
     ------------------------------------------------------------------------ */
  function initCalculator() {
    const claimEl = $("#calc-claim-type");
    const amountField = $("#calc-amount-field");
    const amountInput = $("#calc-amount");
    if (!claimEl || !amountField || !amountInput) return;

    const update = () => {
      const isCompany = $('input[name="claimant-type"]:checked')?.value === "company";
      const claim = claimEl.value;
      const claimLabel = claimEl.options[claimEl.selectedIndex]?.textContent || claim;

      amountField.hidden = claim !== "property";

      let fee = 0;
      let rateText = "";
      let capText = UI.capNone;

      if (claim === "property") {
        const raw = parseInt(String(amountInput.value).replace(/[^\d]/g, ""), 10) || 0;
        const pct = isCompany ? 0.03 : 0.01;
        const maxFee = (isCompany ? 20000 : 10000) * MRP_2026;
        fee = Math.min(raw * pct, maxFee);
        rateText = isCompany ? "3%" : "1%";
        capText = isCompany ? UI.capCo : UI.capInd;
        lastCalcSummary = `${claimLabel}, ${formatKZT(raw)} → ~${formatKZT(fee)}`;
      } else if (claim === "nonproperty") {
        fee = 0.5 * MRP_2026;
        rateText = `0,5 ${UI.mrp}`;
        lastCalcSummary = `${claimLabel} → ~${formatKZT(fee)}`;
      } else if (claim === "divorce") {
        fee = 0.3 * MRP_2026;
        rateText = `0,3 ${UI.mrp}`;
        lastCalcSummary = `${claimLabel} → ~${formatKZT(fee)}`;
      } else if (claim === "admin") {
        // Art. 665 of the RK Tax Code (in force as of 26.12.2026):
        // Individuals: 0.3 MRP; Legal entities: 5 MRP.
        const mult = isCompany ? 5 : 0.3;
        fee = Math.round(mult * MRP_2026);
        rateText = `${String(mult).replace(".", ",")} ${UI.mrp}`;
        lastCalcSummary = `${claimLabel} (${rateText}) → ~${formatKZT(fee)}`;
      }

      $("#calc-result-value").textContent = formatKZT(fee);
      $("#calc-rate-out").textContent = rateText;
      $("#calc-mrp-out").textContent = formatKZT(MRP_2026);
      $("#calc-cap-out").textContent = capText;
    };

    $$('input[name="claimant-type"]').forEach((r) => r.addEventListener("change", update));
    claimEl.addEventListener("change", update);
    amountInput.addEventListener("input", update);

    $("#calc-cta-btn")?.addEventListener("click", () => {
      const hasForm = Boolean($("#contacts #request-form"));
      if (hasForm) {
        jumpToRequest(UI.calcTopic, UI.calcNote(lastCalcSummary));
      } else {
        const text = `${UI.msgHead}\n${UI.calcNote(lastCalcSummary)}`;
        window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      }
    });

    update();
  }

  /* ------------------------------------------------------------------------
     7. Form Validation (:user-invalid + ARIA live announcer) & Handoff Builder
     ------------------------------------------------------------------------ */
  function initForm() {
    const form = $("#request-form");
    if (!form) return;

    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.classList.add("visually-hidden");
    document.body.append(announcer);
    let announceTimer;

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const flagged = new WeakSet();
    const announced = new WeakSet();
    const dirty = new WeakMap();
    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");

    const syncAria = (el, announce = false) => {
      if (!el.matches?.("input, select, textarea")) return;
      const invalid = el.matches(":user-invalid") || el.classList.contains("user-invalid-fallback");
      if (invalid) {
        if (announce && !announced.has(el) && el.dataset.error) {
          const errNode = document.getElementById(el.dataset.error);
          if (errNode) {
            clearTimeout(announceTimer);
            announcer.textContent = "";
            announceTimer = setTimeout(() => {
              announcer.textContent = errNode.textContent.trim();
            }, 400);
            announced.add(el);
          }
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
      }
    };

    $$("input, select, textarea", form).forEach((el) => syncAria(el));

    form.addEventListener(
      "blur",
      (e) => {
        const el = e.target;
        if (!supportsUserInvalid && el.checkValidity) {
          const st = dirty.get(el) || { interacted: false };
          st.blurred = true;
          dirty.set(el, st);
          if (st.interacted) {
            el.classList.toggle("user-invalid-fallback", !el.validity.valid);
            el.classList.toggle("user-valid-fallback", el.validity.valid);
          }
        }
        syncAria(el, true);
      },
      true
    );

    form.addEventListener("input", (e) => {
      const el = e.target;
      if (!supportsUserInvalid && el.checkValidity) {
        const st = dirty.get(el) || { blurred: false };
        st.interacted = true;
        dirty.set(el, st);
        if (st.blurred) {
          el.classList.toggle("user-invalid-fallback", !el.validity.valid);
          el.classList.toggle("user-valid-fallback", el.validity.valid);
        }
      }
      if (el.hasAttribute("aria-invalid")) syncAria(el);
    });

    form.addEventListener("change", (e) => syncAria(e.target, true), true);
    form.addEventListener(
      "invalid",
      (e) => {
        if (!supportsUserInvalid && e.target.checkValidity) e.target.classList.add("user-invalid-fallback");
        announced.add(e.target);
        syncAria(e.target);
      },
      true
    );

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.querySelector(":invalid")?.focus();
        return;
      }

      const name = $("#req-name").value.trim();
      const phone = $("#req-phone").value.trim();
      const topic = $("#req-topic")?.value.trim() || document.title;
      const desc = $("#req-message").value.trim();

      preparedMessageText = [
        UI.msgHead,
        `${UI.msgLabels.name}: ${name}`,
        `${UI.msgLabels.phone}: ${phone}`,
        `${UI.msgLabels.topic}: ${topic}`,
        `${UI.msgLabels.desc}: ${desc}`,
      ].join("\n");

      const panel = $("#handoff-panel");
      $("#handoff-preview").textContent = preparedMessageText;
      $("#handoff-wa").href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(preparedMessageText)}`;
      $("#handoff-mail").href = `mailto:${EMAIL_ADDR}?subject=${encodeURIComponent(`BUKVA ZAKONA — ${topic}`)}&body=${encodeURIComponent(preparedMessageText)}`;
      $("#copy-status").textContent = "";

      panel.hidden = false;
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    $("#handoff-copy")?.addEventListener("click", async () => {
      const status = $("#copy-status");
      try {
        await navigator.clipboard.writeText(preparedMessageText);
        status.textContent = UI.copiedOk;
      } catch {
        status.textContent = UI.copiedFail;
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. Subtle Scroll Reveal (respects prefers-reduced-motion)
     ------------------------------------------------------------------------ */
  function initReveals() {
    const items = $$(".reveal");
    if (!items.length) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );

    items.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     9. Scalable Reviews Carousel Controls (prev / next / progress)
     ------------------------------------------------------------------------ */
  function initReviewsCarousel() {
    const track = $("#reviews-track");
    const prevBtn = $("#reviews-prev");
    const nextBtn = $("#reviews-next");
    const counter = $("#reviews-counter");
    if (!track || !prevBtn || !nextBtn) return;

    const cards = $$(".review-card", track);
    const total = cards.length;

    const updateState = () => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      prevBtn.disabled = track.scrollLeft <= 4;
      nextBtn.disabled = track.scrollLeft >= maxScroll - 4;
      if (counter && cards.length) {
        const cardW = cards[0].getBoundingClientRect().width + 16;
        const firstIdx = Math.min(total, Math.max(1, Math.round(track.scrollLeft / Math.max(1, cardW)) + 1));
        const visibleCount = Math.max(1, Math.floor((track.clientWidth + 16) / Math.max(1, cardW)));
        const lastIdx = Math.min(total, firstIdx + visibleCount - 1);
        counter.textContent = firstIdx === lastIdx ? `${firstIdx} / ${total}` : `${firstIdx}–${lastIdx} / ${total}`;
      }
    };

    const scrollStep = (dir) => {
      const step = Math.max(280, Math.round(track.clientWidth * 0.8));
      track.scrollBy({ left: dir * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };

    prevBtn.addEventListener("click", () => scrollStep(-1));
    nextBtn.addEventListener("click", () => scrollStep(1));
    track.addEventListener("scroll", updateState, { passive: true });
    window.addEventListener("resize", updateState);
    updateState();
  }

  /* ------------------------------------------------------------------------
     10. Practice Audience Filters (2 buttons: Business / Private)
     ------------------------------------------------------------------------ */
  function initPracticeFilters() {
    const btns = $$("[data-practice-filter]");
    const cards = $$("[data-practice-audience]");
    if (!btns.length || !cards.length) return;

    const applyFilter = (f) => {
      btns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.practiceFilter === f ? "true" : "false"));
      cards.forEach((card) => {
        const aud = (card.dataset.practiceAudience || "").split(" ");
        card.hidden = !aud.includes(f);
      });
    };

    const initial = btns.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.practiceFilter || btns[0].dataset.practiceFilter;
    applyFilter(initial);

    btns.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.dataset.practiceFilter));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavbar();
    initScrollSpy();
    initTabs();
    initPracticeFilters();
    initCasesAndDialog();
    initJumpButtons();
    initCalculator();
    initReviewsCarousel();
    initForm();
    initReveals();
  });
})();
