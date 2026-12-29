/**
 * Level 2: City Market — Phase 2 (Phase 7 overall): Handle Changing Purchase Prices
 * Teaches players to track volatile wholesale purchase prices, spot price drops
 * and historic lows, and protect margins against fixed retail sell prices.
 */
(() => {
  const GOODS = [
    { id: "coffee", name: "Roasted Coffee", emoji: "☕", retailSell: 32, minBuy: 14, maxBuy: 34 },
    { id: "chocolate", name: "Craft Chocolate", emoji: "🍫", retailSell: 46, minBuy: 20, maxBuy: 48 },
    { id: "perfume", name: "Perfume Bottles", emoji: "🧴", retailSell: 72, minBuy: 34, maxBuy: 76 },
    { id: "brooches", name: "Silver Brooches", emoji: "💎", retailSell: 112, minBuy: 56, maxBuy: 118 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 2,
    levelName: "City Market",
    phase: 2,
    title: "Handle Changing Purchase Prices",
    mount(api) {
      const state = {
        cash: 350,
        quoteNum: 1,
        netProfit: 0,
        dropBuys: 0,
        historicLowBuys: 0,
        completed: false,
        inventory: {},
        buyPrices: {},
        prevBuyPrices: {},
      };

      GOODS.forEach((g) => {
        state.inventory[g.id] = { qty: 0, costBasis: 0 };
        const start = Math.round((g.minBuy + g.maxBuy) / 2);
        state.prevBuyPrices[g.id] = start;
        state.buyPrices[g.id] = start;
      });

      function isHistoricLow(good, price) {
        const threshold = good.minBuy + Math.floor((good.maxBuy - good.minBuy) * 0.25);
        return price <= threshold;
      }

      function rollQuotes() {
        GOODS.forEach((g) => {
          state.prevBuyPrices[g.id] = state.buyPrices[g.id];
          state.buyPrices[g.id] = randomInt(g.minBuy, g.maxBuy);
        });

        // Guarantee at least one historic low so players always have a smart entry
        const hasLow = GOODS.some((g) => isHistoricLow(g, state.buyPrices[g.id]));
        if (!hasLow) {
          const pick = GOODS[randomInt(0, GOODS.length - 1)];
          state.buyPrices[pick.id] = pick.minBuy + randomInt(0, 2);
        }
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, item) => s + item.qty, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Buy at least 3 items right after a Price Drop (▼)",
            progress: `${Math.min(state.dropBuys, 3)} / 3`,
            done: state.dropBuys >= 3,
          },
          {
            text: "Buy at least 2 items at a Historic Low (★)",
            progress: `${Math.min(state.historicLowBuys, 2)} / 2`,
            done: state.historicLowBuys >= 2,
          },
          {
            text: "Earn $220+ in Net Profit",
            progress: `$${state.netProfit} / $220`,
            done: state.netProfit >= 220,
          },
          {
            text: "Reach $600+ Cash",
            progress: `$${state.cash} / $600`,
            done: state.cash >= 600,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        if (!good) return;

        const price = state.buyPrices[id];
        const prev = state.prevBuyPrices[id];
        const total = price * qty;

        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }

        state.cash -= total;
        state.inventory[id].qty += qty;
        state.inventory[id].costBasis += total;

        const dropped = price < prev;
        const low = isHistoricLow(good, price);

        if (dropped) state.dropBuys += qty;
        if (low) state.historicLowBuys += qty;

        if (price >= good.retailSell) {
          api.showToast(`Careful! Bought ${good.name} above retail ($${good.retailSell}). Wait for dips!`, "error");
        } else if (low) {
          api.showToast(`★ Historic Low! Bought ${qty}× ${good.name} at $${price} (margin +$${good.retailSell - price}).`, "success");
        } else {
          api.showToast(`Bought ${qty}× ${good.name} for $${total}.`, "success");
        }

        render();
        checkCompletion();
      }

      function sellGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        const inv = state.inventory[id];
        if (!good || inv.qty < qty || qty <= 0) return;

        const revenue = good.retailSell * qty;
        const costRemoved = Math.round((inv.costBasis / inv.qty) * qty);
        const profit = revenue - costRemoved;

        inv.qty -= qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += revenue;
        state.netProfit += profit;

        api.showToast(
          `Sold ${qty}× ${good.name} at retail $${good.retailSell} (${profit >= 0 ? "+" : "-"}$${Math.abs(profit)} profit).`,
          profit >= 0 ? "success" : "error"
        );
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered handling volatile wholesale prices — timing dips and historic lows locks in huge margins!",
            [
              { label: "Final Cash", value: `$${state.cash}` },
              { label: "Net Profit", value: `+$${state.netProfit}` },
              { label: "Price-Drop Buys", value: `${state.dropBuys}` },
              { label: "Historic Low Buys", value: `${state.historicLowBuys}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const cardsHtml = GOODS.map((good) => {
          const inv = state.inventory[good.id];
          const buy = state.buyPrices[good.id];
          const prev = state.prevBuyPrices[good.id];
          const delta = buy - prev;
          const margin = good.retailSell - buy;
          const low = isHistoricLow(good, buy);
          const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;

          let badge = `<span class="price-badge badge-fair">Steady</span>`;
          if (low) badge = `<span class="price-badge badge-low">★ Historic Low</span>`;
          else if (buy >= good.retailSell) badge = `<span class="price-badge badge-high">Overpriced!</span>`;
          else if (delta < 0) badge = `<span class="price-badge badge-low">▼ -$${Math.abs(delta)}</span>`;
          else if (delta > 0) badge = `<span class="price-badge badge-high">▲ +$${delta}</span>`;

          return `
            <div class="resource-card ${low ? "deal-low" : buy >= good.retailSell ? "urgent-card" : ""}">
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
                  <span class="price-meta">Wholesale Buy</span>
                  <div class="price-current">$${buy}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Fixed Retail Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${good.retailSell}</div>
                  <div class="price-meta">Margin: ${margin >= 0 ? "+" : "-"}$${Math.abs(margin)}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${good.id}" data-qty="1" ${state.cash >= buy ? "" : "disabled"}>
                  Buy 1 ($${buy})
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${good.id}" data-qty="${inv.qty}" ${inv.qty >= 1 ? "" : "disabled"}>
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
              <h2>Level 2, Phase 2 (Phase 7): Handle Changing Purchase Prices</h2>
              <p>Quote #${state.quoteNum} • Retail prices are fixed, but wholesale supplier costs swing wildly. Buy the dips!</p>
            </div>
            <button id="btn-next-quote" class="btn btn-primary">📉 Next Supplier Quote</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>City Wholesale Exchange</h3>
                <span class="stage-subtitle">Net Profit: <strong>${state.netProfit >= 0 ? "+" : "-"}$${Math.abs(state.netProfit)}</strong></span>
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
                💡 <strong>Wholesale Tip:</strong> Never buy when the wholesale price is above the fixed retail sell price! Click <em>Next Supplier Quote</em> to wait for <strong>▼ Price Drops</strong> and <strong>★ Historic Lows</strong>.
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

        api.container.querySelector("#btn-next-quote").addEventListener("click", () => {
          state.quoteNum += 1;
          rollQuotes();
          api.showToast(`Supplier Quote #${state.quoteNum} received!`, "success");
          render();
        });
      }

      rollQuotes();
      render();
      return () => {};
    },
  });
})();
