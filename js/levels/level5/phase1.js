/**
 * Level 5: Global Market — Phase 1 (Phase 21 overall): Unlock International Suppliers
 * Teaches negotiating international trade agreements to unlock global supplier hubs
 * with exclusive high-margin worldwide commodities.
 */
(() => {
  const SUPPLIERS = [
    {
      id: "domestic",
      name: "Domestic Hub",
      flag: "🇺🇸",
      unlockCost: 0,
      goodId: "devices",
      goodName: "Smart Devices",
      emoji: "📱",
      buyMin: 360,
      buyMax: 430,
      sellMin: 560,
      sellMax: 660,
    },
    {
      id: "eu",
      name: "European Union",
      flag: "🇪🇺",
      unlockCost: 2000,
      goodId: "precision",
      goodName: "Swiss Precision",
      emoji: "⌚",
      buyMin: 700,
      buyMax: 820,
      sellMin: 1120,
      sellMax: 1320,
    },
    {
      id: "apac",
      name: "Asia-Pacific Hub",
      flag: "🇯🇵",
      unlockCost: 3500,
      goodId: "cyber",
      goodName: "Cybernetics",
      emoji: "🤖",
      buyMin: 1150,
      buyMax: 1350,
      sellMin: 1850,
      sellMax: 2200,
    },
    {
      id: "global",
      name: "Rare-Earth Consortium",
      flag: "🌎",
      unlockCost: 5500,
      goodId: "quantum",
      goodName: "Quantum Cores",
      emoji: "🛰️",
      buyMin: 1950,
      buyMax: 2300,
      sellMin: 3300,
      sellMax: 3900,
    },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 5,
    levelName: "Global Market",
    phase: 1,
    title: "Unlock International Suppliers",
    mount(api) {
      const state = {
        cash: 2200,
        cycle: 1,
        unlocked: new Set(["domestic"]),
        quantumSold: 0,
        completed: false,
        inventory: { devices: 0, precision: 0, cyber: 0, quantum: 0 },
        prices: {},
      };

      function rollPrices() {
        SUPPLIERS.forEach((s) => {
          const buy = randomInt(s.buyMin, s.buyMax);
          const sell = Math.max(buy + 150, randomInt(s.sellMin, s.sellMax));
          state.prices[s.goodId] = { buy, sell };
        });
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Sign EU Trade Agreement ($2,000)",
            progress: state.unlocked.has("eu") ? "Unlocked" : "Locked",
            done: state.unlocked.has("eu"),
          },
          {
            text: "Sign Asia-Pacific Trade Agreement ($3,500)",
            progress: state.unlocked.has("apac") ? "Unlocked" : "Locked",
            done: state.unlocked.has("apac"),
          },
          {
            text: "Join Rare-Earth Consortium ($5,500)",
            progress: state.unlocked.has("global") ? "Unlocked" : "Locked",
            done: state.unlocked.has("global"),
          },
          {
            text: "Sell at least 2 Quantum Cores worldwide",
            progress: `${Math.min(state.quantumSold, 2)} / 2 sold`,
            done: state.quantumSold >= 2,
          },
        ];
      }

      function unlockSupplier(id) {
        if (state.completed || state.unlocked.has(id)) return;
        const sup = SUPPLIERS.find((s) => s.id === id);
        if (state.cash < sup.unlockCost) {
          api.showToast(`Need $${sup.unlockCost.toLocaleString()} to sign with ${sup.name}.`, "error");
          return;
        }
        state.cash -= sup.unlockCost;
        state.unlocked.add(id);
        api.showToast(`${sup.flag} Trade Agreement signed with ${sup.name}!`, "success");
        render();
        checkCompletion();
      }

      function buyGood(goodId, qty) {
        if (state.completed) return;
        const total = state.prices[goodId].buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[goodId] += qty;
        render();
      }

      function sellAll(goodId) {
        if (state.completed) return;
        const qty = state.inventory[goodId];
        if (qty <= 0) return;
        const rev = state.prices[goodId].sell * qty;
        state.inventory[goodId] = 0;
        state.cash += rev;
        if (goodId === "quantum") state.quantumSold += qty;
        api.showToast(`Exported ${qty}× unit(s) for +$${rev.toLocaleString()}!`, "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "All International Suppliers are now connected to your Global Market network!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Global Hubs", value: "4 / 4 Active" },
              { label: "Quantum Cores Sold", value: `${state.quantumSold}` },
              { label: "Market Cycles", value: `Cycle ${state.cycle}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const agreementsHtml = SUPPLIERS.filter((s) => s.unlockCost > 0)
          .map((s) => {
            const open = state.unlocked.has(s.id);
            return `
              <div class="inventory-row">
                <span>${s.flag} <strong>${s.name}</strong></span>
                ${
                  open
                    ? '<span class="price-badge badge-low">Active</span>'
                    : `<button class="btn btn-primary btn-sm" data-unlock="${s.id}" ${state.cash >= s.unlockCost ? "" : "disabled"}>
                        Sign ($${s.unlockCost.toLocaleString()})
                      </button>`
                }
              </div>`;
          })
          .join("");

        const cardsHtml = SUPPLIERS.filter((s) => state.unlocked.has(s.id))
          .map((s) => {
            const owned = state.inventory[s.goodId];
            const { buy, sell } = state.prices[s.goodId];
            return `
              <div class="resource-card ${s.id === "global" ? "deal-low" : ""}">
                <div class="resource-top">
                  <div class="resource-title">
                    <span class="resource-emoji">${s.emoji}</span>
                    <div>
                      <div class="resource-name">${s.goodName}</div>
                      <div class="resource-owned">${s.flag} ${s.name} • Owned: ${owned}</div>
                    </div>
                  </div>
                  <span class="price-badge badge-low">+$${(sell - buy).toLocaleString()}</span>
                </div>

                <div class="price-row">
                  <div>
                    <span class="price-meta">Import Buy</span>
                    <div class="price-current">$${buy.toLocaleString()}</div>
                  </div>
                  <div style="text-align:right">
                    <span class="price-meta">Global Sell</span>
                    <div class="price-current" style="color:var(--primary)">$${sell.toLocaleString()}</div>
                  </div>
                </div>

                <div class="buy-controls">
                  <button class="btn btn-secondary btn-sm" data-buy="${s.goodId}" data-qty="1" ${state.cash >= buy ? "" : "disabled"}>
                    Buy 1
                  </button>
                  <button class="btn btn-secondary btn-sm" data-buy="${s.goodId}" data-qty="2" ${state.cash >= buy * 2 ? "" : "disabled"}>
                    Buy 2
                  </button>
                  <button class="btn btn-primary btn-sm" data-sell="${s.goodId}" ${owned >= 1 ? "" : "disabled"}>
                    Sell All
                  </button>
                </div>
              </div>
            `;
          })
          .join("");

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
              <h2>Level 5, Phase 1 (Phase 21): Unlock International Suppliers</h2>
              <p>Cycle ${state.cycle} • Sign international trade agreements to import high-margin global commodities!</p>
            </div>
            <button id="btn-next-cycle" class="btn btn-primary">🌐 Refresh Global Quotes</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Connected Global Suppliers (${state.unlocked.size} / 4)</h3>
              </div>
              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>🤝 Trade Agreements</h3>
                </div>
                <div class="inventory-list">${agreementsHtml}</div>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>Phase Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-unlock]").forEach((btn) => {
          btn.addEventListener("click", () => unlockSupplier(btn.dataset.unlock));
        });

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellAll(btn.dataset.sell));
        });

        api.container.querySelector("#btn-next-cycle").addEventListener("click", () => {
          state.cycle += 1;
          rollPrices();
          api.showToast(`Global Market Cycle #${state.cycle} quotes updated!`, "success");
          render();
        });
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
