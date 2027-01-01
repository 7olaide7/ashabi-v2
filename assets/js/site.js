/* ASHABI_EDIBLES — ordering UI. No framework, no dependencies. */
(function () {
  "use strict";

  var CONFIG = {
    businessName: "ASHABI_EDIBLES",
    whatsapp: "2347031641643",
    defaultMessage:
      "Hello ASHABI_EDIBLES! I'd like to ask about your yoghurt and parfait — please share what is available today."
  };

  var PRODUCTS = {
    "yogurt-150ml": { name: "Yoghurt", size: "150 ml", price: 2000 },
    "yogurt-1l": { name: "Greek Yoghurt", size: "1 litre", price: 10000 },
    "yogurt-500ml": { name: "Greek Yoghurt", size: "500 ml", price: 4500 },
    parfait: { name: "Parfait", size: "Standard cup", price: 5000 },
    whey: { name: "Whey", size: "500 ml", price: 1000 }
  };
  var greekSize = "yogurt-1l";

  var MAX_QTY = 50;
  var STORAGE_KEY = "ashabi-cart-v1";
  var cart = {};
  var orderInView = false;
  var footerInView = false;
  var toastTimer;

  /* Restore a previously saved basket (quantities only; never personal data). */
  try {
    var saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") {
      Object.keys(PRODUCTS).forEach(function (id) {
        var q = Number(saved[id]);
        if (Number.isFinite(q) && q > 0) {
          cart[id] = Math.min(MAX_QTY, Math.round(q));
        }
      });
    }
  } catch (error) {
    /* Storage can be unavailable (private mode); the cart simply starts empty. */
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      /* Ignore quota/security errors; ordering still works for this visit. */
    }
  }

  var naira = function (n) {
    return "\u20A6" + n.toLocaleString("en-NG");
  };

  /* ---------- DOM references ---------- */
  var $ = function (sel, root) {
    return (root || document).querySelector(sel);
  };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  var orderList = $("#order-list");
  var orderTotal = $("#order-total");
  var orderCount = $("#order-count");
  var clearBtn = $("#clear-order");
  var sendBtn = $("#send-order");
  var sendBtnModal = $("#send-order-modal");
  var checkoutModal = $("#checkout-modal");
  var checkoutList = $("#checkout-list");
  var checkoutTotal = $("#checkout-total");
  var checkoutCount = $("#checkout-count");
  var checkoutTitle = $("#checkout-title");
  var clearBtnModal = $("#clear-order-modal");
  var pill = $("#cart-pill");
  var pillText = $("#cart-pill-text");
  var modalOpen = false;
  var lastCheckoutTrigger = null;
  var closeTimer;

  /* ---------- State helpers ---------- */
  function items() {
    return Object.keys(PRODUCTS)
      .filter(function (id) {
        return cart[id] > 0;
      })
      .map(function (id) {
        return {
          id: id,
          name: PRODUCTS[id].name,
          size: PRODUCTS[id].size,
          price: PRODUCTS[id].price,
          qty: cart[id]
        };
      });
  }

  function total() {
    return items().reduce(function (sum, i) {
      return sum + i.price * i.qty;
    }, 0);
  }

  function count() {
    return items().reduce(function (sum, i) {
      return sum + i.qty;
    }, 0);
  }

  function setQty(id, qty) {
    if (!PRODUCTS[id]) return;
    qty = Math.max(0, Math.min(MAX_QTY, Math.round(qty) || 0));
    if (qty === 0) delete cart[id];
    else cart[id] = qty;
    persist();
    render();
  }

  /* Keep keyboard focus stable when the quantity controls are re-rendered. */
  function focusToken() {
    var el = document.activeElement;
    if (!el || !el.getAttribute) return null;
    if (el.hasAttribute("data-step")) {
      return {
        type: "step",
        step: el.getAttribute("data-step"),
        id: el.getAttribute("data-id"),
        ctx: el.getAttribute("data-ctx")
      };
    }
    if (el.hasAttribute("data-remove")) {
      return {
        type: "remove",
        id: el.getAttribute("data-remove"),
        ctx: el.getAttribute("data-ctx")
      };
    }
    return null;
  }

  function restoreFocus(token) {
    if (!token) return;
    var target = null;
    var inModal = token.ctx === "checkout";
    var root = inModal ? checkoutModal : document;
    var ctx = token.ctx ? '[data-ctx="' + token.ctx + '"]' : "";
    if (token.type === "step") {
      target =
        $('[data-step="' + token.step + '"][data-id="' + token.id + '"]' + ctx, root) ||
        $('[data-remove="' + token.id + '"]' + ctx, root) ||
        $('[data-step="1"][data-id="' + token.id + '"]' + ctx, root);
      if (!target && inModal) {
        target = $(".order-row [data-remove]", root) || checkoutTitle;
      }
      if (target) target.focus({ preventScroll: true });
    } else {
      /* After removing a row, continue at the next remaining row, then fall
         back to the product's add button (or the pop-up heading). */
      target =
        $(".order-row [data-remove]", root) ||
        $('[data-step="1"][data-id="' + token.id + '"]', root);
      if (!target && inModal) target = checkoutTitle;
      if (target) target.focus({ preventScroll: true });
    }
  }

  /* ---------- Templates ---------- */
  function orderRowsHtml(list, ctx) {
    return list
      .map(function (i) {
        return (
          '<div class="order-row">' +
          '<div class="item-name">' +
          i.name +
          "<small>" +
          i.size +
          " &middot; " +
          naira(i.price) +
          " each</small></div>" +
          '<div class="item-subtotal">' +
          naira(i.price * i.qty) +
          "</div>" +
          '<div class="row-controls">' +
          stepper(i.id, i.qty, ctx) +
          '<button type="button" class="remove-btn" data-ctx="' +
          ctx +
          '" data-remove="' +
          i.id +
          '">Remove<span class="visually-hidden"> ' +
          i.name +
          " " +
          i.size +
          "</span></button>" +
          "</div></div>"
        );
      })
      .join("");
  }

  function stepper(id, qty, ctx) {
    return (
      '<div class="stepper" role="group" aria-label="Quantity for ' +
      PRODUCTS[id].name +
      " " +
      PRODUCTS[id].size +
      ": " +
      qty +
      '">' +
      '<button type="button" data-step="-1" data-ctx="' +
      ctx +
      '" data-id="' +
      id +
      '" aria-label="Decrease ' +
      PRODUCTS[id].name +
      " " +
      PRODUCTS[id].size +
      ' quantity"><svg aria-hidden="true"><use href="#i-minus"/></svg></button>' +
      '<span class="qty" aria-hidden="true">' +
      qty +
      "</span>" +
      '<button type="button" data-step="1" data-ctx="' +
      ctx +
      '" data-id="' +
      id +
      '" aria-label="Increase ' +
      PRODUCTS[id].name +
      " " +
      PRODUCTS[id].size +
      ' quantity"' +
      (qty >= MAX_QTY ? ' disabled aria-disabled="true"' : "") +
      '><svg aria-hidden="true"><use href="#i-plus"/></svg>' +
      "</button></div>"
    );
  }

  function renderProductSlot(slot, id) {
    var inCart = cart[id] || 0;
    if (inCart) {
      slot.innerHTML = stepper(id, inCart, "menu");
    } else {
      slot.innerHTML =
        '<button type="button" class="add-btn" data-step="1" data-ctx="menu" data-id="' +
        id +
        '"><svg aria-hidden="true"><use href="#i-plus"/></svg>Add to order<span class="visually-hidden"> — ' +
        PRODUCTS[id].name +
        " " +
        PRODUCTS[id].size +
        "</span></button>";
    }
  }

  /* The Greek Yoghurt card holds two sizes; only the chosen size is shown. */
  function renderProductGroup(group) {
    var activeId = greekSize;
    $$("[data-size-pick]", group).forEach(function (btn) {
      var on = btn.getAttribute("data-size-pick") === activeId;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $$("[data-price-for]", group).forEach(function (price) {
      price.hidden = price.getAttribute("data-price-for") !== activeId;
    });
    $$("[data-slot-for]", group).forEach(function (slot) {
      var on = slot.getAttribute("data-slot-for") === activeId;
      slot.hidden = !on;
      if (on) renderProductSlot(slot, activeId);
    });
  }

  function render() {
    var token = focusToken();
    var list = items();
    var qty = count();

    /* Product rows */
    $$(".menu-item[data-product]").forEach(function (row) {
      var id = row.getAttribute("data-product");
      var slot = $(".menu-action", row);
      if (slot) renderProductSlot(slot, id);
    });
    $$("[data-product-group]").forEach(renderProductGroup);

    /* Order summary */
    orderList.innerHTML = list.length
      ? orderRowsHtml(list, "order")
      : '<p class="order-empty">Nothing added yet. Choose a product above and it will appear here with your running total.</p>';

    var newTotal = naira(total());
    if (orderTotal.textContent !== newTotal) {
      orderTotal.classList.remove("pop");
      void orderTotal.offsetWidth;
      orderTotal.classList.add("pop");
    }
    orderTotal.textContent = newTotal;
    orderCount.textContent = qty
      ? qty + (qty === 1 ? " item" : " items")
      : "No items";

    var empty = list.length === 0;
    [sendBtn, sendBtnModal].forEach(function (btn) {
      if (!btn) return;
      btn.disabled = empty;
      btn.setAttribute("aria-disabled", empty ? "true" : "false");
    });
    updateCheckout(list);

    if (clearBtn) clearBtn.hidden = empty;
    if (clearBtnModal) clearBtnModal.hidden = empty;

    /* Floating shortcut back to the order */
    if (pill) {
      pillText.textContent = qty + (qty === 1 ? " item" : " items") + " \u00B7 " + naira(total());
      pill.setAttribute(
        "data-show",
        qty > 0 && !orderInView && !footerInView ? "true" : "false"
      );
    }

    restoreFocus(token);
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", function (event) {
    var sizePick = event.target.closest("[data-size-pick]");
    if (sizePick) {
      var pick = sizePick.getAttribute("data-size-pick");
      if (PRODUCTS[pick]) {
        greekSize = pick;
        var group = sizePick.closest("[data-product-group]");
        if (group) renderProductGroup(group);
        announce(PRODUCTS[pick].name + " " + PRODUCTS[pick].size + " selected");
      }
      return;
    }
    var stepBtn = event.target.closest("[data-step]");
    if (stepBtn) {
      var id = stepBtn.getAttribute("data-id");
      var wasAdd = stepBtn.classList.contains("add-btn");
      setQty(id, (cart[id] || 0) + Number(stepBtn.getAttribute("data-step")));
      if (wasAdd) {
        announce(PRODUCTS[id].name + " " + PRODUCTS[id].size + " added to your order");
      } else if (!cart[id]) {
        announce(PRODUCTS[id].name + " " + PRODUCTS[id].size + " removed from your order");
      } else {
        announce(PRODUCTS[id].name + " " + PRODUCTS[id].size + " quantity: " + cart[id]);
      }
      return;
    }
    var removeBtn = event.target.closest("[data-remove]");
    if (removeBtn) {
      var rid = removeBtn.getAttribute("data-remove");
      setQty(rid, 0);
      announce(PRODUCTS[rid].name + " removed from your order");
    }
  });

  /* ---------- Empty the whole basket in one step ---------- */
  function clearOrder() {
    if (!items().length) return false;
    cart = {};
    persist();
    render();
    announce("Order cleared");
    return true;
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      if (!clearOrder()) return;
      var card = $("#order-summary");
      if (card) card.focus({ preventScroll: true });
    });
  }
  if (clearBtnModal) {
    clearBtnModal.addEventListener("click", function () {
      if (!clearOrder()) return;
      if (checkoutTitle) checkoutTitle.focus({ preventScroll: true });
    });
  }

  /* ---------- Logo returns to the top of the page ---------- */
  $$('a[href="#top"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) window.scrollTo(0, 0);
      else window.scrollTo({ top: 0, behavior: "smooth" });
      try {
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        }
      } catch (error) {
        /* Some browsers block history edits on file:// URLs; scrolling still worked. */
      }
    });
  });

  /* ---------- Toast ---------- */
  var toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);

  function announce(message) {
    toast.textContent = message;
    toast.setAttribute("data-show", "true");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.removeAttribute("data-show");
    }, 2600);
  }

  /* ---------- Shared order fields (page form and pop-up stay in sync) ---------- */
  function setOrderField(key, value) {
    $$('[data-order-field="' + key + '"]').forEach(function (el) {
      if (el.value !== value) el.value = value;
    });
  }

  function syncFields(form) {
    if (!form) return;
    $$("[data-order-field]", form).forEach(function (el) {
      setOrderField(el.getAttribute("data-order-field"), el.value);
    });
  }

  document.addEventListener("input", function (event) {
    var field = event.target && event.target.closest ? event.target.closest("[data-order-field]") : null;
    if (field) setOrderField(field.getAttribute("data-order-field"), field.value);
  });

  /* ---------- WhatsApp ---------- */
  function orderMessage() {
    var lines = items().map(function (i) {
      return "\u2022 " + i.name + " (" + i.size + ") x " + i.qty + " = " + naira(i.price * i.qty);
    });
    var name = ($('[data-order-field="name"]') || {}).value || "";
    var note = ($('[data-order-field="note"]') || {}).value || "";
    var msg =
      "Hello " +
      CONFIG.businessName +
      "! I'd like to place an order:\n\n" +
      lines.join("\n") +
      "\n\nTotal: " +
      naira(total());
    name = name.trim();
    note = note.trim();
    if (name) msg += "\n\nName: " + name;
    if (note) msg += "\nDelivery address / notes: " + note;
    msg += "\n\nPlease confirm availability and delivery.";
    return msg;
  }

  function sendToWhatsApp() {
    var msg = items().length ? orderMessage() : CONFIG.defaultMessage;
    var url = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(msg);
    var link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  /* ---------- Order form pop-up ---------- */
  function updateCheckout(list) {
    if (!checkoutModal) return;
    list = list || items();
    if (checkoutList) {
      checkoutList.innerHTML = list.length
        ? orderRowsHtml(list, "checkout")
        : '<p class="order-empty">Nothing added yet. Choose a product above and it will appear here with your running total.</p>';
    }
    if (checkoutTotal) checkoutTotal.textContent = naira(total());
    if (checkoutCount) {
      var qty = count();
      checkoutCount.textContent = qty
        ? qty + (qty === 1 ? " item" : " items")
        : "No items";
    }
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  var lockedScrollY = 0;
  var inertSiblings = null;

  function setBackgroundInert(on) {
    if (!("inert" in HTMLElement.prototype)) return;
    if (on) {
      inertSiblings = [];
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === checkoutModal || el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
        if (el.classList && el.classList.contains("toast")) return;
        if (!el.inert) {
          el.inert = true;
          inertSiblings.push(el);
        }
      });
    } else if (inertSiblings) {
      inertSiblings.forEach(function (el) {
        el.inert = false;
      });
      inertSiblings = null;
    }
  }

  function lockScroll() {
    lockedScrollY = window.scrollY || window.pageYOffset || 0;
    var gap = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add("modal-open");
    document.body.classList.add("modal-open");
    document.body.style.top = -lockedScrollY + "px";
    if (gap > 0) document.body.style.paddingRight = gap + "px";
  }

  function unlockScroll() {
    document.documentElement.classList.remove("modal-open");
    document.body.classList.remove("modal-open");
    document.body.style.top = "";
    document.body.style.paddingRight = "";
    var html = document.documentElement;
    var prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, lockedScrollY);
    html.style.scrollBehavior = prev;
  }

  function openCheckout(trigger) {
    if (!checkoutModal || modalOpen || !items().length) return;
    lastCheckoutTrigger = trigger || document.activeElement;
    window.clearTimeout(closeTimer);
    syncFields($("#order-form"));
    updateCheckout(items());
    modalOpen = true;
    lockScroll();
    setBackgroundInert(true);
    checkoutModal.hidden = false;
    checkoutModal.classList.remove("is-closing");
    /* Force a frame so the backdrop fade and sheet rise always start cleanly,
       even on iOS Safari where a class added in the same frame can be skipped. */
    void checkoutModal.offsetWidth;
    checkoutModal.classList.add("is-open");
    window.requestAnimationFrame(function () {
      if (checkoutTitle) checkoutTitle.focus({ preventScroll: true });
    });
  }

  function finishClose() {
    if (!modalOpen || !checkoutModal) return;
    modalOpen = false;
    checkoutModal.classList.remove("is-open", "is-closing");
    checkoutModal.hidden = true;
    unlockScroll();
    setBackgroundInert(false);
    var target =
      lastCheckoutTrigger && document.contains(lastCheckoutTrigger)
        ? lastCheckoutTrigger
        : pill;
    if (target === pill && !items().length) {
      target = $(".menu-item .add-btn") || target;
    }
    lastCheckoutTrigger = null;
    if (target && !target.disabled) target.focus({ preventScroll: true });
  }

  function closeCheckout() {
    if (!modalOpen || !checkoutModal || checkoutModal.classList.contains("is-closing")) return;
    if (prefersReducedMotion()) {
      finishClose();
      return;
    }
    checkoutModal.classList.add("is-closing");
    checkoutModal.classList.remove("is-open");
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(finishClose, 240);
  }

  if (checkoutModal) {
    checkoutModal.addEventListener("click", function (event) {
      if (
        event.target === checkoutModal ||
        (event.target.closest && event.target.closest("[data-checkout-close]"))
      ) {
        closeCheckout();
      }
    });
    checkoutModal.addEventListener("keydown", function (event) {
      if (event.key !== "Tab") return;
      var focusables = $$(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href]',
        checkoutModal
      ).filter(function (el) {
        return el.getClientRects().length > 0;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      var active = document.activeElement;
      if (!checkoutModal.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (active === first || active === checkoutTitle)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && modalOpen) {
      event.preventDefault();
      closeCheckout();
    }
  });

  /* The floating order pill opens the order form in place instead of scrolling. */
  if (pill) {
    pill.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!items().length) return;
      openCheckout(pill);
    });
  }

  /* The order form on the page sends straight to WhatsApp. */
  var orderForm = $("#order-form");
  if (orderForm) {
    orderForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!items().length) return;
      syncFields(orderForm);
      sendToWhatsApp();
    });
  }

  var modalOrderForm = $("#modal-order-form");
  if (modalOrderForm) {
    modalOrderForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!items().length) return;
      syncFields(modalOrderForm);
      sendToWhatsApp();
      closeCheckout();
    });
  }
  $$("[data-whatsapp]").forEach(function (el) {
    el.addEventListener("click", function (event) {
      event.preventDefault();
      sendToWhatsApp();
    });
  });

  /* ---------- Hide the floating pill while the order card or footer is visible ---------- */
  function watchForPill(target, set, rootMargin) {
    if (!target || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(
      function (entries) {
        set(entries[0].isIntersecting);
        render();
      },
      { rootMargin: rootMargin }
    ).observe(target);
  }
  watchForPill(
    $("#order-summary"),
    function (value) {
      orderInView = value;
    },
    "0px"
  );
  watchForPill(
    $(".site-footer"),
    function (value) {
      footerInView = value;
    },
    "0px"
  );

  /* ---------- Header state ---------- */
  var header = $(".site-header");
  function onScroll() {
    if (!header) return;
    header.setAttribute("data-scrolled", window.scrollY > 8 ? "true" : "false");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile navigation ---------- */
  var toggle = $(".menu-toggle");
  var mobileNav = $("#mobile-nav");
  var menuLabel = $(".menu-label", toggle || document);

  function menuIsOpen() {
    return toggle && toggle.getAttribute("aria-expanded") === "true";
  }

  function openMenu() {
    if (!toggle || !mobileNav) return;
    toggle.setAttribute("aria-expanded", "true");
    if (menuLabel) menuLabel.textContent = "Close";
    mobileNav.hidden = false;
    mobileNav.setAttribute("data-open", "true");
    document.body.classList.add("nav-open");
    var firstLink = mobileNav.querySelector("a[href]");
    if (firstLink) window.requestAnimationFrame(function () { firstLink.focus(); });
  }

  function closeMenu(returnFocus) {
    if (!toggle || !mobileNav) return;
    toggle.setAttribute("aria-expanded", "false");
    if (menuLabel) menuLabel.textContent = "Menu";
    mobileNav.setAttribute("data-open", "false");
    mobileNav.hidden = true;
    document.body.classList.remove("nav-open");
    if (returnFocus) toggle.focus();
  }

  if (toggle && mobileNav) {
    toggle.addEventListener("click", function () {
      if (menuIsOpen()) closeMenu(true);
      else openMenu();
    });

    mobileNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuIsOpen()) {
        closeMenu(true);
        return;
      }
      if (event.key !== "Tab" || !menuIsOpen()) return;

      var focusables = [toggle].concat(
        $$("a[href], button:not([disabled])", mobileNav)
      ).filter(function (el) {
        return el && el.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        menuIsOpen() &&
        !event.target.closest("#mobile-nav") &&
        !event.target.closest(".menu-toggle")
      ) {
        closeMenu(false);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 768 && menuIsOpen()) closeMenu(false);
    });
  }

  /* ---------- Current section in the desktop nav ---------- */
  var navLinks = $$(".site-nav a[data-nav]");
  var navSections = navLinks
    .map(function (link) {
      var id = link.getAttribute("href");
      return id && id.charAt(0) === "#" ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if (navLinks.length && navSections.length && "IntersectionObserver" in window) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            if (link.getAttribute("href") === "#" + entry.target.id) {
              link.setAttribute("aria-current", "location");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-34% 0px -58% 0px", threshold: 0 }
    );
    navSections.forEach(function (section) {
      spy.observe(section);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  [".menu-item",".promise li",".steps li","details",".contact-list>div",".story-copy>*",".parfait-copy>*",".order-copy .section-head",".section-head-copy",".section-head h2",".faq-intro>*",".contact-copy>*",".story-figure",".parfait-figure"].forEach(function (sel) {
    $$(sel).forEach(function (el, i) {
      if (!el.hasAttribute("data-reveal")) el.setAttribute("data-reveal", "");
      el.style.setProperty("--d", i % 6);
    });
  });
  var revealEls = $$("[data-reveal]");
  if (revealEls.length && document.documentElement.classList.contains("js-reveal") && "IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
    /* Safety net: never leave content hidden if an observer misses it. */
    window.setTimeout(function () {
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
    }, 4000);
  }

  /* ---------- Gentle parallax on hero photos ---------- */
  var plx = $$("[data-parallax]");
  if (plx.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var y = Math.min(window.scrollY, 700);
        plx.forEach(function (el) { el.style.transform = "translateY(" + (y * -0.08).toFixed(1) + "px)"; });
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- Footer year ---------- */
  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  render();
})();
