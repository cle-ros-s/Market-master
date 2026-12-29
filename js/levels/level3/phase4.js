/**
 * Level 3: Business Expansion — Phase 4 (Phase 14 overall): Handle Resource Shortages
 * Teaches supply-chain resilience: reading shortage alerts, building buffer stock
 * before suppliers run dry, and profiting from critical shortage surges.
 */
(() => {
  const RESOURCES = [
    { id: "grain", name: "Organic Grain", emoji: "🌾", base: 40 },
    { id: "lithium", name: "Lithium Cells", emoji: "🔋", base: 65 },
    { id: "alloy", name: "Alloy Parts", emoji: "🔩", base: 95 },
    { id: "silk", name: "Raw Silk", emoji: "🧵", base: 120 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickDifferent(excludeId) {
    const pool = RESOURCES.filter((r) => r.id !== excludeId);
    return pool[randomInt(0, pool.length - 1)].id;
  }

  GameEngine.registerPhase({
    level: 3,
    levelName: "Business Expansion",
    phase: 4,
    title: "Handle Resource Shortages",
    mount(api) {
      const state = {
        cash: 650,
        round: 1,
        shortageId: "grain",
        nextShortageId: "lithium",
        netProfit: 0,
        shortageUnitsSold: 0,
        bufferPlays: 0,
        completed: false,
        inventory: {},
        roundStartQty: {},
        market: {},
      };

      RESOURCES.forEach((r) => {
        state.inventory[r.id] = { qty: 0, costBasis: 0 };
        state.roundStartQty[r.id] = 0;
      });

      function rollRound() {
        RESOURCES.forEach((r) => {
          const isShortage = r.id === state.shortageId;
          if (isShortage) {
            state.market[r.id] = {
              stock: 0,
              buy: Math.round(r.base * 1.6),
              sell: Math.round(r.base * 1.9),
              isShortage: true,
            };
          } else {
            const buy = Math.round(r.base * (0.82 + Math.random() * 0.22));
            const sell = Math.round(r.base * (1.08 + Math.random() * 0.14));
            state.market[r.id] = {
              stock: randomInt(4, 8),
              buy,
              sell,
              isShortage: false,
            };
          }
        });
      }

      function getTotalItems() {
        return RESOURCES.reduce((s, r) => s + state.inventory[r.id].qty, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Sell at least 4 units during a Critical Shortage (⚠️)",
            progress: `${Math.min(state.shortageUnitsSold, 4)} / 4 units`,
            done: state.shortageUnitsSold >= 4,
          },
          {
            text: "Complete 2 Buffer-Stock Plays (stock up before shortage hits)",
            progress: `${Math.min(state.bufferPlays, 2)} / 2 plays`,
            done: state.bufferPlays >= 2,
          },
          {
            text: "Earn $1,200+ Net Profit",
            progress: `$${state.netProfit.toLocaleString()} / $1,200`,
            done: state.netProfit >= 1200,
          },
          {
            text: "Reach $1,850+ Cash",
            progress: `$${state.cash.toLocaleString()} / $1,850`,
            done: state.cash >= 1850,
          },
        ];
      }

      function buyResource(id, qty) {
        if (state.completed) return;
        const m = state.market[id];
        if (m.isShortage || m.stock < qty) {
          api.showToast("Supplier is out of stock during this shortage!", "error");
          return;
        }
        const total = m.buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        m.stock -= qty;
        state.inventory[id].qty += qty;
        state.inventory[id].costBasis += total;
        render();
      }

      function sellResource(id, qty) {
        if (state.completed) return;
        const inv = state.inventory[id];
        const m = state.market[id];
        if (inv.qty < qty || qty <= 0) return;

        const rev = m.sell * qty;
        const costRemoved = Math.round((inv.costBasis / inv.qty) * qty);
        const profit = rev - costRemoved;

        inv.qty -= qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += rev;
        state.netProfit += profit;

        if (m.isShortage) {
          state.shortageUnitsSold += qty;
          if (state.roundStartQty[id] > 0) {
            const credit = Math.min(qty, state.roundStartQty[id]);
            state.roundStartQty[id] -= credit;
            state.bufferPlays += 1;
            api.showToast(`Buffer-Stock Play! Sold ${qty}× into the shortage for +$${profit.toLocaleString()} profit!`, "success");
          } else {
            api.showToast(`Shortage sale! +$${profit.toLocaleString()} profit.`, "success");
          }
        } else {
          api.showToast(`Sold ${qty}× for $${rev.toLocaleString()} (${profit >= 0 ? "+" : "-"}$${Math.abs(profit)}).`, profit >= 0 ? "success" : "warn");
        }

        render();
        checkCompletion();
      }

      function nextRound() {
        if (state.completed) return;
        state.round += 1;
        state.shortageId = state.nextShortageId;
        state.nextShortageId = pickDifferent(state.shortageId);
        RESOURCES.forEach((r) => {
          state.roundStartQty[r.id] = state.inventory[r.id].qty;
        });
        rollRound();
        const sRes = RESOURCES.find((r) => r.id === state.shortageId);
        api.showToast(`Round ${state.round}: ⚠️ ${sRes.name} shortage hit! Suppliers are dry (sell price +90%)!`, "warn");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered handling resource shortages — turning supply-chain disruptions into massive profits with smart buffer stocking!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Net Profit", value: `+$${state.netProfit.toLocaleString()}` },
              { label: "Shortage Units Sold", value: `${state.shortageUnitsSold}` },
              { label: "Buffer-Stock Plays", value: `${state.bufferPlays}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const activeShortage = RESOURCES.find((r) => r.id === state.shortageId);
        const upcomingShortage = RESOURCES.find((r) => r.id === state.nextShortageId);

        const cardsHtml = RESOURCES.map((r) => {
          const inv = state.inventory[r.id];
          const m = state.market[r.id];
          const isWarned = r.id === state.nextShortageId;
          const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;

          let badge = `<span class="price-badge badge-fair">In Stock (${m.stock})</span>`;
          let cardCls = "";
          if (m.isShortage) {
            badge = `<span class="price-badge badge-high">⚠️ SHORTAGE (0 Stock)</span>`;
            cardCls = "urgent-card";
          } else if (isWarned) {
            badge = `<span class="price-badge badge-low">🔔 Shortage Next!</span>`;
            cardCls = "deal-low";
          }

          return `
            <div class="resource-card ${cardCls}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${r.emoji}</span>
                  <div>
                    <div class="resource-name">${r.name}</div>
                    <div class="resource-owned">Owned: ${inv.qty}${inv.qty > 0 ? ` (Avg $${avgCost})` : ""}</div>
                  </div>
                </div>
                ${badge}
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">Supplier Buy</span>
                  <div class="price-current">${m.isShortage ? "OUT" : `$${m.buy}`}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Market Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${m.sell}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${r.id}" data-qty="1" ${!m.isShortage && m.stock >= 1 && state.cash >= m.buy ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${r.id}" data-qty="3" ${!m.isShortage && m.stock >= 3 && state.cash >= m.buy * 3 ? "" : "disabled"}>
                  Buy 3
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${r.id}" ${inv.qty >= 1 ? "" : "disabled"}>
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
              <h2>Level 3, Phase 4 (Phase 14): Handle Resource Shortages</h2>
              <p>Round ${state.round} • <strong>Active Shortage:</strong> ${activeShortage.emoji} ${activeShortage.name} (0 supplier stock, +90% sell price!)</p>
            </div>
            <button id="btn-next-round" class="btn btn-primary">⏭️ Next Supply Round</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Regional Supply Board</h3>
                <span class="stage-subtitle">Net Profit: <strong>+$${state.netProfit.toLocaleString()}</strong></span>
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
                  <h3>🔔 Supply Chain Alert</h3>
                </div>
                <div class="inventory-list">
                  <div class="inventory-row">
                    <span>Next Round Shortage</span>
                    <strong>${upcomingShortage.emoji} ${upcomingShortage.name}</strong>
                  </div>
                </div>
              </section>

              <div class="tip-box">
                💡 <strong>Resilience Tip:</strong> Stock up on <strong>${upcomingShortage.emoji} ${upcomingShortage.name}</strong> right now while suppliers still have stock, then sell into the shortage next round!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyResource(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.sell;
            sellResource(id, state.inventory[id].qty);
          });
        });

        api.container.querySelector("#btn-next-round").addEventListener("click", nextRound);
      }

      rollRound();
      render();
      return () => {};
    },
  });
})();
