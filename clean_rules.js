val cleanRulesJs = """
    (function () {
      const STORAGE_KEY = "wicca_clean_rules_v2";
      const STYLE_ID = "wicca-clean-rules-style";

      const DEFAULT_RULES = {
        "youtube.com": {
          css: `
            ytm-mobile-topbar-renderer,
            header.mWebHeader,
            #header-bar,
            ytm-shorts-header-renderer,
            .reel-player-header,
            [class*="shorts-header"],
            [class*="ShortsHeader"] {
              display: none !important;
              height: 0 !important;
              min-height: 0 !important;
              opacity: 0 !important;
              pointer-events: none !important;
            }
            body,
            ytm-app,
            #app {
              padding-top: 0 !important;
              margin-top: 0 !important;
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
        const targetParent = document.head || document.documentElement;
        if (!targetParent) return;

        let styleEl = document.getElementById(STYLE_ID);
        if (!styleEl) {
          styleEl = document.createElement("style");
          styleEl.id = STYLE_ID;
          targetParent.appendChild(styleEl);
        }
        if (styleEl.textContent !== cssText) {
          styleEl.textContent = cssText;
        }
      }

      let observerStarted = false;
      function watchDom(cssText) {
        if (!cssText || observerStarted) return;
        const root = document.documentElement || document.body;
        if (!root) return;

        observerStarted = true;
        const observer = new MutationObserver(() => {
          applyCss(cssText);
        });
        observer.observe(root, { childList: true, subtree: true });
      }

      function init() {
        const activeRules = loadCachedRules();
        const initialCss = getMatchingCss(activeRules);
        applyCss(initialCss);
        watchDom(initialCss);

        // Kısa gecikmeli ikinci yoklama (Shorts DOM geç yerleşirse)
        setTimeout(() => applyCss(initialCss), 400);
        setTimeout(() => applyCss(initialCss), 1200);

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
              watchDom(updatedCss);
            })
            .catch(() => {})
            .finally(() => clearTimeout(timer));
        }
      }

      init();
    })();
""".trimIndent()
