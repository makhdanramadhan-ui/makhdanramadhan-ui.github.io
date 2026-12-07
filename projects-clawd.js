(() => {
  const box = document.querySelector(".projects-hero .honesty");
  const letter = document.querySelector("#page-title .title-j");
  const panel = document.querySelector(".projects-hero .hero-panel");
  if (!box || !letter || !panel) return;

  const beam = document.querySelector(".projects-hero .beam");
  const brand = document.querySelector(".site-header .brand-mark");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const BEAM_FALL = 1.4;
  const BEAM_POWER = 1.3;
  const FRAME = 1 / 60;
  const REST_SPOT = 0.85;
  const WALK_SPEED = 42;
  const STEP_MS = 150;
  const POSES = ["is-step-a", "is-step-b", "is-look-left", "is-look-right", "is-turn-left", "is-turn-right", "is-sitting", "is-vibing"];

  const clawd = document.createElement("span");
  clawd.className = "clawd drop-clawd";
  clawd.setAttribute("role", "button");
  clawd.setAttribute("tabindex", "0");
  clawd.setAttribute("aria-label", "Clawd");
  clawd.innerHTML = `<span class="drop-clawd-q" aria-hidden="true"></span><svg class="clawd-svg" viewBox="0 0 22 16" shape-rendering="crispEdges" aria-hidden="true">
    <g class="clawd-legs">
      <rect class="clawd-leg clawd-leg-a" x="4" y="12" width="2" height="4"/>
      <rect class="clawd-leg clawd-leg-b" x="7" y="12" width="2" height="4"/>
      <rect class="clawd-leg clawd-leg-a" x="13" y="12" width="2" height="4"/>
      <rect class="clawd-leg clawd-leg-b" x="16" y="12" width="2" height="4"/>
    </g>
    <g class="clawd-torso">
      <rect class="clawd-body" x="2" y="0" width="18" height="12"/>
      <rect class="clawd-arm-l" x="0" y="5" width="2" height="4"/>
      <rect class="clawd-arm-r" x="20" y="5" width="2" height="4"/>
      <g class="clawd-eyes">
        <rect class="clawd-eye" x="5" y="3" width="2" height="2"/>
        <rect class="clawd-eye" x="15" y="3" width="2" height="2"/>
      </g>
    </g>
  </svg>`;

  const state = { x: 0, walking: false, timer: 0, ticker: 0, stride: null, parked: false, visible: true, ready: false, flipping: false };
  const bubble = clawd.querySelector(".drop-clawd-q");
  const REACTIONS = ["!", "?", "hai!", "hehe"];

  const random = (min, max) => min + Math.random() * (max - min);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - (1 - t) ** 2;
  const bezier = (a, c, b, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b;
  const maxX = () => Math.max(0, box.clientWidth - clawd.offsetWidth);
  const place = (x) => {
    state.x = Math.min(Math.max(0, x), maxX());
    clawd.style.transform = `translateX(${state.x.toFixed(1)}px)`;
  };
  const pose = (...names) => {
    clawd.classList.remove(...POSES);
    clawd.classList.add(...names);
  };
  const later = (fn, ms) => {
    clearTimeout(state.timer);
    state.timer = setTimeout(fn, ms);
  };

  const dropPath = () => {
    const b = box.getBoundingClientRect();
    const w = clawd.offsetWidth;
    const h = clawd.offsetHeight;
    const restX = maxX() * REST_SPOT;
    const originX = b.left + box.clientLeft + w / 2;
    const originY = b.top - h / 2;
    const top = panel.getBoundingClientRect().top;
    const field = (beam ?? panel).getBoundingClientRect();
    const mark = brand?.getBoundingClientRect();
    const column = mark && mark.width > 0 ? (mark.left + mark.right) / 2 : field.left + field.width * 0.12;
    const startY = field.top - 0.15 * field.height;
    const span = top - startY + 0.3 * field.height;
    const deflect = { x: column, y: top - h };
    const fallTime = BEAM_FALL * Math.max(0, (deflect.y - startY) / span) ** (1 / BEAM_POWER);
    const glyph = letter.getBoundingClientRect();
    const hit = { x: glyph.left + glyph.width * 0.62, y: glyph.top + glyph.height * 0.15 - h / 2 };
    const bend = { x: lerp(deflect.x, hit.x, 0.75), y: lerp(deflect.y, hit.y, 0.1) };
    const land = { x: originX + restX, y: originY };
    const sway = (t) => 14 * Math.sin(t * 9);
    const tilt = sway(fallTime);

    const segments = [
      { dur: fallTime, at: (u) => ({ x: column, y: startY + span * ((u * fallTime) / BEAM_FALL) ** BEAM_POWER, r: sway(u * fallTime) }) },
      { dur: 0.5, at: (u) => ({ x: bezier(deflect.x, bend.x, hit.x, u ** 1.3), y: bezier(deflect.y, bend.y, hit.y, u ** 1.3), r: lerp(tilt, 330, easeOut(u)) }) },
      { dur: 0.1, hit: true, at: (u) => ({ x: hit.x, y: hit.y, r: lerp(330, 345, u), sx: 1 + 0.16 * Math.sin(Math.PI * u), sy: 1 - 0.18 * Math.sin(Math.PI * u) }) },
      { dur: 0.75, at: (u) => ({ x: lerp(hit.x, land.x, u), y: lerp(hit.y, land.y, u) - 70 * 4 * u * (1 - u), r: lerp(345, 720, easeOut(u)) }) },
      {
        dur: 0.45,
        at: (u) => {
          const squash = 0.28 * Math.exp(-6 * u) * Math.cos(14 * u);
          return { x: land.x, y: land.y, r: 720, sx: 1 + squash * 0.8, sy: 1 - squash };
        },
      },
    ];

    const frame = ({ x, y, r = 0, sx = 1, sy = 1 }) => ({
      transform: `translate(${(x - originX).toFixed(1)}px, ${(y - originY + (h * (1 - sy)) / 2).toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`,
    });
    const total = segments.reduce((sum, segment) => sum + segment.dur, 0);
    const frames = [];
    let elapsed = 0;
    let hitAt = 0;
    for (const segment of segments) {
      if (segment.hit) hitAt = elapsed;
      const count = Math.max(1, Math.ceil(segment.dur / FRAME));
      for (let i = frames.length ? 1 : 0; i <= count; i += 1) {
        frames.push({ ...frame(segment.at(i / count)), offset: (elapsed + (segment.dur * i) / count) / total });
      }
      elapsed += segment.dur;
    }
    return { frames, duration: total * 1000, hitAt: hitAt * 1000, restX };
  };

  const nudgeLetter = () => {
    letter.animate(
      [{ transform: "rotate(0)" }, { transform: "rotate(9deg)" }, { transform: "rotate(-5deg)" }, { transform: "rotate(2deg)" }, { transform: "rotate(0)" }],
      { duration: 700, easing: "ease-out" },
    );
  };

  const blink = () => {
    clawd.classList.add("is-blinking");
    setTimeout(() => clawd.classList.remove("is-blinking"), 140);
    setTimeout(blink, random(2600, 5600));
  };

  const rest = (min = 700, max = 1700) => later(next, random(min, max));

  const walk = () => {
    const limit = maxX();
    const step = Math.random() < 0.7 ? random(30, 110) : random(150, 320);
    const ahead = Math.random() < 0.5 ? -step : step;
    const turned = state.x + ahead < 0 || state.x + ahead > limit ? -ahead : ahead;
    const target = Math.min(Math.max(0, state.x + turned), limit);
    const distance = Math.abs(target - state.x);
    if (distance < 24) {
      rest(200, 400);
      return;
    }
    const left = target < state.x;
    pose(left ? "is-look-left" : "is-look-right", left ? "is-turn-left" : "is-turn-right", "is-step-a");
    state.ticker = setInterval(() => {
      clawd.classList.toggle("is-step-a");
      clawd.classList.toggle("is-step-b");
    }, STEP_MS);
    state.walking = true;
    state.stride = clawd.animate(
      [{ transform: `translateX(${state.x.toFixed(1)}px)` }, { transform: `translateX(${target.toFixed(1)}px)` }],
      { duration: (distance / WALK_SPEED) * 1000, easing: "linear" },
    );
    state.stride.finished.then(
      () => {
        clearInterval(state.ticker);
        state.stride = null;
        state.walking = false;
        place(target);
        pose();
        rest();
      },
      () => {},
    );
  };

  const note = () => {
    const mark = document.createElement("span");
    mark.className = "drop-clawd-note";
    mark.textContent = Math.random() < 0.5 ? "♪" : "♫";
    mark.style.setProperty("--drift", `${random(-10, 14).toFixed(0)}px`);
    mark.addEventListener("animationend", () => mark.remove(), { once: true });
    clawd.append(mark);
  };

  const vibe = () => {
    pose("is-vibing", ...(Math.random() < 0.5 ? ["is-sitting"] : []));
    note();
    state.ticker = setInterval(note, 700);
    later(() => {
      clearInterval(state.ticker);
      pose();
      rest();
    }, random(3200, 5200));
  };

  const sit = () => {
    pose("is-sitting");
    later(() => {
      pose();
      rest();
    }, random(2800, 5600));
  };

  const look = () => {
    pose("is-look-left");
    later(() => {
      pose("is-look-right");
      later(() => {
        pose();
        rest();
      }, 900);
    }, 900);
  };

  const MOODS = [
    [walk, 4],
    [sit, 3],
    [vibe, 2],
    [look, 1],
  ];
  const WEIGHT = MOODS.reduce((sum, [, weight]) => sum + weight, 0);

  const next = () => {
    if (!state.visible || document.hidden) {
      state.parked = true;
      return;
    }
    let roll = Math.random() * WEIGHT;
    const [mood] = MOODS.find(([, weight]) => (roll -= weight) < 0) ?? MOODS[0];
    mood();
  };

  const resume = () => {
    if (!state.parked || !state.visible || document.hidden) return;
    state.parked = false;
    next();
  };

  const stopMood = () => {
    clearTimeout(state.timer);
    clearInterval(state.ticker);
    if (state.stride) {
      const x = new DOMMatrix(getComputedStyle(clawd).transform).e;
      state.stride.cancel();
      state.stride = null;
      place(x);
    }
    state.walking = false;
    pose();
  };

  let bubbleTimer = 0;
  const react = () => {
    bubble.textContent = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
    clawd.classList.add("has-q");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => clawd.classList.remove("has-q"), 1300);
  };

  const poke = () => {
    if (!state.ready || state.flipping) return;
    if (reduceMotion) {
      react();
      return;
    }
    stopMood();
    state.flipping = true;
    const x = `${state.x.toFixed(1)}px`;
    const flip = clawd.animate(
      [
        { transform: `translate(${x}, 0)`, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: `translate(${x}, -30px) rotate(-180deg)`, offset: 0.45, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: `translate(${x}, 0) rotate(-360deg)`, offset: 0.8 },
        { transform: `translate(${x}, 2px) rotate(-360deg) scale(1.14, 0.84)`, offset: 0.9 },
        { transform: `translate(${x}, 0) rotate(-360deg)` },
      ],
      { duration: 720 },
    );
    flip.finished.then(() => {
      state.flipping = false;
      react();
      rest(1300, 2000);
    });
  };

  clawd.addEventListener("click", poke);
  clawd.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    poke();
  });

  const settle = (x) => {
    place(x);
    state.ready = true;
    new ResizeObserver(() => {
      if (!state.walking) place(state.x);
    }).observe(box);
    if (reduceMotion) {
      pose("is-sitting");
      return;
    }
    new IntersectionObserver((entries) => {
      state.visible = entries.some((entry) => entry.isIntersecting);
      resume();
    }).observe(clawd);
    document.addEventListener("visibilitychange", resume);
    setTimeout(blink, random(1200, 2400));
    rest(400, 900);
  };

  const atRest = (measure) => {
    const running = panel.getAnimations({ subtree: true }).filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
    const times = running.map((animation) => animation.currentTime);
    for (const animation of running) animation.currentTime = animation.effect.getComputedTiming().endTime;
    const result = measure();
    running.forEach((animation, i) => {
      animation.currentTime = times[i];
    });
    return result;
  };

  let dropped = false;
  const drop = async () => {
    if (dropped) return;
    dropped = true;
    box.append(clawd);
    const { frames, duration, hitAt, restX } = atRest(dropPath);
    setTimeout(nudgeLetter, hitAt);
    const fall = clawd.animate(frames, { duration, easing: "linear", fill: "forwards" });
    await fall.finished;
    fall.cancel();
    settle(restX);
  };

  if (reduceMotion || location.hash) {
    box.append(clawd);
    settle(maxX() * REST_SPOT);
    return;
  }

  document.addEventListener("beam-fall", drop, { once: true });
  const fallback = () => setTimeout(drop, 2600);
  if (document.readyState === "complete") fallback();
  else addEventListener("load", fallback, { once: true });
})();
