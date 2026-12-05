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
    if (!hero || !harness || !clawd || !clawdStage || !copy) return;

    const svg = harness.querySelector(".hero-harness-links");
    const nodes = [...harness.querySelectorAll(".harness-node")];
    const svgNS = "http://www.w3.org/2000/svg";
    const mobileQuery = matchMedia("(max-width: 760px)");

    const mobileCoords = {
      opencode: [12, 24],
      claudecode: [88, 24],
      omp: [11, 78],
      antigravity: [89, 78],
    };

    const items = nodes.map((el, i) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("class", "harness-link");
      svg.append(path);
      const pulse = document.createElementNS(svgNS, "circle");
      pulse.setAttribute("class", "harness-pulse");
      pulse.setAttribute("r", "2.2");
      svg.append(pulse);
      const id = el.dataset.id;
      const item = {
        el,
        id,
        path,
        pulse,
        bx: Number(el.dataset.x) / 100,
        by: Number(el.dataset.y) / 100,
        phase: i * 1.17 + 0.4,
        speed: 0.55 + (i % 4) * 0.14,
        ampX: 5 + (i % 3) * 2.5,
        ampY: 6 + ((i + 1) % 3) * 2.5,
        pulseSpeed: 0.2 + (i % 3) * 0.055,
        pulseOffset: i * 0.19,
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

    const stage = { width: 1, height: 1, clawdBaseX: 0, clawdBaseY: 0, maxPace: 14 };
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const mascot = {
      x: 0,
      targetX: 0,
      state: "idle",
      stateTimer: 0.35,
      dir: 1,
      stepClock: 0,
      stepPhase: 0,
      hopTimer: 0,
      hopDuration: 0,
      blinkTimer: 1.9,
      blinkLeft: 0,
      doubleBlink: false,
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
      const h = Math.max(420, Math.round(copyRect.bottom - heroRect.top + 44));
      harness.style.height = `${h}px`;
      const w = Math.max(1, heroRect.width);
      stage.width = w;
      stage.height = h;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      const badgeRect = clawdStage.getBoundingClientRect();
      stage.clawdBaseX = badgeRect.left + badgeRect.width / 2 - heroRect.left;
      stage.clawdBaseY = badgeRect.bottom - heroRect.top - badgeRect.height * 0.42;
      stage.maxPace = Math.max(4, badgeRect.width * 0.25);
      mascot.x = Math.max(-stage.maxPace, Math.min(stage.maxPace, mascot.x));

      const compact = mobileQuery.matches;
      const tablet = !compact && w < 1120;
      for (const item of items) {
        let rx = item.bx;
        let ry = item.by;
        if (compact && mobileCoords[item.id]) {
          rx = mobileCoords[item.id][0] / 100;
          ry = mobileCoords[item.id][1] / 100;
        } else if (tablet) {
          rx = rx < 0.5 ? Math.min(rx, 0.14) : Math.max(rx, 0.89);
        }
        item.baseX = rx * w;
        item.baseY = ry * h;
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
      const blinking = mascot.blinkLeft > 0;
      clawd.classList.toggle("is-blinking", blinking);
      clawd.dataset.blinking = blinking ? "true" : "false";

      if (mascot.hopDuration > 0) {
        mascot.hopTimer += dt;
        if (mascot.hopTimer >= mascot.hopDuration) {
          mascot.hopTimer = 0;
          mascot.hopDuration = 0;
        }
      }

      if (mascot.state === "walk") {
        const diff = mascot.targetX - mascot.x;
        const speed = Math.max(14, stage.maxPace * 1.15);
        const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
        mascot.x += step;
        mascot.dir = diff >= 0 ? 1 : -1;
        mascot.stepClock += dt;
        if (mascot.stepClock >= 0.14) {
          mascot.stepClock = 0;
          mascot.stepPhase = 1 - mascot.stepPhase;
        }
        clawd.classList.toggle("is-step-a", mascot.stepPhase === 0);
        clawd.classList.toggle("is-step-b", mascot.stepPhase === 1);
        clawd.classList.toggle("is-look-left", mascot.dir < 0);
        clawd.classList.toggle("is-look-right", mascot.dir > 0);
        if (Math.abs(mascot.targetX - mascot.x) < 0.4) {
          mascot.x = mascot.targetX;
          mascot.state = "idle";
          mascot.stateTimer = 0.65 + Math.random() * 1.15;
          clawd.classList.remove("is-step-a", "is-step-b");
          if (Math.random() < 0.42) {
            mascot.hopTimer = 0;
            mascot.hopDuration = 0.28;
          }
        }
      } else {
        mascot.stateTimer -= dt;
        if (mascot.stateTimer <= 0) {
          mascot.targetX = pickTarget();
          mascot.state = "walk";
          mascot.stepClock = 0;
        }
      }

      const hopY = mascot.hopDuration > 0 ? -Math.sin((mascot.hopTimer / mascot.hopDuration) * Math.PI) * 5 : 0;
      const walkBob = mascot.state === "walk" ? -Math.abs(Math.sin(mascot.stepClock * Math.PI / 0.14)) * 1.2 : 0;
      clawd.style.transform = `translate3d(${mascot.x.toFixed(2)}px, ${(hopY + walkBob).toFixed(2)}px, 0)`;
    };

    const drawScene = (t, staticMode) => {
      const compact = mobileQuery.matches;
      const cx = stage.clawdBaseX + (staticMode ? 0 : mascot.x);
      const cy = stage.clawdBaseY;
      const dashOffset = staticMode ? 0 : -t * 16;

      for (const item of items) {
        if (!item.visible) continue;
        const scale = compact ? 0.45 : 1;
        const fx = staticMode ? 0 : Math.sin(t * item.speed + item.phase) * item.ampX * scale + (compact ? 0 : pointer.x * 7);
        const fy = staticMode ? 0 : Math.cos(t * item.speed * 0.85 + item.phase) * item.ampY * scale + (compact ? 0 : pointer.y * 5);
        item.curX = item.baseX + fx;
        item.curY = item.baseY + fy;
        item.el.style.transform = `translate3d(${item.curX.toFixed(1)}px, ${item.curY.toFixed(1)}px, 0)`;

        const dx = item.curX - cx;
        const dy = item.curY - cy;
        const mx = (cx + item.curX) / 2 - dy * 0.12;
        const my = (cy + item.curY) / 2 + dx * 0.08 - 18;
        item.path.setAttribute("d", `M${cx.toFixed(1)} ${cy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${item.curX.toFixed(1)} ${item.curY.toFixed(1)}`);
        if (!staticMode) {
          item.path.setAttribute("stroke-dashoffset", dashOffset.toFixed(1));
          const u = (t * item.pulseSpeed + item.pulseOffset) % 1;
          const inv = 1 - u;
          const px = inv * inv * cx + 2 * inv * u * mx + u * u * item.curX;
          const py = inv * inv * cy + 2 * inv * u * my + u * u * item.curY;
          const edgeFade = Math.min(1, u * 6, (1 - u) * 6);
          item.pulse.setAttribute("cx", px.toFixed(1));
          item.pulse.setAttribute("cy", py.toFixed(1));
          item.pulse.setAttribute("opacity", (edgeFade * (compact ? 0.3 : 0.85)).toFixed(2));
        }
      }
    };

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

  startHeroClawd();
  startShowcase();
  startNetwork();
  startAgentLog();
  startMarquee();
  startStackProgress();
})();
