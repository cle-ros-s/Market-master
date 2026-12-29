/**
 * Level 4: Industrial Empire — Phase 2 (Phase 17 overall): Handle Competing Shops
 * Teaches competitive pricing (undercutting vs matching vs premium),
 * marketing campaigns, and capturing market share from rival shops.
 */
(() => {
  const PRODUCTS = [
    { id: "steel", name: "Steel Beams", emoji: "🏗️", cost: 100, rivalMin: 155, rivalMax: 195 },
    { id: "chips", name: "Microchips", emoji: "💾", cost: 210, rivalMin: 325, rivalMax: 395 },
    { id: "bots", name: "Factory Bots", emoji: "🦾", cost: 420, rivalMin: 640, rivalMax: 770 },
  ];

  const STRATEGIES = [
    { id: "undercut", label: "Undercut (-10%)", mult: 0.9, baseSales: 4, shareGain: 8 },
    { id: "match", label: "Match (0%)", mult: 1.0, baseSales: 2, shareGain: 3 },
    { id: "premium", label: "Premium (+10%)", mult: 1.1, baseSales: 1, shareGain: 1 },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  GameEngine.registerPhase({
    level: 4,
    levelName: "Industrial Empire",
    phase: 2,
    title: "Handle Competing Shops",
    mount(api) {
      const state = {
        cash: 1200,
        round: 1,
        marketShare: 25,
        adActive: false,
        adsLaunched: 0,
        undercutWins: 0,
        completed: false,
        inventory: { steel: 3, chips: 2, bots: 1 },
        rivalPrices: {},
        strategy: { steel: "undercut", chips: "match", bots: "match" },
      };

      function rollRivalPrices() {
        PRODUCTS.forEach((p) => {
          state.rivalPrices[p.id] = randomInt(p.rivalMin, p.rivalMax);
        });
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Win 3 Undercut Price Battles against rival shops",
            progress: `${Math.min(state.undercutWins, 3)} / 3 wins`,
            done: state.undercutWins >= 3,
          },
          {
            text: "Launch at least 1 Brand Ad Campaign ($250)",
            progress: `${Math.min(state.adsLaunched, 1)} / 1 launched`,
            done: state.adsLaunched >= 1,
          },
          {
            text: "Capture 75%+ Market Share",
            progress: `${state.marketShare}% / 75%`,
            done: state.marketShare >= 75,
          },
          {
            text: "Reach $3,200+ Cash",
            progress: `$${state.cash.toLocaleString()} / $3,200`,
            done: state.cash >= 3200,
          },
        ];
      }

      function buyStock(id, qty) {
        if (state.completed) return;
        const p = PRODUCTS.find((x) => x.id === id);
        const total = p.cost * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[id] += qty;
        render();
      }

      function launchAd() {
        if (state.completed || state.adActive) return;
        if (state.cash < 250) {
          api.showToast("Need $250 to launch a Brand Ad Campaign.", "error");
          return;
        }
        state.cash -= 250;
        state.adActive = true;
        state.adsLaunched += 1;
        state.marketShare = Math.min(100, state.marketShare + 10);
        api.showToast("📢 Brand Ad Campaign active! +10% Market Share & +2 demand this round!", "success");
        render();
        checkCompletion();
      }

      function runSalesRound() {
        if (state.completed) return;
        let totalRev = 0;
        let totalSold = 0;
        let shareDelta = 0;

        PRODUCTS.forEach((p) => {
          const strat = STRATEGIES.find((s) => s.id === state.strategy[p.id]);
          const myPrice = Math.round(state.rivalPrices[p.id] * strat.mult);
          const demand = strat.baseSales + (state.adActive ? 2 : 0);
          const sold = Math.min(state.inventory[p.id], demand);

          if (sold > 0) {
            state.inventory[p.id] -= sold;
            totalRev += sold * myPrice;
            totalSold += sold;
            shareDelta += strat.shareGain;
            if (strat.id === "undercut") state.undercutWins += 1;
          }
        });

        state.cash += totalRev;
        state.marketShare = Math.min(100, state.marketShare + shareDelta);
        state.adActive = false;
        state.round += 1;
        rollRivalPrices();

        if (totalSold > 0) {
          api.showToast(`Round finished! Sold ${totalSold} unit(s) for +$${totalRev.toLocaleString()} (+${shareDelta}% Market Share).`, "success");
        } else {
          api.showToast("No stock sold this round! Restock your shelves first.", "warn");
        }

        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You outmaneuvered Apex Corp & IronWorks Co. and dominated the market with 75%+ share!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Market Share", value: `${state.marketShare}%` },
              { label: "Undercut Wins", value: `${state.undercutWins}` },
              { label: "Rounds Played", value: `Round ${state.round}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const cardsHtml = PRODUCTS.map((p) => {
          const rival = state.rivalPrices[p.id];
          const strat = STRATEGIES.find((s) => s.id === state.strategy[p.id]);
          const myPrice = Math.round(rival * strat.mult);
          const margin = myPrice - p.cost;

          const stratBtns = STRATEGIES.map(
            (s) => `
              <button class="btn btn-sm ${state.strategy[p.id] === s.id ? "btn-primary" : "btn-secondary"}" data-strat="${p.id}" data-val="${s.id}">
                ${s.id === "undercut" ? "-10%" : s.id === "match" ? "Match" : "+10%"}
              </button>`
          ).join("");

          return `
            <div class="resource-card ${state.strategy[p.id] === "undercut" ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${p.emoji}</span>
                  <div>
                    <div class="resource-name">${p.name}</div>
                    <div class="resource-owned">Stock: ${state.inventory[p.id]} • Cost: $${p.cost}</div>
                  </div>
                </div>
                <span class="price-badge badge-fair">Rival: $${rival}</span>
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">Your Price</span>
                  <div class="price-current" style="color:var(--primary)">$${myPrice}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Margin / Unit</span>
                  <div class="price-current">+$${margin}</div>
                </div>
              </div>

              <div class="buy-controls">${stratBtns}</div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${p.id}" data-qty="1" ${state.cash >= p.cost ? "" : "disabled"}>
                  Restock +1 ($${p.cost})
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${p.id}" data-qty="3" ${state.cash >= p.cost * 3 ? "" : "disabled"}>
                  Restock +3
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
              <h2>Level 4, Phase 2 (Phase 17): Handle Competing Shops</h2>
              <p>Round ${state.round} • Rival shops <strong>Apex Corp</strong> & <strong>IronWorks Co.</strong> are adjusting prices. Set your pricing strategy and capture market share!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-ad" class="btn btn-secondary" ${state.adActive || state.cash < 250 ? "disabled" : ""}>
                ${state.adActive ? "📢 Ad Active (+2 Demand)" : "📢 Launch Ad ($250)"}
              </button>
              <button id="btn-run-round" class="btn btn-primary">⚔️ Run Sales Round</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Market Share: ${state.marketShare}% / 75% Goal</h3>
                <span class="stage-subtitle">Rivals: ${100 - state.marketShare}%</span>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill" style="width:${state.marketShare}%"></div>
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
                💡 <strong>Competition Tip:</strong> Set pricing to <strong>-10% (Undercut)</strong> on stocked products to sell up to 4 units per round and rapidly steal +8% Market Share!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-strat]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.strategy[btn.dataset.strat] = btn.dataset.val;
            render();
          });
        });

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyStock(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelector("#btn-ad").addEventListener("click", launchAd);
        api.container.querySelector("#btn-run-round").addEventListener("click", runSalesRound);
      }

      rollRivalPrices();
      render();
      return () => {};
    },
  });
})();
