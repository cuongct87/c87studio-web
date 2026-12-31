function translate(en, vi) {
  return document.documentElement.lang === "vi" ? vi : en;
}

const language = (() => {
  const control = document.querySelector(".festival-controls");
  const buttons = control.querySelectorAll(".language-switch button");
  const key = "tet2027.language";
  const listeners = [];

  function onChange(render) {
    listeners.push(render);
    render();
  }

  function select(lang) {
    document.documentElement.lang = lang;
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.lang === lang)));
    listeners.forEach(render => render());
  }

  let initial = window.TET_CONFIG?.defaultLanguage === "vi" ? "vi" : "en";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "vi" || saved === "en") initial = saved;
  } catch {
    /* The switch also works when the browser blocks storage. */
  }
  select(initial);
  buttons.forEach(button => {
    button.addEventListener("click", () => {
      if (button.lang === document.documentElement.lang) return;
      select(button.lang);
      try {
        localStorage.setItem(key, button.lang);
      } catch {
        /* The preference still applies for this visit. */
      }
    });
  });

  function bind(root) {
    root.querySelectorAll("[data-vi]").forEach(element => {
      const en = element.textContent;
      onChange(() => {
        element.textContent = translate(en, element.dataset.vi);
      });
    });
    for (const attr of ["aria-label", "placeholder", "title"]) {
      const translated = "data-vi-" + attr.replace("aria-", "");
      root.querySelectorAll("[" + translated + "]").forEach(element => {
        const en = element.getAttribute(attr);
        onChange(() => element.setAttribute(attr, translate(en, element.getAttribute(translated))));
      });
    }
  }
  bind(document);

  // Templates are inert until first use. Translate their original labels
  // once, before inserting them, including after a language change.
  function mount(template) {
    bind(template.content);
    template.replaceWith(template.content);
  }

  return { control, onChange, mount };
})();
