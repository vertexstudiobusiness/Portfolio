const menu = document.getElementById("mobile-menu");
const menuButton = document.querySelector(".menu-btn");
menuButton.addEventListener("click", () => {
  menu.showModal();
  menu.querySelector(".menu-close").focus();
  menuButton.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
});
menu.addEventListener("close", () => {
  menuButton.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
});
menu.querySelector(".menu-close").addEventListener("click", () => menu.close());
menu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  menu.close();
  const target = document.querySelector(link.hash);
  target.tabIndex = -1;
  target.focus({preventScroll:true});
}));
menu.addEventListener("click", (event) => {
  if (event.target !== menu) return;
  const box = menu.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) menu.close();
});
matchMedia("(min-width: 961px)").addEventListener("change", (event) => {
  if (event.matches && menu.open) menu.close();
});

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
    answer.inert = true;
    answer.id = "answer-" + i;
    answer.setAttribute("aria-hidden", "true");
    btn.setAttribute("aria-controls", answer.id);
    btn.addEventListener("click", () => {
      const item = btn.closest(".item");
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      answer.setAttribute("aria-hidden", String(expanded));
      answer.inert = expanded;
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
  const ENDPOINT = form.action;


  form.noValidate = true;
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
      message: [formData.get("message").trim(), formData.get("brief")].filter(Boolean).join("\n\n"),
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
          access_key: formData.get("access_key"),
          subject: "New Enquiry — " + data.service,
          from_name: "Vertex Studio Website",
          ...data,
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success !== true) throw new Error(out.message || "Submission failed");
      form.hidden = true;
      form.dispatchEvent(new Event("enquirysent"));
      successMsg.classList.add("show");
      successMsg.focus();
    } catch {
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

// Separate the sticky header from scrolling content.
const header = document.querySelector(".head-wrap");
const shadeHeader = () => header.classList.toggle("scrolled", scrollY > 24);
shadeHeader();
addEventListener("scroll", shadeHeader, { passive: true });

const navLinks = [...document.querySelectorAll(".top-nav a")];
const navObserver = window.IntersectionObserver && new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const link = navLinks.find((link) => link.hash === "#" + entry.target.id);
      if (entry.isIntersecting) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  },
  { rootMargin: "-20% 0px -50% 0px" },
);
navLinks.forEach((link) => navObserver?.observe(document.querySelector(link.hash)));

const canTilt = matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)");
for (const preview of document.querySelectorAll(".card-img")) {
  const card = preview.closest(".card");
  preview.addEventListener("pointermove", (e) => {
    if (!canTilt.matches || document.documentElement.classList.contains("motion-off")) return;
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
