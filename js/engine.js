/**
 * Market Master — Core Game Engine
 * Manages the 5 Levels × 5 Phases (25 total) structure, HUD, modals, and phase lifecycle.
 */
window.GameEngine = (() => {
  const LEVELS = [
    { id: 1, name: "Local Market" },
    { id: 2, name: "Level 2 (Upcoming)" },
    { id: 3, name: "Level 3 (Upcoming)" },
    { id: 4, name: "Level 4 (Upcoming)" },
    { id: 5, name: "Level 5 (Upcoming)" },
  ];

  // Registry of implemented phases keyed by "L-P", e.g. "1-1"
  const phases = new Map();
  const completedPhases = new Set();

  let currentKey = null;
  let currentCleanup = null;

  const els = {
    stage: null,
    stageLabel: null,
    hudCash: null,
    hudInventoryCount: null,
    hudPhasesDone: null,
    toastContainer: null,
    mapModal: null,
    mapGrid: null,
    completeModal: null,
    completeTitle: null,
    completeSummary: null,
    completeStats: null,
    btnNextPhase: null,
  };

  function init() {
    els.stage = document.getElementById("stage");
    els.stageLabel = document.getElementById("current-stage-label");
    els.hudCash = document.getElementById("hud-cash");
    els.hudInventoryCount = document.getElementById("hud-inventory-count");
    els.hudPhasesDone = document.getElementById("hud-phases-done");
    els.toastContainer = document.getElementById("toast-container");
    els.mapModal = document.getElementById("map-modal");
    els.mapGrid = document.getElementById("map-grid");
    els.completeModal = document.getElementById("complete-modal");
    els.completeTitle = document.getElementById("complete-title");
    els.completeSummary = document.getElementById("complete-summary");
    els.completeStats = document.getElementById("complete-stats");
    els.btnNextPhase = document.getElementById("btn-next-phase");

    document.getElementById("btn-map").addEventListener("click", openMapModal);
    document.getElementById("btn-reset-phase").addEventListener("click", () => {
      if (currentKey) loadPhaseByKey(currentKey);
    });

    document.getElementById("btn-replay-phase").addEventListener("click", () => {
      closeModal("complete-modal");
      if (currentKey) loadPhaseByKey(currentKey);
    });

    els.btnNextPhase.addEventListener("click", () => {
      closeModal("complete-modal");
      const nextKey = getNextKey(currentKey);
      if (nextKey && phases.has(nextKey)) {
        loadPhaseByKey(nextKey);
      } else {
        showToast("Next phase will unlock as soon as we build it!", "warn");
      }
    });

    document.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", () => closeModal(el.dataset.closeModal));
    });
  }

  function registerPhase(config) {
    const key = `${config.level}-${config.phase}`;
    phases.set(key, config);
    if (config.levelName) {
      const lvl = LEVELS.find((l) => l.id === config.level);
      if (lvl) lvl.name = config.levelName;
    }
  }

  function getNextKey(key) {
    if (!key) return null;
    const [l, p] = key.split("-").map(Number);
    if (p < 5) return `${l}-${p + 1}`;
    if (l < 5) return `${l + 1}-1`;
    return null;
  }

  function loadPhase(level, phase) {
    loadPhaseByKey(`${level}-${phase}`);
  }

  function loadPhaseByKey(key) {
    const config = phases.get(key);
    if (!config) {
      showToast(`Phase ${key} is not built yet.`, "warn");
      return;
    }

    if (typeof currentCleanup === "function") {
      currentCleanup();
      currentCleanup = null;
    }

    currentKey = key;
    const lvl = LEVELS.find((l) => l.id === config.level);
    els.stageLabel.textContent = `Level ${config.level}: ${lvl ? lvl.name : ""} • Phase ${config.phase}: ${config.title}`;
    els.stage.innerHTML = "";

    const api = {
      container: els.stage,
      updateHud,
      showToast,
      completePhase: (summary, stats) => handlePhaseComplete(key, summary, stats),
    };

    currentCleanup = config.mount(api) || null;
    updatePhaseCounter();
  }

  function updateHud({ cash, inventoryCount }) {
    if (typeof cash === "number") {
      els.hudCash.textContent = `$${cash.toLocaleString()}`;
    }
    if (typeof inventoryCount === "number") {
      els.hudInventoryCount.textContent = `${inventoryCount} ${inventoryCount === 1 ? "item" : "items"}`;
    }
  }

  function updatePhaseCounter() {
    els.hudPhasesDone.textContent = `${completedPhases.size} / 25`;
  }

  function handlePhaseComplete(key, summary, stats = []) {
    completedPhases.add(key);
    updatePhaseCounter();

    const config = phases.get(key);
    els.completeTitle.textContent = `Level ${config.level}, Phase ${config.phase} Complete!`;
    els.completeSummary.textContent = summary || "Great job mastering this phase!";
    els.completeStats.innerHTML = stats
      .map(
        (s) => `
        <div class="complete-stat">
          <span>${s.label}</span>
          <strong>${s.value}</strong>
        </div>`
      )
      .join("");

    const nextKey = getNextKey(key);
    if (nextKey && phases.has(nextKey)) {
      els.btnNextPhase.textContent = "Next Phase →";
      els.btnNextPhase.disabled = false;
    } else {
      els.btnNextPhase.textContent = "Next Phase (Coming Soon)";
      els.btnNextPhase.disabled = false;
    }

    openModal("complete-modal");
  }

  function openMapModal() {
    els.mapGrid.innerHTML = LEVELS.map((lvl) => {
      const tiles = [1, 2, 3, 4, 5]
        .map((p) => {
          const key = `${lvl.id}-${p}`;
          const cfg = phases.get(key);
          const isDone = completedPhases.has(key);
          const isActive = currentKey === key;
          const status = isDone ? "✓ " : "";
          const name = cfg ? cfg.title : "Coming Soon";
          return `
            <button
              class="phase-tile ${isActive ? "active" : ""} ${isDone ? "completed" : ""}"
              data-phase-key="${key}"
              ${cfg ? "" : "disabled"}
            >
              <div class="phase-tile-num">${status}Phase ${p}</div>
              <div class="phase-tile-name">${name}</div>
            </button>
          `;
        })
        .join("");

      return `
        <div class="map-level">
          <div class="map-level-title">Level ${lvl.id}: ${lvl.name}</div>
          <div class="map-phases">${tiles}</div>
        </div>
      `;
    }).join("");

    els.mapGrid.querySelectorAll(".phase-tile:not(:disabled)").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeModal("map-modal");
        loadPhaseByKey(btn.dataset.phaseKey);
      });
    });

    openModal("map-modal");
  }

  function openModal(id) {
    document.getElementById(id).classList.remove("hidden");
  }

  function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
  }

  function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast ${type === "warn" ? "warn" : type === "error" ? "error" : ""}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  return {
    init,
    registerPhase,
    loadPhase,
    showToast,
  };
})();
