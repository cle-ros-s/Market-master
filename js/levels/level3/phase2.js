/**
 * Level 3: Business Expansion — Phase 2 (Phase 12 overall): Upgrade Warehouse Storage
 * Teaches scaling distribution capacity through 3 warehouse tiers, each unlocking
 * bigger storage and permanent operational bonuses (sell bonus & bulk buy discount).
 */
(() => {
  const TIERS = [
    { level: 1, name: "Basic Depot", capacity: 25, cost: 0, perk: "Standard storage" },
    { level: 2, name: "High-Bay Shelving", capacity: 50, cost: 450, perk: "+25 storage capacity" },
    { level: 3, name: "Climate-Controlled Vault", capacity: 80, cost: 850, perk: "+30 capacity & +20% Sell Bonus" },
    { level: 4, name: "Automated Fulfillment Hub", capacity: 120, cost: 1400, perk: "+40 capacity & -15% Buy Discount" },
  ];

  const GOODS = [
    { id: "electronics", name: "Electronics Pallets", emoji: "📦", buyMin: 70, buyMax: 90, sellMin: 108, sellMax: 140 },
    { id: "furniture", name: "Furniture Sets", emoji: "🛋️", buyMin: 130, buyMax: 165, sellMin: 198, sellMax: 255 },
    { id: "solar", name: "Solar Inverters", emoji: "⚡", buyMin: 220, buyMax: 275, sellMin: 335, sellMax: 425 },
    { id: "appliances", name: "Smart Appliances", emoji: "🤖", buyMin: 340, buyMax: 410, sellMin: 515, sellMax: 650 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 3,
    levelName: "Business Expansion",
    phase: 2,
    title: "Upgrade Warehouse Storage",
    mount(api) {
      const state = {
        cash: 600,
        day: 1,
        tierIndex: 0, // 0..3
        peakStored: 0,
        completed: false,
        inventory: { electronics: 0, furniture: 0, solar: 0, appliances: 0 },
        basePrices: {},
      };

      function rollPrices() {
        GOODS.forEach((g) => {
          const buy = randomInt(g.buyMin, g.buyMax);
          const sell = Math.max(buy + 30, randomInt(g.sellMin, g.sellMax));
          state.basePrices[g.id] = { buy, sell };
        });
      }

      function getCurrentTier() {
        return TIERS[state.tierIndex];
      }

      function getEffectivePrices(id) {
        const raw = state.basePrices[id];
        const buyMult = state.tierIndex >= 3 ? 0.85 : 1;
        const sellMult = state.tierIndex >= 2 ? 1.2 : 1;
        return {
          buy: Math.round(raw.buy * buyMult),
          sell: Math.round(raw.sell * sellMult),
        };
      }

      function getTotalStored() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        const stored = getTotalStored();
        state.peakStored = Math.max(state.peakStored, stored);
        return [
          {
            text: "Upgrade to Tier 2: High-Bay Shelving ($450)",
            progress: state.tierIndex >= 1 ? "Completed (50 cap)" : "Current: 25 cap",
            done: state.tierIndex >= 1,
          },
          {
            text: "Upgrade to Tier 3: Climate-Controlled Vault ($850)",
            progress: state.tierIndex >= 2 ? "Completed (80 cap)" : "Locked",
            done: state.tierIndex >= 2,
          },
          {
            text: "Upgrade to Tier 4: Automated Fulfillment Hub ($1,400)",
            progress: state.tierIndex >= 3 ? "Completed (120 cap)" : "Locked",
            done: state.tierIndex >= 3,
          },
          {
            text: "Hold 30+ units in your upgraded warehouse at once",
            progress: `Peak: ${Math.min(state.peakStored, 30)} / 30 units`,
            done: state.peakStored >= 30,
          },
        ];
      }

      function upgradeTier() {
        if (state.completed || state.tierIndex >= TIERS.length - 1) return;
        const next = TIERS[state.tierIndex + 1];
        if (state.cash < next.cost) {
          api.showToast(`Need $${next.cost.toLocaleString()} for ${next.name}.`, "error");
          return;
        }
        state.cash -= next.cost;
        state.tierIndex += 1;
        api.showToast(`🏗️ Upgraded to ${next.name} (${next.capacity} units)!`, "success");
        render();
        checkCompletion();
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const cap = getCurrentTier().capacity;
        const free = cap - getTotalStored();
        if (free < qty) {
          api.showToast(`Warehouse full! Only ${free} unit(s) free.`, "warn");
          return;
        }
        const { buy } = getEffectivePrices(id);
        const total = buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[id] += qty;
        render();
        checkCompletion();
      }

      function sellAll(id) {
        if (state.completed) return;
        const qty = state.inventory[id];
        if (qty <= 0) return;
        const { sell } = getEffectivePrices(id);
        const rev = sell * qty;
        state.inventory[id] = 0;
        state.cash += rev;
        api.showToast(`Dispatched ${qty}× units for +$${rev.toLocaleString()}!`, "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "Your Automated Fulfillment Hub is live! Massive storage and operational bonuses are now fueling your empire.",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Warehouse Tier", value: "Tier 4 (120 cap)" },
              { label: "Peak Units Stored", value: `${state.peakStored}` },
              { label: "Days Taken", value: `Day ${state.day}` },
            ]
          );
        }
      }

      function render() {
        const tier = getCurrentTier();
        const nextTier = TIERS[state.tierIndex + 1] || null;
        const stored = getTotalStored();
        const fillPct = Math.min(100, Math.round((stored / tier.capacity) * 100));

        api.updateHud({ cash: state.cash, inventoryCount: stored });
        const objectives = getObjectives();

        const cardsHtml = GOODS.map((g) => {
          const owned = state.inventory[g.id];
          const { buy, sell } = getEffectivePrices(g.id);
          const free = tier.capacity - stored;
          const canBuy1 = free >= 1 && state.cash >= buy;
          const canBuy5 = free >= 5 && state.cash >= buy * 5;

          return `
            <div class="resource-card">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Stored: ${owned} units</div>
                  </div>
                </div>
                <span class="price-badge badge-low">+$${sell - buy}/unit</span>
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
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${canBuy1 ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="5" ${canBuy5 ? "" : "disabled"}>
                  Buy 5
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${g.id}" ${owned >= 1 ? "" : "disabled"}>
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
              <h2>Level 3, Phase 2 (Phase 12): Upgrade Warehouse Storage</h2>
              <p>Day ${state.day} • <strong>Tier ${tier.level}: ${tier.name}</strong> (${tier.perk})</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${
                nextTier
                  ? `<button id="btn-upgrade-tier" class="btn btn-primary" ${state.cash >= nextTier.cost ? "" : "disabled"}>
                      🏗️ Upgrade to ${nextTier.name} ($${nextTier.cost.toLocaleString()})
                    </button>`
                  : `<button class="btn btn-secondary" disabled>✓ Max Tier Reached</button>`
              }
              <button id="btn-next-day" class="btn btn-secondary">☀️ Next Day</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Warehouse Storage: ${stored} / ${tier.capacity} units</h3>
                <span class="stage-subtitle">${state.tierIndex >= 2 ? "✨ +20% Sell Active" : ""} ${state.tierIndex >= 3 ? "• -15% Buy Active" : ""}</span>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill ${fillPct >= 90 ? "full" : fillPct >= 70 ? "warn" : ""}" style="width:${fillPct}%"></div>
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
                💡 <strong>Scale Tip:</strong> Upgrading to <strong>Tier 3</strong> boosts all sell prices by +20%, making it super fast to earn the $1,400 needed for Tier 4!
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

        const upgBtn = api.container.querySelector("#btn-upgrade-tier");
        if (upgBtn) upgBtn.addEventListener("click", upgradeTier);

        api.container.querySelector("#btn-next-day").addEventListener("click", () => {
          state.day += 1;
          rollPrices();
          api.showToast(`Day ${state.day}: Fresh wholesale & retail quotes!`, "success");
          render();
        });
      }

      rollPrices();
      render();
      return () => {};
    },
  });
})();
