/**
 * Level 1: Local Market — Phase 1: Learn to Purchase Resources
 * Teaches players how to inspect market prices, spot low deals, buy resources,
 * and manage their cash reserve.
 */
(() => {
  const RESOURCES = [
    { id: "apples", name: "Fresh Apples", emoji: "🍎", basePrice: 10, min: 7, max: 13 },
    { id: "wheat", name: "Golden Wheat", emoji: "🌾", basePrice: 15, min: 11, max: 19 },
    { id: "cotton", name: "Raw Cotton", emoji: "🧶", basePrice: 24, min: 18, max: 30 },
    { id: "pots", name: "Clay Pots", emoji: "🏺", basePrice: 34, min: 26, max: 42 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function getPriceTier(resource, price) {
    const lowThreshold = Math.floor(resource.basePrice * 0.85);
    const highThreshold = Math.ceil(resource.basePrice * 1.12);
    if (price <= lowThreshold) return { label: "Low Deal", cls: "badge-low", isLow: true };
    if (price >= highThreshold) return { label: "High", cls: "badge-high", isLow: false };
    return { label: "Fair", cls: "badge-fair", isLow: false };
  }

  GameEngine.registerPhase({
    level: 1,
    levelName: "Local Market",
    phase: 1,
    title: "Learn to Purchase Resources",
    mount(api) {
      const state = {
        cash: 200,
        spent: 0,
        lowDealsBought: 0,
        refreshes: 0,
        completed: false,
        inventory: {
          apples: 0,
          wheat: 0,
          cotton: 0,
          pots: 0,
        },
        prices: {},
        stock: {},
      };

      function rollMarketPrices(ensureOneLowDeal = true) {
        RESOURCES.forEach((res) => {
          state.prices[res.id] = randomInt(res.min, res.max);
          state.stock[res.id] = randomInt(4, 9);
        });

        if (ensureOneLowDeal) {
          const hasLow = RESOURCES.some((r) => getPriceTier(r, state.prices[r.id]).isLow);
          if (!hasLow) {
            const pick = RESOURCES[randomInt(0, RESOURCES.length - 1)];
            state.prices[pick.id] = pick.min;
          }
        }
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((sum, n) => sum + n, 0);
      }

      function getObjectives() {
        const totalItems = getTotalItems();
        return [
          {
            text: "Buy at least 3 Fresh Apples",
            progress: `${Math.min(state.inventory.apples, 3)} / 3`,
            done: state.inventory.apples >= 3,
          },
          {
            text: "Buy at least 2 Golden Wheat",
            progress: `${Math.min(state.inventory.wheat, 2)} / 2`,
            done: state.inventory.wheat >= 2,
          },
          {
            text: "Snag at least 1 resource at a Low Deal price",
            progress: `${Math.min(state.lowDealsBought, 1)} / 1`,
            done: state.lowDealsBought >= 1,
          },
          {
            text: "Own 8+ total resources while keeping $20+ cash",
            progress: `${totalItems} / 8 items • $${state.cash} cash`,
            done: totalItems >= 8 && state.cash >= 20,
          },
        ];
      }

      function buyResource(id, qty) {
        if (state.completed) return;
        const res = RESOURCES.find((r) => r.id === id);
        if (!res) return;

        const available = state.stock[id];
        if (available < qty) {
          api.showToast(`Only ${available} ${res.name} left at this stall.`, "warn");
          return;
        }

        const price = state.prices[id];
        const totalCost = price * qty;
        if (state.cash < totalCost) {
          api.showToast(`Not enough cash! Need $${totalCost}.`, "error");
          return;
        }

        state.cash -= totalCost;
        state.spent += totalCost;
        state.inventory[id] += qty;
        state.stock[id] -= qty;

        const tier = getPriceTier(res, price);
        if (tier.isLow) {
          state.lowDealsBought += qty;
          api.showToast(`Great deal! Bought ${qty}× ${res.name} for $${totalCost}.`, "success");
        } else {
          api.showToast(`Purchased ${qty}× ${res.name} for $${totalCost}.`, "success");
        }

        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've learned how to inspect stall prices, spot Low Deals, and stock up while protecting your cash reserve!",
            [
              { label: "Cash Remaining", value: `$${state.cash}` },
              { label: "Total Spent", value: `$${state.spent}` },
              { label: "Items Purchased", value: `${getTotalItems()} items` },
              { label: "Low Deals Snagged", value: `${state.lowDealsBought}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const marketCardsHtml = RESOURCES.map((res) => {
          const price = state.prices[res.id];
          const stock = state.stock[res.id];
          const owned = state.inventory[res.id];
          const tier = getPriceTier(res, price);
          const canBuy1 = stock >= 1 && state.cash >= price;
          const canBuy3 = stock >= 3 && state.cash >= price * 3;

          return `
            <div class="resource-card ${tier.isLow ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${res.emoji}</span>
                  <div>
                    <div class="resource-name">${res.name}</div>
                    <div class="resource-owned">Owned: ${owned} • Stock: ${stock}</div>
                  </div>
                </div>
                <span class="price-badge ${tier.cls}">${tier.label}</span>
              </div>

              <div class="price-row">
                <span class="price-current">$${price}</span>
                <span class="price-meta">Avg $${res.basePrice}</span>
              </div>

              <div class="buy-controls">
                <button class="btn btn-primary btn-sm" data-buy="${res.id}" data-qty="1" ${canBuy1 ? "" : "disabled"}>
                  Buy 1 ($${price})
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${res.id}" data-qty="3" ${canBuy3 ? "" : "disabled"}>
                  Buy 3 ($${price * 3})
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

        const ownedRows = RESOURCES.filter((r) => state.inventory[r.id] > 0)
          .map(
            (r) => `
            <div class="inventory-row">
              <span>${r.emoji} ${r.name}</span>
              <strong>×${state.inventory[r.id]}</strong>
            </div>`
          )
          .join("");

        api.container.innerHTML = `
          <section class="phase-banner">
            <div>
              <h2>Phase 1: Learn to Purchase Resources</h2>
              <p>Welcome to the Local Market! Watch stall prices, grab Low Deals, and build your first inventory.</p>
            </div>
            <button id="btn-refresh-market" class="btn btn-secondary">🔄 Refresh Stall Prices</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Local Market Stalls</h3>
                <span class="stage-subtitle">Prices shift each refresh</span>
              </div>
              <div class="market-grid">${marketCardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase 1 Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>Your Basket</h3>
                </div>
                <div class="inventory-list">
                  ${ownedRows || '<p class="empty-note">Your basket is empty. Buy your first resource!</p>'}
                </div>
              </section>

              <div class="tip-box">
                💡 <strong>Merchant Tip:</strong> Click <em>Refresh Stall Prices</em> anytime to see new offers and hunt for green <strong>Low Deal</strong> tags.
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => {
            buyResource(btn.dataset.buy, Number(btn.dataset.qty));
          });
        });

        const refreshBtn = api.container.querySelector("#btn-refresh-market");
        refreshBtn.addEventListener("click", () => {
          state.refreshes += 1;
          rollMarketPrices(true);
          api.showToast("Stall prices updated!", "success");
          render();
        });
      }

      rollMarketPrices(true);
      render();

      return () => {
        // Cleanup hook if needed when switching phases
      };
    },
  });
})();
