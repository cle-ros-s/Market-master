/**
 * Level 4: Industrial Empire — Phase 3 (Phase 18 overall): Manage Multiple Supply Chains
 * Teaches coordinating 3 parallel supply chains with distinct lead times,
 * tracking in-transit shipments, and fulfilling industrial demand.
 */
(() => {
  const CHAINS = [
    { id: "auto", name: "Auto Supply Chain", emoji: "🚗", buy: 180, sell: 310, leadTime: 1 },
    { id: "energy", name: "Energy Supply Chain", emoji: "⚡", buy: 280, sell: 490, leadTime: 2 },
    { id: "aero", name: "Aero Supply Chain", emoji: "✈️", buy: 420, sell: 760, leadTime: 2 },
  ];

  GameEngine.registerPhase({
    level: 4,
    levelName: "Industrial Empire",
    phase: 3,
    title: "Manage Multiple Supply Chains",
    mount(api) {
      const state = {
        cash: 1400,
        turn: 1,
        inventory: { auto: 0, energy: 0, aero: 0 },
        shipments: [], // { chainId, qty, turnsLeft }
        deliveredChains: new Set(),
        peakConcurrentTransit: 0,
        completed: false,
      };

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        const activeChainIds = new Set(state.shipments.map((s) => s.chainId)).size;
        state.peakConcurrentTransit = Math.max(state.peakConcurrentTransit, activeChainIds);

        return [
          {
            text: "Have 2+ different supply chains in transit at the same time",
            progress: `Peak: ${Math.min(state.peakConcurrentTransit, 2)} / 2 parallel chains`,
            done: state.peakConcurrentTransit >= 2,
          },
          {
            text: "Receive & sell goods from all 3 supply chains",
            progress: `${state.deliveredChains.size} / 3 chains`,
            done: state.deliveredChains.size === 3,
          },
          {
            text: "Reach $3,800+ Cash",
            progress: `$${state.cash.toLocaleString()} / $3,800`,
            done: state.cash >= 3800,
          },
        ];
      }

      function orderFromChain(chainId, qty) {
        if (state.completed) return;
        const c = CHAINS.find((x) => x.id === chainId);
        const total = c.buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total.toLocaleString()}.`, "error");
          return;
        }
        state.cash -= total;
        state.shipments.push({ chainId, qty, turnsLeft: c.leadTime });
        api.showToast(`Ordered ${qty}× from ${c.name} (arrives in ${c.leadTime} turn${c.leadTime > 1 ? "s" : ""}).`, "success");
        render();
        checkCompletion();
      }

      function sellChainGoods(chainId) {
        if (state.completed) return;
        const c = CHAINS.find((x) => x.id === chainId);
        const qty = state.inventory[chainId];
        if (qty <= 0) return;

        const rev = c.sell * qty;
        state.inventory[chainId] = 0;
        state.cash += rev;
        state.deliveredChains.add(chainId);
        api.showToast(`Sold ${qty}× ${c.emoji} for +$${rev.toLocaleString()}!`, "success");
        render();
        checkCompletion();
      }

      function nextTurn() {
        if (state.completed) return;
        state.turn += 1;
        let arrivedCount = 0;
        const remaining = [];

        state.shipments.forEach((s) => {
          s.turnsLeft -= 1;
          if (s.turnsLeft <= 0) {
            state.inventory[s.chainId] += s.qty;
            arrivedCount += s.qty;
          } else {
            remaining.push(s);
          }
        });

        state.shipments = remaining;
        api.showToast(
          arrivedCount > 0
            ? `Turn ${state.turn}: ${arrivedCount} unit(s) arrived at your warehouse!`
            : `Turn ${state.turn}: Shipments are moving closer...`,
          "success"
        );
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered managing multiple parallel supply chains — keeping Auto, Energy, and Aero shipments flowing seamlessly!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Turns Taken", value: `Turn ${state.turn}` },
              { label: "Chains Mastered", value: "3 / 3" },
              { label: "Peak Parallel Transit", value: `${state.peakConcurrentTransit} chains` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const cardsHtml = CHAINS.map((c) => {
          const owned = state.inventory[c.id];
          const inTransit = state.shipments
            .filter((s) => s.chainId === c.id)
            .reduce((sum, s) => sum + s.qty, 0);

          return `
            <div class="resource-card ${owned > 0 ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${c.emoji}</span>
                  <div>
                    <div class="resource-name">${c.name}</div>
                    <div class="resource-owned">In Stock: ${owned} • In Transit: ${inTransit}</div>
                  </div>
                </div>
                <span class="price-badge badge-fair">⏱️ ${c.leadTime}t Lead</span>
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">Order Cost</span>
                  <div class="price-current">$${c.buy}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Sell Value</span>
                  <div class="price-current" style="color:var(--primary)">$${c.sell}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-order="${c.id}" data-qty="1" ${state.cash >= c.buy ? "" : "disabled"}>
                  Order 1
                </button>
                <button class="btn btn-secondary btn-sm" data-order="${c.id}" data-qty="2" ${state.cash >= c.buy * 2 ? "" : "disabled"}>
                  Order 2
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${c.id}" ${owned >= 1 ? "" : "disabled"}>
                  Sell All
                </button>
              </div>
            </div>
          `;
        }).join("");

        const transitRows = state.shipments
          .map((s) => {
            const c = CHAINS.find((x) => x.id === s.chainId);
            return `
              <div class="inventory-row">
                <span>${c.emoji} ${s.qty}× ${c.name}</span>
                <strong>${s.turnsLeft} turn${s.turnsLeft > 1 ? "s" : ""}</strong>
              </div>`;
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
              <h2>Level 4, Phase 3 (Phase 18): Manage Multiple Supply Chains</h2>
              <p>Turn ${state.turn} • Coordinate parallel supplier orders with different lead times so your warehouse never sits idle!</p>
            </div>
            <button id="btn-next-turn" class="btn btn-primary">⏭️ Advance Turn (Move Shipments)</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Industrial Supply Chains</h3>
                <span class="stage-subtitle">Orders arrive after lead time</span>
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
                  <h3>🚢 In-Transit Shipments</h3>
                </div>
                <div class="inventory-list">
                  ${transitRows || '<p class="empty-note">No shipments currently in transit.</p>'}
                </div>
              </section>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-order]").forEach((btn) => {
          btn.addEventListener("click", () => orderFromChain(btn.dataset.order, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellChainGoods(btn.dataset.sell));
        });

        api.container.querySelector("#btn-next-turn").addEventListener("click", nextTurn);
      }

      render();
      return () => {};
    },
  });
})();
