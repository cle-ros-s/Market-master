/**
 * Level 5: Global Market — Phase 5 (Phase 25 overall — GRAND FINALE):
 * Reach 100,000 Coins in Profit and Become the Ultimate Market Master!
 */
(() => {
  const GOODS = [
    { id: "qchips", name: "Quantum Superchips", emoji: "💾", base: 2500 },
    { id: "biotech", name: "Synthetic Biotech", emoji: "🧬", base: 4800 },
    { id: "orbital", name: "Orbital Networks", emoji: "🛰️", base: 8500 },
    { id: "starcores", name: "Fusion Starcores", emoji: "🚀", base: 15000 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickDifferent(excludeId) {
    const pool = GOODS.filter((g) => g.id !== excludeId);
    return pool[randomInt(0, pool.length - 1)].id;
  }

  function generateSummitContract() {
    const g = GOODS[randomInt(0, GOODS.length - 1)];
    const qty = g.base >= 8000 ? randomInt(1, 2) : randomInt(2, 3);
    const bonus = Math.round(g.base * qty * 0.78) + 6000;
    return { goodId: g.id, goodName: g.name, emoji: g.emoji, qty, bonus, fulfilled: false };
  }

  GameEngine.registerPhase({
    level: 5,
    levelName: "Global Market",
    phase: 5,
    title: "Reach 100,000 Coins — Ultimate Market Master",
    mount(api) {
      const state = {
        cash: 15000,
        day: 1,
        monopoly: false,
        netProfit: 0,
        contractsDone: 0,
        boomId: "qchips",
        crashId: "biotech",
        nextBoomId: "orbital",
        completed: false,
        contract: generateSummitContract(),
        inventory: {},
        prices: {},
      };

      GOODS.forEach((g) => {
        state.inventory[g.id] = { qty: 0, costBasis: 0 };
      });

      function rollPrices() {
        const monoMult = state.monopoly ? 1.35 : 1;
        GOODS.forEach((g) => {
          const isBoom = g.id === state.boomId;
          const isCrash = g.id === state.crashId;
          let buy, sell;
          if (isBoom) {
            buy = Math.round(g.base * 1.18);
            sell = Math.round(g.base * 1.85 * monoMult);
          } else if (isCrash) {
            buy = Math.round(g.base * 0.6);
            sell = Math.round(g.base * 0.9 * monoMult);
          } else {
            buy = Math.round(g.base * (0.9 + Math.random() * 0.1));
            sell = Math.round(g.base * (1.24 + Math.random() * 0.16) * monoMult);
          }
          state.prices[g.id] = { buy, sell, isBoom, isCrash };
        });
      }

      function getTotalItems() {
        return GOODS.reduce((s, g) => s + state.inventory[g.id].qty, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Acquire the Global Monopoly Charter ($12,000)",
            progress: state.monopoly ? "Acquired (+35% Sell)" : "Not acquired",
            done: state.monopoly,
          },
          {
            text: "Fulfill at least 1 World Summit Mega-Contract",
            progress: `${Math.min(state.contractsDone, 1)} / 1 completed`,
            done: state.contractsDone >= 1,
          },
          {
            text: "Reach 100,000 Coins in Net Profit",
            progress: `$${state.netProfit.toLocaleString()} / $100,000`,
            done: state.netProfit >= 100000,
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

        api.showToast(`🌍 World Summit Contract Delivered! +$${c.bonus.toLocaleString()} pure profit!`, "success");
        render();
        checkCompletion();
      }

      function buyMonopoly() {
        if (state.monopoly || state.completed || state.cash < 12000) return;
        state.cash -= 12000;
        state.monopoly = true;
        rollPrices();
        api.showToast("👑 Global Monopoly Charter acquired! +35% Sell Prices permanently!", "success");
        render();
        checkCompletion();
      }

      function nextDay() {
        if (state.completed) return;
        state.day += 1;
        state.boomId = state.nextBoomId;
        state.crashId = pickDifferent(state.boomId);
        state.nextBoomId = pickDifferent(state.boomId);
        state.contract = generateSummitContract();
        rollPrices();
        const bGood = GOODS.find((g) => g.id === state.boomId);
        api.showToast(`Day ${state.day}: 🔥 ${bGood.name} is surging (+85% sell)!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "👑 YOU ARE THE ULTIMATE MARKET MASTER! You conquered all 5 Levels and all 25 Phases, crossing 100,000+ coins in global profit!",
            [
              { label: "Total Net Profit", value: `$${state.netProfit.toLocaleString()}` },
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Days Taken", value: `Day ${state.day}` },
              { label: "Title Earned", value: "👑 Ultimate Market Master" },
            ]
          );
        }
      }

      function render() {
        const profitPct = Math.max(0, Math.min(100, Math.round((state.netProfit / 100000) * 100)));
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const nextBoom = GOODS.find((g) => g.id === state.nextBoomId);

        const cardsHtml = GOODS.map((g) => {
          const inv = state.inventory[g.id];
          const p = state.prices[g.id];
          const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;

          let badge = `<span class="price-badge badge-fair">Steady</span>`;
          if (p.isBoom) badge = `<span class="price-badge badge-low">🔥 Boom +85%</span>`;
          else if (p.isCrash) badge = `<span class="price-badge badge-high">❄️ Crash -40%</span>`;

          return `
            <div class="resource-card ${p.isBoom || p.isCrash ? "deal-low" : ""}">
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
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="2" ${state.cash >= p.buy * 2 ? "" : "disabled"}>
                  Buy 2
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
              <h2>👑 Phase 25 (GRAND FINALE): Ultimate Market Master</h2>
              <p>Day ${state.day} • Reach <strong>$100,000 Net Profit</strong> across the Global Market to claim the ultimate crown!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-monopoly" class="btn btn-secondary" ${state.monopoly || state.cash < 12000 ? "disabled" : ""}>
                ${state.monopoly ? "👑 Monopoly (+35% Sell)" : "👑 Monopoly Charter ($12,000)"}
              </button>
              <button id="btn-next-day" class="btn btn-primary">☀️ Next Day</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Grand Finale Goal: $${state.netProfit.toLocaleString()} / $100,000 (${profitPct}%)</h3>
                <span class="stage-subtitle">${state.monopoly ? "👑 +35% Monopoly Active" : ""}</span>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill" style="width:${profitPct}%"></div>
              </div>

              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>👑 Grand Finale Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>🌍 World Summit Contract</h3>
                </div>
                ${
                  c.fulfilled
                    ? '<p class="empty-note">Contract delivered! Advance to the next day for a new summit contract.</p>'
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
                      ${canDeliver ? "Deliver Summit Contract" : `Need ${c.qty - state.inventory[c.goodId].qty} more`}
                    </button>`
                }
              </section>

              <div class="tip-box">
                💡 <strong>Tomorrow's Global Intel:</strong> <strong>${nextBoom.emoji} ${nextBoom.name}</strong> will boom (+85% sell) tomorrow!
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

        api.container.querySelector("#btn-monopoly").addEventListener("click", buyMonopoly);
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
