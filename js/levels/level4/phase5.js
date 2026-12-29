/**
 * Level 4: Industrial Empire — Phase 5 (Phase 20 overall): Reach 50,000 Coins in Profit
 * Level 4 Finale combining mega-industrial goods, boom/dip cycles, factory automation
 * upgrades, and Mega-Corp Contracts to reach 50,000 coins in net profit.
 */
(() => {
  const GOODS = [
    { id: "chips", name: "Quantum Chips", emoji: "💾", base: 800 },
    { id: "robots", name: "Heavy Robotics", emoji: "🦾", base: 1600 },
    { id: "turbines", name: "Fusion Turbines", emoji: "⚡", base: 3000 },
    { id: "satellites", name: "Orbital Satellites", emoji: "🛰️", base: 5200 },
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
    const qty = g.base >= 3000 ? randomInt(2, 3) : randomInt(3, 4);
    const bonus = Math.round(g.base * qty * 0.72) + 2500;
    return { goodId: g.id, goodName: g.name, emoji: g.emoji, qty, bonus, fulfilled: false };
  }

  GameEngine.registerPhase({
    level: 4,
    levelName: "Industrial Empire",
    phase: 5,
    title: "Reach 50,000 Coins in Profit",
    mount(api) {
      const state = {
        cash: 6000,
        day: 1,
        automated: false,
        netProfit: 0,
        contractsDone: 0,
        boomId: "chips",
        dipId: "robots",
        nextBoomId: "turbines",
        completed: false,
        contract: generateContract(),
        inventory: {},
        prices: {},
      };

      GOODS.forEach((g) => {
        state.inventory[g.id] = { qty: 0, costBasis: 0 };
      });

      function rollPrices() {
        const autoMult = state.automated ? 1.25 : 1;
        GOODS.forEach((g) => {
          const isBoom = g.id === state.boomId;
          const isDip = g.id === state.dipId;
          let buy, sell;
          if (isBoom) {
            buy = Math.round(g.base * 1.2);
            sell = Math.round(g.base * 1.8 * autoMult);
          } else if (isDip) {
            buy = Math.round(g.base * 0.62);
            sell = Math.round(g.base * 0.9 * autoMult);
          } else {
            buy = Math.round(g.base * (0.9 + Math.random() * 0.1));
            sell = Math.round(g.base * (1.22 + Math.random() * 0.15) * autoMult);
          }
          state.prices[g.id] = { buy, sell, isBoom, isDip };
        });
      }

      function getTotalItems() {
        return GOODS.reduce((s, g) => s + state.inventory[g.id].qty, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Complete at least 1 Mega-Corp Contract",
            progress: `${Math.min(state.contractsDone, 1)} / 1 completed`,
            done: state.contractsDone >= 1,
          },
          {
            text: "Reach 50,000 Coins in Net Profit",
            progress: `$${state.netProfit.toLocaleString()} / $50,000`,
            done: state.netProfit >= 50000,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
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

        api.showToast(`Mega-Corp Contract Delivered! +$${c.bonus.toLocaleString()} pure profit!`, "success");
        render();
        checkCompletion();
      }

      function buyAutomation() {
        if (state.automated || state.completed || state.cash < 4500) return;
        state.cash -= 4500;
        state.automated = true;
        rollPrices();
        api.showToast("⚙️ Mega-Factory Automation online! +25% Sell Prices permanently!", "success");
        render();
      }

      function nextDay() {
        if (state.completed) return;
        state.day += 1;
        state.boomId = state.nextBoomId;
        state.dipId = pickDifferent(state.boomId);
        state.nextBoomId = pickDifferent(state.boomId);
        state.contract = generateContract();
        rollPrices();
        const bGood = GOODS.find((g) => g.id === state.boomId);
        api.showToast(`Day ${state.day}: 🔥 ${bGood.name} is booming (+80% sell)!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "Level 4: Industrial Empire Conquered! You crossed 50,000+ coins in net profit!",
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
        const profitPct = Math.max(0, Math.min(100, Math.round((state.netProfit / 50000) * 100)));
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const nextBoom = GOODS.find((g) => g.id === state.nextBoomId);

        const cardsHtml = GOODS.map((g) => {
          const inv = state.inventory[g.id];
          const p = state.prices[g.id];
          const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;

          let badge = `<span class="price-badge badge-fair">Steady</span>`;
          if (p.isBoom) badge = `<span class="price-badge badge-low">🔥 Boom +80%</span>`;
          else if (p.isDip) badge = `<span class="price-badge badge-high">❄️ Dip -38%</span>`;

          return `
            <div class="resource-card ${p.isBoom || p.isDip ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Owned: ${inv.qty}${inv.qty > 0 ? ` (Avg $${avgCost.toLocaleString()})` : ""}</div>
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
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${state.cash >= p.buy ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="3" ${state.cash >= p.buy * 3 ? "" : "disabled"}>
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
              <h2>Level 4, Phase 5 (Phase 20): Reach 50,000 Coins in Profit</h2>
              <p>Day ${state.day} • Scale your Industrial Empire with Dip Buys, Automation (+25% sell), and Mega-Corp Contracts!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-auto" class="btn btn-secondary" ${state.automated || state.cash < 4500 ? "disabled" : ""}>
                ${state.automated ? "✓ Automation (+25% Sell)" : "⚙️ Automation ($4,500)"}
              </button>
              <button id="btn-next-day" class="btn btn-primary">☀️ Next Day</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Profit Goal: $${state.netProfit.toLocaleString()} / $50,000 (${profitPct}%)</h3>
                <span class="stage-subtitle">${state.automated ? "✨ +25% Sell Active" : ""}</span>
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
                  <h3>🏭 Mega-Corp Contract</h3>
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
                💡 <strong>Tomorrow's Intel:</strong> <strong>${nextBoom.emoji} ${nextBoom.name}</strong> will boom (+80% sell) tomorrow!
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

        api.container.querySelector("#btn-auto").addEventListener("click", buyAutomation);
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
