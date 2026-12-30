// Contact form of /reserver.

export const startContactForm = () => {
  // Contact form: field checks with the microcopy of docs/04-contenu.md, then
  // a JSON POST to /api/messages (same origin: nginx, or Vite's proxy in dev).

  type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

  const setError = (control: Control, message: string) => {
    const id = `${control.id}-error`;
    let error = document.getElementById(id);
    const help =
      control
        .getAttribute("aria-describedby")
        ?.split(" ")
        .filter((d) => d !== id) ?? [];
    if (!message) {
      error?.remove();
      control.removeAttribute("aria-invalid");
      control.classList.replace("border-danger", "border-graphite");
      if (help.length) control.setAttribute("aria-describedby", help.join(" "));
      else control.removeAttribute("aria-describedby");
      return;
    }
    if (!error) {
      error = document.createElement("p");
      error.id = id;
      error.className = "font-mono text-micro text-danger";
      (control.closest(".relative") ?? control).after(error);
    }
    error.textContent = message;
    control.setAttribute("aria-invalid", "true");
    control.classList.replace("border-graphite", "border-danger");
    control.setAttribute("aria-describedby", [id, ...help].join(" "));
  };

  // Messages in the page's language, from the form's data-msg-* attributes
  type Messages = { required: string; email: string; failed: string; sending: string; tooMany: string };
  const messagesOf = (form: HTMLFormElement): Messages => {
    const d = form.dataset;
    return {
      required: d.msgRequired ?? "",
      email: d.msgEmail ?? "",
      failed: d.msgFailed ?? "",
      sending: d.msgSending ?? "",
      tooMany: d.msgTooMany ?? "",
    };
  };

  const check = (control: Control, msg: Messages): boolean => {
    const value = control.value.trim();
    let message = "";
    if (control.required && !value) message = msg.required;
    else if (control.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = msg.email;
    setError(control, message);
    return !message;
  };

  for (const form of document.querySelectorAll<HTMLFormElement>("form[data-contact]")) {
    const status = form.querySelector<HTMLElement>("[data-form-status]") as HTMLElement;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]') as HTMLButtonElement;
    const controls = [...form.querySelectorAll<Control>("input:not([name=website]):not([type=radio]), textarea, select")];
    const msg = messagesOf(form);

    // Re-check a field once it has been flagged, as the user corrects it
    for (const control of controls) {
      control.addEventListener("blur", () => control.hasAttribute("aria-invalid") && check(control, msg));
      control.addEventListener("input", () => control.hasAttribute("aria-invalid") && check(control, msg));
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const invalid = controls.filter((control) => !check(control, msg));
      if (invalid.length) {
        invalid[0]?.focus();
        return;
      }

      submit.disabled = true;
      status.className = "font-mono text-small text-mesure";
      status.textContent = msg.sending;
      try {
        const res = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        if (!res.ok) {
          // 429: too many messages from this address
          throw new Error(res.status === 429 ? msg.tooMany : msg.failed);
        }
        form.reset();
        status.textContent = "";
        // Thank-you panel in place of the form, focus moved to its title
        const success = form.parentElement?.querySelector<HTMLElement>("[data-form-success]");
        if (success) {
          form.hidden = true;
          success.hidden = false;
          success.querySelector<HTMLElement>("[data-success-title]")?.focus();
        }
      } catch (err) {
        status.className = "font-mono text-small text-danger";
        // A TypeError is a network failure: no message worth showing
        status.textContent = err instanceof Error && !(err instanceof TypeError) ? err.message : msg.failed;
      } finally {
        submit.disabled = false;
      }
    });
  }
};
