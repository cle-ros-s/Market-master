/**
 * Level 2: City Market — Phase 4 (Phase 9 overall): Manage Limited Warehouse Capacity
 * Teaches optimizing profit-per-cubic-meter (m³), managing daily warehouse rent,
 * and deciding when to invest in warehouse capacity upgrades.
 */
(() => {
  const GOODS = [
    { id: "flour", name: "Bulk Flour", emoji: "📦", volume: 4, buyMin: 16, buyMax: 22, sellMin: 22, sellMax: 32 },
    { id: "timber", name: "Timber Crates", emoji: "🪵", volume: 5, buyMin: 28, buyMax: 38, sellMin: 40, sellMax: 58 },
    { id: "perfume", name: "Perfume Cases", emoji: "🧴", volume: 2, buyMin: 45, buyMax: 58, sellMin: 68, sellMax: 94 },
    { id: "jewels", name: "Jewel Boxes", emoji: "💎", volume: 1, buyMin: 75, buyMax: 95, sellMin: 112, sellMax: 150 },
  ];

  const DAILY_RENT = 25;

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 2,
    levelName: "City Market",
    phase: 4,
    title: "Manage Limited Warehouse Capacity",
    mount(api) {
      const state = {
        cash: 360,
        day: 1,
        maxVolume: 20,
        upgradeLevel: 0, // 0 -> 20m³, 1 -> 30m³ ($120), 2 -> 40m³ ($200)
        netProfit: 0,
        rentPaid: 0,
        peakInventoryValue: 0,
        completed: false,
        inventory: {},
        prices: {},
      };

      GOODS.forEach((g) => {
        state.inventory[g.id] = { qty: 0, costBasis: 0 };
      });

      function rollPrices() {
        GOODS.forEach((g) => {
          const buy = randomInt(g.buyMin, g.buyMax);
          const sell = Math.max(buy + 6, randomInt(g.sellMin, g.sellMax));
          state.prices[g.id] = { buy, sell };
        });
      }

      function getUsedVolume() {
        return GOODS.reduce((sum, g) => sum + state.inventory[g.id].qty * g.volume, 0);
      }

      function getTotalItems() {
        return GOODS.reduce((sum, g) => sum + state.inventory[g.id].qty, 0);
      }

      function getInventoryMarketValue() {
        return GOODS.reduce((sum, g) => sum + state.inventory[g.id].qty * state.prices[g.id].sell, 0);
      }

      function getObjectives() {
        const invVal = getInventoryMarketValue();
        state.peakInventoryValue = Math.max(state.peakInventoryValue, invVal);
        return [
          {
            text: "Upgrade warehouse capacity at least once (+10 m³)",
            progress: state.upgradeLevel >= 1 ? `Upgraded (${state.maxVolume} m³)` : "20 m³ (Base)",
            done: state.upgradeLevel >= 1,
          },
          {
            text: "Pack $400+ of goods inside your warehouse at once",
            progress: `Peak: $${Math.min(state.peakInventoryValue, 400)} / $400`,
            done: state.peakInventoryValue >= 400,
          },
          {
            text: "Earn $350+ Net Profit (after warehouse rent)",
            progress: `$${state.netProfit} / $350`,
            done: state.netProfit >= 350,
          },
          {
            text: "Reach $780+ Cash",
            progress: `$${state.cash} / $780`,
            done: state.cash >= 780,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        if (!good) return;

        const neededVol = good.volume * qty;
        const freeVol = state.maxVolume - getUsedVolume();
        if (freeVol < neededVol) {
          api.showToast(`Warehouse full! Need ${neededVol} m³ (${freeVol} m³ free).`, "warn");
          return;
        }

        const total = state.prices[id].buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }

        state.cash -= total;
        state.inventory[id].qty += qty;
        state.inventory[id].costBasis += total;
        api.showToast(`Stored ${qty}× ${good.name} (${neededVol} m³) for $${total}.`, "success");
        render();
        checkCompletion();
      }

      function sellGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        const inv = state.inventory[id];
        if (!good || inv.qty < qty || qty <= 0) return;

        const revenue = state.prices[id].sell * qty;
        const costRemoved = Math.round((inv.costBasis / inv.qty) * qty);
        const profit = revenue - costRemoved;

        inv.qty -= qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += revenue;
        state.netProfit += profit;

        api.showToast(`Sold ${qty}× ${good.name} for $${revenue} (${profit >= 0 ? "+" : "-"}$${Math.abs(profit)} profit).`, profit >= 0 ? "success" : "error");
        render();
        checkCompletion();
      }

      function upgradeWarehouse() {
        if (state.completed || state.upgradeLevel >= 2) return;
        const cost = state.upgradeLevel === 0 ? 120 : 200;
        if (state.cash < cost) {
          api.showToast(`Need $${cost} for the next warehouse expansion.`, "error");
          return;
        }
        state.cash -= cost;
        state.maxVolume += 10;
        state.upgradeLevel += 1;
        api.showToast(`Warehouse expanded to ${state.maxVolume} m³!`, "success");
        render();
        checkCompletion();
      }

      function nextDay() {
        if (state.completed) return;
        state.day += 1;
        const rent = Math.min(state.cash, DAILY_RENT);
        state.cash -= rent;
        state.rentPaid += rent;
        state.netProfit -= rent;
        rollPrices();
        api.showToast(`Day ${state.day}: Paid $${rent} warehouse rent. New prices posted!`, "warn");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered City Warehouse capacity — prioritizing high profit-per-m³ goods and smart expansions!",
            [
              { label: "Final Cash", value: `$${state.cash}` },
              { label: "Net Profit", value: `+$${state.netProfit}` },
              { label: "Warehouse Size", value: `${state.maxVolume} m³` },
              { label: "Rent Paid", value: `$${state.rentPaid}` },
            ]
          );
        }
      }

      function render() {
        const usedVol = getUsedVolume();
        const fillPct = Math.min(100, Math.round((usedVol / state.maxVolume) * 100));
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const nextUpgradeCost = state.upgradeLevel === 0 ? 120 : state.upgradeLevel === 1 ? 200 : null;
        const nextUpgradeLabel =
          state.upgradeLevel === 0
            ? "🏗️ Vertical Racking +10 m³ ($120)"
            : state.upgradeLevel === 1
            ? "🏗️ Mezzanine Floor +10 m³ ($200)"
            : "✓ Max Warehouse (40 m³)";

        const cardsHtml = GOODS.map((g) => {
          const inv = state.inventory[g.id];
          const { buy, sell } = state.prices[g.id];
          const freeVol = state.maxVolume - usedVol;
          const profitPerM3 = Math.round((sell - buy) / g.volume);

          return `
            <div class="resource-card ${profitPerM3 >= 18 ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Owned: ${inv.qty} (${inv.qty * g.volume} m³)</div>
                  </div>
                </div>
                <span class="price-badge ${g.volume <= 2 ? "badge-low" : "badge-fair"}">${g.volume} m³ • +$${profitPerM3}/m³</span>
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
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" ${freeVol >= g.volume && state.cash >= buy ? "" : "disabled"}>
                  Buy 1 (${g.volume} m³)
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${g.id}" ${inv.qty >= 1 ? "" : "disabled"}>
                  Sell All (${inv.qty})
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
              <h2>Level 2, Phase 4 (Phase 9): Manage Limited Warehouse Capacity</h2>
              <p>Day ${state.day} • Daily Rent: <strong>$${DAILY_RENT}</strong> • Maximize profit per cubic meter (m³) inside your warehouse!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-upgrade-wh" class="btn btn-secondary" ${!nextUpgradeCost || state.cash < nextUpgradeCost ? "disabled" : ""}>
                ${nextUpgradeLabel}
              </button>
              <button id="btn-next-day" class="btn btn-primary">☀️ Next Day (-$${DAILY_RENT} Rent)</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Warehouse Floor: ${usedVol} / ${state.maxVolume} m³</h3>
                <span class="stage-subtitle">Stored Value: <strong>$${getInventoryMarketValue()}</strong></span>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill ${fillPct >= 90 ? "full" : fillPct >= 70 ? "warn" : ""}" style="width:${fillPct}%"></div>
              </div>

              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <div class="tip-box">
                💡 <strong>Warehouse Tip:</strong> Compare the <strong>+$ / m³</strong> badge on each item! Compact high-value goods like <em>Jewel Boxes (1 m³)</em> earn far more per cubic meter than bulky crates.
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, 1));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.sell;
            sellGood(id, state.inventory[id].qty);
          });
        });

        api.container.querySelector("#btn-upgrade-wh").addEventListener("click", upgradeWarehouse);
        api.container.querySelector("#btn-next-day").addEventListener("click", nextDay);
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
