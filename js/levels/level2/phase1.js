/**
 * Level 2: City Market — Phase 1 (Phase 6 overall): Manage Multiple Products
 * Teaches managing a 6-product catalog across 3 categories (Produce, Textiles, Crafts)
 * with rotating category demand cycles and portfolio diversification.
 */
(() => {
  const CATEGORIES = ["Produce", "Textiles", "Crafts"];

  const PRODUCTS = [
    { id: "grapes", name: "City Grapes", emoji: "🍇", category: "Produce", base: 18 },
    { id: "cheese", name: "Artisan Cheese", emoji: "🧀", category: "Produce", base: 26 },
    { id: "scarves", name: "Silk Scarves", emoji: "🧣", category: "Textiles", base: 42 },
    { id: "coats", name: "Wool Coats", emoji: "🧥", category: "Textiles", base: 60 },
    { id: "candles", name: "Scented Candles", emoji: "🕯️", category: "Crafts", base: 30 },
    { id: "watches", name: "Pocket Watches", emoji: "⌚", category: "Crafts", base: 85 },
  ];

  GameEngine.registerPhase({
    level: 2,
    levelName: "City Market",
    phase: 1,
    title: "Manage Multiple Products",
    mount(api) {
      const state = {
        cash: 450,
        round: 1,
        activeCategory: "All",
        boomingCategory: "Produce",
        discountCategory: "Textiles",
        peakUniqueOwned: 0,
        profitableTrades: 0,
        categorySales: { Produce: 0, Textiles: 0, Crafts: 0 },
        completed: false,
        inventory: {},
        prices: {},
      };

      PRODUCTS.forEach((p) => {
        state.inventory[p.id] = { qty: 0, costBasis: 0 };
      });

      function rollRound() {
        const boomIdx = (state.round - 1) % CATEGORIES.length;
        const discIdx = state.round % CATEGORIES.length;
        state.boomingCategory = CATEGORIES[boomIdx];
        state.discountCategory = CATEGORIES[discIdx];

        PRODUCTS.forEach((p) => {
          const isBoom = p.category === state.boomingCategory;
          const isDisc = p.category === state.discountCategory;
          let buy, sell;
          if (isBoom) {
            buy = Math.round(p.base * 1.15);
            sell = Math.round(p.base * 1.55);
          } else if (isDisc) {
            buy = Math.round(p.base * 0.72);
            sell = Math.round(p.base * 0.92);
          } else {
            buy = p.base;
            sell = Math.round(p.base * 1.18);
          }
          state.prices[p.id] = { buy, sell, isBoom, isDisc };
        });
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, item) => s + item.qty, 0);
      }

      function getUniqueOwnedCount() {
        return PRODUCTS.filter((p) => state.inventory[p.id].qty > 0).length;
      }

      function getCategoriesSoldCount() {
        return CATEGORIES.filter((c) => state.categorySales[c] > 0).length;
      }

      function getObjectives() {
        const uniqueNow = getUniqueOwnedCount();
        state.peakUniqueOwned = Math.max(state.peakUniqueOwned, uniqueNow);
        const catsSold = getCategoriesSoldCount();

        return [
          {
            text: "Hold 4+ different products in inventory at once",
            progress: `Peak: ${Math.min(state.peakUniqueOwned, 4)} / 4 products`,
            done: state.peakUniqueOwned >= 4,
          },
          {
            text: "Make a profitable sale in all 3 categories",
            progress: `${catsSold} / 3 categories (${CATEGORIES.filter((c) => state.categorySales[c] > 0).join(", ") || "None"})`,
            done: catsSold === 3,
          },
          {
            text: "Complete 6 profitable sales",
            progress: `${Math.min(state.profitableTrades, 6)} / 6 trades`,
            done: state.profitableTrades >= 6,
          },
          {
            text: "Reach $750+ Cash",
            progress: `$${state.cash} / $750`,
            done: state.cash >= 750,
          },
        ];
      }

      function buyProduct(id, qty) {
        if (state.completed) return;
        const prod = PRODUCTS.find((p) => p.id === id);
        if (!prod) return;

        const total = state.prices[id].buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }

        state.cash -= total;
        state.inventory[id].qty += qty;
        state.inventory[id].costBasis += total;
        api.showToast(`Bought ${qty}× ${prod.name} for $${total}.`, "success");
        render();
        checkCompletion();
      }

      function sellProduct(id, qty) {
        if (state.completed) return;
        const prod = PRODUCTS.find((p) => p.id === id);
        const inv = state.inventory[id];
        if (!prod || inv.qty < qty || qty <= 0) return;

        const revenue = state.prices[id].sell * qty;
        const costRemoved = Math.round((inv.costBasis / inv.qty) * qty);
        const profit = revenue - costRemoved;

        inv.qty -= qty;
        inv.costBasis = inv.qty === 0 ? 0 : Math.max(0, inv.costBasis - costRemoved);
        state.cash += revenue;

        if (profit > 0) {
          state.profitableTrades += 1;
          state.categorySales[prod.category] += 1;
          api.showToast(`Sold ${qty}× ${prod.name} for $${revenue} (+$${profit} profit).`, "success");
        } else {
          api.showToast(`Sold ${qty}× ${prod.name} for $${revenue} (${profit >= 0 ? "+" : "-"}$${Math.abs(profit)}).`, "warn");
        }

        render();
        checkCompletion();
      }

      function nextRound() {
        if (state.completed) return;
        state.round += 1;
        rollRound();
        api.showToast(`Round ${state.round}: ${state.boomingCategory} is booming, ${state.discountCategory} is discounted!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered managing a multi-product City Market portfolio across Produce, Textiles, and Crafts!",
            [
              { label: "Final Cash", value: `$${state.cash}` },
              { label: "Rounds Played", value: `Round ${state.round}` },
              { label: "Profitable Sales", value: `${state.profitableTrades}` },
              { label: "Peak Product Variety", value: `${state.peakUniqueOwned} / 6` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const visibleProducts =
          state.activeCategory === "All"
            ? PRODUCTS
            : PRODUCTS.filter((p) => p.category === state.activeCategory);

        const filterButtons = ["All", ...CATEGORIES]
          .map(
            (cat) => `
            <button class="btn btn-sm ${state.activeCategory === cat ? "btn-primary" : "btn-secondary"}" data-cat="${cat}">
              ${cat}
            </button>`
          )
          .join("");

        const cardsHtml = visibleProducts
          .map((prod) => {
            const inv = state.inventory[prod.id];
            const p = state.prices[prod.id];
            const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;

            let badge = `<span class="price-badge badge-fair">${prod.category}</span>`;
            if (p.isBoom) badge = `<span class="price-badge badge-low">🔥 ${prod.category} Boom</span>`;
            else if (p.isDisc) badge = `<span class="price-badge badge-high">❄️ ${prod.category} Sale</span>`;

            return `
              <div class="resource-card ${p.isBoom ? "deal-low" : ""}">
                <div class="resource-top">
                  <div class="resource-title">
                    <span class="resource-emoji">${prod.emoji}</span>
                    <div>
                      <div class="resource-name">${prod.name}</div>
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
                  <button class="btn btn-secondary btn-sm" data-buy="${prod.id}" ${state.cash >= p.buy ? "" : "disabled"}>
                    Buy 1 ($${p.buy})
                  </button>
                  <button class="btn btn-primary btn-sm" data-sell="${prod.id}" ${inv.qty >= 1 ? "" : "disabled"}>
                    Sell 1 ($${p.sell})
                  </button>
                </div>
              </div>
            `;
          })
          .join("");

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
              <h2>Level 2, Phase 1: Manage Multiple Products</h2>
              <p>Round ${state.round} • <strong>🔥 Booming:</strong> ${state.boomingCategory} • <strong>❄️ Discounted:</strong> ${state.discountCategory}</p>
            </div>
            <button id="btn-next-round" class="btn btn-primary">⏭️ Next City Round</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header" style="flex-wrap:wrap">
                <h3>City Market Catalog (6 Products)</h3>
                <div style="display:flex;gap:6px;flex-wrap:wrap">${filterButtons}</div>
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
                  <h3>Category Cycle</h3>
                </div>
                <div class="inventory-list">
                  <div class="inventory-row">
                    <span>🔥 Booming (+55% Sell)</span>
                    <strong>${state.boomingCategory}</strong>
                  </div>
                  <div class="inventory-row">
                    <span>❄️ Discounted (-28% Buy)</span>
                    <strong>${state.discountCategory}</strong>
                  </div>
                </div>
              </section>

              <div class="tip-box">
                💡 <strong>City Tip:</strong> Buy from the <strong>Discounted</strong> category now—it rotates into <strong>Booming</strong> on the next round!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-cat]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.activeCategory = btn.dataset.cat;
            render();
          });
        });

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyProduct(btn.dataset.buy, 1));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellProduct(btn.dataset.sell, 1));
        });

        api.container.querySelector("#btn-next-round").addEventListener("click", nextRound);
      }

      rollRound();
      render();
      return () => {};
    },
  });
})();
