/**
 * Level 3: Business Expansion — Phase 1 (Phase 11 overall): Unlock New Product Categories
 * Teaches reinvesting trading profits into business licenses to unlock
 * progressively higher-margin product categories.
 */
(() => {
  const CATEGORY_DEFS = [
    {
      id: "groceries",
      name: "Groceries",
      emoji: "🥖",
      unlockCost: 0,
      products: [
        { id: "bread", name: "Artisan Bread", emoji: "🍞", buyMin: 20, buyMax: 28, sellMin: 34, sellMax: 46 },
        { id: "oil", name: "Olive Oil", emoji: "🫒", buyMin: 35, buyMax: 46, sellMin: 54, sellMax: 72 },
      ],
    },
    {
      id: "electronics",
      name: "Electronics",
      emoji: "⚡",
      unlockCost: 400,
      products: [
        { id: "earbuds", name: "Wireless Earbuds", emoji: "🎧", buyMin: 90, buyMax: 115, sellMin: 150, sellMax: 195 },
        { id: "tablets", name: "Smart Tablets", emoji: "📱", buyMin: 180, buyMax: 220, sellMin: 290, sellMax: 360 },
      ],
    },
    {
      id: "decor",
      name: "Home & Decor",
      emoji: "🏠",
      unlockCost: 650,
      products: [
        { id: "lamps", name: "Designer Lamps", emoji: "🛋️", buyMin: 140, buyMax: 175, sellMin: 235, sellMax: 300 },
        { id: "art", name: "Canvas Art", emoji: "🖼️", buyMin: 240, buyMax: 290, sellMin: 390, sellMax: 480 },
      ],
    },
    {
      id: "luxury",
      name: "Luxury Tech",
      emoji: "🚀",
      unlockCost: 1000,
      products: [
        { id: "chrono", name: "Smart Chronographs", emoji: "⌚", buyMin: 340, buyMax: 410, sellMin: 560, sellMax: 690 },
        { id: "drones", name: "Pro Drones", emoji: "🚁", buyMin: 520, buyMax: 620, sellMin: 840, sellMax: 1020 },
      ],
    },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 3,
    levelName: "Business Expansion",
    phase: 1,
    title: "Unlock New Product Categories",
    mount(api) {
      const state = {
        cash: 320,
        cycle: 1,
        unlocked: new Set(["groceries"]),
        luxurySold: 0,
        completed: false,
        inventory: {},
        prices: {},
      };

      CATEGORY_DEFS.forEach((cat) => {
        cat.products.forEach((p) => {
          state.inventory[p.id] = 0;
        });
      });

      function rollPrices() {
        CATEGORY_DEFS.forEach((cat) => {
          cat.products.forEach((p) => {
            const buy = randomInt(p.buyMin, p.buyMax);
            const sell = Math.max(buy + 12, randomInt(p.sellMin, p.sellMax));
            state.prices[p.id] = { buy, sell };
          });
        });
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Unlock Electronics Category ($400)",
            progress: state.unlocked.has("electronics") ? "Unlocked" : "Locked",
            done: state.unlocked.has("electronics"),
          },
          {
            text: "Unlock Home & Decor Category ($650)",
            progress: state.unlocked.has("decor") ? "Unlocked" : "Locked",
            done: state.unlocked.has("decor"),
          },
          {
            text: "Unlock Luxury Tech Category ($1,000)",
            progress: state.unlocked.has("luxury") ? "Unlocked" : "Locked",
            done: state.unlocked.has("luxury"),
          },
          {
            text: "Sell at least 1 Luxury Tech product",
            progress: `${Math.min(state.luxurySold, 1)} / 1 sold`,
            done: state.luxurySold >= 1,
          },
        ];
      }

      function unlockCategory(catId) {
        if (state.completed || state.unlocked.has(catId)) return;
        const cat = CATEGORY_DEFS.find((c) => c.id === catId);
        if (!cat) return;

        if (state.cash < cat.unlockCost) {
          api.showToast(`Need $${cat.unlockCost.toLocaleString()} to unlock ${cat.name}.`, "error");
          return;
        }

        state.cash -= cat.unlockCost;
        state.unlocked.add(catId);
        api.showToast(`🎉 Unlocked ${cat.emoji} ${cat.name}! New high-margin products available.`, "success");
        render();
        checkCompletion();
      }

      function buyProduct(prodId, qty) {
        if (state.completed) return;
        const price = state.prices[prodId].buy;
        const total = price * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[prodId] += qty;
        render();
      }

      function sellProduct(prodId, catId) {
        if (state.completed) return;
        const qty = state.inventory[prodId];
        if (qty <= 0) return;

        const revenue = state.prices[prodId].sell * qty;
        state.inventory[prodId] = 0;
        state.cash += revenue;
        if (catId === "luxury") state.luxurySold += qty;

        api.showToast(`Sold ${qty}× item(s) for +$${revenue.toLocaleString()}!`, "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "Your business has expanded across all 4 product categories — from Groceries all the way to Luxury Tech!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Categories Unlocked", value: "4 / 4" },
              { label: "Market Cycles", value: `Cycle ${state.cycle}` },
              { label: "Luxury Tech Sold", value: `${state.luxurySold}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const licenseHtml = CATEGORY_DEFS.filter((c) => c.unlockCost > 0)
          .map((cat) => {
            const isUnlocked = state.unlocked.has(cat.id);
            return `
              <div class="inventory-row">
                <span>${cat.emoji} <strong>${cat.name}</strong></span>
                ${
                  isUnlocked
                    ? '<span class="price-badge badge-low">Unlocked</span>'
                    : `<button class="btn btn-primary btn-sm" data-unlock="${cat.id}" ${state.cash >= cat.unlockCost ? "" : "disabled"}>
                        Unlock ($${cat.unlockCost.toLocaleString()})
                      </button>`
                }
              </div>`;
          })
          .join("");

        const cardsHtml = CATEGORY_DEFS.filter((c) => state.unlocked.has(c.id))
          .flatMap((cat) =>
            cat.products.map((p) => {
              const owned = state.inventory[p.id];
              const { buy, sell } = state.prices[p.id];
              const margin = sell - buy;
              return `
                <div class="resource-card ${cat.id === "luxury" ? "deal-low" : ""}">
                  <div class="resource-top">
                    <div class="resource-title">
                      <span class="resource-emoji">${p.emoji}</span>
                      <div>
                        <div class="resource-name">${p.name}</div>
                        <div class="resource-owned">${cat.name} • Owned: ${owned}</div>
                      </div>
                    </div>
                    <span class="price-badge badge-low">+$${margin}/unit</span>
                  </div>
                  <div class="price-row">
                    <div>
                      <span class="price-meta">Buy</span>
                      <div class="price-current">$${buy}</div>
                    </div>
                    <div style="text-align:right">
                      <span class="price-meta">Sell</span>
                      <div class="price-current" style="color:var(--primary)">$${sell}</div>
                    </div>
                  </div>
                  <div class="buy-controls">
                    <button class="btn btn-secondary btn-sm" data-buy="${p.id}" data-qty="1" ${state.cash >= buy ? "" : "disabled"}>
                      Buy 1
                    </button>
                    <button class="btn btn-secondary btn-sm" data-buy="${p.id}" data-qty="3" ${state.cash >= buy * 3 ? "" : "disabled"}>
                      Buy 3
                    </button>
                    <button class="btn btn-primary btn-sm" data-sell="${p.id}" data-cat="${cat.id}" ${owned >= 1 ? "" : "disabled"}>
                      Sell All
                    </button>
                  </div>
                </div>
              `;
            })
          )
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
              <h2>Level 3, Phase 1 (Phase 11): Unlock New Product Categories</h2>
              <p>Cycle ${state.cycle} • Trade your way up and invest in Business Licenses to unlock higher-margin categories!</p>
            </div>
            <button id="btn-next-cycle" class="btn btn-primary">🔄 Next Market Cycle</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Unlocked Catalog (${state.unlocked.size} / 4 Categories)</h3>
                <span class="stage-subtitle">Higher tiers = bigger margins</span>
              </div>
              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>📜 Business Licenses</h3>
                </div>
                <div class="inventory-list">${licenseHtml}</div>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>Phase Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <div class="tip-box">
                💡 <strong>Expansion Tip:</strong> Unlock <strong>Electronics</strong> first — its profit per unit is 4× higher than Groceries, letting you afford the top tiers much faster!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-unlock]").forEach((btn) => {
          btn.addEventListener("click", () => unlockCategory(btn.dataset.unlock));
        });

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyProduct(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellProduct(btn.dataset.sell, btn.dataset.cat));
        });

        api.container.querySelector("#btn-next-cycle").addEventListener("click", () => {
          state.cycle += 1;
          rollPrices();
          api.showToast(`Market Cycle #${state.cycle} prices updated!`, "success");
          render();
        });
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
