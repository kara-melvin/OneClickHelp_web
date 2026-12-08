// Contact form: accessible validation and submission.
// Pattern: validate on submit, show an error summary that gets focus and links to each
// problem, mark each field with aria-invalid and a text message tied by aria-describedby.
(function () {
  "use strict";

  const form = document.getElementById("contact-form");
  if (!form) return;

  const summary = document.getElementById("error-summary");
  const list = document.getElementById("error-list");
  const status = document.getElementById("form-status");
  const button = document.getElementById("submit-btn");
  let submittedOnce = false;

  const val = (id) => document.getElementById(id).value.trim();
  const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

  // Each check returns { input, box, msgEl, text } for a failure, or null.
  function checks() {
    const out = [];
    if (!val("name")) {
      out.push({ input: "name", box: "field-name", msg: "name-error", text: "Enter your name." });
    }
    if (!val("phone") && !val("email")) {
      out.push({ input: "phone", box: "field-reach", msg: "reach-error", text: "Enter a phone number or an email so I can reply to you.", group: ["phone", "email"] });
    } else if (val("email") && !emailOk(val("email"))) {
      out.push({ input: "email", box: "field-email", msg: "email-error", text: "Check the email address. It should look like name@example.com." });
    }
    if (!val("message")) {
      out.push({ input: "message", box: "field-message", msg: "message-error", text: "Tell me a little about the problem. A sentence or two is plenty." });
    }
    return out;
  }

  function clearFieldErrors() {
    form.querySelectorAll(".has-error").forEach((el) => el.classList.remove("has-error"));
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    form.querySelectorAll(".error").forEach((el) => { el.hidden = true; el.textContent = ""; });
  }

  // Hiding the summary while it has focus fires another focusout, so guard against re-entry.
  let rendering = false;
  function showErrors(errors, moveFocus) {
    if (rendering) return;
    rendering = true;
    clearFieldErrors();
    list.replaceChildren();
    errors.forEach((e) => {
      document.getElementById(e.box).classList.add("has-error");
      (e.group || [e.input]).forEach((id) => document.getElementById(id).setAttribute("aria-invalid", "true"));
      const m = document.getElementById(e.msg);
      m.textContent = e.text;
      m.hidden = false;
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = "#" + e.input;
      a.textContent = e.text;
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        const target = document.getElementById(e.input);
        target.focus();
        target.scrollIntoView({ block: "center" });
      });
      li.appendChild(a);
      list.appendChild(li);
    });
    summary.hidden = errors.length === 0;
    if (moveFocus && errors.length) summary.focus();
    rendering = false;
  }

  // After the first attempt, re-check a field when the visitor leaves it,
  // so fixed errors disappear without a surprise announcement mid-typing.
  form.addEventListener("focusout", () => {
    if (submittedOnce) showErrors(checks(), false);
  });

  function setBusy(busy) {
    button.setAttribute("aria-disabled", String(busy));
    button.textContent = busy ? "Sending…" : "Send my message";
  }

  function showThanks(testMode) {
    const card = document.getElementById("form-card");
    const name = val("name");
    const box = document.createElement("div");
    box.className = "sent";
    box.setAttribute("role", "status");
    const h = document.createElement("h3");
    h.tabIndex = -1;
    h.textContent = "Thank you, " + name + ". Your message is sent.";
    const p = document.createElement("p");
    p.textContent = "I'll reply by email or text with a quote, usually within a day or two.";
    box.append(h, p);
    if (testMode) {
      const t = document.createElement("p");
      t.className = "small";
      t.textContent = "(Test mode: this form is not connected yet, so nothing was actually sent.)";
      h.textContent = "Thank you, " + name + ".";
      box.append(t);
    }
    card.replaceChildren(box);
    h.focus();
  }

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (button.getAttribute("aria-disabled") === "true") return;
    submittedOnce = true;
    const errors = checks();
    showErrors(errors, true);
    if (errors.length) return;

    const endpoint = form.dataset.endpoint;
    if (!endpoint) { showThanks(true); return; }

    setBusy(true);
    status.textContent = "Sending your message…";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        // Netlify Forms requires a URL-encoded body (JSON is not supported).
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      status.textContent = "";
      showThanks(false);
    } catch (err) {
      setBusy(false);
      status.textContent = "Sorry, your message didn't go through. Please check your internet connection and press Send again.";
    }
  });
})();
