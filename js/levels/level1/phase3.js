/**
 * Level 1: Local Market — Phase 3: Manage Basic Inventory
 * Teaches storage capacity, item slot sizes, perishable freshness timers,
 * and balancing buying/selling across market days.
 */
(() => {
  const ITEMS = [
    {
      id: "apples",
      name: "Fresh Apples",
      emoji: "🍎",
      slots: 1,
      perishable: true,
      shelfLife: 3,
      buyMin: 8,
      buyMax: 11,
      sellMin: 12,
      sellMax: 17,
    },
    {
      id: "milk",
      name: "Milk Jugs",
      emoji: "🥛",
      slots: 1,
      perishable: true,
      shelfLife: 2,
      buyMin: 12,
      buyMax: 15,
      sellMin: 18,
      sellMax: 25,
    },
    {
      id: "wheat",
      name: "Golden Wheat",
      emoji: "🌾",
      slots: 1,
      perishable: false,
      shelfLife: null,
      buyMin: 14,
      buyMax: 18,
      sellMin: 19,
      sellMax: 26,
    },
    {
      id: "pots",
      name: "Clay Pots",
      emoji: "🏺",
      slots: 2,
      perishable: false,
      shelfLife: null,
      buyMin: 24,
      buyMax: 30,
      sellMin: 34,
      sellMax: 45,
    },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 1,
    levelName: "Local Market",
    phase: 3,
    title: "Manage Basic Inventory",
    mount(api) {
      const state = {
        cash: 160,
        day: 1,
        maxSlots: 12,
        upgradedStorage: false,
        perishablesSold: 0,
        spoiledCount: 0,
        peakSlotsUsed: 0,
        completed: false,
        // Each item stores an array of batches: { qty, daysLeft }
        batches: {
          apples: [],
          milk: [],
          wheat: [],
          pots: [],
        },
        market: {},
      };

      function rollDayPrices() {
        ITEMS.forEach((item) => {
          const buy = randomInt(item.buyMin, item.buyMax);
          const sell = Math.max(buy + 2, randomInt(item.sellMin, item.sellMax));
          state.market[item.id] = { buy, sell };
        });
      }

      function getQty(id) {
        return state.batches[id].reduce((sum, b) => sum + b.qty, 0);
      }

      function getTotalItems() {
        return ITEMS.reduce((sum, item) => sum + getQty(item.id), 0);
      }

      function getUsedSlots() {
        return ITEMS.reduce((sum, item) => sum + getQty(item.id) * item.slots, 0);
      }

      function getMinDaysLeft(id) {
        const list = state.batches[id];
        if (!list.length) return null;
        return Math.min(...list.map((b) => b.daysLeft));
      }

      function getObjectives() {
        const usedSlots = getUsedSlots();
        state.peakSlotsUsed = Math.max(state.peakSlotsUsed, usedSlots);
        return [
          {
            text: "Upgrade storage cart (+6 slots for $40)",
            progress: state.upgradedStorage ? "Upgraded (18 slots)" : "12 / 18 slots",
            done: state.upgradedStorage,
          },
          {
            text: "Sell at least 4 perishable items before they spoil",
            progress: `${Math.min(state.perishablesSold, 4)} / 4 sold`,
            done: state.perishablesSold >= 4,
          },
          {
            text: "Pack at least 10 storage slots at once",
            progress: `Peak: ${Math.min(state.peakSlotsUsed, 10)} / 10 slots`,
            done: state.peakSlotsUsed >= 10,
          },
          {
            text: "Grow your Cash to $300+",
            progress: `$${state.cash} / $300`,
            done: state.cash >= 300,
          },
        ];
      }

      function buyItem(id, qty) {
        if (state.completed) return;
        const item = ITEMS.find((i) => i.id === id);
        if (!item) return;

        const neededSlots = item.slots * qty;
        const freeSlots = state.maxSlots - getUsedSlots();
        if (freeSlots < neededSlots) {
          api.showToast(`Not enough storage space! Need ${neededSlots} slots (${freeSlots} free).`, "warn");
          return;
        }

        const cost = state.market[id].buy * qty;
        if (state.cash < cost) {
          api.showToast(`Not enough cash! Need $${cost}.`, "error");
          return;
        }

        state.cash -= cost;
        state.batches[id].push({
          qty,
          daysLeft: item.perishable ? item.shelfLife : null,
        });

        api.showToast(`Stored ${qty}× ${item.name} (-$${cost}).`, "success");
        render();
        checkCompletion();
      }

      function sellItem(id, qty) {
        if (state.completed) return;
        const item = ITEMS.find((i) => i.id === id);
        if (!item) return;

        const owned = getQty(id);
        if (owned < qty || qty <= 0) return;

        // FIFO: sell oldest (soonest to spoil) batches first
        let remaining = qty;
        while (remaining > 0 && state.batches[id].length > 0) {
          const oldest = state.batches[id][0];
          if (oldest.qty <= remaining) {
            remaining -= oldest.qty;
            state.batches[id].shift();
          } else {
            oldest.qty -= remaining;
            remaining = 0;
          }
        }

        const revenue = state.market[id].sell * qty;
        state.cash += revenue;
        if (item.perishable) state.perishablesSold += qty;

        api.showToast(`Sold ${qty}× ${item.name} for +$${revenue}.`, "success");
        render();
        checkCompletion();
      }

      function upgradeStorage() {
        if (state.upgradedStorage || state.completed) return;
        if (state.cash < 40) {
          api.showToast("Need $40 to buy the Extra Storage Crate.", "error");
          return;
        }
        state.cash -= 40;
        state.maxSlots += 6;
        state.upgradedStorage = true;
        api.showToast("Storage expanded to 18 slots!", "success");
        render();
        checkCompletion();
      }

      function advanceDay() {
        if (state.completed) return;
        state.day += 1;
        let spoiledToday = 0;

        ITEMS.forEach((item) => {
          if (!item.perishable) return;
          const nextBatches = [];
          state.batches[item.id].forEach((b) => {
            const left = b.daysLeft - 1;
            if (left <= 0) {
              spoiledToday += b.qty;
            } else {
              nextBatches.push({ qty: b.qty, daysLeft: left });
            }
          });
          state.batches[item.id] = nextBatches;
        });

        rollDayPrices();

        if (spoiledToday > 0) {
          state.spoiledCount += spoiledToday;
          api.showToast(`Day ${state.day}: ${spoiledToday} perishable item(s) spoiled overnight!`, "error");
        } else {
          api.showToast(`Day ${state.day} started! Fresh market prices available.`, "success");
        }

        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered basic inventory management — balancing storage slots, shelf life, and cash flow!",
            [
              { label: "Final Cash", value: `$${state.cash}` },
              { label: "Days Taken", value: `Day ${state.day}` },
              { label: "Perishables Sold", value: `${state.perishablesSold}` },
              { label: "Items Spoiled", value: `${state.spoiledCount}` },
            ]
          );
        }
      }

      function render() {
        const usedSlots = getUsedSlots();
        const fillPct = Math.min(100, Math.round((usedSlots / state.maxSlots) * 100));
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const cardsHtml = ITEMS.map((item) => {
          const owned = getQty(item.id);
          const { buy, sell } = state.market[item.id];
          const minDays = getMinDaysLeft(item.id);
          const freeSlots = state.maxSlots - usedSlots;
          const canBuy1 = freeSlots >= item.slots && state.cash >= buy;

          let badgeHtml = `<span class="price-badge badge-fair">Durable • ${item.slots} slot${item.slots > 1 ? "s" : ""}</span>`;
          if (item.perishable) {
            if (owned > 0 && minDays === 1) {
              badgeHtml = `<span class="price-badge badge-high">Spoils Tomorrow!</span>`;
            } else {
              badgeHtml = `<span class="price-badge badge-low">${item.shelfLife}d Shelf Life • 1 slot</span>`;
            }
          }

          return `
            <div class="resource-card ${owned > 0 && minDays === 1 ? "urgent-card" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${item.emoji}</span>
                  <div>
                    <div class="resource-name">${item.name}</div>
                    <div class="resource-owned">Owned: ${owned} (${owned * item.slots} slots)</div>
                  </div>
                </div>
                ${badgeHtml}
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">Buy</span>
                  <div class="price-current">$${buy}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${sell}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${item.id}" ${canBuy1 ? "" : "disabled"}>
                  Buy 1 ($${buy})
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${item.id}" ${owned >= 1 ? "" : "disabled"}>
                  Sell 1 ($${sell})
                </button>
              </div>
            </div>
          `;
        }).join("");

        const objectivesHtml = objectives
          .map(
            (o) => `
            <li class="objective-item ${o.done ? "done" : ""}">
              <span class="obj-check">${o.done ? "✅" : "⬜"}</span>
              <div class="obj-text">
                <div>${o.text}</div>
                <div class="obj-progress">${o.progress}</div>
              </div>
            </li>`
          )
          .join("");

        api.container.innerHTML = `
          <section class="phase-banner">
            <div>
              <h2>Phase 3: Manage Basic Inventory</h2>
              <p>Day ${state.day} • Pack your storage cart wisely, sell perishables before they spoil, and upgrade your space.</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-upgrade-storage" class="btn btn-secondary" ${state.upgradedStorage || state.cash < 40 ? "disabled" : ""}>
                ${state.upgradedStorage ? "✓ Storage Upgraded (18)" : "📦 +6 Slots Crate ($40)"}
              </button>
              <button id="btn-next-day" class="btn btn-primary">☀️ Advance to Day ${state.day + 1}</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Market Trading Floor</h3>
                <span class="stage-subtitle">Storage: <strong>${usedSlots} / ${state.maxSlots} slots</strong></span>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill ${fillPct >= 90 ? "full" : fillPct >= 70 ? "warn" : ""}" style="width:${fillPct}%"></div>
              </div>

              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase 3 Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>Inventory Health</h3>
                </div>
                <div class="inventory-list">
                  <div class="inventory-row">
                    <span>Current Day</span>
                    <strong>Day ${state.day}</strong>
                  </div>
                  <div class="inventory-row">
                    <span>Storage Used</span>
                    <strong>${usedSlots} / ${state.maxSlots} slots</strong>
                  </div>
                  <div class="inventory-row">
                    <span>Spoiled Items</span>
                    <strong>${state.spoiledCount}</strong>
                  </div>
                </div>
              </section>

              <div class="tip-box">
                💡 <strong>Merchant Tip:</strong> Oldest perishable batches are sold first (FIFO). Watch for <strong>Spoils Tomorrow!</strong> badges before advancing the day.
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyItem(btn.dataset.buy, 1));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellItem(btn.dataset.sell, 1));
        });

        api.container.querySelector("#btn-upgrade-storage").addEventListener("click", upgradeStorage);
        api.container.querySelector("#btn-next-day").addEventListener("click", advanceDay);
      }

      rollDayPrices();
      render();

      return () => {};
    },
  });
})();
