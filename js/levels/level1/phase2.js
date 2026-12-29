/**
 * Level 1: Local Market — Phase 2: Learn to Sell Products
 * Teaches players how to compare buyer offers against purchase cost,
 * avoid selling at a loss, wait for Hot Demand, and maximize net profit.
 */
(() => {
  const PRODUCTS = [
    { id: "apples", name: "Fresh Apples", emoji: "🍎", cost: 9, startQty: 8, minOffer: 7, maxOffer: 14 },
    { id: "wheat", name: "Golden Wheat", emoji: "🌾", cost: 14, startQty: 6, minOffer: 11, maxOffer: 21 },
    { id: "cotton", name: "Raw Cotton", emoji: "🧶", cost: 22, startQty: 4, minOffer: 18, maxOffer: 33 },
    { id: "pots", name: "Clay Pots", emoji: "🏺", cost: 30, startQty: 3, minOffer: 25, maxOffer: 45 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function getOfferTier(product, offer) {
    const profit = offer - product.cost;
    const hotThreshold = Math.ceil(product.cost * 1.28);
    if (offer >= hotThreshold) {
      return { label: "Hot Demand", cls: "badge-low", isHot: true, isLoss: false, profit };
    }
    if (profit < 0) {
      return { label: "Loss!", cls: "badge-high", isHot: false, isLoss: true, profit };
    }
    return { label: "Fair Profit", cls: "badge-fair", isHot: false, isLoss: false, profit };
  }

  GameEngine.registerPhase({
    level: 1,
    levelName: "Local Market",
    phase: 2,
    title: "Learn to Sell Products",
    mount(api) {
      const state = {
        cash: 60,
        revenue: 0,
        netProfit: 0,
        applesSold: 0,
        hotSales: 0,
        totalSold: 0,
        waves: 1,
        completed: false,
        inventory: {},
        offers: {},
      };

      PRODUCTS.forEach((p) => {
        state.inventory[p.id] = p.startQty;
      });

      function rollBuyerOffers() {
        PRODUCTS.forEach((p) => {
          state.offers[p.id] = randomInt(p.minOffer, p.maxOffer);
        });

        // Ensure at least one in-stock product has Hot Demand so the player is never stuck
        const inStock = PRODUCTS.filter((p) => state.inventory[p.id] > 0);
        if (inStock.length > 0) {
          const hasHot = inStock.some((p) => getOfferTier(p, state.offers[p.id]).isHot);
          if (!hasHot) {
            const pick = inStock[randomInt(0, inStock.length - 1)];
            state.offers[pick.id] = pick.maxOffer;
          }
        }
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((sum, n) => sum + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Sell at least 4 Fresh Apples",
            progress: `${Math.min(state.applesSold, 4)} / 4`,
            done: state.applesSold >= 4,
          },
          {
            text: "Complete at least 2 Hot Demand sales",
            progress: `${Math.min(state.hotSales, 2)} / 2`,
            done: state.hotSales >= 2,
          },
          {
            text: "Earn at least $60 in Net Profit",
            progress: `$${state.netProfit} / $60`,
            done: state.netProfit >= 60,
          },
          {
            text: "Reach $260+ Cash",
            progress: `$${state.cash} / $260`,
            done: state.cash >= 260,
          },
        ];
      }

      function sellProduct(id, qty) {
        if (state.completed) return;
        const prod = PRODUCTS.find((p) => p.id === id);
        if (!prod) return;

        const owned = state.inventory[id];
        if (owned < qty || qty <= 0) return;

        const offer = state.offers[id];
        const tier = getOfferTier(prod, offer);
        const totalRevenue = offer * qty;
        const profitDelta = (offer - prod.cost) * qty;

        state.inventory[id] -= qty;
        state.cash += totalRevenue;
        state.revenue += totalRevenue;
        state.netProfit += profitDelta;
        state.totalSold += qty;

        if (id === "apples") state.applesSold += qty;
        if (tier.isHot) state.hotSales += 1;

        if (tier.isLoss) {
          api.showToast(`Sold ${qty}× ${prod.name} at a loss (${profitDelta >= 0 ? "+" : "-"}$${Math.abs(profitDelta)}). Wait for better offers!`, "error");
        } else if (tier.isHot) {
          api.showToast(`Hot sale! Sold ${qty}× ${prod.name} for $${totalRevenue} (+$${profitDelta} profit).`, "success");
        } else {
          api.showToast(`Sold ${qty}× ${prod.name} for $${totalRevenue} (+$${profitDelta} profit).`, "success");
        }

        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered selling products! Watching buyer demand and protecting your profit margin is the heart of trading.",
            [
              { label: "Final Cash", value: `$${state.cash}` },
              { label: "Net Profit", value: `+$${state.netProfit}` },
              { label: "Items Sold", value: `${state.totalSold}` },
              { label: "Hot Demand Sales", value: `${state.hotSales}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const cardsHtml = PRODUCTS.map((prod) => {
          const owned = state.inventory[prod.id];
          const offer = state.offers[prod.id];
          const tier = getOfferTier(prod, offer);
          const sign = tier.profit >= 0 ? "+" : "-";
          const marginText = `${sign}$${Math.abs(tier.profit)} / unit`;

          return `
            <div class="resource-card ${tier.isHot && owned > 0 ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${prod.emoji}</span>
                  <div>
                    <div class="resource-name">${prod.name}</div>
                    <div class="resource-owned">In Stall: ${owned} • Cost: $${prod.cost}</div>
                  </div>
                </div>
                <span class="price-badge ${tier.cls}">${tier.label}</span>
              </div>

              <div class="price-row">
                <span class="price-current">$${offer}</span>
                <span class="price-meta">${marginText}</span>
              </div>

              <div class="buy-controls">
                <button class="btn btn-primary btn-sm" data-sell="${prod.id}" data-qty="1" ${owned >= 1 ? "" : "disabled"}>
                  Sell 1 ($${offer})
                </button>
                <button class="btn btn-secondary btn-sm" data-sell="${prod.id}" data-qty="${owned}" ${owned >= 2 ? "" : "disabled"}>
                  Sell All (${owned})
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
              <h2>Phase 2: Learn to Sell Products</h2>
              <p>Customers are browsing your stall! Compare their offers to your purchase cost and sell during <strong>Hot Demand</strong>.</p>
            </div>
            <button id="btn-next-wave" class="btn btn-secondary">👥 Next Customer Wave (#${state.waves})</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Your Market Stall</h3>
                <span class="stage-subtitle">Net Profit: <strong>${state.netProfit >= 0 ? "+" : "-"}$${Math.abs(state.netProfit)}</strong></span>
              </div>
              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase 2 Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>Sales Ledger</h3>
                </div>
                <div class="inventory-list">
                  <div class="inventory-row">
                    <span>Total Revenue</span>
                    <strong>$${state.revenue}</strong>
                  </div>
                  <div class="inventory-row">
                    <span>Net Profit</span>
                    <strong>${state.netProfit >= 0 ? "+" : "-"}$${Math.abs(state.netProfit)}</strong>
                  </div>
                  <div class="inventory-row">
                    <span>Items Sold</span>
                    <strong>${state.totalSold}</strong>
                  </div>
                </div>
              </section>

              <div class="tip-box">
                💡 <strong>Merchant Tip:</strong> Avoid red <strong>Loss!</strong> offers. Click <em>Next Customer Wave</em> to bring in new buyers willing to pay more.
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => {
            sellProduct(btn.dataset.sell, Number(btn.dataset.qty));
          });
        });

        api.container.querySelector("#btn-next-wave").addEventListener("click", () => {
          state.waves += 1;
          rollBuyerOffers();
          api.showToast(`Customer Wave #${state.waves} arrived with new offers!`, "success");
          render();
        });
      }

      rollBuyerOffers();
      render();

      return () => {};
    },
  });
})();
