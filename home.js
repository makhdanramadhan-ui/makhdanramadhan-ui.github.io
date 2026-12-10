(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const SLIDE_INTERVAL = 3000;

  function whenVisible(element, onChange, rootMargin = "0px") {
    if (!("IntersectionObserver" in window)) {
      onChange(true);
      return;
    }
    new IntersectionObserver((entries) => onChange(entries[0].isIntersecting), { rootMargin }).observe(element);
  }

  function startShowcase() {
    const showcase = document.querySelector("[data-showcase]");
    if (!showcase) return;
    const tabs = [...showcase.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
    const panelInterval = (panel) => Math.max(7000, panel.querySelectorAll("[data-slide-name]").length * SLIDE_INTERVAL);
    let interval = panelInterval(panels[0]);
    let index = 0;
    let timer = 0;
    let autoplay = !reduceMotion.matches;
    let onScreen = false;
    let hovered = false;

    const applyInterval = () => {
      interval = panelInterval(panels[index]);
      showcase.style.setProperty("--showcase-interval", `${interval}ms`);
    };

    const select = (next, focus) => {
      index = (next + tabs.length) % tabs.length;
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      if (focus) tabs[index].focus();
      applyInterval();
      showcase.dispatchEvent(new CustomEvent("showcase:change", { detail: { panel: panels[index] } }));
      restartProgress();
    };

    const restartProgress = () => {
      const bar = tabs[index].querySelector(".project-tab-progress");
      bar.style.animation = "none";
      requestAnimationFrame(() => {
        bar.style.animation = "";
      });
      schedule();
    };

    const running = () => autoplay && onScreen && !hovered && !document.hidden;

    const schedule = () => {
      clearTimeout(timer);
      showcase.classList.toggle("is-autoplay", autoplay);
      showcase.classList.toggle("is-paused", !running());
      if (running()) timer = setTimeout(() => select(index + 1, false), interval);
    };

    const stopAutoplay = () => {
      autoplay = false;
      schedule();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => {
        stopAutoplay();
        select(i, false);
      });
      tab.addEventListener("keydown", (event) => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        let target = null;
        if (event.key in keys) target = index + keys[event.key];
        else if (event.key === "Home") target = 0;
        else if (event.key === "End") target = tabs.length - 1;
        if (target === null) return;
        event.preventDefault();
        stopAutoplay();
        select(target, true);
      });
    });

    showcase.addEventListener("pointerenter", () => {
      hovered = true;
      schedule();
    });
    showcase.addEventListener("pointerleave", () => {
      hovered = false;
      restartProgress();
    });
    showcase.addEventListener("focusin", stopAutoplay);
    document.addEventListener("visibilitychange", restartProgress);
    whenVisible(showcase, (isVisible) => {
      onScreen = isVisible;
      restartProgress();
    }, "-20% 0px");

    select(0, false);
  }

  const NETWORK = {
    hub: { id: "owner", name: "Akhdan (me)", initials: "MA", tone: "var(--sky)" },
    agents: [
      { id: "tracker", name: "Tracker", avatar: "tracker", tone: "var(--sky)" },
      { id: "worker", name: "Worker", avatar: "worker", tone: "var(--amber)" },
      { id: "researcher", name: "Researcher", avatar: "researcher", tone: "var(--lilac)" },
      { id: "trading", name: "Trading", avatar: "trading", tone: "var(--mint)" },
      { id: "dex", name: "DEX", avatar: "dex", tone: "var(--sky)" },
      { id: "campaign", name: "Campaign", avatar: "campaign", tone: "var(--coral)" },
      { id: "affiliate", name: "Affiliate", avatar: "affiliate", tone: "var(--amber)" },
      { id: "internship", name: "JobScrapeAgent", avatar: "internship", tone: "var(--lilac)" },
    ],
    script: [
      { from: "owner", to: "*", text: "Morning. Run today’s checks." },
      { from: "tracker", to: "owner", text: "Health check: every service is up." },
      { from: "researcher", to: "trading", text: "Scan sent: 10 Spot, 10 Futures, 10 DEX candidates." },
      { from: "trading", to: "tracker", text: "Reviewed. Still at most 3 entries today." },
      { from: "campaign", to: "tracker", text: "Video rendered. Waiting for audit." },
      { from: "tracker", to: "campaign", text: "Audit passed. Upload approved." },
      { from: "worker", to: "owner", text: "Coding job done. Ready for your review." },
      { from: "owner", to: "worker", text: "Approved. Deploy with a backup." },
      { from: "internship", to: "owner", text: "New listings sent to Telegram." },
    ],
  };

  function startNetwork() {
    const root = document.querySelector("[data-network] .network");
    if (!root) return;
    const stage = root.querySelector(".network-stage");
    const svg = root.querySelector(".network-links");
    const layer = root.querySelector(".network-nodes");
    const svgNS = "http://www.w3.org/2000/svg";
    const nodes = new Map();
    const links = new Map();

    const makeNode = (agent, i, isHub) => {
      const node = document.createElement("div");
      node.className = `network-node${isHub ? " is-hub" : ""}`;
      node.style.setProperty("--i", String(i));
      node.style.setProperty("--tone", agent.tone);
      const face = agent.avatar
        ? `<img src="assets/agents/${agent.avatar}.webp" width="64" height="64" alt="" loading="lazy" decoding="async">`
        : `<span>${agent.initials}</span>`;
      node.innerHTML = `<span class="network-bubble"></span><span class="network-avatar">${face}</span><span class="network-label">${agent.name}</span>`;
      layer.append(node);
      nodes.set(agent.id, { element: node, bubble: node.querySelector(".network-bubble"), x: 0, y: 0 });
    };

    makeNode(NETWORK.hub, 0, true);
    NETWORK.agents.forEach((agent, i) => {
      makeNode(agent, i + 1, false);
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("class", "network-link");
      svg.append(path);
      links.set(agent.id, path);
    });

    const layout = () => {
      const { width, height } = stage.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      const compact = width < 640;
      const cx = width / 2;
      const cy = height * (compact ? 0.5 : 0.52);
      const rx = width * (compact ? 0.38 : 0.37);
      const ry = height * (compact ? 0.4 : 0.36);
      const hub = nodes.get(NETWORK.hub.id);
      hub.x = cx;
      hub.y = cy;
      NETWORK.agents.forEach((agent, i) => {
        const angle = -Math.PI / 2 + (i + (compact ? 0 : 0.5)) * ((Math.PI * 2) / NETWORK.agents.length);
        const node = nodes.get(agent.id);
        node.x = cx + Math.cos(angle) * rx;
        node.y = cy + Math.sin(angle) * ry;
        const bend = 0.18;
        const mx = (cx + node.x) / 2 - (node.y - cy) * bend;
        const my = (cy + node.y) / 2 + (node.x - cx) * bend;
        links.get(agent.id).setAttribute("d", `M${cx} ${cy}Q${mx} ${my} ${node.x} ${node.y}`);
      });
      for (const node of nodes.values()) {
        node.element.style.left = `${node.x}px`;
        node.element.style.top = `${node.y}px`;
        const side = node.x < width * 0.3 ? "left" : node.x > width * 0.7 ? "right" : "center";
        node.bubble.style.left = side === "left" ? "-24px" : side === "right" ? "auto" : "50%";
        node.bubble.style.right = side === "right" ? "-24px" : "auto";
        node.bubble.style.translate = side === "center" ? "0" : "50%";
      }
    };
    new ResizeObserver(layout).observe(stage);

    const travel = (fromId, toId, tone) => {
      if (reduceMotion.matches) return;
      const legs = fromId === NETWORK.hub.id ? [[toId, false]] : toId === NETWORK.hub.id ? [[fromId, true]] : [[fromId, true], [toId, false]];
      let delay = 0;
      for (const [agentId, inbound] of legs) {
        const path = links.get(agentId);
        const length = path.getTotalLength();
        const dot = document.createElementNS(svgNS, "circle");
        dot.setAttribute("class", "network-packet");
        dot.setAttribute("r", "4");
        dot.style.setProperty("--tone", tone);
        dot.style.opacity = "0";
        svg.append(dot);
        const duration = 900;
        const begin = performance.now() + delay;
        const step = (now) => {
          const t = Math.min(1, Math.max(0, (now - begin) / duration));
          const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
          const point = path.getPointAtLength(length * (inbound ? 1 - eased : eased));
          dot.setAttribute("cx", String(point.x));
          dot.setAttribute("cy", String(point.y));
          dot.style.opacity = now < begin ? "0" : String(1 - Math.max(0, t - 0.85) / 0.15);
          if (t < 1) requestAnimationFrame(step);
          else dot.remove();
        };
        requestAnimationFrame(step);
        delay += duration;
      }
    };

    let step = 0;
    let timer = 0;
    let playing = false;
    const toneOf = (id) => (id === NETWORK.hub.id ? NETWORK.hub : NETWORK.agents.find((agent) => agent.id === id)).tone;

    const say = () => {
      const line = NETWORK.script[step % NETWORK.script.length];
      for (const node of nodes.values()) node.element.classList.remove("is-speaking");
      const speaker = nodes.get(line.from);
      speaker.bubble.textContent = line.text;
      speaker.element.classList.add("is-speaking");
      const targets = line.to === "*" ? NETWORK.agents.map((agent) => agent.id) : [line.to];
      for (const target of targets) travel(line.from, target, toneOf(line.from));
      step += 1;
      timer = setTimeout(say, 2800);
    };

    const setPlaying = (next) => {
      if (next === playing) return;
      playing = next;
      root.classList.toggle("is-playing", next || root.classList.contains("is-playing"));
      clearTimeout(timer);
      if (next && !reduceMotion.matches) timer = setTimeout(say, 700);
    };

    if (reduceMotion.matches) root.classList.add("is-playing");
    whenVisible(root, (isVisible) => setPlaying(isVisible && !document.hidden), "-15% 0px");
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) setPlaying(false);
    });
  }

  function startAgentLog() {
    const list = document.querySelector("[data-log]");
    if (!list) return;
    const lines = [...list.children];
    if (reduceMotion.matches) {
      for (const line of lines) line.classList.add("is-shown");
      return;
    }
    let shown = 0;
    let timer = 0;
    const tick = () => {
      if (shown === lines.length) {
        for (const line of lines) line.classList.remove("is-shown");
        shown = 0;
        timer = setTimeout(tick, 700);
        return;
      }
      lines[shown].classList.add("is-shown");
      shown += 1;
      timer = setTimeout(tick, shown === lines.length ? 3600 : 1300);
    };
    whenVisible(list, (isVisible) => {
      clearTimeout(timer);
      if (isVisible) timer = setTimeout(tick, 400);
    });
  }

  function startMarquee() {
    if (reduceMotion.matches) return;
    for (const row of document.querySelectorAll(".tool-row")) {
      row.append(...[...row.children].map((chip) => chip.cloneNode(true)));
    }
  }

  function startStackProgress() {
    const section = document.querySelector("[data-stack]");
    if (!section || !("IntersectionObserver" in window)) return;
    const cards = [...section.querySelectorAll(".stack-card")];
    const steps = [...section.querySelectorAll(".stack-progress li")];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const active = cards.indexOf(entry.target);
          steps.forEach((item, i) => item.setAttribute("data-active", String(i === active)));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const card of cards) observer.observe(card);
  }

  function startHeroClawd() {
    const hero = document.querySelector(".hero");
    const harness = document.querySelector("[data-harness]");
    const clawd = document.querySelector("[data-clawd]");
    const clawdStage = document.querySelector("[data-clawd-stage]");
    const copy = document.querySelector(".hero-copy");
    const heroTitle = document.querySelector(".hero-title");
    const heroLead = document.querySelector(".hero-lead");
    if (!hero || !harness || !clawd || !clawdStage || !copy) return;

    const svg = harness.querySelector(".hero-harness-links");
    const pulsesLayer = document.createElement("div");
    pulsesLayer.className = "hero-harness-pulses";
    pulsesLayer.setAttribute("aria-hidden", "true");
    svg.after(pulsesLayer);
    const nodes = [...harness.querySelectorAll(".harness-node")];
    const svgNS = "http://www.w3.org/2000/svg";
    const mobileQuery = matchMedia("(max-width: 760px)");
    const textRange = document.createRange();
    const root = document.documentElement;
    const clawdQ = clawd.querySelector(".clawd-q");

    const mobileCoords = {
      opencode: [9, 24],
      claudecode: [9, 38],
      omp: [9, 82],
      antigravity: [9, 95],
    };

    const items = nodes.map((el, i) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("class", "harness-link");
      path.dataset.id = el.dataset.id;
      svg.append(path);
      const pulse = document.createElement("span");
      pulse.className = "harness-pulse";
      pulse.dataset.id = el.dataset.id;
      pulsesLayer.append(pulse);
      const id = el.dataset.id;
      const item = {
        el,
        id,
        path,
        pulse,
        pulseAnim: null,
        col: Number(el.dataset.col),
        by: Number(el.dataset.y) / 100,
        phase: i * 1.17 + 0.4,
        speed: 0.52 + (i % 4) * 0.12,
        ampX: 3.5 + (i % 3) * 1.4,
        ampY: 4.5 + ((i + 1) % 3) * 1.6,
        baseX: 0,
        baseY: 0,
        curX: 0,
        curY: 0,
        visible: true,
        lastTransform: "",
        lastD: "",
      };
      const setActive = (on) => path.classList.toggle("is-active", on);
      el.addEventListener("pointerenter", () => setActive(true));
      el.addEventListener("pointerleave", () => setActive(false));
      el.addEventListener("focus", () => setActive(true));
      el.addEventListener("blur", () => setActive(false));
      return item;
    });

    const stage = { width: 0, height: 0, maxPace: 14 };
    const clawdBase = { x: 0, y: 0, w: 0, h: 0, valid: false };
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const mascot = {
      x: 0,
      offsetY: 0,
      targetX: 0,
      state: "stand",
      prevState: "",
      stateTimer: 4.5,
      stateElapsed: 0,
      dir: 1,
      stepClock: 0,
      stepPhase: 0,
      hopTimer: 0,
      hopDuration: 0,
      blinkTimer: 1.9,
      blinkLeft: 0,
      doubleBlink: false,
      tugItem: null,
      startledUntil: 0,
      reducedQTimer: 0,
      lastTransform: "",
    };

    const STATE_WEIGHTS = [
      ["stand", 0.30],
      ["sit", 0.28],
      ["tug", 0.22],
      ["walk", 0.14],
      ["hop", 0.06],
    ];

    const clearTug = () => {
      if (mascot.tugItem) {
        mascot.tugItem.path.classList.remove("is-tugged");
        mascot.tugItem.pulse.classList.remove("is-tugged");
        mascot.tugItem = null;
      }
    };

    const setState = (next) => {
      clearTug();
      mascot.prevState = mascot.state;
      mascot.state = next;
      mascot.stateElapsed = 0;
      clawd.dataset.state = next;
      clawd.classList.remove(
        "is-step-a",
        "is-step-b",
        "is-sitting",
        "is-tugging",
        "is-turn-left",
        "is-turn-right",
        "is-look-left",
        "is-look-right",
        "has-q",
      );

      if (next === "stand") {
        mascot.stateTimer = 2.8 + Math.random() * 2.0;
      } else if (next === "sit") {
        mascot.stateTimer = 3.2 + Math.random() * 2.4;
        clawd.classList.add("is-sitting");
      } else if (next === "tug") {
        mascot.stateTimer = 2.4 + Math.random() * 1.4;
        const visibleItems = items.filter((it) => it.visible);
        if (visibleItems.length) {
          mascot.tugItem = visibleItems[Math.floor(Math.random() * visibleItems.length)];
          mascot.tugItem.path.classList.add("is-tugged");
          mascot.tugItem.pulse.classList.add("is-tugged");
        }
        clawd.classList.add("is-tugging", "is-look-left");
      } else if (next === "walk") {
        mascot.targetX = pickTarget();
        mascot.stepClock = 0;
        mascot.stateTimer = 1.6;
      } else if (next === "hop") {
        mascot.hopTimer = 0;
        mascot.hopDuration = 0.32;
        mascot.stateTimer = 0.6;
      } else if (next === "startled") {
        mascot.stateTimer = 1.75;
        clawd.classList.add("has-q");
      }
    };

    const pickNextState = () => {
      const pool = STATE_WEIGHTS.filter(([name]) => name !== mascot.state);
      const total = pool.reduce((sum, [, w]) => sum + w, 0);
      let roll = Math.random() * total;
      for (const [name, w] of pool) {
        roll -= w;
        if (roll <= 0) return name;
      }
      return pool[0][0];
    };

    let booted = false;
    let raf = 0;
    let idleTimer = 0;
    let lastNow = 0;
    let lastDrawNow = 0;
    let elapsed = 0;
    let onScreen = true;
    const heroBox = { left: 0, top: 0, width: 1, height: 1 };

    const triggerStartled = () => {
      if (intro.active) return;
      if (!booted) boot();
      const now = performance.now();
      if (mascot.state === "startled" || now < mascot.startledUntil) return;
      if (reduceMotion.matches) {
        mascot.startledUntil = now + 1800;
        clawd.classList.add("has-q");
        clawd.dataset.state = "startled";
        clearTimeout(mascot.reducedQTimer);
        mascot.reducedQTimer = setTimeout(() => {
          clawd.classList.remove("has-q");
          clawd.dataset.state = "stand";
        }, 1400);
        return;
      }
      mascot.startledUntil = now + 2150;
      setState("startled");
      wake();
    };

    clawd.addEventListener("click", triggerStartled);
    clawd.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        triggerStartled();
      }
    });

    const contentLeftEdge = (element, fallback) => {
      if (!element) return fallback;
      let minLeft = fallback;
      for (const child of element.children) {
        textRange.selectNodeContents(child);
        const r = textRange.getBoundingClientRect();
        if (r.width > 0 && r.left < minLeft) minLeft = r.left;
      }
      textRange.selectNodeContents(element);
      const full = textRange.getBoundingClientRect();
      if (full.width > 0 && full.left < minLeft) minLeft = full.left;
      return minLeft;
    };

    const syncMobileA11y = () => {
      const compact = mobileQuery.matches;
      for (const item of items) {
        item.visible = !compact || item.el.dataset.mobile === "1";
        item.el.tabIndex = compact ? -1 : 0;
        item.el.setAttribute("aria-hidden", String(compact));
        const nextDisplay = item.visible ? "" : "none";
        if (item.path.style.display !== nextDisplay) item.path.style.display = nextDisplay;
        const nextPulseDisplay = item.visible && !reduceMotion.matches ? "" : "none";
        if (item.pulse.style.display !== nextPulseDisplay) item.pulse.style.display = nextPulseDisplay;
      }
    };

    const measure = () => {
      const heroRect = hero.getBoundingClientRect();
      const copyRect = copy.getBoundingClientRect();
      const badgeRect = clawdStage.getBoundingClientRect();
      const clawdRect = clawd.getBoundingClientRect();
      const w = Math.max(1, heroRect.width);
      const titleLeft = contentLeftEdge(heroTitle, w * 0.28) - heroRect.left;
      const leadLeft = (heroLead ? heroLead.getBoundingClientRect().left : w * 0.25) - heroRect.left;
      const h = Math.max(440, Math.round(copyRect.bottom - heroRect.top + 48));
      const compact = mobileQuery.matches;

      heroBox.left = heroRect.left + window.scrollX;
      heroBox.top = heroRect.top + window.scrollY;
      heroBox.width = w;
      heroBox.height = Math.max(1, heroRect.height);

      if (stage.height !== h) harness.style.height = `${h}px`;
      if (stage.width !== w || stage.height !== h) {
        stage.width = w;
        stage.height = h;
        svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      }

      stage.maxPace = Math.max(4, badgeRect.width * 0.25);
      mascot.x = Math.max(-stage.maxPace, Math.min(stage.maxPace, mascot.x));
      clawdBase.x = clawdRect.left + clawdRect.width / 2 - heroRect.left - mascot.x;
      clawdBase.y = clawdRect.top + clawdRect.height * 0.28 - heroRect.top - mascot.offsetY;
      clawdBase.w = clawdRect.width;
      clawdBase.h = clawdRect.height;
      clawdBase.valid = clawdRect.width > 0 && w > 0;

      const safeRight = Math.max(120, Math.min(titleLeft, leadLeft) - 44);
      const leftPad = Math.max(36, Math.min(84, w * 0.04));
      const avail = Math.max(80, safeRight - leftPad);
      const clusterW = Math.min(250, avail);
      const clusterLeft = leftPad + Math.max(0, (avail - clusterW) * 0.52);

      for (const item of items) {
        if (compact && mobileCoords[item.id]) {
          item.baseX = (mobileCoords[item.id][0] / 100) * w;
          item.baseY = (mobileCoords[item.id][1] / 100) * h;
        } else {
          item.baseX = clusterLeft + item.col * clusterW;
          item.baseY = item.by * h;
        }
      }
      syncMobileA11y();
    };

    const pickTarget = () => {
      const span = stage.maxPace;
      const side = mascot.x > 0 ? -1 : mascot.x < 0 ? 1 : Math.random() < 0.5 ? -1 : 1;
      const mag = span * (0.45 + Math.random() * 0.55);
      return side * mag;
    };

    const updateMascot = (dt) => {
      mascot.blinkTimer -= dt;
      if (mascot.blinkTimer <= 0 && mascot.blinkLeft <= 0) {
        mascot.blinkLeft = 0.15;
        mascot.doubleBlink = Math.random() < 0.24;
        mascot.blinkTimer = mascot.doubleBlink ? 0.28 : 2.2 + Math.random() * 2.4;
      }
      if (mascot.blinkLeft > 0) {
        mascot.blinkLeft = Math.max(0, mascot.blinkLeft - dt);
      }
      const blinking = mascot.blinkLeft > 0 && mascot.state !== "startled";
      clawd.classList.toggle("is-blinking", blinking);
      clawd.dataset.blinking = blinking ? "true" : "false";

      mascot.stateElapsed += dt;
      mascot.stateTimer -= dt;
      let offsetY = 0;

      if (mascot.state === "walk") {
        const diff = mascot.targetX - mascot.x;
        const speed = Math.max(18, stage.maxPace * 1.45);
        const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
        mascot.x += step;
        mascot.dir = diff >= 0 ? 1 : -1;
        mascot.stepClock += dt;
        if (mascot.stepClock >= 0.13) {
          mascot.stepClock = 0;
          mascot.stepPhase = 1 - mascot.stepPhase;
        }
        clawd.classList.toggle("is-step-a", mascot.stepPhase === 0);
        clawd.classList.toggle("is-step-b", mascot.stepPhase === 1);
        clawd.classList.toggle("is-look-left", mascot.dir < 0);
        clawd.classList.toggle("is-look-right", mascot.dir > 0);
        offsetY = -Math.abs(Math.sin((mascot.stepClock * Math.PI) / 0.13)) * 1.2;
        if (Math.abs(mascot.targetX - mascot.x) < 0.4 || mascot.stateTimer <= 0) {
          mascot.x = mascot.targetX;
          setState(pickNextState());
        }
      } else if (mascot.state === "hop") {
        mascot.hopTimer = Math.min(mascot.hopDuration, mascot.hopTimer + dt);
        if (mascot.hopTimer < mascot.hopDuration) {
          offsetY = -Math.sin((mascot.hopTimer / mascot.hopDuration) * Math.PI) * 6;
        }
        if (mascot.stateTimer <= 0) setState(pickNextState());
      } else if (mascot.state === "startled") {
        const s = mascot.stateElapsed;
        if (s < 0.30) {
          offsetY = -Math.sin((s / 0.30) * Math.PI) * 9;
        } else if (s < 0.85) {
          clawd.classList.add("is-look-left", "is-turn-left");
          clawd.classList.remove("is-look-right", "is-turn-right");
        } else if (s < 1.40) {
          clawd.classList.remove("is-look-left", "is-turn-left");
          clawd.classList.add("is-look-right", "is-turn-right");
        } else {
          clawd.classList.remove("is-look-right", "is-turn-right");
        }
        if (mascot.stateTimer <= 0) setState("stand");
      } else if (mascot.state === "stand") {
        const glance = mascot.stateElapsed > 1.4 && mascot.stateElapsed < 2.2;
        clawd.classList.toggle("is-look-left", glance && mascot.dir < 0);
        clawd.classList.toggle("is-look-right", glance && mascot.dir > 0);
        if (mascot.stateTimer <= 0) setState(pickNextState());
      } else if (mascot.state === "tug") {
        offsetY = -Math.abs(Math.sin(mascot.stateElapsed * 7)) * 0.9;
        if (mascot.stateTimer <= 0) setState(pickNextState());
      } else {
        if (mascot.stateTimer <= 0) setState(pickNextState());
      }

      mascot.offsetY = offsetY;
      const nextTransform = `translate3d(${mascot.x.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;
      if (nextTransform !== mascot.lastTransform) {
        mascot.lastTransform = nextTransform;
        clawd.style.transform = nextTransform;
      }
    };

    const PULSE_MS = 3000;
    const PULSE_TRAVEL = 0.8;

    const buildPulseKeyframes = (x0, y0, mx, my, cx, cy, alpha) => {
      const steps = 8;
      const frames = [];
      for (let k = 0; k <= steps; k += 1) {
        const u = 1 - k / steps;
        const inv = 1 - u;
        const px = inv * inv * x0 + 2 * inv * u * mx + u * u * cx;
        const py = inv * inv * y0 + 2 * inv * u * my + u * u * cy;
        const op = k === 0 || k === steps ? 0 : alpha;
        frames.push({
          transform: `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`,
          opacity: op,
          offset: (k / steps) * PULSE_TRAVEL,
        });
      }
      frames.push({ ...frames[steps], offset: 1 });
      return frames;
    };

    const floatX = (item, t, scale) => Math.sin(t * item.speed + item.phase) * item.ampX * scale;
    const floatY = (item, t, scale) => Math.cos(t * item.speed * 0.85 + item.phase) * item.ampY * scale;

    const moveNode = (item, x, y) => {
      item.curX = x;
      item.curY = y;
      const nextTransform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (nextTransform !== item.lastTransform) {
        item.lastTransform = nextTransform;
        item.el.style.transform = nextTransform;
      }
    };

    const bendPoint = (item, cx, cy) => ({
      x: item.curX + (cx - item.curX) * 0.52,
      y: Math.min(item.curY, cy) - Math.max(14, Math.abs(cy - item.curY) * 0.14),
    });

    const drawScene = (t, staticMode) => {
      if (!clawdBase.valid) return;
      const compact = mobileQuery.matches;
      const cx = clawdBase.x + mascot.x;
      const cy = clawdBase.y + mascot.offsetY;
      const canAnimate = !reduceMotion.matches && typeof Element.prototype.animate === "function";

      for (const item of items) {
        if (!item.visible) continue;
        const scale = compact ? 0.45 : 1;
        const tugged = !staticMode && mascot.state === "tug" && mascot.tugItem === item;
        const tugPullX = tugged ? Math.sin(mascot.stateElapsed * 12) * 3.5 : 0;
        const tugPullY = tugged ? Math.cos(mascot.stateElapsed * 12) * 2.5 : 0;
        const fx = staticMode ? 0 : floatX(item, t, scale) + (compact ? 0 : pointer.x * 5) + tugPullX;
        const fy = staticMode ? 0 : floatY(item, t, scale) + (compact ? 0 : pointer.y * 4) + tugPullY;
        moveNode(item, item.baseX + fx, item.baseY + fy);

        const wobble = tugged ? Math.sin(mascot.stateElapsed * 16) * 14 : 0;
        const bend = bendPoint(item, cx, cy);
        const mx = bend.x;
        const my = bend.y + wobble;
        const nextD = `M${item.curX.toFixed(1)} ${item.curY.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
        if (nextD !== item.lastD) {
          item.lastD = nextD;
          item.path.setAttribute("d", nextD);
          if (canAnimate) {
            const alpha = compact ? 0.35 : tugged ? 1 : 0.9;
            const frames = buildPulseKeyframes(item.curX, item.curY, mx, my, cx, cy, alpha);
            if (!item.pulseAnim) {
              item.pulseAnim = item.pulse.animate(frames, {
                duration: PULSE_MS,
                iterations: Infinity,
                easing: "linear",
              });
              const lead = items.find((other) => other !== item && other.pulseAnim)?.pulseAnim;
              if (lead) item.pulseAnim.currentTime = lead.currentTime;
              if (!onScreen || document.hidden) item.pulseAnim.pause();
            } else {
              item.pulseAnim.effect.setKeyframes(frames);
            }
          }
        }
      }
    };

    const INTRO = {
      wake: 1.5,
      popAt: 2.35,
      popStep: 0.08,
      popDur: 0.62,
      cableAt: 2.75,
      cableStep: 0.1,
      cableDur: 0.62,
      settleDur: 0.85,
      landDur: 0.28,
    };
    const LOCK_EVENTS = ["keydown", "wheel", "touchmove"];
    const blockInput = (event) => event.preventDefault();
    const intro = {
      active: false,
      t: 0,
      last: 0,
      raf: 0,
      x: 0,
      y: 0,
      scale: 1,
      arc: 0,
      settleAt: 0,
      cues: [],
      cue: 0,
      anims: [],
      zzz: null,
    };

    const clamp01 = (u) => Math.max(0, Math.min(1, u));
    const easeOutCubic = (u) => 1 - (1 - u) ** 3;
    const easeInOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
    const bump = (t, at, duration) => {
      const u = (t - at) / duration;
      return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
    };

    const aimIntro = () => {
      const heroTop = Math.max(0, hero.getBoundingClientRect().top);
      const targetY = Math.min(stage.height, Math.max(320, window.innerHeight - heroTop)) * 0.46;
      intro.scale = Math.max(1.6, Math.min(5, Math.min(132, stage.width * 0.24) / clawdBase.w));
      intro.x = stage.width / 2 - clawdBase.x;
      intro.y = targetY - clawdBase.y - clawdBase.h * 0.72 + clawdBase.h * 0.5 * intro.scale;
      intro.arc = Math.min(90, 30 + Math.abs(intro.y) * 0.3);
    };

    const renderIntro = (t) => {
      const settle = clamp01((t - intro.settleAt) / INTRO.settleDur);
      const glide = easeInOutCubic(settle);
      const scale = intro.scale + (1 - intro.scale) * glide;
      const hop = bump(t, INTRO.wake + 0.62, 0.38);
      const crouch =
        bump(t, INTRO.wake + 0.48, 0.16) +
        bump(t, INTRO.wake + 0.98, 0.18) +
        bump(t, intro.settleAt + INTRO.settleDur, INTRO.landDur);
      const sx = scale * (1 + crouch * 0.09);
      const sy = scale * (1 - crouch * 0.11);
      const x = intro.x * (1 - glide);
      const y = intro.y * (1 - glide) - Math.sin(settle * Math.PI) * intro.arc - hop * clawdBase.h * scale * 0.42;
      clawd.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

      const cx = clawdBase.x + x;
      const cy = clawdBase.y + y - clawdBase.h * 0.72 * (sy - 1);
      const floatScale = mobileQuery.matches ? 0.45 : 1;
      for (const item of items) {
        if (!item.visible) continue;
        moveNode(item, item.baseX + floatX(item, t, floatScale), item.baseY + floatY(item, t, floatScale));
        const grow = clamp01((t - item.cableAt) / INTRO.cableDur);
        if (grow === 0) continue;
        const bend = bendPoint(item, cx, cy);
        const p = easeOutCubic(grow);
        const q = 1 - p;
        const tipX = q * q * cx + 2 * q * p * bend.x + p * p * item.curX;
        const tipY = q * q * cy + 2 * q * p * bend.y + p * p * item.curY;
        const ctrlX = cx + (bend.x - cx) * p;
        const ctrlY = cy + (bend.y - cy) * p;
        item.path.setAttribute(
          "d",
          `M${cx.toFixed(1)} ${cy.toFixed(1)}Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}`,
        );
        item.pulse.style.opacity = grow < 1 ? "1" : "0";
        item.pulse.style.transform = `translate3d(${tipX.toFixed(1)}px, ${tipY.toFixed(1)}px, 0)`;
      }
    };

    const introFrame = (now) => {
      intro.raf = 0;
      intro.t += intro.last ? Math.min(0.05, (now - intro.last) / 1000) : 0;
      intro.last = now;
      while (intro.active && intro.cue < intro.cues.length && intro.t >= intro.cues[intro.cue][0]) {
        intro.cues[intro.cue][1]();
        intro.cue += 1;
      }
      if (!intro.active) return;
      renderIntro(intro.t);
      intro.raf = requestAnimationFrame(introFrame);
    };

    const popNode = (item) => {
      item.el.classList.add("is-in");
      const tile = item.el.querySelector(".harness-tile");
      intro.anims.push(
        tile.animate(
          [
            { opacity: 0, transform: "scale(0.35) rotate(-18deg)", filter: "blur(6px)" },
            { opacity: 1, transform: "scale(1.14) rotate(4deg)", filter: "blur(0px)", offset: 0.62 },
            { opacity: 1, transform: "scale(1) rotate(0deg)", filter: "blur(0px)" },
          ],
          { duration: INTRO.popDur * 1000, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        ),
      );
    };

    const linkNode = (item) => {
      item.path.classList.remove("is-active");
      item.el.classList.add("is-linked");
    };

    const revealCopy = () => {
      root.classList.remove("hero-intro");
      root.classList.add("hero-reveal");
    };

    const releaseLock = () => {
      for (const type of LOCK_EVENTS) window.removeEventListener(type, blockInput, { capture: true });
      root.classList.remove("hero-lock");
      document.dispatchEvent(new Event("hero-intro-done"));
    };

    const finishIntro = () => {
      intro.active = false;
      cancelAnimationFrame(intro.raf);
      for (const anim of intro.anims) anim.cancel();
      intro.zzz.remove();
      clawdQ.textContent = "?";
      clawd.classList.remove("is-sleeping", "is-drowsy", "is-blinking");
      clawd.style.transformOrigin = "";
      clawd.style.transform = "";
      for (const item of items) {
        item.el.classList.remove("is-in", "is-linked");
        item.path.classList.remove("is-active");
        item.pulse.style.removeProperty("opacity");
        item.pulse.style.removeProperty("transform");
      }
      elapsed = intro.t;
      setState("stand");
      mascot.lastTransform = "";
      drawScene(elapsed, false);
      wake();
      releaseLock();
    };

    const startIntro = () => {
      intro.active = true;
      const shown = items.filter((item) => item.visible);
      for (const item of items) {
        const slot = shown.indexOf(item);
        const order = slot === -1 ? shown.length - 1 : slot;
        item.popAt = INTRO.popAt + order * INTRO.popStep;
        item.cableAt = INTRO.cableAt + order * INTRO.cableStep;
      }
      intro.settleAt = INTRO.cableAt + (shown.length - 1) * INTRO.cableStep + INTRO.cableDur + 0.3;
      const wakeAt = INTRO.wake;
      intro.cues = [
        [wakeAt, () => {
          clawd.classList.replace("is-sleeping", "is-drowsy");
          intro.zzz.classList.add("is-fading");
        }],
        [wakeAt + 0.3, () => clawd.classList.replace("is-drowsy", "is-blinking")],
        [wakeAt + 0.42, () => clawd.classList.remove("is-blinking", "is-sitting")],
        [wakeAt + 0.56, () => clawd.classList.add("is-blinking")],
        [wakeAt + 0.64, () => {
          clawd.classList.remove("is-blinking");
          clawdQ.textContent = "!";
          clawd.classList.add("has-q");
        }],
        [wakeAt + 1.3, () => clawd.classList.replace("has-q", "is-look-left")],
        ...shown.map((item) => [item.popAt, () => popNode(item)]),
        ...shown.map((item) => [item.cableAt, () => item.path.classList.add("is-active")]),
        ...shown.map((item) => [item.cableAt + INTRO.cableDur, () => linkNode(item)]),
        [intro.settleAt - 0.1, () => clawd.classList.remove("is-look-left")],
        [intro.settleAt, revealCopy],
        [intro.settleAt + INTRO.settleDur + INTRO.landDur, finishIntro],
      ].sort((a, b) => a[0] - b[0]);

      intro.zzz = document.createElement("span");
      intro.zzz.className = "clawd-zzz";
      intro.zzz.setAttribute("aria-hidden", "true");
      for (const letter of ["z", "z", "Z"]) {
        const z = document.createElement("i");
        z.textContent = letter;
        intro.zzz.append(z);
      }
      clawd.append(intro.zzz);
      clawd.classList.add("is-sleeping", "is-sitting");
      clawd.style.transformOrigin = "50% 100%";
      aimIntro();
      renderIntro(0);
      intro.anims.push(clawd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: "ease-out", fill: "forwards" }));
      for (const type of LOCK_EVENTS) window.addEventListener(type, blockInput, { capture: true, passive: false });
      intro.raf = requestAnimationFrame(introFrame);
    };

    clawd.dataset.state = mascot.state;

    const isIdleState = () =>
      (mascot.state === "stand" || mascot.state === "sit") &&
      Math.abs(pointer.tx - pointer.x) < 0.002 &&
      Math.abs(pointer.ty - pointer.y) < 0.002;

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = 0;
      }
    };

    const scheduleIdle = () => {
      if (idleTimer || !onScreen || document.hidden || reduceMotion.matches) return;
      let nextSec = Math.max(0.05, mascot.stateTimer);
      const blinkNext = mascot.blinkLeft > 0 ? mascot.blinkLeft : mascot.blinkTimer;
      if (blinkNext > 0) nextSec = Math.min(nextSec, blinkNext);
      if (mascot.state === "stand") {
        if (mascot.stateElapsed < 1.4) nextSec = Math.min(nextSec, 1.4 - mascot.stateElapsed);
        else if (mascot.stateElapsed < 2.2) nextSec = Math.min(nextSec, 2.2 - mascot.stateElapsed);
      }
      const delayMs = Math.max(40, Math.min(1500, Math.ceil(nextSec * 1000) + 16));
      lastNow = performance.now();
      idleTimer = setTimeout(() => {
        idleTimer = 0;
        if (!onScreen || document.hidden || reduceMotion.matches) return;
        const now = performance.now();
        const dt = Math.min(1.6, Math.max(0.016, (now - lastNow) / 1000));
        lastNow = now;
        updateMascot(dt);
        if (isIdleState()) {
          scheduleIdle();
        } else {
          drawScene(elapsed, false);
          raf = requestAnimationFrame(tick);
        }
      }, delayMs);
    };

    const tick = (now) => {
      raf = 0;
      if (!onScreen || document.hidden || reduceMotion.matches) return;
      const minStep = mobileQuery.matches ? 50 : 16;
      if (lastDrawNow && now - lastDrawNow < minStep) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 1 / 60;
      lastNow = now;
      lastDrawNow = now;
      elapsed += dt;
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4);
      updateMascot(dt);
      drawScene(elapsed, false);
      if (isIdleState()) {
        scheduleIdle();
      } else {
        raf = requestAnimationFrame(tick);
      }
    };

    const syncPulsePlayState = () => {
      const paused = !onScreen || document.hidden || reduceMotion.matches;
      for (const item of items) {
        if (!item.pulseAnim) continue;
        if (paused || !item.visible) item.pulseAnim.pause();
        else item.pulseAnim.play();
      }
    };

    const wake = () => {
      if (!booted || intro.active) return;
      syncPulsePlayState();
      if (reduceMotion.matches) {
        stopLoop();
        mascot.lastTransform = "none";
        clawd.style.transform = "none";
        clawd.classList.remove("is-blinking", "is-step-a", "is-step-b", "is-look-left", "is-look-right");
        drawScene(0, true);
        return;
      }
      if (!onScreen || document.hidden) {
        stopLoop();
        return;
      }
      if (isIdleState()) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        scheduleIdle();
        return;
      }
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = 0;
      }
      if (!raf) {
        lastNow = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const remeasure = () => {
      if (!booted) return;
      if (intro.active) clawd.style.transform = "none";
      measure();
      if (intro.active) {
        aimIntro();
        renderIntro(intro.t);
        return;
      }
      drawScene(elapsed, reduceMotion.matches || isIdleState());
    };

    const boot = () => {
      if (booted) return;
      booted = true;
      const playIntro =
        root.classList.contains("hero-intro") && !reduceMotion.matches && hero.getBoundingClientRect().bottom > 0;
      measure();
      harness.classList.add("is-ready");
      if (document.fonts?.ready) document.fonts.ready.then(remeasure);
      if (playIntro) {
        startIntro();
        return;
      }
      root.classList.remove("hero-intro");
      releaseLock();
      drawScene(0, true);
      if (heroTitle) heroTitle.addEventListener("animationend", remeasure, { once: true });
      wake();
    };

    let resizeTimer = 0;
    const onResize = () => {
      if (!booted) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(remeasure, 60);
    };

    new ResizeObserver(onResize).observe(hero);

    mobileQuery.addEventListener("change", remeasure);

    reduceMotion.addEventListener("change", () => {
      if (!booted) return;
      syncMobileA11y();
      wake();
    });

    hero.addEventListener("pointermove", (event) => {
      if (!booted || reduceMotion.matches || mobileQuery.matches) return;
      pointer.tx = ((event.pageX - heroBox.left) / heroBox.width - 0.5) * 2;
      pointer.ty = ((event.pageY - heroBox.top) / heroBox.height - 0.5) * 2;
      wake();
    }, { passive: true });

    hero.addEventListener("pointerleave", () => {
      pointer.tx = 0;
      pointer.ty = 0;
      wake();
    });

    whenVisible(hero, (visible) => {
      onScreen = visible;
      if (visible) wake();
      else {
        syncPulsePlayState();
        stopLoop();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        syncPulsePlayState();
        stopLoop();
      } else {
        wake();
      }
    });

    const scheduleBoot = () => {
      if (root.classList.contains("hero-intro")) {
        root.dataset.introRun = "1";
        const fontsReady = document.fonts?.ready ?? Promise.resolve();
        Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 450))]).then(() =>
          requestAnimationFrame(boot),
        );
        return;
      }
      const deferBoot = () => {
        if ("requestIdleCallback" in window) {
          requestIdleCallback(boot, { timeout: 600 });
        } else {
          setTimeout(boot, 120);
        }
      };
      if (document.readyState === "complete") {
        requestAnimationFrame(deferBoot);
      } else {
        window.addEventListener("load", () => requestAnimationFrame(deferBoot), { once: true });
      }
    };

    scheduleBoot();
  }

  function startPanelRotators() {
    const showcase = document.querySelector("[data-showcase]");
    if (!showcase) return;

    for (const rotator of showcase.querySelectorAll("[data-rotator]")) {
      const panel = rotator.closest(".project-panel");
      const slides = [...rotator.querySelectorAll("img[data-slide-name]")];
      const label = rotator.querySelector("[data-rotator-label]");
      const count = rotator.querySelector("[data-rotator-count]");
      let current = 0;
      let timer = 0;
      let preloaded = false;

      const show = (next) => {
        current = (next + slides.length) % slides.length;
        slides.forEach((img, i) => {
          const active = i === current;
          img.classList.toggle("is-active", active);
          img.setAttribute("aria-hidden", String(!active));
        });
        const activeImg = slides[current];
        rotator.style.setProperty("--media-bg", `url("${activeImg.getAttribute("src")}")`);
        label.textContent = activeImg.dataset.slideName;
        count.textContent = `${current + 1} / ${slides.length}`;
      };

      const preloadAll = () => {
        if (preloaded) return;
        preloaded = true;
        for (const img of slides) {
          img.loading = "eager";
          if (img.decode) img.decode().catch(() => {});
        }
      };

      const stop = () => {
        clearInterval(timer);
        timer = 0;
      };

      const sync = () => {
        const active = !panel.hidden && !document.hidden;
        if (!active) {
          stop();
          show(0);
          return;
        }
        preloadAll();
        if (reduceMotion.matches || slides.length < 2 || timer) return;
        timer = setInterval(() => show(current + 1), SLIDE_INTERVAL);
      };

      const restart = () => {
        stop();
        sync();
      };

      const addNavButton = (direction, label, path) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `panel-media-nav is-${direction}`;
        button.setAttribute("aria-label", label);
        button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
        button.addEventListener("click", () => {
          show(current + (direction === "prev" ? -1 : 1));
          restart();
        });
        rotator.append(button);
      };

      if (slides.length > 1) {
        addNavButton("prev", "Previous image", "m15 18-6-6 6-6");
        addNavButton("next", "Next image", "m9 18 6-6-6-6");
      }

      showcase.addEventListener("showcase:change", sync);
      document.addEventListener("visibilitychange", sync);
      reduceMotion.addEventListener("change", restart);
      show(0);
      sync();
    }
  }

  startHeroClawd();
  function startViewportAnimations() {
    const targets = document.querySelectorAll("[data-network], .tool-marquee, .packet-term, .closing-glow");
    if (!targets.length) return;
    if (!("IntersectionObserver" in window)) {
      for (const el of targets) el.classList.add("is-inview");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("is-inview", entry.isIntersecting && !document.hidden);
        }
      },
      { rootMargin: "80px 0px" },
    );
    for (const el of targets) observer.observe(el);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        for (const el of targets) el.classList.remove("is-inview");
      }
    });
  }

  startShowcase();
  startViewportAnimations();
  startPanelRotators();
  startNetwork();
  startAgentLog();
  startMarquee();
  startStackProgress();
})();
