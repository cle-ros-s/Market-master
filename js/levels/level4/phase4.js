/**
 * Level 4: Industrial Empire — Phase 4 (Phase 19 overall): Respond to Seasonal Demand
 * Teaches planning across a 4-season industrial year: buying off-season discounts
 * and selling during peak seasonal demand spikes.
 */
(() => {
  const SEASONS = [
    { id: "spring", name: "Spring", emoji: "🌸" },
    { id: "summer", name: "Summer", emoji: "☀️" },
    { id: "autumn", name: "Autumn", emoji: "🍂" },
    { id: "winter", name: "Winter", emoji: "❄️" },
  ];

  const GOODS = [
    { id: "agri", name: "Agri-Drones", emoji: "🚜", base: 220, peak: "spring", off: "winter" },
    { id: "cooling", name: "Cooling Units", emoji: "🧊", base: 280, peak: "summer", off: "autumn" },
    { id: "grid", name: "Grid Batteries", emoji: "⚡", base: 340, peak: "autumn", off: "spring" },
    { id: "heaters", name: "Thermal Heaters", emoji: "🔥", base: 300, peak: "winter", off: "summer" },
  ];

  GameEngine.registerPhase({
    level: 4,
    levelName: "Industrial Empire",
    phase: 4,
    title: "Respond to Seasonal Demand",
    mount(api) {
      const state = {
        cash: 1500,
        seasonIdx: 0,
        seasonsPassed: 1,
        offSeasonBuys: 0,
        peakSeasonSales: 0,
        completed: false,
        inventory: { agri: 0, cooling: 0, grid: 0, heaters: 0 },
      };

      function getCurrentSeason() {
        return SEASONS[state.seasonIdx % SEASONS.length];
      }

      function getNextSeason() {
        return SEASONS[(state.seasonIdx + 1) % SEASONS.length];
      }

      function getPrices(good) {
        const s = getCurrentSeason().id;
        if (good.peak === s) {
          return { buy: Math.round(good.base * 1.25), sell: Math.round(good.base * 1.75), mode: "peak" };
        }
        if (good.off === s) {
          return { buy: Math.round(good.base * 0.65), sell: Math.round(good.base * 0.8), mode: "off" };
        }
        return { buy: good.base, sell: Math.round(good.base * 1.1), mode: "normal" };
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Buy 4+ units during Off-Season (-35% discount)",
            progress: `${Math.min(state.offSeasonBuys, 4)} / 4`,
            done: state.offSeasonBuys >= 4,
          },
          {
            text: "Sell 4+ units during Peak Season (+75% surge)",
            progress: `${Math.min(state.peakSeasonSales, 4)} / 4`,
            done: state.peakSeasonSales >= 4,
          },
          {
            text: "Trade through a full 4-Season Year",
            progress: `Season ${Math.min(state.seasonsPassed, 4)} / 4`,
            done: state.seasonsPassed >= 4,
          },
          {
            text: "Reach $4,500+ Cash",
            progress: `$${state.cash.toLocaleString()} / $4,500`,
            done: state.cash >= 4500,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        const p = getPrices(g);
        const total = p.buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[id] += qty;
        if (p.mode === "off") {
          state.offSeasonBuys += qty;
          api.showToast(`Off-season bargain! Bought ${qty}× ${g.name} for $${total.toLocaleString()}.`, "success");
        }
        render();
        checkCompletion();
      }

      function sellAll(id) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        const qty = state.inventory[id];
        if (qty <= 0) return;

        const p = getPrices(g);
        const rev = p.sell * qty;
        state.inventory[id] = 0;
        state.cash += rev;

        if (p.mode === "peak") {
          state.peakSeasonSales += qty;
          api.showToast(`🔥 Peak Season Sale! Sold ${qty}× ${g.name} for +$${rev.toLocaleString()}!`, "success");
        } else {
          api.showToast(`Sold ${qty}× ${g.name} for +$${rev.toLocaleString()}.`, "success");
        }
        render();
        checkCompletion();
      }

      function nextSeason() {
        if (state.completed) return;
        state.seasonIdx += 1;
        state.seasonsPassed += 1;
        const s = getCurrentSeason();
        api.showToast(`${s.emoji} ${s.name} has arrived! Seasonal demand shifted.`, "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered seasonal demand cycles — buying off-season bargains and cashing in at peak season!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Off-Season Buys", value: `${state.offSeasonBuys}` },
              { label: "Peak Season Sales", value: `${state.peakSeasonSales}` },
              { label: "Seasons Played", value: `${state.seasonsPassed}` },
            ]
          );
        }
      }

      function render() {
        const cur = getCurrentSeason();
        const nxt = getNextSeason();
        const nextPeakGood = GOODS.find((g) => g.peak === nxt.id);

        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const cardsHtml = GOODS.map((g) => {
          const owned = state.inventory[g.id];
          const p = getPrices(g);

          let badge = `<span class="price-badge badge-fair">Normal</span>`;
          if (p.mode === "peak") badge = `<span class="price-badge badge-low">🔥 Peak (+75%)</span>`;
          else if (p.mode === "off") badge = `<span class="price-badge badge-high">❄️ Off-Season (-35%)</span>`;

          return `
            <div class="resource-card ${p.mode !== "normal" ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Owned: ${owned} • Peak: ${g.peak.toUpperCase()}</div>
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
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${state.cash >= p.buy ? "" : "disabled"}>
                  Buy 1
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="2" ${state.cash >= p.buy * 2 ? "" : "disabled"}>
                  Buy 2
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
              <h2>Level 4, Phase 4 (Phase 19): Respond to Seasonal Demand</h2>
              <p>Current Season: <strong>${cur.emoji} ${cur.name}</strong> (Season #${state.seasonsPassed}) • Buy off-season discounts and sell during peak season!</p>
            </div>
            <button id="btn-next-season" class="btn btn-primary">⏭️ Advance to ${nxt.emoji} ${nxt.name}</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Seasonal Industrial Market</h3>
                <span class="stage-subtitle">Next Peak: <strong>${nextPeakGood.emoji} ${nextPeakGood.name}</strong></span>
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
                💡 <strong>Seasonal Tip:</strong> <strong>${nextPeakGood.emoji} ${nextPeakGood.name}</strong> peaks next season (${nxt.emoji} ${nxt.name}). Stock up before advancing!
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

        api.container.querySelector("#btn-next-season").addEventListener("click", nextSeason);
      }

      render();
      return () => {};
    },
  });
})();
