/**
 * Level 2: City Market — Phase 5 (Phase 10 overall): Reach 5,000 Coins in Profit
 * Level 2 Finale combining high-value City Goods, wholesale crashes, demand surges,
 * warehouse capacity, and City Corporate Contracts to hit 5,000 coins in net profit.
 */
(() => {
  const GOODS = [
    { id: "beans", name: "Espresso Beans", emoji: "☕", volume: 1, base: 55 },
    { id: "silk", name: "Designer Silk", emoji: "🧣", volume: 2, base: 110 },
    { id: "watches", name: "Luxury Watches", emoji: "⌚", volume: 1, base: 220 },
    { id: "diamonds", name: "Diamond Sets", emoji: "💎", volume: 1, base: 420 },
  ];

  const EVENTS = [
    { title: "Metropolis Gala", surge: ["diamonds", "silk"], crash: ["beans"] },
    { title: "Executive Summit", surge: ["watches", "beans"], crash: ["diamonds"] },
    { title: "Fashion Week", surge: ["silk", "watches"], crash: ["beans"] },
    { title: "Coffee & Luxury Expo", surge: ["beans", "diamonds"], crash: ["silk"] },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickEvent(excludeTitle) {
    const pool = EVENTS.filter((e) => e.title !== excludeTitle);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function generateContract() {
    const g = GOODS[randomInt(0, GOODS.length - 1)];
    const qty = g.base >= 200 ? randomInt(2, 3) : randomInt(3, 5);
    const bonus = Math.round(g.base * qty * 0.65) + 180;
    return { goodId: g.id, goodName: g.name, emoji: g.emoji, qty, bonus, fulfilled: false };
  }

  GameEngine.registerPhase({
    level: 2,
    levelName: "City Market",
    phase: 5,
    title: "Reach 5,000 Coins in Profit",
    mount(api) {
      const firstEvent = EVENTS[0];
      const state = {
        cash: 800,
        day: 1,
        maxVolume: 30,
        upgraded: false,
        netProfit: 0,
        contractsDone: 0,
        completed: false,
        currentEvent: firstEvent,
        nextEvent: pickEvent(firstEvent.title),
        contract: generateContract(),
        inventory: {},
        prices: {},
      };

      GOODS.forEach((g) => {
        state.inventory[g.id] = { qty: 0, costBasis: 0 };
      });

      function rollPrices() {
        GOODS.forEach((g) => {
          const isSurge = state.currentEvent.surge.includes(g.id);
          const isCrash = state.currentEvent.crash.includes(g.id);
          let buy, sell;
          if (isSurge) {
            buy = Math.round(g.base * 1.15);
            sell = Math.round(g.base * (1.7 + Math.random() * 0.2));
          } else if (isCrash) {
            buy = Math.round(g.base * (0.58 + Math.random() * 0.1));
            sell = Math.round(g.base * 0.85);
          } else {
            buy = Math.round(g.base * (0.9 + Math.random() * 0.12));
            sell = Math.round(g.base * (1.18 + Math.random() * 0.18));
          }
          state.prices[g.id] = { buy, sell, isSurge, isCrash };
        });
      }

      function getUsedVolume() {
        return GOODS.reduce((s, g) => s + state.inventory[g.id].qty * g.volume, 0);
      }

      function getTotalItems() {
        return GOODS.reduce((s, g) => s + state.inventory[g.id].qty, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Complete at least 1 City Corporate Contract",
            progress: `${Math.min(state.contractsDone, 1)} / 1 completed`,
            done: state.contractsDone >= 1,
          },
          {
            text: "Reach 5,000 Coins in Net Profit",
            progress: `$${state.netProfit.toLocaleString()} / $5,000`,
            done: state.netProfit >= 5000,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        if (!g) return;

        const neededVol = g.volume * qty;
        const freeVol = state.maxVolume - getUsedVolume();
        if (freeVol < neededVol) {
          api.showToast(`Warehouse full! Need ${neededVol} m³ (${freeVol} m³ free).`, "warn");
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
        api.showToast(`Bought ${qty}× ${g.name} for $${total.toLocaleString()}.`, "success");
        render();
      }

      function sellGood(id, qty) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        const inv = state.inventory[id];
        if (!g || inv.qty < qty || qty <= 0) return;

        const revenue = state.prices[id].sell * qty;
        const costRemoved = Math.round((inv.costBasis / inv.qty) * qty);
        const profit = revenue - costRemoved;

        inv.qty -= qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += revenue;
        state.netProfit += profit;

        api.showToast(
          `Sold ${qty}× ${g.name} for $${revenue.toLocaleString()} (${profit >= 0 ? "+" : "-"}$${Math.abs(profit).toLocaleString()} profit).`,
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

        api.showToast(`Corporate Contract Delivered! +$${c.bonus.toLocaleString()} pure profit!`, "success");
        render();
        checkCompletion();
      }

      function upgradeWarehouse() {
        if (state.upgraded || state.completed || state.cash < 300) return;
        state.cash -= 300;
        state.maxVolume += 20;
        state.upgraded = true;
        api.showToast("City Warehouse expanded to 50 m³!", "success");
        render();
      }

      function nextDay() {
        if (state.completed) return;
        state.day += 1;
        state.currentEvent = state.nextEvent;
        state.nextEvent = pickEvent(state.currentEvent.title);
        state.contract = generateContract();
        rollPrices();
        api.showToast(`Day ${state.day}: ${state.currentEvent.title} has started!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "Level 2: City Market Conquered! You reached 5,000+ coins in net profit!",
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
        const usedVol = getUsedVolume();
        const profitPct = Math.max(0, Math.min(100, Math.round((state.netProfit / 5000) * 100)));
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const forecastNames = state.nextEvent.surge
          .map((id) => {
            const g = GOODS.find((x) => x.id === id);
            return `${g.emoji} ${g.name}`;
          })
          .join(" & ");

        const cardsHtml = GOODS.map((g) => {
          const inv = state.inventory[g.id];
          const p = state.prices[g.id];
          const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;
          const freeVol = state.maxVolume - usedVol;

          let badge = `<span class="price-badge badge-fair">${g.volume} m³</span>`;
          if (p.isSurge) badge = `<span class="price-badge badge-low">🔥 Surging</span>`;
          else if (p.isCrash) badge = `<span class="price-badge badge-high">❄️ Crash Buy!</span>`;

          const canBuy1 = freeVol >= g.volume && state.cash >= p.buy;
          const canBuy3 = freeVol >= g.volume * 3 && state.cash >= p.buy * 3;

          return `
            <div class="resource-card ${p.isSurge || p.isCrash ? "deal-low" : ""}">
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
                  <div class="price-current">$${p.buy}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${p.sell}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${canBuy1 ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="3" ${canBuy3 ? "" : "disabled"}>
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
              <h2>Level 2, Phase 5 (Phase 10): Reach 5,000 Coins in Profit</h2>
              <p>Day ${state.day} • <strong>${state.currentEvent.title}</strong> • Scale up with Luxury Goods, Crash Buys, and Corporate Contracts!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-upgrade-wh" class="btn btn-secondary" ${state.upgraded || state.cash < 300 ? "disabled" : ""}>
                ${state.upgraded ? "✓ Warehouse 50 m³" : "🏗️ +20 m³ ($300)"}
              </button>
              <button id="btn-next-day" class="btn btn-primary">☀️ Next Day</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Profit Goal: $${state.netProfit.toLocaleString()} / $5,000 (${profitPct}%)</h3>
                <span class="stage-subtitle">Warehouse: <strong>${usedVol} / ${state.maxVolume} m³</strong></span>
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
                  <h3>🏢 Corporate Contract</h3>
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
                💡 <strong>Tomorrow's Forecast:</strong> <strong>${state.nextEvent.title}</strong> will surge ${forecastNames}. Buy them before advancing!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.sell;
            sellGood(id, state.inventory[id].qty);
          });
        });

        api.container.querySelector("#btn-upgrade-wh").addEventListener("click", upgradeWarehouse);
        api.container.querySelector("#btn-next-day").addEventListener("click", nextDay);

        const contractBtn = api.container.querySelector("#btn-deliver-contract");
        if (contractBtn) contractBtn.addEventListener("click", fulfillContract);
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
