/**
 * Level 5: Global Market — Phase 4 (Phase 24 overall): Complete Multiple Business Targets
 * Teaches balancing 4 simultaneous Boardroom KPIs: Gross Revenue, Global HQ Expansion,
 * Trade Volume, and Cash Reserves.
 */
(() => {
  const GOODS = [
    { id: "hydrogen", name: "Green Hydrogen", emoji: "💧", buyMin: 900, buyMax: 1150, sellMin: 1350, sellMax: 1750 },
    { id: "chips", name: "Quantum Chips", emoji: "💾", buyMin: 1400, buyMax: 1750, sellMin: 2100, sellMax: 2650 },
    { id: "biotech", name: "Bio-Therapeutics", emoji: "🧬", buyMin: 1900, buyMax: 2300, sellMin: 2850, sellMax: 3500 },
    { id: "satellites", name: "Orbital Satellites", emoji: "🛰️", buyMin: 2800, buyMax: 3300, sellMin: 4200, sellMax: 5100 },
  ];

  const HQS = [
    { id: "london", name: "London HQ", flag: "🇬🇧", cost: 3500 },
    { id: "tokyo", name: "Tokyo HQ", flag: "🇯🇵", cost: 3500 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 5,
    levelName: "Global Market",
    phase: 4,
    title: "Complete Multiple Business Targets",
    mount(api) {
      const state = {
        cash: 8000,
        quarter: 1,
        grossRevenue: 0,
        unitsSold: 0,
        openedHqs: new Set(),
        completed: false,
        inventory: { hydrogen: 0, chips: 0, biotech: 0, satellites: 0 },
        prices: {},
      };

      function getSellMult() {
        return 1 + state.openedHqs.size * 0.15;
      }

      function rollPrices() {
        const mult = getSellMult();
        GOODS.forEach((g) => {
          const buy = randomInt(g.buyMin, g.buyMax);
          const sell = Math.round(Math.max(buy + 350, randomInt(g.sellMin, g.sellMax)) * mult);
          state.prices[g.id] = { buy, sell };
        });
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "KPI 1 — Gross Revenue: Reach $25,000+ in sales",
            progress: `$${state.grossRevenue.toLocaleString()} / $25,000`,
            done: state.grossRevenue >= 25000,
          },
          {
            text: "KPI 2 — Global Expansion: Open both London & Tokyo HQs",
            progress: `${state.openedHqs.size} / 2 HQs opened`,
            done: state.openedHqs.size === 2,
          },
          {
            text: "KPI 3 — Trade Volume: Sell 12+ global units",
            progress: `${Math.min(state.unitsSold, 12)} / 12 units`,
            done: state.unitsSold >= 12,
          },
          {
            text: "KPI 4 — Cash Reserve: Hold $18,000+ Cash",
            progress: `$${state.cash.toLocaleString()} / $18,000`,
            done: state.cash >= 18000,
          },
        ];
      }

      function openHq(hqId) {
        if (state.completed || state.openedHqs.has(hqId)) return;
        const hq = HQS.find((h) => h.id === hqId);
        if (state.cash < hq.cost) {
          api.showToast(`Need $${hq.cost.toLocaleString()} to open ${hq.name}.`, "error");
          return;
        }
        state.cash -= hq.cost;
        state.openedHqs.add(hqId);
        rollPrices();
        api.showToast(`${hq.flag} ${hq.name} opened! All global sell prices boosted +15%!`, "success");
        render();
        checkCompletion();
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const total = state.prices[id].buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[id] += qty;
        render();
      }

      function sellAll(id) {
        if (state.completed) return;
        const qty = state.inventory[id];
        if (qty <= 0) return;

        const rev = state.prices[id].sell * qty;
        state.inventory[id] = 0;
        state.cash += rev;
        state.grossRevenue += rev;
        state.unitsSold += qty;

        api.showToast(`Sold ${qty}× unit(s) for +$${rev.toLocaleString()} gross revenue!`, "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "All 4 Boardroom KPI Targets achieved! Your global corporation is ready for the final 100,000-coin milestone.",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Gross Revenue", value: `$${state.grossRevenue.toLocaleString()}` },
              { label: "Units Sold", value: `${state.unitsSold}` },
              { label: "Global HQs", value: "2 / 2 Open" },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const hqHtml = HQS.map((hq) => {
          const open = state.openedHqs.has(hq.id);
          return `
            <div class="inventory-row">
              <span>${hq.flag} <strong>${hq.name}</strong> (+15% Sell)</span>
              ${
                open
                  ? '<span class="price-badge badge-low">Open</span>'
                  : `<button class="btn btn-primary btn-sm" data-hq="${hq.id}" ${state.cash >= hq.cost ? "" : "disabled"}>
                      Open ($${hq.cost.toLocaleString()})
                    </button>`
              }
            </div>`;
        }).join("");

        const cardsHtml = GOODS.map((g) => {
          const owned = state.inventory[g.id];
          const { buy, sell } = state.prices[g.id];
          return `
            <div class="resource-card">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Owned: ${owned} units</div>
                  </div>
                </div>
                <span class="price-badge badge-low">+$${(sell - buy).toLocaleString()}</span>
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">Buy</span>
                  <div class="price-current">$${buy.toLocaleString()}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${sell.toLocaleString()}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${state.cash >= buy ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="2" ${state.cash >= buy * 2 ? "" : "disabled"}>
                  Buy 2
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${g.id}" ${owned >= 1 ? "" : "disabled"}>
                  Sell All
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
              <h2>Level 5, Phase 4 (Phase 24): Complete Multiple Business Targets</h2>
              <p>Quarter ${state.quarter} • Hit all 4 Boardroom KPIs simultaneously: Revenue, Global HQs, Volume, and Cash Reserve!</p>
            </div>
            <button id="btn-next-q" class="btn btn-primary">📊 Next Quarter (Refresh Prices)</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Global Trading Desk</h3>
                <span class="stage-subtitle">HQ Sell Boost: <strong>+${state.openedHqs.size * 15}%</strong></span>
              </div>
              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>🎯 Boardroom KPIs</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>🏢 Global Regional HQs</h3>
                </div>
                <div class="inventory-list">${hqHtml}</div>
              </section>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-hq]").forEach((btn) => {
          btn.addEventListener("click", () => openHq(btn.dataset.hq));
        });

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellAll(btn.dataset.sell));
        });

        api.container.querySelector("#btn-next-q").addEventListener("click", () => {
          state.quarter += 1;
          rollPrices();
          api.showToast(`Quarter ${state.quarter} market prices updated!`, "success");
          render();
        });
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
