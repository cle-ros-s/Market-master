/**
 * Level 5: Global Market — Phase 3 (Phase 23 overall): Handle Major Supply Disruptions
 * Teaches navigating global shipping crises (canal blockages, port strikes, typhoons)
 * by using Emergency Airlifts and Global Reroute Plans to profit through disruptions.
 */
(() => {
  const GOODS = [
    { id: "pharma", name: "Bio-Pharma Lots", emoji: "💊", base: 900 },
    { id: "chips", name: "AI Accelerators", emoji: "💾", base: 1400 },
    { id: "cobalt", name: "Refined Cobalt", emoji: "🔋", base: 1100 },
    { id: "optics", name: "Laser Optics", emoji: "🔬", base: 1800 },
  ];

  const CRISES = [
    { title: "Suez Canal Blockage", blocked: ["pharma", "chips"] },
    { title: "Pacific Port Strike", blocked: ["cobalt", "optics"] },
    { title: "Typhoon Alley Closure", blocked: ["chips", "cobalt"] },
    { title: "Global Tariff Shock", blocked: ["pharma", "optics"] },
  ];

  GameEngine.registerPhase({
    level: 5,
    levelName: "Global Market",
    phase: 3,
    title: "Handle Major Supply Disruptions",
    mount(api) {
      const state = {
        cash: 4500,
        round: 1,
        crisisIdx: 0,
        reroutePlan: false,
        airliftsUsed: 0,
        netProfit: 0,
        completed: false,
        inventory: {},
      };

      GOODS.forEach((g) => {
        state.inventory[g.id] = { qty: 0, costBasis: 0 };
      });

      function getCrisis() {
        return CRISES[state.crisisIdx % CRISES.length];
      }

      function getPricing(good) {
        const blocked = getCrisis().blocked.includes(good.id);
        const seaBuy = good.base;
        const airMult = state.reroutePlan ? 1.1 : 1.3;
        const airBuy = Math.round(good.base * airMult);
        const sell = blocked ? Math.round(good.base * 1.95) : Math.round(good.base * 1.2);
        return { blocked, seaBuy, airBuy, sell };
      }

      function getTotalItems() {
        return GOODS.reduce((s, g) => s + state.inventory[g.id].qty, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Use Emergency Airlift (✈️) at least 2 times during a disruption",
            progress: `${Math.min(state.airliftsUsed, 2)} / 2 airlifts`,
            done: state.airliftsUsed >= 2,
          },
          {
            text: "Activate Global Reroute Plan ($2,000) to slash airlift costs",
            progress: state.reroutePlan ? "Active (+10% airlift)" : "Inactive (+30% airlift)",
            done: state.reroutePlan,
          },
          {
            text: "Earn $8,000+ Net Profit",
            progress: `$${state.netProfit.toLocaleString()} / $8,000`,
            done: state.netProfit >= 8000,
          },
          {
            text: "Reach $12,500+ Cash",
            progress: `$${state.cash.toLocaleString()} / $12,500`,
            done: state.cash >= 12500,
          },
        ];
      }

      function buyGood(id, mode) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        const p = getPricing(g);

        if (mode === "sea" && p.blocked) {
          api.showToast(`Sea lane blocked by ${getCrisis().title}! Use Emergency Airlift.`, "error");
          return;
        }

        const price = mode === "air" ? p.airBuy : p.seaBuy;
        if (state.cash < price) {
          api.showToast(`Not enough cash! Need $${price.toLocaleString()}.`, "error");
          return;
        }

        state.cash -= price;
        state.inventory[id].qty += 1;
        state.inventory[id].costBasis += price;

        if (mode === "air") {
          state.airliftsUsed += 1;
          api.showToast(`✈️ Emergency Airlift landed 1× ${g.name} ($${price.toLocaleString()})!`, "success");
        } else {
          api.showToast(`🚢 Sea Freight delivered 1× ${g.name} ($${price.toLocaleString()}).`, "success");
        }

        render();
        checkCompletion();
      }

      function sellAll(id) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        const inv = state.inventory[id];
        if (inv.qty <= 0) return;

        const p = getPricing(g);
        const rev = p.sell * inv.qty;
        const profit = rev - inv.costBasis;
        inv.qty = 0;
        inv.costBasis = 0;
        state.cash += rev;
        state.netProfit += profit;

        api.showToast(
          `Sold ${g.name} for $${rev.toLocaleString()} (${profit >= 0 ? "+" : "-"}$${Math.abs(profit).toLocaleString()} profit).`,
          profit >= 0 ? "success" : "error"
        );
        render();
        checkCompletion();
      }

      function activateReroute() {
        if (state.reroutePlan || state.completed || state.cash < 2000) return;
        state.cash -= 2000;
        state.reroutePlan = true;
        api.showToast("🛡️ Global Reroute Plan active! Emergency Airlift surcharge cut to +10%.", "success");
        render();
        checkCompletion();
      }

      function nextRound() {
        if (state.completed) return;
        state.round += 1;
        state.crisisIdx += 1;
        api.showToast(`Round ${state.round}: ⚠️ ${getCrisis().title} just struck global lanes!`, "warn");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You kept global commerce moving through canal blockages, port strikes, and typhoons!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Net Profit", value: `+$${state.netProfit.toLocaleString()}` },
              { label: "Airlifts Used", value: `${state.airliftsUsed}` },
              { label: "Rounds Survived", value: `Round ${state.round}` },
            ]
          );
        }
      }

      function render() {
        const crisis = getCrisis();
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const cardsHtml = GOODS.map((g) => {
          const inv = state.inventory[g.id];
          const p = getPricing(g);
          const avgCost = inv.qty > 0 ? Math.round(inv.costBasis / inv.qty) : 0;

          return `
            <div class="resource-card ${p.blocked ? "urgent-card" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Owned: ${inv.qty}${inv.qty > 0 ? ` (Avg $${avgCost.toLocaleString()})` : ""}</div>
                  </div>
                </div>
                <span class="price-badge ${p.blocked ? "badge-high" : "badge-fair"}">
                  ${p.blocked ? "🌊 Sea Blocked (+95% Sell)" : "🚢 Sea Open"}
                </span>
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">${p.blocked ? "✈️ Airlift Buy" : "🚢 Sea Buy"}</span>
                  <div class="price-current">$${(p.blocked ? p.airBuy : p.seaBuy).toLocaleString()}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Global Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${p.sell.toLocaleString()}</div>
                </div>
              </div>

              <div class="buy-controls">
                ${
                  p.blocked
                    ? `<button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-mode="air" ${state.cash >= p.airBuy ? "" : "disabled"}>
                        ✈️ Airlift 1
                      </button>`
                    : `<button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-mode="sea" ${state.cash >= p.seaBuy ? "" : "disabled"}>
                        🚢 Sea Buy 1
                      </button>`
                }
                <button class="btn btn-primary btn-sm" data-sell="${g.id}" ${inv.qty >= 1 ? "" : "disabled"}>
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
              <h2>Level 5, Phase 3 (Phase 23): Handle Major Supply Disruptions</h2>
              <p>Round ${state.round} • <strong>⚠️ Active Crisis: ${crisis.title}</strong> • Bypass blocked sea lanes with Emergency Airlifts!</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btn-reroute" class="btn btn-secondary" ${state.reroutePlan || state.cash < 2000 ? "disabled" : ""}>
                ${state.reroutePlan ? "✓ Reroute Plan Active" : "🛡️ Reroute Plan ($2,000)"}
              </button>
              <button id="btn-next-round" class="btn btn-primary">⏭️ Next Crisis Round</button>
            </div>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Global Crisis Board</h3>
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

              <div class="tip-box">
                💡 <strong>Crisis Tip:</strong> Even with the airlift surcharge, disrupted goods sell at <strong>+95%</strong> — airlifting and selling immediately yields massive profits!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, btn.dataset.mode));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellAll(btn.dataset.sell));
        });

        api.container.querySelector("#btn-reroute").addEventListener("click", activateReroute);
        api.container.querySelector("#btn-next-round").addEventListener("click", nextRound);
      }

      render();
      return () => {};
    },
  });
})();
