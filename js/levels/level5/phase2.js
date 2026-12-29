/**
 * Level 5: Global Market — Phase 2 (Phase 22 overall): Manage Import and Export Orders
 * Teaches balancing overseas container imports, customs tariffs, customs broker savings,
 * and fulfilling high-value international export orders.
 */
(() => {
  const GOODS = [
    { id: "arabica", name: "Arabica Containers", emoji: "☕", importPrice: 500, tariff: 50 },
    { id: "chips", name: "Semiconductor Crates", emoji: "💾", importPrice: 1100, tariff: 100 },
    { id: "satellites", name: "Satellite Modules", emoji: "🛰️", importPrice: 2200, tariff: 180 },
  ];

  const DESTINATIONS = [
    { flag: "🇩🇪", name: "Germany" },
    { flag: "🇯🇵", name: "Japan" },
    { flag: "🇬🇧", name: "United Kingdom" },
    { flag: "🇸🇬", name: "Singapore" },
    { flag: "🇧🇷", name: "Brazil" },
    { flag: "🇦🇺", name: "Australia" },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function createExportOrder(excludeDest) {
    const destPool = DESTINATIONS.filter((d) => d.name !== excludeDest);
    const dest = destPool[randomInt(0, destPool.length - 1)];
    const g = GOODS[randomInt(0, GOODS.length - 1)];
    const qty = g.importPrice >= 2000 ? randomInt(1, 2) : randomInt(2, 3);
    const payout = Math.round((g.importPrice + g.tariff) * qty * 1.48) + 250;
    return { dest, goodId: g.id, goodName: g.name, emoji: g.emoji, qty, payout };
  }

  GameEngine.registerPhase({
    level: 5,
    levelName: "Global Market",
    phase: 2,
    title: "Manage Import and Export Orders",
    mount(api) {
      const state = {
        cash: 3000,
        brokerHired: false,
        importsDone: 0,
        exportsDone: 0,
        tariffsPaid: 0,
        completed: false,
        inventory: { arabica: 0, chips: 0, satellites: 0 },
        exportOrders: [createExportOrder(null), createExportOrder("Germany")],
      };

      function getTariff(good) {
        return state.brokerHired ? Math.round(good.tariff * 0.5) : good.tariff;
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Complete 4 Import Orders (bring containers through customs)",
            progress: `${Math.min(state.importsDone, 4)} / 4 imports`,
            done: state.importsDone >= 4,
          },
          {
            text: "Fulfill 4 International Export Orders",
            progress: `${Math.min(state.exportsDone, 4)} / 4 exports`,
            done: state.exportsDone >= 4,
          },
          {
            text: "Hire a Customs Broker ($1,200) to cut tariffs by 50%",
            progress: state.brokerHired ? "Hired (-50% tariffs)" : "Not hired",
            done: state.brokerHired,
          },
          {
            text: "Reach $8,500+ Cash",
            progress: `$${state.cash.toLocaleString()} / $8,500`,
            done: state.cash >= 8500,
          },
        ];
      }

      function importGood(id, qty) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        const tariff = getTariff(g) * qty;
        const total = g.importPrice * qty + tariff;

        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()} (incl. $${tariff} tariff).`, "error");
          return;
        }

        state.cash -= total;
        state.tariffsPaid += tariff;
        state.inventory[id] += qty;
        state.importsDone += 1;
        api.showToast(`📥 Imported ${qty}× ${g.name} ($${total.toLocaleString()} incl. $${tariff} tariff).`, "success");
        render();
        checkCompletion();
      }

      function fulfillExport(idx) {
        if (state.completed) return;
        const order = state.exportOrders[idx];
        if (!order || state.inventory[order.goodId] < order.qty) return;

        state.inventory[order.goodId] -= order.qty;
        state.cash += order.payout;
        state.exportsDone += 1;
        api.showToast(`📤 Exported to ${order.dest.flag} ${order.dest.name} for +$${order.payout.toLocaleString()}!`, "success");

        state.exportOrders[idx] = createExportOrder(order.dest.name);
        render();
        checkCompletion();
      }

      function hireBroker() {
        if (state.brokerHired || state.completed) return;
        if (state.cash < 1200) {
          api.showToast("Need $1,200 to hire a Customs Broker.", "error");
          return;
        }
        state.cash -= 1200;
        state.brokerHired = true;
        api.showToast("🛃 Customs Broker hired! All import tariffs cut by 50%.", "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered global import & export logistics — optimizing customs tariffs and shipping worldwide!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Imports Cleared", value: `${state.importsDone}` },
              { label: "Exports Shipped", value: `${state.exportsDone}` },
              { label: "Tariffs Paid", value: `$${state.tariffsPaid.toLocaleString()}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const exportHtml = state.exportOrders
          .map((o, idx) => {
            const have = state.inventory[o.goodId];
            const ready = have >= o.qty;
            return `
              <div class="resource-card ${ready ? "deal-low" : ""}">
                <div class="resource-top">
                  <div class="resource-title">
                    <span class="resource-emoji">${o.dest.flag}</span>
                    <div>
                      <div class="resource-name">Export to ${o.dest.name}</div>
                      <div class="resource-owned">Needs: ${o.qty}× ${o.emoji} ${o.goodName} (Have ${have})</div>
                    </div>
                  </div>
                  <span class="price-badge badge-low">+$${o.payout.toLocaleString()}</span>
                </div>
                <button class="btn btn-primary btn-sm" data-export="${idx}" ${ready ? "" : "disabled"}>
                  ${ready ? `📤 Ship Export (+$${o.payout.toLocaleString()})` : `Import ${o.qty - have} more`}
                </button>
              </div>
            `;
          })
          .join("");

        const importHtml = GOODS.map((g) => {
          const tariff = getTariff(g);
          const unitTotal = g.importPrice + tariff;
          return `
            <div class="resource-card">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">In Port: ${state.inventory[g.id]} • Tariff: $${tariff}</div>
                  </div>
                </div>
                <span class="price-current">$${unitTotal.toLocaleString()}</span>
              </div>
              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-import="${g.id}" data-qty="1" ${state.cash >= unitTotal ? "" : "disabled"}>
                  📥 Import 1
                </button>
                <button class="btn btn-secondary btn-sm" data-import="${g.id}" data-qty="2" ${state.cash >= unitTotal * 2 ? "" : "disabled"}>
                  📥 Import 2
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
              <h2>Level 5, Phase 2 (Phase 22): Manage Import & Export Orders</h2>
              <p>Import overseas containers through customs and fulfill high-paying international export contracts!</p>
            </div>
            <button id="btn-broker" class="btn btn-secondary" ${state.brokerHired || state.cash < 1200 ? "disabled" : ""}>
              ${state.brokerHired ? "✓ Customs Broker Active (-50%)" : "🛃 Hire Customs Broker ($1,200)"}
            </button>
          </section>

          <div class="stage-grid">
            <div style="display:flex;flex-direction:column;gap:18px">
              <section class="panel">
                <div class="panel-header">
                  <h3>📤 Active International Export Orders</h3>
                </div>
                <div class="market-grid">${exportHtml}</div>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>📥 Overseas Import Dock</h3>
                  <span class="stage-subtitle">${state.brokerHired ? "✨ 50% Tariff Discount" : "Standard Customs Tariffs"}</span>
                </div>
                <div class="market-grid">${importHtml}</div>
              </section>
            </div>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-import]").forEach((btn) => {
          btn.addEventListener("click", () => importGood(btn.dataset.import, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-export]").forEach((btn) => {
          btn.addEventListener("click", () => fulfillExport(Number(btn.dataset.export)));
        });

        api.container.querySelector("#btn-broker").addEventListener("click", hireBroker);
      }

      render();
      return () => {};
    },
  });
})();
