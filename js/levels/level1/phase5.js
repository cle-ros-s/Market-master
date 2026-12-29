/**
 * Level 1: Local Market — Phase 5: Reach 1,000 Coins in Profit
 * Level 1 Finale combining purchasing, selling, inventory capacity,
 * demand events, and VIP bulk orders to hit 1,000 coins in net profit.
 */
(() => {
  const GOODS = [
    { id: "apples", name: "Fresh Apples", emoji: "🍎", base: 12 },
    { id: "wheat", name: "Golden Wheat", emoji: "🌾", base: 20 },
    { id: "cotton", name: "Raw Cotton", emoji: "🧶", base: 34 },
    { id: "pots", name: "Clay Pots", emoji: "🏺", base: 55 },
  ];

  const EVENTS = [
    { title: "Grand Bazaar Day", surge: ["pots", "cotton"], low: ["apples"] },
    { title: "Harvest Festival", surge: ["apples", "wheat"], low: ["pots"] },
    { title: "Merchant Caravan", surge: ["cotton", "apples"], low: ["wheat"] },
    { title: "Town Feast", surge: ["wheat", "pots"], low: ["cotton"] },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickEvent(excludeTitle) {
    const pool = EVENTS.filter((e) => e.title !== excludeTitle);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function generateVipOrder() {
    const good = GOODS[randomInt(0, GOODS.length - 1)];
    const qty = randomInt(3, 5);
    const bonus = Math.round(good.base * qty * 0.75) + 40;
    return { goodId: good.id, goodName: good.name, emoji: good.emoji, qty, bonus, fulfilled: false };
  }

  GameEngine.registerPhase({
    level: 1,
    levelName: "Local Market",
    phase: 5,
    title: "Reach 1,000 Coins in Profit",
    mount(api) {
      const firstEvent = EVENTS[0];
      const state = {
        cash: 250,
        day: 1,
        maxSlots: 16,
        upgraded: false,
        netProfit: 0,
        vipCompleted: 0,
        totalTrades: 0,
        completed: false,
        currentEvent: firstEvent,
        nextEvent: pickEvent(firstEvent.title),
        vipOrder: generateVipOrder(),
        // Track qty and totalCostBasis for accurate average-cost net profit
        inventory: {
          apples: { qty: 0, costBasis: 0 },
          wheat: { qty: 0, costBasis: 0 },
          cotton: { qty: 0, costBasis: 0 },
          pots: { qty: 0, costBasis: 0 },
        },
        prices: {},
      };

      function rollPrices() {
        GOODS.forEach((g) => {
          const isSurge = state.currentEvent.surge.includes(g.id);
          const isLow = state.currentEvent.low.includes(g.id);
          let buy, sell;
          if (isSurge) {
            buy = Math.round(g.base * (1.15 + Math.random() * 0.15));
            sell = Math.round(g.base * (1.65 + Math.random() * 0.25));
          } else if (isLow) {
            buy = Math.round(g.base * (0.62 + Math.random() * 0.12));
            sell = Math.round(g.base * (0.85 + Math.random() * 0.12));
          } else {
            buy = Math.round(g.base * (0.9 + Math.random() * 0.15));
            sell = Math.round(g.base * (1.15 + Math.random() * 0.2));
          }
          state.prices[g.id] = { buy, sell, isSurge, isLow };
        });
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, item) => s + item.qty, 0);
      }

      function getAvgCost(id) {
        const inv = state.inventory[id];
        return inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;
      }

      function getObjectives() {
        return [
          {
            text: "Fulfill at least 1 VIP Market Order",
            progress: `${Math.min(state.vipCompleted, 1)} / 1 completed`,
            done: state.vipCompleted >= 1,
          },
          {
            text: "Reach 1,000 Coins in Net Profit",
            progress: `$${state.netProfit.toLocaleString()} / $1,000`,
            done: state.netProfit >= 1000,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        if (!good) return;

        const freeSlots = state.maxSlots - getTotalItems();
        if (freeSlots < qty) {
          api.showToast(`Storage full! Only ${freeSlots} slot(s) free.`, "warn");
          return;
        }

        const price = state.prices[id].buy;
        const total = price * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }

        state.cash -= total;
        state.inventory[id].qty += qty;
        state.inventory[id].costBasis += total;
        state.totalTrades += 1;

        api.showToast(`Bought ${qty}× ${good.name} for $${total}.`, "success");
        render();
      }

      function sellGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        const inv = state.inventory[id];
        if (!good || inv.qty < qty || qty <= 0) return;

        const sellPrice = state.prices[id].sell;
        const revenue = sellPrice * qty;
        const costRemoved = Math.round((inv.costBasis / inv.qty) * qty);
        const profitDelta = revenue - costRemoved;

        inv.qty -= qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += revenue;
        state.netProfit += profitDelta;
        state.totalTrades += 1;

        api.showToast(
          `Sold ${qty}× ${good.name} for $${revenue} (${profitDelta >= 0 ? "+" : "-"}$${Math.abs(profitDelta)} profit).`,
          profitDelta >= 0 ? "success" : "error"
        );
        render();
        checkCompletion();
      }

      function fulfillVipOrder() {
        if (state.completed || state.vipOrder.fulfilled) return;
        const order = state.vipOrder;
        const inv = state.inventory[order.goodId];
        if (inv.qty < order.qty) {
          api.showToast(`Need ${order.qty}× ${order.goodName} to fulfill this VIP order.`, "warn");
          return;
        }

        const costRemoved = Math.round((inv.costBasis / inv.qty) * order.qty);
        const payout = costRemoved + order.bonus;

        inv.qty -= order.qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += payout;
        state.netProfit += order.bonus;
        state.vipCompleted += 1;
        order.fulfilled = true;

        api.showToast(`VIP Order Delivered! Earned +$${order.bonus} pure profit!`, "success");
        render();
        checkCompletion();
      }

      function upgradeStorage() {
        if (state.upgraded || state.completed) return;
        if (state.cash < 80) {
          api.showToast("Need $80 to expand your market stall.", "error");
          return;
        }
        state.cash -= 80;
        state.maxSlots += 8;
        state.upgraded = true;
        api.showToast("Stall expanded to 24 slots!", "success");
        render();
      }

      function nextDay() {
        if (state.completed) return;
        state.day += 1;
        state.currentEvent = state.nextEvent;
        state.nextEvent = pickEvent(state.currentEvent.title);
        state.vipOrder = generateVipOrder();
        rollPrices();
        api.showToast(`Day ${state.day}: ${state.currentEvent.title} begins!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "Congratulations! You conquered Level 1: Local Market by reaching 1,000+ coins in net profit!",
            [
              { label: "Total Net Profit", value: `$${state.netProfit.toLocaleString()}` },
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Days Taken", value: `Day ${state.day}` },
              { label: "VIP Orders Done", value: `${state.vipCompleted}` },
            ]
          );
        }
      }

      function render() {
        const usedSlots = getTotalItems();
        const profitPct = Math.max(0, Math.min(100, Math.round((state.netProfit / 1000) * 100)));
        api.updateHud({ cash: state.cash, inventoryCount: usedSlots });
        const objectives = getObjectives();

        const forecastNames = state.nextEvent.surge
          .map((id) => {
            const g = GOODS.find((x) => x.id === id);
            return `${g.emoji} ${g.name}`;
          })
          .join(" & ");

        const cardsHtml = GOODS.map((good) => {
          const inv = state.inventory[good.id];
          const p = state.prices[good.id];
          const avgCost = getAvgCost(good.id);
          const freeSlots = state.maxSlots - usedSlots;

          let badge = `<span class="price-badge badge-fair">Normal</span>`;
          if (p.isSurge) badge = `<span class="price-badge badge-low">🔥 Surging</span>`;
          else if (p.isLow) badge = `<span class="price-badge badge-high">❄️ Low Price</span>`;

          const canBuy1 = freeSlots >= 1 && state.cash >= p.buy;
          const canBuy3 = freeSlots >= 3 && state.cash >= p.buy * 3;

          return `
            <div class="resource-card ${p.isSurge ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${good.emoji}</span>
                  <div>
                    <div class="resource-name">${good.name}</div>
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
                <button class="btn btn-secondary btn-sm" data-buy="${good.id}" data-qty="1" ${canBuy1 ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${good.id}" data-qty="3" ${canBuy3 ? "" : "disabled"}>
                  Buy 3
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${good.id}" data-qty="${inv.qty}" ${inv.qty >= 1 ? "" : "disabled"}>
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

        const order = state.vipOrder;
        const hasEnoughForVip = state.inventory[order.goodId].qty >= order.qty;

        api.container.innerHTML = `
          <section class="phase-banner">
            <div>
              <h2>Phase 5: Reach 1,000 Coins in Profit</h2>
              <p>Day ${state.day} • <strong>${state.currentEvent.title}</strong> • Combine smart buying, surges, and VIP orders to master the Local Market!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-upgrade-stall" class="btn btn-secondary" ${state.upgraded || state.cash < 80 ? "disabled" : ""}>
                ${state.upgraded ? "✓ Stall Expanded (24)" : "📦 +8 Slots ($80)"}
              </button>
              <button id="btn-next-day" class="btn btn-primary">☀️ Next Day</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Profit Goal: $${state.netProfit.toLocaleString()} / $1,000 (${profitPct}%)</h3>
                <span class="stage-subtitle">Storage: <strong>${usedSlots} / ${state.maxSlots}</strong></span>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill" style="width:${profitPct}%"></div>
              </div>

              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase 5 Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>⭐ Today's VIP Order</h3>
                </div>
                ${
                  order.fulfilled
                    ? '<p class="empty-note">VIP order delivered! Advance to the next day for a new contract.</p>'
                    : `
                    <div class="inventory-list" style="margin-bottom:10px">
                      <div class="inventory-row">
                        <span>Deliver</span>
                        <strong>${order.qty}× ${order.emoji} ${order.goodName}</strong>
                      </div>
                      <div class="inventory-row">
                        <span>Pure Profit Bonus</span>
                        <strong style="color:var(--primary)">+$${order.bonus}</strong>
                      </div>
                    </div>
                    <button id="btn-deliver-vip" class="btn btn-primary btn-sm" style="width:100%" ${hasEnoughForVip ? "" : "disabled"}>
                      ${hasEnoughForVip ? "Deliver VIP Order" : `Need ${order.qty - state.inventory[order.goodId].qty} more`}
                    </button>`
                }
              </section>

              <div class="tip-box">
                💡 <strong>Tomorrow's Forecast:</strong> <strong>${state.nextEvent.title}</strong> will surge ${forecastNames}. Stock up now!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellGood(btn.dataset.sell, Number(btn.dataset.qty)));
        });

        api.container.querySelector("#btn-upgrade-stall").addEventListener("click", upgradeStorage);
        api.container.querySelector("#btn-next-day").addEventListener("click", nextDay);

        const vipBtn = api.container.querySelector("#btn-deliver-vip");
        if (vipBtn) vipBtn.addEventListener("click", fulfillVipOrder);
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
