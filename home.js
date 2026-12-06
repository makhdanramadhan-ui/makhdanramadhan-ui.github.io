(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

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
    const interval = 7000;
    let index = 0;
    let timer = 0;
    let autoplay = !reduceMotion.matches;
    let onScreen = false;
    let hovered = false;

    showcase.style.setProperty("--showcase-interval", `${interval}ms`);

    const select = (next, focus) => {
      index = (next + tabs.length) % tabs.length;
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      if (focus) tabs[index].focus();
      showcase.dispatchEvent(new CustomEvent("showcase:change", { detail: { panel: panels[index] } }));
      restartProgress();
    };

    const restartProgress = () => {
      const bar = tabs[index].querySelector(".project-tab-progress");
      bar.style.animation = "none";
      void bar.offsetWidth;
      bar.style.animation = "";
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
    layout();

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
    const nodes = [...harness.querySelectorAll(".harness-node")];
    const svgNS = "http://www.w3.org/2000/svg";
    const mobileQuery = matchMedia("(max-width: 760px)");
    const textRange = document.createRange();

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
      const pulse = document.createElementNS(svgNS, "circle");
      pulse.setAttribute("class", "harness-pulse");
      pulse.setAttribute("r", "2.4");
      svg.append(pulse);
      const id = el.dataset.id;
      const item = {
        el,
        id,
        path,
        pulse,
        col: Number(el.dataset.col),
        by: Number(el.dataset.y) / 100,
        phase: i * 1.17 + 0.4,
        speed: 0.52 + (i % 4) * 0.12,
        ampX: 3.5 + (i % 3) * 1.4,
        ampY: 4.5 + ((i + 1) % 3) * 1.6,
        pulseSpeed: 0.22 + (i % 3) * 0.05,
        pulseOffset: i * 0.17,
        baseX: 0,
        baseY: 0,
        curX: 0,
        curY: 0,
        visible: true,
      };
      const setActive = (on) => path.classList.toggle("is-active", on);
      el.addEventListener("pointerenter", () => setActive(true));
      el.addEventListener("pointerleave", () => setActive(false));
      el.addEventListener("focus", () => setActive(true));
      el.addEventListener("blur", () => setActive(false));
      return item;
    });

    const stage = { width: 1, height: 1, maxPace: 14 };
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const mascot = {
      x: 0,
      targetX: 0,
      state: "stand",
      prevState: "",
      stateTimer: 2.8,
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

    const triggerStartled = () => {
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
        item.path.style.display = item.visible ? "" : "none";
        item.pulse.style.display = item.visible && !reduceMotion.matches ? "" : "none";
      }
    };

    const measure = () => {
      const heroRect = hero.getBoundingClientRect();
      const copyRect = copy.getBoundingClientRect();
      const h = Math.max(440, Math.round(copyRect.bottom - heroRect.top + 48));
      harness.style.height = `${h}px`;
      const w = Math.max(1, heroRect.width);
      stage.width = w;
      stage.height = h;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      const badgeRect = clawdStage.getBoundingClientRect();
      stage.maxPace = Math.max(4, badgeRect.width * 0.25);
      mascot.x = Math.max(-stage.maxPace, Math.min(stage.maxPace, mascot.x));

      const compact = mobileQuery.matches;
      const titleLeft = contentLeftEdge(heroTitle, w * 0.28) - heroRect.left;
      const leadLeft = (heroLead ? heroLead.getBoundingClientRect().left : w * 0.25) - heroRect.left;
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

      clawd.style.transform = `translate3d(${mascot.x.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;
    };

    const drawScene = (t, staticMode) => {
      const compact = mobileQuery.matches;
      const svgRect = svg.getBoundingClientRect();
      const clawdRect = clawd.getBoundingClientRect();
      if (svgRect.width <= 0 || clawdRect.width <= 0) return;

      const scaleX = stage.width / svgRect.width;
      const scaleY = stage.height / svgRect.height;
      const cx = (clawdRect.left + clawdRect.width / 2 - svgRect.left) * scaleX;
      const cy = (clawdRect.top + clawdRect.height * 0.28 - svgRect.top) * scaleY;
      const dashOffset = staticMode ? 0 : t * 18;

      for (const item of items) {
        if (!item.visible) continue;
        const scale = compact ? 0.45 : 1;
        const tugged = !staticMode && mascot.state === "tug" && mascot.tugItem === item;
        const tugPullX = tugged ? Math.sin(mascot.stateElapsed * 12) * 3.5 : 0;
        const tugPullY = tugged ? Math.cos(mascot.stateElapsed * 12) * 2.5 : 0;
        const fx = staticMode ? 0 : Math.sin(t * item.speed + item.phase) * item.ampX * scale + (compact ? 0 : pointer.x * 5) + tugPullX;
        const fy = staticMode ? 0 : Math.cos(t * item.speed * 0.85 + item.phase) * item.ampY * scale + (compact ? 0 : pointer.y * 4) + tugPullY;
        item.curX = item.baseX + fx;
        item.curY = item.baseY + fy;
        item.el.style.transform = `translate3d(${item.curX.toFixed(1)}px, ${item.curY.toFixed(1)}px, 0)`;

        const wobble = tugged ? Math.sin(mascot.stateElapsed * 16) * 14 : 0;
        const mx = item.curX + (cx - item.curX) * 0.52;
        const my = Math.min(item.curY, cy) - Math.max(14, Math.abs(cy - item.curY) * 0.14) + wobble;
        item.path.setAttribute("d", `M${item.curX.toFixed(1)} ${item.curY.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`);
        if (!staticMode) {
          item.path.setAttribute("stroke-dashoffset", (tugged ? t * 42 : dashOffset).toFixed(1));
          const u = 1 - ((t * (tugged ? item.pulseSpeed * 2.4 : item.pulseSpeed) + item.pulseOffset) % 1);
          const inv = 1 - u;
          const px = inv * inv * item.curX + 2 * inv * u * mx + u * u * cx;
          const py = inv * inv * item.curY + 2 * inv * u * my + u * u * cy;
          const edgeFade = Math.min(1, u * 6, (1 - u) * 6);
          item.pulse.setAttribute("cx", px.toFixed(1));
          item.pulse.setAttribute("cy", py.toFixed(1));
          item.pulse.setAttribute("r", tugged ? "3.2" : "2.4");
          item.pulse.setAttribute("opacity", (edgeFade * (compact ? 0.3 : tugged ? 1 : 0.9)).toFixed(2));
        }
      }
    };

    clawd.dataset.state = mascot.state;

    let raf = 0;
    let lastNow = 0;
    let elapsed = 0;
    let onScreen = true;

    const tick = (now) => {
      raf = 0;
      if (!onScreen || document.hidden || reduceMotion.matches) return;
      const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 1 / 60;
      lastNow = now;
      elapsed += dt;
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4);
      updateMascot(dt);
      drawScene(elapsed, false);
      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (reduceMotion.matches) {
        clawd.style.transform = "none";
        clawd.classList.remove("is-blinking", "is-step-a", "is-step-b", "is-look-left", "is-look-right");
        drawScene(0, true);
        return;
      }
      if (!raf && onScreen && !document.hidden) {
        lastNow = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    new ResizeObserver(() => {
      measure();
      drawScene(elapsed, reduceMotion.matches);
    }).observe(hero);

    mobileQuery.addEventListener("change", () => {
      measure();
      drawScene(elapsed, reduceMotion.matches);
    });

    reduceMotion.addEventListener("change", () => {
      syncMobileA11y();
      wake();
    });

    hero.addEventListener("pointermove", (event) => {
      if (reduceMotion.matches || mobileQuery.matches) return;
      const r = hero.getBoundingClientRect();
      pointer.tx = ((event.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      pointer.ty = ((event.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    }, { passive: true });

    hero.addEventListener("pointerleave", () => {
      pointer.tx = 0;
      pointer.ty = 0;
    });

    whenVisible(hero, (visible) => {
      onScreen = visible;
      if (visible) wake();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        wake();
      }
    });

    measure();
    drawScene(0, reduceMotion.matches);
    wake();
  }

  function startPlcRotator() {
    const showcase = document.querySelector("[data-showcase]");
    const panel = document.getElementById("panel-plc");
    const rotator = panel?.querySelector("[data-plc-rotator]");
    if (!showcase || !panel || !rotator) return;

    const slides = [...rotator.querySelectorAll("img[data-plc-name]")];
    const label = rotator.querySelector("[data-plc-label]");
    const count = rotator.querySelector("[data-plc-count]");
    if (slides.length < 2) return;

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
      const name = activeImg.dataset.plcName || "";
      if (label) label.textContent = name;
      if (count) count.textContent = `${current + 1} / ${slides.length}`;
      panel.dataset.plcIndex = String(current);
      panel.dataset.plcProject = name;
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
      panel.dataset.plcRunning = "false";
    };

    const sync = () => {
      const active = !panel.hidden && !document.hidden;
      if (active) preloadAll();
      if (!active || reduceMotion.matches) {
        stop();
        if (reduceMotion.matches) show(0);
        return;
      }
      if (timer) return;
      panel.dataset.plcRunning = "true";
      timer = setInterval(() => show(current + 1), 2000);
    };

    showcase.addEventListener("showcase:change", sync);
    document.addEventListener("visibilitychange", sync);
    reduceMotion.addEventListener("change", sync);
    show(0);
    sync();
  }

  startHeroClawd();
  startShowcase();
  startPlcRotator();
  startNetwork();
  startAgentLog();
  startMarquee();
  startStackProgress();
})();
