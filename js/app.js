/* ==========================================================================
   AFSL — Main Interactive Application Controller (Zero-Dependency ES6+)
   ========================================================================== */

(function () {
  "use strict";

  const GITHUB_USERNAME = "devfelipelimabr";
  const GITHUB_API_URL = `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=30&type=owner`;
  const CACHE_KEY = "afsl-github-repos-v1";
  const CACHE_TTL_MS = 15 * 60 * 1000;

  /* ------------------------------------------------------------------------
     Curated Featured Projects & Offline Fallback Catalog
     ------------------------------------------------------------------------ */
  const FEATURED_ALEM_DO_PEDIDO = {
    id: "alem-do-pedido",
    title: "Além do Pedido",
    kicker:
      "Produto em destaque · SaaS em produção · alem-do-pedido.discloud.app",
    description:
      "Plataforma SaaS voltada para a gestão completa de operações de delivery, cardápios digitais multi-loja, controle de pedidos em tempo real com Modo Cozinha (KDS) e integrações via API.",
    image: "src/assets/images/alem_do_pedido_showcase_1798055013272.jpg",
    imageAlt:
      "Interface do Além do Pedido exibindo o Modo Cozinha (KDS) e cardápio digital de delivery",
    liveUrl: "https://alem-do-pedido.discloud.app",
    liveLabel: "Acessar Além do Pedido ↗",
    repoUrl: "https://github.com/devfelipelimabr",
    repoLabel: "Perfil no GitHub ↗",
    stats: [
      { label: "Modelo", value: "SaaS Multi-loja" },
      { label: "Módulo chave", value: "Modo Cozinha (KDS)" },
      { label: "Integrações", value: "API & Automação" },
      { label: "Status", value: "Em produção" },
    ],
    highlights: [
      "Exibição de pedidos em tempo real no Modo Cozinha (KDS), substituindo comandas de papel e reduzindo gargalos em horários de pico.",
      "Gestão completa de catálogo de produtos, complementos, personalizações, horários de funcionamento e regiões de entrega.",
      "Suporte a múltiplos pontos de venda e identidades visuais próprias em uma única plataforma.",
      "API estruturada com controle de escopos para conectar bots de WhatsApp, agentes de atendimento e sistemas ERP externos.",
    ],
    topics: [
      "SaaS",
      "Delivery",
      "KDS em Tempo Real",
      "Cardápio Digital",
      "API REST",
      "Arquitetura Fullstack",
    ],
  };

  const CURATED_JAVAI = {
    id: "curated-javai",
    name: "javai-delivery-app",
    displayTitle: "JáVai Delivery App",
    description:
      "Aplicativo de delivery que conecta clientes a restaurantes e lojas locais com pedidos rápidos, acompanhamento simplificado e experiência mobile intuitiva.",
    language: "JavaScript",
    stargazers_count: 0,
    forks_count: 0,
    updated_at: "2024-08-01T00:00:00Z",
    html_url: "https://github.com/devfelipelimabr",
    homepage: "https://javai.shop/",
    topics: ["Delivery", "Web App", "UX/UI", "Mobile-First"],
    image: "img/javai.png",
    isCurated: true,
    highlights: [
      "Vitrine digital focada em velocidade de pedido e descoberta de lojas e restaurantes locais.",
      "Fluxo de navegação responsivo criado para conversão direta no smartphone.",
    ],
  };

  const FALLBACK_REPOS = [
    CURATED_JAVAI,
    {
      id: "fallback-git-page",
      name: "git-page",
      displayTitle: "AFSL Portfolio (GitPage)",
      description:
        "Portfólio pessoal e comercial de A. Felipe S. Lima com arquitetura estática de alta performance, tema duplo, SEO estruturado e vitrine integrada ao GitHub.",
      language: "JavaScript",
      stargazers_count: 1,
      forks_count: 0,
      updated_at: new Date().toISOString(),
      html_url: "https://github.com/devfelipelimabr/git-page",
      homepage: "",
      topics: ["HTML5", "CSS3", "JavaScript", "SEO", "GitHub Pages"],
      isCurated: true,
    },
  ];

  /* ------------------------------------------------------------------------
     Application State
     ------------------------------------------------------------------------ */
  const state = {
    repos: [],
    activeLang: "Todos",
    sortBy: "updated",
    searchQuery: "",
    status: "loading", // 'loading' | 'ready' | 'fallback'
    lastFocusedElement: null,
  };

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Theme Controller (Dual-Theme + SVG Logo Swap + Persistence)
     ------------------------------------------------------------------------ */
  function getCurrentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light"
      ? "light"
      : "dark";
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    if (persist) {
      try {
        localStorage.setItem("afsl-theme", theme);
      } catch (e) {}
    }

    const isLight = theme === "light";
    const themeColorMeta = document.getElementById("theme-color-meta");
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", isLight ? "#FAFAFA" : "#050505");
    }

    const logoSrc = isLight ? "img/blackLogo.svg" : "img/whiteLogo.svg";
    document.querySelectorAll("[data-logo]").forEach((img) => {
      img.setAttribute("src", logoSrc);
    });

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isLight));
      const label = btn.querySelector("[data-theme-label]");
      if (label) {
        label.textContent = isLight ? "Modo escuro" : "Modo claro";
      }
    });
  }

  function initTheme() {
    applyTheme(getCurrentTheme(), false);

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = getCurrentTheme() === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileMenu() {
    const toggleBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (!toggleBtn || !drawer) return;

    function setMenuOpen(open) {
      toggleBtn.setAttribute("aria-expanded", String(open));
      toggleBtn.setAttribute(
        "aria-label",
        open ? "Fechar menu de navegação" : "Abrir menu de navegação"
      );
      drawer.hidden = !open;
      document.body.classList.toggle("menu-open", open);
    }

    toggleBtn.addEventListener("click", () => {
      const currentlyOpen = toggleBtn.getAttribute("aria-expanded") === "true";
      setMenuOpen(!currentlyOpen);
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    window.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        toggleBtn.getAttribute("aria-expanded") === "true"
      ) {
        setMenuOpen(false);
        toggleBtn.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 768 && !drawer.hidden) {
        setMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Refined Fast Scramble Reveal for Hero Name (Zero console.log)
     ------------------------------------------------------------------------ */
  function initNameScramble() {
    const el = document.getElementById("scramble-name");
    if (!el || prefersReducedMotion) return;

    const targetText = el.dataset.text || el.textContent.trim();
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    let revealed = 0;

    const revealTimer = window.setInterval(() => {
      revealed += 1;
      if (revealed >= targetText.length) {
        window.clearInterval(revealTimer);
        window.clearInterval(frameTimer);
        el.textContent = targetText;
      }
    }, 85);

    const frameTimer = window.setInterval(() => {
      let output = "";
      for (let i = 0; i < targetText.length; i += 1) {
        if (i < revealed || targetText[i] === " ") {
          output += targetText[i];
        } else {
          output += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      el.textContent = output;
    }, 40);
  }

  /* ------------------------------------------------------------------------
     4. Video Reel Play/Pause Accessibility Control
     ------------------------------------------------------------------------ */
  function initReelControl() {
    const video = document.getElementById("afsl-reel-video");
    const btn = document.getElementById("reel-toggle");
    if (!video || !btn) return;

    if (prefersReducedMotion) {
      video.pause();
      btn.textContent = "Reproduzir vídeo";
      btn.setAttribute("aria-pressed", "true");
    }

    btn.addEventListener("click", () => {
      if (video.paused) {
        video.play().catch(() => {});
        btn.textContent = "Pausar vídeo";
        btn.setAttribute("aria-label", "Pausar vídeo de fundo");
        btn.setAttribute("aria-pressed", "false");
      } else {
        video.pause();
        btn.textContent = "Reproduzir vídeo";
        btn.setAttribute("aria-label", "Reproduzir vídeo de fundo");
        btn.setAttribute("aria-pressed", "true");
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Copy Email Utility with Inline Feedback (No window.alert)
     ------------------------------------------------------------------------ */
  function initCopyEmail() {
    const triggers = document.querySelectorAll("[data-copy-email]");
    triggers.forEach((btn) => {
      btn.addEventListener("click", async () => {
        const email = btn.getAttribute("data-copy-email");
        const feedbackEl = btn.querySelector("[data-copy-feedback]");
        if (!email || !feedbackEl) return;

        const originalText =
          feedbackEl.dataset.originalText || feedbackEl.textContent;
        feedbackEl.dataset.originalText = originalText;

        let copied = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(email);
            copied = true;
          }
        } catch (e) {
          copied = false;
        }

        if (!copied) {
          const temp = document.createElement("textarea");
          temp.value = email;
          temp.setAttribute("readonly", "");
          temp.style.position = "fixed";
          temp.style.opacity = "0";
          document.body.appendChild(temp);
          temp.select();
          try {
            copied = document.execCommand("copy");
          } catch (e) {
            copied = false;
          }
          document.body.removeChild(temp);
        }

        feedbackEl.textContent = copied
          ? "E-mail copiado!"
          : "felipelima85@hotmail.com";

        window.clearTimeout(Number(btn.dataset.resetTimer || 0));
        const timerId = window.setTimeout(() => {
          feedbackEl.textContent = originalText;
        }, 2400);
        btn.dataset.resetTimer = String(timerId);
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Project Detail Modal (Accessible Focus Management & ESC Close)
     ------------------------------------------------------------------------ */
  const modalEl = document.getElementById("project-modal");
  const modalDialog = modalEl ? modalEl.querySelector(".modal-dialog") : null;
  const modalCloseBtn = document.getElementById("modal-close-btn");

  function openProjectModal(project, triggerEl) {
    if (!modalEl || !modalDialog) return;

    state.lastFocusedElement = triggerEl || document.activeElement;

    const kickerEl = document.getElementById("modal-kicker");
    const mediaWrap = document.getElementById("modal-media");
    const imageEl = document.getElementById("modal-image");
    const titleEl = document.getElementById("modal-title");
    const descEl = document.getElementById("modal-description");
    const statsEl = document.getElementById("modal-stats");
    const highlightsWrap = document.getElementById("modal-highlights-wrap");
    const highlightsEl = document.getElementById("modal-highlights");
    const topicsWrap = document.getElementById("modal-topics-wrap");
    const topicsEl = document.getElementById("modal-topics");
    const actionsEl = document.getElementById("modal-actions");

    kickerEl.textContent = project.kicker || "Projeto";
    titleEl.textContent = project.title;
    descEl.textContent =
      project.description ||
      "Projeto desenvolvido por Felipe Lima disponível publicamente no GitHub.";

    if (project.image) {
      imageEl.src = project.image;
      imageEl.alt = project.imageAlt || `Prévia de ${project.title}`;
      mediaWrap.hidden = false;
    } else {
      imageEl.removeAttribute("src");
      mediaWrap.hidden = true;
    }

    statsEl.innerHTML = "";
    if (project.stats && project.stats.length > 0) {
      project.stats.forEach((item) => {
        const box = document.createElement("div");
        box.className = "modal-stat";

        const label = document.createElement("span");
        label.className = "modal-stat-label";
        label.textContent = item.label;

        const val = document.createElement("span");
        val.className = "modal-stat-value mono";
        val.textContent = item.value;

        box.append(label, val);
        statsEl.appendChild(box);
      });
      statsEl.hidden = false;
    } else {
      statsEl.hidden = true;
    }

    highlightsEl.innerHTML = "";
    if (project.highlights && project.highlights.length > 0) {
      project.highlights.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        highlightsEl.appendChild(li);
      });
      highlightsWrap.hidden = false;
    } else {
      highlightsWrap.hidden = true;
    }

    if (project.topics && project.topics.length > 0) {
      topicsEl.textContent = project.topics.join(" · ");
      topicsWrap.hidden = false;
    } else {
      topicsWrap.hidden = true;
    }

    actionsEl.innerHTML = "";
    if (project.repoUrl) {
      const repoLink = document.createElement("a");
      repoLink.href = project.repoUrl;
      repoLink.target = "_blank";
      repoLink.rel = "noopener noreferrer";
      repoLink.className = project.liveUrl
        ? "btn btn-secondary"
        : "btn btn-primary";
      repoLink.textContent = project.repoLabel || "Ver no GitHub ↗";
      actionsEl.appendChild(repoLink);
    }

    if (project.liveUrl) {
      const liveLink = document.createElement("a");
      liveLink.href = project.liveUrl;
      liveLink.target = "_blank";
      liveLink.rel = "noopener noreferrer";
      liveLink.className = "btn btn-primary";
      liveLink.textContent = project.liveLabel || "Abrir projeto ao vivo ↗";
      actionsEl.appendChild(liveLink);
    }

    modalEl.hidden = false;
    document.body.classList.add("modal-open");
    modalDialog.focus();
  }

  function closeProjectModal() {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.classList.remove("modal-open");
    if (
      state.lastFocusedElement &&
      typeof state.lastFocusedElement.focus === "function"
    ) {
      state.lastFocusedElement.focus();
    }
  }

  function initModal() {
    if (!modalEl) return;

    const featuredBtn = document.getElementById("open-alem-do-pedido-modal");
    if (featuredBtn) {
      featuredBtn.addEventListener("click", () => {
        openProjectModal(FEATURED_ALEM_DO_PEDIDO, featuredBtn);
      });
    }

    if (modalCloseBtn) {
      modalCloseBtn.addEventListener("click", closeProjectModal);
    }

    modalEl.addEventListener("click", (event) => {
      if (event.target === modalEl) {
        closeProjectModal();
      }
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modalEl.hidden) {
        closeProjectModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. GitHub Public Repositories Feed + Filtering, Sorting & Caching
     ------------------------------------------------------------------------ */
  function formatMonthYear(isoDate) {
    if (!isoDate) return "Recente";
    try {
      const date = new Date(isoDate);
      return new Intl.DateTimeFormat("pt-BR", {
        month: "short",
        year: "numeric",
      }).format(date);
    } catch (e) {
      return "Recente";
    }
  }

  function formatRepoDisplayTitle(name) {
    return name
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  function sanitizeUrl(url) {
    if (!url || typeof url !== "string") return "";
    const trimmed = url.trim();
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return "";
  }

  function repoToModalData(repo) {
    const liveUrl = sanitizeUrl(repo.homepage);
    const updated = formatMonthYear(repo.updated_at);
    const language = repo.language || "Web";

    return {
      title: repo.displayTitle || formatRepoDisplayTitle(repo.name),
      kicker: repo.isCurated
        ? `Projeto selecionado · ${language}`
        : `Repositório GitHub · ${language} · Atualizado em ${updated}`,
      description:
        repo.description ||
        "Repositório público mantido por Felipe Lima no GitHub. Acesse o código-fonte para explorar a implementação completa.",
      image: repo.image || "",
      imageAlt: repo.displayTitle || repo.name,
      liveUrl,
      liveLabel: liveUrl ? "Acessar aplicação ↗" : "",
      repoUrl: repo.html_url,
      repoLabel: "Abrir no GitHub ↗",
      stats: [
        { label: "Linguagem", value: language },
        { label: "Estrelas", value: String(repo.stargazers_count || 0) },
        { label: "Forks", value: String(repo.forks_count || 0) },
        { label: "Atualização", value: updated },
      ],
      highlights: repo.highlights || [],
      topics:
        repo.topics && repo.topics.length > 0
          ? repo.topics
          : [language, "Open Source", "GitHub"],
    };
  }

  function readCachedRepos() {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.items) ||
        Date.now() - parsed.timestamp > CACHE_TTL_MS
      ) {
        return null;
      }
      return parsed.items;
    } catch (e) {
      return null;
    }
  }

  function writeCachedRepos(items) {
    try {
      sessionStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ timestamp: Date.now(), items })
      );
    } catch (e) {}
  }

  function buildLanguageFilters(repos) {
    const container = document.getElementById("language-filters");
    if (!container) return;

    const counts = new Map();
    repos.forEach((repo) => {
      const lang = repo.language || "Outros";
      counts.set(lang, (counts.get(lang) || 0) + 1);
    });

    const sortedLangs = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([lang]) => lang);

    const languages = ["Todos", ...sortedLangs];
    if (!languages.includes(state.activeLang)) {
      state.activeLang = "Todos";
    }

    container.innerHTML = "";
    languages.forEach((lang) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-tab${lang === state.activeLang ? " is-active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(lang === state.activeLang));
      btn.dataset.lang = lang;
      btn.textContent = lang;

      btn.addEventListener("click", () => {
        state.activeLang = lang;
        container.querySelectorAll(".filter-tab").forEach((tab) => {
          const active = tab.dataset.lang === lang;
          tab.classList.toggle("is-active", active);
          tab.setAttribute("aria-selected", String(active));
        });
        renderReposGrid();
      });

      container.appendChild(btn);
    });
  }

  function getFilteredRepos() {
    const query = state.searchQuery.trim().toLowerCase();

    const filtered = state.repos.filter((repo) => {
      const lang = repo.language || "Outros";
      if (state.activeLang !== "Todos" && lang !== state.activeLang) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        repo.name,
        repo.displayTitle || "",
        repo.description || "",
        lang,
        ...(repo.topics || []),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });

    filtered.sort((a, b) => {
      if (state.sortBy === "stars") {
        const starDiff = (b.stargazers_count || 0) - (a.stargazers_count || 0);
        if (starDiff !== 0) return starDiff;
      }
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });

    return filtered;
  }

  function renderReposGrid() {
    const grid = document.getElementById("repos-grid");
    const emptyEl = document.getElementById("repos-empty-state");
    const statusText = document.getElementById("repos-status-text");
    const fallbackNotice = document.getElementById("repos-fallback-notice");
    if (!grid) return;

    const items = getFilteredRepos();
    grid.innerHTML = "";

    if (fallbackNotice) {
      fallbackNotice.hidden = state.status !== "fallback";
    }

    if (statusText) {
      const total = state.repos.length;
      const shown = items.length;
      statusText.textContent =
        state.status === "fallback"
          ? `${shown} de ${total} projetos em vitrine curada`
          : `${shown} de ${total} projetos públicos sincronizados com @${GITHUB_USERNAME}`;
    }

    if (items.length === 0) {
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    items.forEach((repo) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "repo-card";
      card.setAttribute(
        "aria-label",
        `Abrir detalhes do projeto ${repo.displayTitle || repo.name}`
      );

      const top = document.createElement("div");
      top.className = "repo-card-top";

      const title = document.createElement("h4");
      title.className = "repo-card-title";
      title.textContent = repo.displayTitle || formatRepoDisplayTitle(repo.name);

      const arrow = document.createElement("span");
      arrow.className = "repo-card-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";

      top.append(title, arrow);

      const desc = document.createElement("p");
      desc.className = "repo-card-desc";
      desc.textContent =
        repo.description ||
        "Projeto público de engenharia de software e desenvolvimento web.";

      const footer = document.createElement("div");
      footer.className = "repo-card-footer";

      const metaLeft = document.createElement("span");
      metaLeft.className = "mono";
      const langLabel = repo.language || "Web";
      const stars = repo.stargazers_count || 0;
      metaLeft.textContent =
        stars > 0 ? `${langLabel} · ★ ${stars}` : langLabel;

      const metaRight = document.createElement("span");
      metaRight.className = "mono";
      metaRight.textContent = formatMonthYear(repo.updated_at);

      footer.append(metaLeft, metaRight);
      card.append(top, desc, footer);

      card.addEventListener("click", () => {
        openProjectModal(repoToModalData(repo), card);
      });

      grid.appendChild(card);
    });
  }

  async function loadGitHubRepos(forceRefresh) {
    const grid = document.getElementById("repos-grid");
    const statusText = document.getElementById("repos-status-text");
    if (!grid) return;

    if (!forceRefresh) {
      const cached = readCachedRepos();
      if (cached && cached.length > 0) {
        state.repos = cached;
        state.status = "ready";
        buildLanguageFilters(state.repos);
        renderReposGrid();
        return;
      }
    }

    state.status = "loading";
    if (statusText) {
      statusText.textContent = `Carregando repositórios públicos de @${GITHUB_USERNAME}…`;
    }

    try {
      const response = await fetch(GITHUB_API_URL, {
        headers: { Accept: "application/vnd.github+json" },
      });

      if (!response.ok) {
        throw new Error(`GitHub API HTTP ${response.status}`);
      }

      const rawRepos = await response.json();
      if (!Array.isArray(rawRepos)) {
        throw new Error("Invalid GitHub API payload");
      }

      // Exclude forks and profile README repo to keep showcase focused on real projects
      const authored = rawRepos
        .filter(
          (repo) =>
            !repo.fork &&
            !repo.archived &&
            repo.name.toLowerCase() !== GITHUB_USERNAME.toLowerCase()
        )
        .map((repo) => ({
          id: repo.id,
          name: repo.name,
          displayTitle: formatRepoDisplayTitle(repo.name),
          description: repo.description || "",
          language: repo.language || "Web",
          stargazers_count: repo.stargazers_count || 0,
          forks_count: repo.forks_count || 0,
          updated_at: repo.pushed_at || repo.updated_at,
          html_url: repo.html_url,
          homepage: repo.homepage || "",
          topics: Array.isArray(repo.topics) ? repo.topics : [],
        }));

      const hasJavai = authored.some((r) =>
        r.name.toLowerCase().includes("javai")
      );
      const combined = hasJavai ? authored : [...authored, CURATED_JAVAI];

      state.repos = combined.length > 0 ? combined : FALLBACK_REPOS;
      state.status = combined.length > 0 ? "ready" : "fallback";

      if (state.status === "ready") {
        writeCachedRepos(state.repos);
      }
    } catch (error) {
      state.repos = FALLBACK_REPOS;
      state.status = "fallback";
    }

    buildLanguageFilters(state.repos);
    renderReposGrid();
  }

  function initPortfolioControls() {
    const searchInput = document.getElementById("repo-search");
    if (searchInput) {
      searchInput.addEventListener("input", (event) => {
        state.searchQuery = event.target.value;
        renderReposGrid();
      });
    }

    const sortButtons = document.querySelectorAll("[data-sort]");
    sortButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sortBy = btn.dataset.sort || "updated";
        sortButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderReposGrid();
      });
    });

    const clearBtn = document.getElementById("clear-filters-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        state.activeLang = "Todos";
        state.searchQuery = "";
        if (searchInput) searchInput.value = "";
        buildLanguageFilters(state.repos);
        renderReposGrid();
      });
    }

    const retryBtn = document.getElementById("retry-github-btn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => loadGitHubRepos(true));
    }

    loadGitHubRepos(false);
  }

  /* ------------------------------------------------------------------------
     8. Subtle Desktop-Only Compositor Custom Cursor
     ------------------------------------------------------------------------ */
  function initDesktopCursor() {
    if (prefersReducedMotion) return;
    if (
      !window.matchMedia ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }

    const cursor = document.getElementById("custom-cursor");
    if (!cursor) return;

    let rafId = null;
    let mouseX = -100;
    let mouseY = -100;

    function updatePosition() {
      const offset = cursor.classList.contains("is-active") ? 14 : 7;
      cursor.style.transform = `translate3d(${mouseX - offset}px, ${
        mouseY - offset
      }px, 0)`;
      rafId = null;
    }

    window.addEventListener(
      "mousemove",
      (event) => {
        mouseX = event.clientX;
        mouseY = event.clientY;
        cursor.classList.add("is-visible");
        if (!rafId) {
          rafId = window.requestAnimationFrame(updatePosition);
        }
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      cursor.classList.remove("is-visible");
    });

    document.addEventListener(
      "mouseover",
      (event) => {
        const interactive = event.target.closest("a, button, input");
        cursor.classList.toggle("is-active", Boolean(interactive));
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     9. Dynamic Copyright Year
     ------------------------------------------------------------------------ */
  function initCurrentYear() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* ------------------------------------------------------------------------
     10. Portrait Tap / Click Glitch Pulse (Mobile & Keyboard Friendly)
     ------------------------------------------------------------------------ */
  function initPortraitGlitchPulse() {
    if (prefersReducedMotion) return;
    const frame = document.getElementById("portrait-frame");
    if (!frame) return;

    let pulseTimer = null;
    function triggerPulse() {
      frame.classList.remove("is-glitching");
      // Force reflow so rapid taps replay the short glitch burst
      void frame.offsetWidth;
      frame.classList.add("is-glitching");
      window.clearTimeout(pulseTimer);
      pulseTimer = window.setTimeout(() => {
        frame.classList.remove("is-glitching");
      }, 390);
    }

    frame.addEventListener("click", triggerPulse);
    frame.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        triggerPulse();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function boot() {
    document.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        img.style.display = "none";
      });
    });

    initTheme();
    initMobileMenu();
    initNameScramble();
    initReelControl();
    initCopyEmail();
    initModal();
    initPortfolioControls();
    initDesktopCursor();
    initCurrentYear();
    initPortraitGlitchPulse();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
