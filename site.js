const menu = document.getElementById("mobile-menu");
const menuButton = document.querySelector(".menu-btn");
menuButton.addEventListener("click", () => {
  menu.showModal();
  menuButton.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
});
menu.addEventListener("close", () => {
  menuButton.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
});
menu.querySelector(".menu-close").addEventListener("click", () => menu.close());
menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => menu.close()));
menu.addEventListener("click", (event) => {
  if (event.target === menu && event.clientX < menu.getBoundingClientRect().left) menu.close();
});
matchMedia("(min-width: 961px)").addEventListener("change", (event) => {
  if (event.matches && menu.open) menu.close();
});

/* ================= GLOBAL REVEAL OBSERVER =================
   Observes all [data-up-reveal] across the page.
   Respects prefers-reduced-motion. */
(() => {
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const targets = document.querySelectorAll("[data-up-reveal]");
  if (!targets.length) return;

  const show = (el) => el.classList.add("up-in");
  // A keyboard user may tab into a card before its reveal threshold.
  document.addEventListener("focusin", (event) => {
    const card = event.target.closest("[data-up-reveal]");
    if (card) show(card);
  });

  if (reduced || !("IntersectionObserver" in window)) {
    targets.forEach(show);
    return;
  }
  document.documentElement.classList.add("reveal-enabled");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        show(en.target);
        io.unobserve(en.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );
  targets.forEach((el) => io.observe(el));
})();

// Carry the selected package into the project enquiry.
document.querySelectorAll("[data-service]").forEach((link) => {
  link.addEventListener("click", () => {
    const service = document.getElementById("f-service");
    service.value = link.dataset.service;
    service.dispatchEvent(new Event("input", { bubbles: true }));
  });
});

/* ================= FAQ ACCORDION ================= */
(() => {
  const faq = document.getElementById("faq");
  if (!faq) return;
  faq.querySelectorAll(".question").forEach((btn, i) => {
    const answer = btn.nextElementSibling;
    answer.id = "answer-" + i;
    answer.setAttribute("aria-hidden", "true");
    btn.setAttribute("aria-controls", answer.id);
    btn.addEventListener("click", () => {
      const item = btn.closest(".item");
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      answer.setAttribute("aria-hidden", String(expanded));
      item.classList.toggle("open", !expanded);
    });
  });
})();

/* ================= ENQUIRY FORM ================= */
(() => {
  const form = document.getElementById("enquiry-form");
  if (!form) return;

  const errorMsg = document.getElementById("form-error");
  const successMsg = document.getElementById("form-success");

  /* --- EMAIL DELIVERY (Web3Forms) ------------------------------------
     Every submitted enquiry is POSTed here and delivered to the inbox
     registered for this access key at web3forms.com —
     vertexstudiobusiness5@gmail.com. */
  const ENDPOINT = "https://api.web3forms.com/submit";
  const ACCESS_KEY = "157c2951-a1c6-422a-84fa-138c780a131a";

  const requiredFields = [...form.querySelectorAll("[required]")];

  function validateField(field) {
    const value = field.value.trim();
    const valid =
      Boolean(value) &&
      field.validity.valid &&
      (field.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
    field.setAttribute("aria-invalid", String(!valid));
    return valid;
  }

  requiredFields.forEach((field) => {
    const help = field.parentElement.querySelector(".error-msg");
    help.id = field.id + "-error";
    field.setAttribute("aria-describedby", help.id);
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validateField(field);
    });
  });

  // Form submit handler
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (form.querySelector(".btn-submit").disabled) return;
    requiredFields.forEach(validateField);
    if (form.querySelector('[aria-invalid="true"]')) {
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }

    const formData = new FormData(form);
    const data = {
      name: formData.get("name").trim(),
      business: formData.get("business").trim(),
      email: formData.get("email").trim(),
      phone: formData.get("phone").trim(),
      service: formData.get("service"),
      message: formData.get("message").trim(),
    };

    errorMsg.hidden = true;
    const submitBtn = form.querySelector(".btn-submit");
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";

    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: ACCESS_KEY,
          subject: "New Enquiry — " + data.service,
          from_name: "Vertex Studio Website",
          ...data,
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success !== true) throw new Error(out.message || "Submission failed");
      form.hidden = true;
      successMsg.classList.add("show");
      successMsg.focus();
    } catch (err) {
      console.error("[enquiry-form] Submission error:", err);
      errorMsg.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  function reopenForm() {
    if (!form.hidden) return;
    form.reset();
    successMsg.classList.remove("show");
    form.hidden = false;
  }
  document.querySelectorAll('a[href="#enquiry-form"]').forEach((link) => {
    link.addEventListener("click", reopenForm, { capture: true });
  });
  document.getElementById("new-enquiry").addEventListener("click", () => {
    reopenForm();
    document.getElementById("f-name").focus();
  });
})();

// The skyline shows through the header only while at the top of the page.
const header = document.querySelector(".head-wrap");
const shadeHeader = () => header.classList.toggle("scrolled", scrollY > 24);
shadeHeader();
addEventListener("scroll", shadeHeader, { passive: true });

const navLinks = [...document.querySelectorAll(".top-nav a")];
const navObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const link = navLinks.find((link) => link.hash === "#" + entry.target.id);
      if (entry.isIntersecting) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  },
  { rootMargin: "-20% 0px -50% 0px" },
);
navLinks.forEach((link) => navObserver.observe(document.querySelector(link.hash)));

const canTilt = matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)");
for (const preview of document.querySelectorAll(".card-img")) {
  const card = preview.closest(".card");
  preview.addEventListener("pointermove", (e) => {
    if (!canTilt.matches) return;
    const box = preview.getBoundingClientRect();
    const u = (e.clientX - box.left) / box.width;
    const v = (e.clientY - box.top) / box.height;
    card.style.setProperty("--mx", u * 100 + "%");
    card.style.setProperty("--my", v * 100 + "%");
    card.style.setProperty("--rx", (0.5 - v) * 5 + "deg");
    card.style.setProperty("--ry", (u - 0.5) * 6 + "deg");
  });
  preview.addEventListener("pointerleave", () => {
    card.style.removeProperty("--rx");
    card.style.removeProperty("--ry");
  });
}
