/* ===========================================================
   APP.JS — Sortform visualizer engine
   =========================================================== */

(function () {
  "use strict";

  // ---------- State ----------
  const state = {
    algoKey: "bubble",
    dataset: "random",
    vizMode: "bars",
    size: 60,
    speed: 55,
    array: [],
    steps: [],
    stepIndex: -1,
    playing: false,
    timer: null,
    stats: { comparisons: 0, swaps: 0, startTime: null, elapsed: 0 },
    soundOn: false,
    theme: "dark",
    audioCtx: null,
  };

  const MAX_VALUE = 100;

  // ---------- DOM refs ----------
  const $ = (id) => document.getElementById(id);
  const algoSelect = $("algoSelect");
  const datasetSelect = $("datasetSelect");
  const vizModeSelect = $("vizModeSelect");
  const sizeSlider = $("sizeSlider");
  const speedSlider = $("speedSlider");
  const sizeVal = $("sizeVal");
  const speedVal = $("speedVal");
  const playBtn = $("playBtn");
  const pauseBtn = $("pauseBtn");
  const stepFwdBtn = $("stepFwdBtn");
  const stepBackBtn = $("stepBackBtn");
  const resetBtn = $("resetBtn");
  const shuffleBtn = $("shuffleBtn");
  const vizSvg = $("vizSvg");
  const ticker = $("ticker");
  const metaStrip = $("metaStrip");
  const legend = $("legend");
  const algoName = $("algoName");
  const algoDesc = $("algoDesc");
  const complexityBody = $("complexityBody");
  const stabilityTag = $("stabilityTag");
  const stepDesc = $("stepDesc");
  const sweepFlash = $("sweepFlash");
  const soundToggle = $("soundToggle");
  const themeToggle = $("themeToggle");
  const fullscreenToggle = $("fullscreenToggle");
  const codeBlock = $("codeBlock");
  const langRow = $("langRow");
  const infoTabs = $("infoTabs");
  const aboutTab = $("aboutTab");
  const codeTab = $("codeTab");

  // ---------- Populate selects ----------
  function populateAlgoSelect() {
    algoSelect.innerHTML = "";
    Object.entries(ALGORITHMS).forEach(([key, algo]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = algo.name;
      algoSelect.appendChild(opt);
    });
    algoSelect.value = state.algoKey;
  }

  const DATASETS = {
    random: "Random",
    nearly: "Nearly sorted",
    reverse: "Reverse sorted",
    fewUnique: "Few unique values",
    largeRange: "Large range",
  };
  function populateDatasetSelect() {
    datasetSelect.innerHTML = "";
    Object.entries(DATASETS).forEach(([key, label]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = label;
      datasetSelect.appendChild(opt);
    });
    datasetSelect.value = state.dataset;
  }

  const VIZ_MODES = { bars: "Bars", dots: "Dots", radial: "Radial" };
  function populateVizModeSelect() {
    vizModeSelect.innerHTML = "";
    Object.entries(VIZ_MODES).forEach(([key, label]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = label;
      vizModeSelect.appendChild(opt);
    });
    vizModeSelect.value = state.vizMode;
  }

  // ---------- Data generation ----------
  function generateArray() {
    const n = state.size;
    let arr = [];
    switch (state.dataset) {
      case "random":
        arr = Array.from({ length: n }, () => 5 + Math.floor(Math.random() * (MAX_VALUE - 5)));
        break;
      case "nearly": {
        arr = Array.from({ length: n }, (_, i) => 5 + Math.floor((i / n) * (MAX_VALUE - 5)));
        const swaps = Math.max(1, Math.floor(n * 0.06));
        for (let s = 0; s < swaps; s++) {
          const i = Math.floor(Math.random() * n), j = Math.floor(Math.random() * n);
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        break;
      }
      case "reverse":
        arr = Array.from({ length: n }, (_, i) => 5 + Math.floor(((n - 1 - i) / n) * (MAX_VALUE - 5)));
        break;
      case "fewUnique": {
        const uniqueVals = [15, 30, 45, 60, 75, 90].slice(0, Math.min(6, Math.max(2, Math.floor(n / 8))));
        arr = Array.from({ length: n }, () => uniqueVals[Math.floor(Math.random() * uniqueVals.length)]);
        break;
      }
      case "largeRange":
        arr = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 5000));
        break;
      default:
        arr = Array.from({ length: n }, () => 5 + Math.floor(Math.random() * (MAX_VALUE - 5)));
    }
    return arr;
  }

  // ---------- Step engine ----------
  function buildSteps() {
    const algo = ALGORITHMS[state.algoKey];
    const gen = algo.gen(state.array);
    const steps = [{ array: state.array.slice(), note: "Ready to sort." }];
    let guard = 0;
    const GUARD_MAX = 500000;
    for (const step of gen) {
      steps.push(step);
      guard++;
      if (guard > GUARD_MAX) break;
    }
    return steps;
  }

  function computeStatsUpToIndex(idx) {
    let comparisons = 0, swaps = 0;
    for (let i = 1; i <= idx; i++) {
      const s = state.steps[i];
      if (s.compare) comparisons++;
      if (s.swap) swaps++;
    }
    return { comparisons, swaps };
  }

  // ---------- Rendering ----------
  const VIEW_W = 1000, VIEW_H = 380;

  function valueScale() {
    const maxVal = Math.max(...state.array, 1);
    return (VIEW_H - 50) / maxVal;
  }

  function colorFor(idx, step) {
    if (step.sorted && step.sorted.includes(idx)) return "var(--teal)";
    if (step.pivot === idx) return "var(--violet)";
    if (step.swap && step.swap.includes(idx)) return "var(--rose)";
    if (step.compare && step.compare.includes(idx)) return "var(--amber)";
    if (step.write === idx) return "var(--amber)";
    if (step.section && idx >= step.section[0] && idx <= step.section[1]) return "#2A3245";
    return "#384055";
  }

  function renderBars(step) {
    const arr = step.array;
    const n = arr.length;
    const gap = n > 120 ? 1 : n > 60 ? 2 : 3;
    const barW = (VIEW_W / n) - gap;
    const scale = valueScale();
    let svg = "";
    for (let i = 0; i < n; i++) {
      const v = arr[i];
      if (v === null || v === undefined) continue;
      const h = v * scale;
      const x = i * (VIEW_W / n) + gap / 2;
      const y = VIEW_H - h - 10;
      const fill = colorFor(i, step);
      const isHot = (step.compare && step.compare.includes(i)) || (step.swap && step.swap.includes(i)) || step.pivot === i;
      svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(barW, 0.5).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, barW/3).toFixed(1)}" fill="${fill}" ${isHot ? 'style="filter:drop-shadow(0 0 6px ' + fill.replace('var(', '').replace(')', '') + ')"' : ''}/>`;
      if (n <= 40 && barW > 14) {
        svg += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" font-family="JetBrains Mono" font-size="10" fill="var(--paper-faint)" text-anchor="middle">${v}</text>`;
      }
    }
    return svg;
  }

  function renderDots(step) {
    const arr = step.array;
    const n = arr.length;
    const scale = (VIEW_H - 60) / Math.max(...state.array, 1);
    const spacing = VIEW_W / n;
    let svg = "";
    for (let i = 0; i < n; i++) {
      const v = arr[i];
      if (v === null || v === undefined) continue;
      const x = i * spacing + spacing / 2;
      const y = VIEW_H - 20 - v * scale;
      const r = Math.max(2, Math.min(7, spacing / 3));
      const fill = colorFor(i, step);
      const isHot = (step.compare && step.compare.includes(i)) || (step.swap && step.swap.includes(i)) || step.pivot === i;
      svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" ${isHot ? 'style="filter:drop-shadow(0 0 6px ' + fill.replace('var(', '').replace(')', '') + ')"' : ''}/>`;
    }
    return svg;
  }

  function renderRadial(step) {
    const arr = step.array;
    const n = arr.length;
    const cx = VIEW_W / 2, cy = VIEW_H / 2 + 10;
    const maxR = Math.min(VIEW_W, VIEW_H) / 2 - 20;
    const minR = 30;
    const maxVal = Math.max(...state.array, 1);
    let svg = "";
    for (let i = 0; i < n; i++) {
      const v = arr[i];
      if (v === null || v === undefined) continue;
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      const r = minR + (v / maxVal) * (maxR - minR);
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      const fill = colorFor(i, step);
      const isHot = (step.compare && step.compare.includes(i)) || (step.swap && step.swap.includes(i)) || step.pivot === i;
      svg += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${fill}" stroke-width="1.5" opacity="0.55"/>`;
      svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${fill}" ${isHot ? 'style="filter:drop-shadow(0 0 5px ' + fill.replace('var(', '').replace(')', '') + ')"' : ''}/>`;
    }
    return svg;
  }

  function render() {
    const step = state.steps[Math.max(0, state.stepIndex)] || state.steps[0];
    let inner = "";
    if (state.vizMode === "bars") inner = renderBars(step);
    else if (state.vizMode === "dots") inner = renderDots(step);
    else inner = renderRadial(step);
    vizSvg.innerHTML = inner;

    // completion sweep
    const isDone = state.stepIndex === state.steps.length - 1 && step.sorted && step.sorted.length === state.array.length;
    sweepFlash.classList.toggle("show", isDone);

    renderTicker(step);
    stepDesc.textContent = step.note || "—";

    stepFwdBtn.disabled = state.stepIndex >= state.steps.length - 1;
    stepBackBtn.disabled = state.stepIndex <= 0;

    if (state.soundOn && (step.compare || step.swap)) playTone(step.swap ? 220 : 440);
  }

  function renderTicker(step) {
    const { comparisons, swaps } = computeStatsUpToIndex(state.stepIndex);
    const elapsed = state.stats.startTime ? (performance.now() - state.stats.startTime) / 1000 : 0;
    const items = [
      { val: comparisons.toLocaleString(), lbl: "Comparisons", accent: true },
      { val: swaps.toLocaleString(), lbl: "Swaps" },
      { val: elapsed.toFixed(2) + "s", lbl: "Elapsed" },
      { val: state.array.length, lbl: "Array size" },
      { val: `${state.stepIndex < 0 ? 0 : state.stepIndex} / ${state.steps.length - 1}`, lbl: "Step" },
      { val: estimateMemory(), lbl: "Memory est." },
    ];
    ticker.innerHTML = items
      .map((it) => `<div class="ticker-item"><div class="ticker-val ${it.accent ? "accent" : ""}">${it.val}</div><div class="ticker-lbl">${it.lbl}</div></div>`)
      .join("");
  }

  function estimateMemory() {
    const algo = ALGORITHMS[state.algoKey];
    const n = state.array.length;
    const spaceComplexity = algo.complexity.avg[1];
    let bytes;
    if (spaceComplexity.includes("log")) bytes = n * 8 + Math.log2(n) * 8;
    else if (spaceComplexity.includes("n")) bytes = n * 8 * 2;
    else bytes = n * 8 + 64;
    return bytes < 1024 ? `${Math.round(bytes)} B` : `${(bytes / 1024).toFixed(1)} KB`;
  }

  // ---------- Sound ----------
  function ensureAudio() {
    if (!state.audioCtx) {
      try { state.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no-op */ }
    }
  }
  function playTone(freq) {
    if (!state.audioCtx) return;
    const ctx = state.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  // ---------- Meta strip / legend / info panel ----------
  function renderMetaStrip() {
    const algo = ALGORITHMS[state.algoKey];
    metaStrip.innerHTML = `
      <div class="meta-pill"><span class="dot" style="background:var(--amber)"></span>Avg time <b>${algo.complexity.avg[0]}</b></div>
      <div class="meta-pill"><span class="dot" style="background:var(--teal)"></span>Worst time <b>${algo.complexity.worst[0]}</b></div>
      <div class="meta-pill"><span class="dot" style="background:var(--violet)"></span>Space <b>${algo.complexity.avg[1]}</b></div>
      <div class="meta-pill">${algo.stable ? "Stable" : "Not stable"}</div>
    `;
  }

  function renderLegend() {
    const items = [
      { color: "var(--amber)", label: "Comparing" },
      { color: "var(--rose)", label: "Swapping" },
      { color: "var(--violet)", label: "Pivot" },
      { color: "var(--teal)", label: "Sorted" },
      { color: "#384055", label: "Untouched" },
    ];
    legend.innerHTML = items.map((it) => `<div class="legend-item"><span class="legend-swatch" style="background:${it.color}"></span>${it.label}</div>`).join("");
  }

  function renderInfoPanel() {
    const algo = ALGORITHMS[state.algoKey];
    algoName.textContent = algo.name;
    algoDesc.textContent = algo.desc + " " + algo.applications;
    complexityBody.innerHTML = `
      <tr><td>Best</td><td>${algo.complexity.best[0]}</td><td>${algo.complexity.best[1]}</td></tr>
      <tr><td>Average</td><td>${algo.complexity.avg[0]}</td><td>${algo.complexity.avg[1]}</td></tr>
      <tr><td>Worst</td><td>${algo.complexity.worst[0]}</td><td>${algo.complexity.worst[1]}</td></tr>
    `;
    stabilityTag.innerHTML = `<span class="dot" style="background:${algo.stable ? "var(--teal)" : "var(--rose)"}"></span>${algo.stable ? "Stable: equal elements keep their relative order" : "Not stable: equal elements may be reordered"}`;
  }

  // ---------- Code viewer ----------
  const LANGS = ["javascript", "python", "java", "cpp", "csharp"];
  const LANG_LABELS = { javascript: "JavaScript", python: "Python", java: "Java", cpp: "C++", csharp: "C#" };
  let currentLang = "javascript";

  const CODE_SNIPPETS = {
    bubble: {
      javascript: `function bubbleSort(arr) {
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      if (arr[j] > arr[j + 1]) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
      }
    }
  }
  return arr;
}`,
      python: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        for j in range(n - 1 - i):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr`,
      java: `void bubbleSort(int[] arr) {
    int n = arr.length;
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (arr[j] > arr[j + 1]) {
                int tmp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = tmp;
            }
        }
    }
}`,
      cpp: `void bubbleSort(vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (arr[j] > arr[j + 1]) {
                swap(arr[j], arr[j + 1]);
            }
        }
    }
}`,
      csharp: `void BubbleSort(int[] arr) {
    int n = arr.Length;
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (arr[j] > arr[j + 1]) {
                (arr[j], arr[j + 1]) = (arr[j + 1], arr[j]);
            }
        }
    }
}`,
    },
  };

  function getCodeFor(algoKey, lang) {
    if (CODE_SNIPPETS[algoKey] && CODE_SNIPPETS[algoKey][lang]) return CODE_SNIPPETS[algoKey][lang];
    return `// ${ALGORITHMS[algoKey].name} pseudocode\n\nfunction ${algoKey}Sort(array):\n    // ${ALGORITHMS[algoKey].desc}\n    // Full ${LANG_LABELS[lang]} implementation coming soon.\n    return sortedArray`;
  }

  function highlightCode(code) {
    return code
      .replace(/\/\/.*$/gm, (m) => `<span class="cm">${m}</span>`)
      .replace(/\b(function|def|void|int|for|while|if|else|return|let|const|vector|int\[\]|class|public|static)\b/g, '<span class="kw">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="num">$1</span>');
  }

  function renderCodeTab() {
    langRow.innerHTML = LANGS.map((l) => `<button class="tab-btn ${l === currentLang ? "active" : ""}" data-lang="${l}">${LANG_LABELS[l]}</button>`).join("");
    codeBlock.innerHTML = highlightCode(getCodeFor(state.algoKey, currentLang));
    langRow.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => { currentLang = btn.dataset.lang; renderCodeTab(); });
    });
  }

  infoTabs.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      infoTabs.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      aboutTab.style.display = tab === "about" ? "" : "none";
      codeTab.style.display = tab === "code" ? "" : "none";
      if (tab === "code") renderCodeTab();
    });
  });

  // ---------- Playback control ----------
  function speedToDelayMs() {
    // speed 1..100 -> delay ~400ms..2ms (log-ish curve for a satisfying feel)
    const t = (101 - state.speed) / 100;
    return 2 + t * t * 600;
  }
  function speedToMultiplierLabel() {
    const t = state.speed / 100;
    const mult = 0.2 + t * 4.8;
    return mult.toFixed(1) + "x";
  }

  function rebuildAndReset(newArray) {
    stopPlayback();
    state.array = newArray || generateArray();
    state.steps = buildSteps();
    state.stepIndex = 0;
    state.stats.startTime = null;
    render();
    playBtn.disabled = false;
    pauseBtn.disabled = true;
  }

  function tick() {
    if (state.stepIndex >= state.steps.length - 1) {
      stopPlayback();
      render();
      return;
    }
    state.stepIndex++;
    if (!state.stats.startTime) state.stats.startTime = performance.now();
    render();
    state.timer = setTimeout(tick, speedToDelayMs());
  }

  function startPlayback() {
    if (state.stepIndex >= state.steps.length - 1) state.stepIndex = 0;
    if (!state.stats.startTime) state.stats.startTime = performance.now();
    state.playing = true;
    playBtn.disabled = true;
    pauseBtn.disabled = false;
    ensureAudio();
    tick();
  }

  function stopPlayback() {
    state.playing = false;
    clearTimeout(state.timer);
    playBtn.disabled = false;
    pauseBtn.disabled = true;
  }

  function stepForward() {
    if (state.stepIndex < state.steps.length - 1) {
      state.stepIndex++;
      if (!state.stats.startTime) state.stats.startTime = performance.now();
      render();
    }
  }
  function stepBackward() {
    if (state.stepIndex > 0) {
      state.stepIndex--;
      render();
    }
  }

  // ---------- Event wiring ----------
  algoSelect.addEventListener("change", () => {
    state.algoKey = algoSelect.value;
    renderMetaStrip();
    renderInfoPanel();
    if (codeTab.style.display !== "none") renderCodeTab();
    clampSizeForAlgo();
    rebuildAndReset(state.array.slice());
  });

  function clampSizeForAlgo() {
    const algo = ALGORITHMS[state.algoKey];
    if (state.array.length > algo.maxRecommended) {
      state.size = algo.maxRecommended;
      sizeSlider.value = state.size;
      sizeVal.textContent = state.size;
      state.array = generateArray();
    }
  }

  datasetSelect.addEventListener("change", () => {
    state.dataset = datasetSelect.value;
    rebuildAndReset();
  });

  vizModeSelect.addEventListener("change", () => {
    state.vizMode = vizModeSelect.value;
    render();
  });

  sizeSlider.addEventListener("input", () => {
    let v = parseInt(sizeSlider.value, 10);
    const algo = ALGORITHMS[state.algoKey];
    if (v > algo.maxRecommended) v = algo.maxRecommended;
    state.size = v;
    sizeVal.textContent = v;
  });
  sizeSlider.addEventListener("change", () => rebuildAndReset());

  speedSlider.addEventListener("input", () => {
    state.speed = parseInt(speedSlider.value, 10);
    speedVal.textContent = speedToMultiplierLabel();
  });

  playBtn.addEventListener("click", startPlayback);
  pauseBtn.addEventListener("click", stopPlayback);
  stepFwdBtn.addEventListener("click", () => { stopPlayback(); stepForward(); });
  stepBackBtn.addEventListener("click", () => { stopPlayback(); stepBackward(); });
  resetBtn.addEventListener("click", () => rebuildAndReset(state.array.slice(0, state.steps[0].array.length)));
  shuffleBtn.addEventListener("click", () => rebuildAndReset());

  soundToggle.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    soundToggle.classList.toggle("active", state.soundOn);
    soundToggle.setAttribute("aria-pressed", String(state.soundOn));
    $("soundIconOn").style.display = state.soundOn ? "" : "none";
    $("soundIconOff").style.display = state.soundOn ? "none" : "";
    if (state.soundOn) ensureAudio();
  });

  themeToggle.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.body.classList.toggle("light-theme", state.theme === "light");
  });

  fullscreenToggle.addEventListener("click", () => {
    const stage = document.querySelector(".stage-card");
    if (!document.fullscreenElement) stage.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    if (e.code === "Space") { e.preventDefault(); state.playing ? stopPlayback() : startPlayback(); }
    if (e.code === "ArrowRight") { stopPlayback(); stepForward(); }
    if (e.code === "ArrowLeft") { stopPlayback(); stepBackward(); }
  });

  // ---------- Init ----------
  function init() {
    populateAlgoSelect();
    populateDatasetSelect();
    populateVizModeSelect();
    speedVal.textContent = speedToMultiplierLabel();
    renderMetaStrip();
    renderLegend();
    renderInfoPanel();
    state.array = generateArray();
    state.steps = buildSteps();
    state.stepIndex = 0;
    render();
    pauseBtn.disabled = true;
  }

  init();
})();
