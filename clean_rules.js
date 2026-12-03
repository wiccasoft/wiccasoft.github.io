(function () {
  const STORAGE_KEY = "wicca_clean_rules_v1";
  const STYLE_ID = "wicca-clean-rules-style";

  // Sunucudan gelen veya yedek kurallar buraya işlenir
  const DEFAULT_RULES = {
    "youtube.com": {
      css: `
        ytm-mobile-topbar-renderer,
        header.mWebHeader,
        #header-bar {
          display: none !important;
        }
        body {
          padding-top: 0 !important;
        }
      `
    }
  };

  function loadCachedRules() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_RULES;
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_RULES, parsed);
    } catch (_) {
      return DEFAULT_RULES;
    }
  }

  function saveCachedRules(rules) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
    } catch (_) {}
  }

  function getMatchingCss(rules) {
    const host = window.location.hostname || "";
    const parts = [];

    Object.keys(rules).forEach((domain) => {
      if (host === domain || host.endsWith("." + domain)) {
        const rule = rules[domain];
        if (rule && typeof rule.css === "string") {
          parts.push(rule.css);
        }
      }
    });

    return parts.join("\n");
  }

  function applyCss(cssText) {
    if (!cssText) return;
    let styleEl = document.getElementById(STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(styleEl);
    }
    if (styleEl.textContent !== cssText) {
      styleEl.textContent = cssText;
    }
  }

  function watchDom(cssText) {
    if (!cssText || !document.body) return;
    const observer = new MutationObserver(() => {
      applyCss(cssText);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    const activeRules = loadCachedRules();
    const initialCss = getMatchingCss(activeRules);
    applyCss(initialCss);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => watchDom(initialCss), { once: true });
    } else {
      watchDom(initialCss);
    }

    // Uzak kuralları arka planda tazele (örnek: aynı origin veya wiccasoft.xyz)
    if (navigator.onLine) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);

      fetch("https://wiccasoft.xyz/clean_rules.json", {
        signal: controller.signal,
        cache: "no-store"
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((remoteRules) => {
          if (!remoteRules || typeof remoteRules !== "object") return;
          const merged = Object.assign({}, DEFAULT_RULES, remoteRules);
          saveCachedRules(merged);
          const updatedCss = getMatchingCss(merged);
          applyCss(updatedCss);
        })
        .catch(() => {})
        .finally(() => clearTimeout(timer));
    }
  }

  init();
})();