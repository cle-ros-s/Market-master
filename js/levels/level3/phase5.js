/**
 * Level 3: Business Expansion — Phase 5 (Phase 15 overall): Reach 15,000 Coins in Profit
 * Level 3 Finale combining high-tier expansion goods, shortage surges, surplus buys,
 * expandable warehouse storage, and Regional Bulk Contracts to hit 15,000 coins in net profit.
 */
(() => {
  const GOODS = [
    { id: "batteries", name: "EV Batteries", emoji: "🔋", base: 240 },
    { id: "solar", name: "Solar Arrays", emoji: "⚡", base: 420 },
    { id: "bots", name: "Industrial Bots", emoji: "🤖", base: 750 },
    { id: "drones", name: "Cargo Drones", emoji: "🚁", base: 1150 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickDifferent(excludeId) {
    const pool = GOODS.filter((g) => g.id !== excludeId);
    return pool[randomInt(0, pool.length - 1)].id;
  }

  function generateContract() {
    const g = GOODS[randomInt(0, GOODS.length - 1)];
    const qty = g.base >= 700 ? randomInt(2, 3) : randomInt(3, 5);
    const bonus = Math.round(g.base * qty * 0.7) + 600;
    return { goodId: g.id, goodName: g.name, emoji: g.emoji, qty, bonus, fulfilled: false };
  }

  GameEngine.registerPhase({
    level: 3,
    levelName: "Business Expansion",
    phase: 5,
    title: "Reach 15,000 Coins in Profit",
    mount(api) {
      const state = {
        cash: 2000,
        day: 1,
        maxCap: 40,
        upgraded: false,
        netProfit: 0,
        contractsDone: 0,
        shortageId: "batteries",
        surplusId: "solar",
        nextShortageId: "bots",
        completed: false,
        contract: generateContract(),
        inventory: {},
        prices: {},
      };

      GOODS.forEach((g) => {
        state.inventory[g.id] = { qty: 0, costBasis: 0 };
      });

      function rollPrices() {
        GOODS.forEach((g) => {
          const isShortage = g.id === state.shortageId;
          const isSurplus = g.id === state.surplusId;
          let buy, sell;
          if (isShortage) {
            buy = Math.round(g.base * 1.25);
            sell = Math.round(g.base * 1.85);
          } else if (isSurplus) {
            buy = Math.round(g.base * 0.62);
            sell = Math.round(g.base * 0.9);
          } else {
            buy = Math.round(g.base * (0.9 + Math.random() * 0.1));
            sell = Math.round(g.base * (1.2 + Math.random() * 0.15));
          }
          state.prices[g.id] = { buy, sell, isShortage, isSurplus };
        });
      }

      function getTotalItems() {
        return GOODS.reduce((s, g) => s + state.inventory[g.id].qty, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Complete at least 1 Regional Bulk Contract",
            progress: `${Math.min(state.contractsDone, 1)} / 1 completed`,
            done: state.contractsDone >= 1,
          },
          {
            text: "Reach 15,000 Coins in Net Profit",
            progress: `$${state.netProfit.toLocaleString()} / $15,000`,
            done: state.netProfit >= 15000,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const free = state.maxCap - getTotalItems();
        if (free < qty) {
          api.showToast(`Warehouse full! Only ${free} slot(s) free.`, "warn");
          return;
        }
        const total = state.prices[id].buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[id].qty += qty;
        state.inventory[id].costBasis += total;
        render();
      }

      function sellAll(id) {
        if (state.completed) return;
        const inv = state.inventory[id];
        if (inv.qty <= 0) return;

        const rev = state.prices[id].sell * inv.qty;
        const profit = rev - inv.costBasis;
        inv.qty = 0;
        inv.costBasis = 0;
        state.cash += rev;
        state.netProfit += profit;

        api.showToast(
          `Sold for $${rev.toLocaleString()} (${profit >= 0 ? "+" : "-"}$${Math.abs(profit).toLocaleString()} profit).`,
          profit >= 0 ? "success" : "error"
        );
        render();
        checkCompletion();
      }

      function fulfillContract() {
        if (state.completed || state.contract.fulfilled) return;
        const c = state.contract;
        const inv = state.inventory[c.goodId];
        if (inv.qty < c.qty) return;

        const costRemoved = Math.round((inv.costBasis / inv.qty) * c.qty);
        const payout = costRemoved + c.bonus;

        inv.qty -= c.qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += payout;
        state.netProfit += c.bonus;
        state.contractsDone += 1;
        c.fulfilled = true;

        api.showToast(`Regional Contract Delivered! +$${c.bonus.toLocaleString()} pure profit!`, "success");
        render();
        checkCompletion();
      }

      function upgradeWarehouse() {
        if (state.upgraded || state.completed || state.cash < 1200) return;
        state.cash -= 1200;
        state.maxCap = 80;
        state.upgraded = true;
        api.showToast("Distribution Hub expanded to 80 units!", "success");
        render();
      }

      function nextDay() {
        if (state.completed) return;
        state.day += 1;
        state.shortageId = state.nextShortageId;
        state.surplusId = pickDifferent(state.shortageId);
        state.nextShortageId = pickDifferent(state.shortageId);
        state.contract = generateContract();
        rollPrices();
        const sGood = GOODS.find((g) => g.id === state.shortageId);
        api.showToast(`Day ${state.day}: ⚠️ ${sGood.name} is in Shortage (+85% sell)!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "Level 3: Business Expansion Conquered! You scaled your enterprise to 15,000+ coins in net profit!",
            [
              { label: "Total Net Profit", value: `$${state.netProfit.toLocaleString()}` },
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Days Taken", value: `Day ${state.day}` },
              { label: "Contracts Done", value: `${state.contractsDone}` },
            ]
          );
        }
      }

      function render() {
        const used = getTotalItems();
        const profitPct = Math.max(0, Math.min(100, Math.round((state.netProfit / 15000) * 100)));
        api.updateHud({ cash: state.cash, inventoryCount: used });
        const objectives = getObjectives();

        const nextShort = GOODS.find((g) => g.id === state.nextShortageId);

        const cardsHtml = GOODS.map((g) => {
          const inv = state.inventory[g.id];
          const p = state.prices[g.id];
          const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;
          const free = state.maxCap - used;

          let badge = `<span class="price-badge badge-fair">Normal</span>`;
          if (p.isShortage) badge = `<span class="price-badge badge-low">⚠️ Shortage +85%</span>`;
          else if (p.isSurplus) badge = `<span class="price-badge badge-high">❄️ Surplus -38%</span>`;

          return `
            <div class="resource-card ${p.isShortage || p.isSurplus ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Owned: ${inv.qty}${inv.qty > 0 ? ` (Avg $${avgCost})` : ""}</div>
                  </div>
                </div>
                ${badge}
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">Buy</span>
                  <div class="price-current">$${p.buy.toLocaleString()}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${p.sell.toLocaleString()}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${free >= 1 && state.cash >= p.buy ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="3" ${free >= 3 && state.cash >= p.buy * 3 ? "" : "disabled"}>
                  Buy 3
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${g.id}" ${inv.qty >= 1 ? "" : "disabled"}>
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

        const c = state.contract;
        const canDeliver = state.inventory[c.goodId].qty >= c.qty;

        api.container.innerHTML = `
          <section class="phase-banner">
            <div>
              <h2>Level 3, Phase 5 (Phase 15): Reach 15,000 Coins in Profit</h2>
              <p>Day ${state.day} • Combine Surplus Buys, Shortage Alerts, and Regional Contracts to hit $15,000 Net Profit!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-upgrade-wh" class="btn btn-secondary" ${state.upgraded || state.cash < 1200 ? "disabled" : ""}>
                ${state.upgraded ? "✓ Hub 80 Cap" : "🏗️ +40 Cap ($1,200)"}
              </button>
              <button id="btn-next-day" class="btn btn-primary">☀️ Next Day</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Profit Goal: $${state.netProfit.toLocaleString()} / $15,000 (${profitPct}%)</h3>
                <span class="stage-subtitle">Storage: <strong>${used} / ${state.maxCap}</strong></span>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill" style="width:${profitPct}%"></div>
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

              <section class="panel">
                <div class="panel-header">
                  <h3>🚚 Regional Bulk Contract</h3>
                </div>
                ${
                  c.fulfilled
                    ? '<p class="empty-note">Contract delivered! Advance to the next day for a new contract.</p>'
                    : `
                    <div class="inventory-list" style="margin-bottom:10px">
                      <div class="inventory-row">
                        <span>Deliver</span>
                        <strong>${c.qty}× ${c.emoji} ${c.goodName}</strong>
                      </div>
                      <div class="inventory-row">
                        <span>Pure Profit Bonus</span>
                        <strong style="color:var(--primary)">+$${c.bonus.toLocaleString()}</strong>
                      </div>
                    </div>
                    <button id="btn-deliver-contract" class="btn btn-primary btn-sm" style="width:100%" ${canDeliver ? "" : "disabled"}>
                      ${canDeliver ? "Deliver Contract" : `Need ${c.qty - state.inventory[c.goodId].qty} more`}
                    </button>`
                }
              </section>

              <div class="tip-box">
                💡 <strong>Tomorrow's Alert:</strong> <strong>${nextShort.emoji} ${nextShort.name}</strong> will hit Shortage (+85% sell) tomorrow! Stock up now!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellAll(btn.dataset.sell));
        });

        api.container.querySelector("#btn-upgrade-wh").addEventListener("click", upgradeWarehouse);
        api.container.querySelector("#btn-next-day").addEventListener("click", nextDay);

        const cBtn = api.container.querySelector("#btn-deliver-contract");
        if (cBtn) cBtn.addEventListener("click", fulfillContract);
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
