/**
 * Level 2: City Market — Phase 3 (Phase 8 overall): Complete Two Simultaneous Customer Orders
 * Teaches juggling two active multi-item client orders at once under turn deadlines
 * while managing shared cash and market stock.
 */
(() => {
  const GOODS = [
    { id: "coffee", name: "Roasted Coffee", emoji: "☕", min: 18, max: 26 },
    { id: "chocolate", name: "Craft Chocolate", emoji: "🍫", min: 24, max: 34 },
    { id: "scarves", name: "Silk Scarves", emoji: "🧣", min: 32, max: 44 },
    { id: "perfume", name: "Perfume Bottles", emoji: "🧴", min: 44, max: 58 },
  ];

  const CLIENTS = [
    "Grand Plaza Hotel",
    "Metro Boutique",
    "City Café Guild",
    "Harbor Emporium",
    "Royal Theater",
    "Civic Bakery",
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function createOrder(slotLabel, excludeClient) {
    const clientPool = CLIENTS.filter((c) => c !== excludeClient);
    const client = clientPool[randomInt(0, clientPool.length - 1)];

    // Pick 2 distinct goods
    const shuffled = [...GOODS].sort(() => Math.random() - 0.5);
    const g1 = shuffled[0];
    const g2 = shuffled[1];
    const q1 = randomInt(2, 3);
    const q2 = randomInt(1, 2);

    const estCost = Math.round(((g1.min + g1.max) / 2) * q1 + ((g2.min + g2.max) / 2) * q2);
    const reward = Math.round(estCost * 1.48) + 25;

    return {
      slot: slotLabel,
      client,
      reqs: [
        { id: g1.id, name: g1.name, emoji: g1.emoji, qty: q1 },
        { id: g2.id, name: g2.name, emoji: g2.emoji, qty: q2 },
      ],
      reward,
      turnsLeft: randomInt(4, 5),
      completed: false,
    };
  }

  GameEngine.registerPhase({
    level: 2,
    levelName: "City Market",
    phase: 3,
    title: "Complete Two Simultaneous Customer Orders",
    mount(api) {
      const state = {
        cash: 320,
        turn: 1,
        ordersCompleted: 0,
        simultaneousPairsCleared: 0,
        expiredOrders: 0,
        completed: false,
        inventory: { coffee: 0, chocolate: 0, scarves: 0, perfume: 0 },
        prices: {},
        stock: {},
        orders: [createOrder("Order A", null), createOrder("Order B", null)],
      };

      function rollMarket() {
        GOODS.forEach((g) => {
          state.prices[g.id] = randomInt(g.min, g.max);
          state.stock[g.id] = randomInt(3, 5);
        });
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function canFulfill(order) {
        if (order.completed) return false;
        return order.reqs.every((r) => state.inventory[r.id] >= r.qty);
      }

      function getObjectives() {
        return [
          {
            text: "Clear a full simultaneous pair (both Order A & Order B)",
            progress: `${Math.min(state.simultaneousPairsCleared, 1)} / 1 pair cleared`,
            done: state.simultaneousPairsCleared >= 1,
          },
          {
            text: "Complete 4 total Customer Orders",
            progress: `${Math.min(state.ordersCompleted, 4)} / 4 orders`,
            done: state.ordersCompleted >= 4,
          },
          {
            text: "Reach $620+ Cash",
            progress: `$${state.cash} / $620`,
            done: state.cash >= 620,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        if (!good) return;

        if (state.stock[id] < qty) {
          api.showToast(`Only ${state.stock[id]} ${good.name} in stock this turn.`, "warn");
          return;
        }
        const total = state.prices[id] * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }

        state.cash -= total;
        state.stock[id] -= qty;
        state.inventory[id] += qty;
        api.showToast(`Bought ${qty}× ${good.name} for $${total}.`, "success");
        render();
      }

      function deliverOrder(index) {
        if (state.completed) return;
        const order = state.orders[index];
        if (!order || !canFulfill(order)) return;

        order.reqs.forEach((r) => {
          state.inventory[r.id] -= r.qty;
        });

        state.cash += order.reward;
        state.ordersCompleted += 1;
        order.completed = true;
        api.showToast(`Delivered ${order.slot} to ${order.client} for +$${order.reward}!`, "success");

        // If both simultaneous orders are now done, award a pair clear and spawn a fresh pair
        if (state.orders.every((o) => o.completed)) {
          state.simultaneousPairsCleared += 1;
          api.showToast("Both simultaneous orders cleared! New pair incoming.", "success");
          state.orders = [
            createOrder("Order A", state.orders[0].client),
            createOrder("Order B", state.orders[1].client),
          ];
        }

        render();
        checkCompletion();
      }

      function nextTurn() {
        if (state.completed) return;
        state.turn += 1;
        rollMarket();

        state.orders.forEach((order, idx) => {
          if (order.completed) return;
          order.turnsLeft -= 1;
          if (order.turnsLeft <= 0) {
            state.expiredOrders += 1;
            api.showToast(`${order.slot} (${order.client}) expired! Replaced with a new client.`, "error");
            state.orders[idx] = createOrder(order.slot, order.client);
          }
        });

        api.showToast(`Turn ${state.turn}: Market stock & prices refreshed!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered juggling two simultaneous customer orders under deadline pressure!",
            [
              { label: "Final Cash", value: `$${state.cash}` },
              { label: "Orders Completed", value: `${state.ordersCompleted}` },
              { label: "Pairs Cleared", value: `${state.simultaneousPairsCleared}` },
              { label: "Expired Orders", value: `${state.expiredOrders}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const ordersHtml = state.orders
          .map((order, idx) => {
            if (order.completed) {
              return `
                <div class="resource-card deal-low">
                  <div class="resource-top">
                    <div class="resource-name">✅ ${order.slot}: Delivered!</div>
                    <span class="price-badge badge-low">Done</span>
                  </div>
                  <p class="empty-note">Complete the other active order to unlock the next simultaneous pair.</p>
                </div>
              `;
            }

            const ready = canFulfill(order);
            const urgent = order.turnsLeft <= 1;
            const reqRows = order.reqs
              .map((r) => {
                const have = state.inventory[r.id];
                const met = have >= r.qty;
                return `
                  <div class="inventory-row">
                    <span>${r.emoji} ${r.name}</span>
                    <strong style="color:${met ? "var(--primary)" : "var(--text)"}">${have} / ${r.qty}</strong>
                  </div>`;
              })
              .join("");

            return `
              <div class="resource-card ${ready ? "deal-low" : urgent ? "urgent-card" : ""}">
                <div class="resource-top">
                  <div>
                    <div class="resource-name">${order.slot}: ${order.client}</div>
                    <div class="resource-owned">Reward: <strong style="color:var(--primary)">$${order.reward}</strong></div>
                  </div>
                  <span class="price-badge ${urgent ? "badge-high" : "badge-fair"}">⏱️ ${order.turnsLeft} turn${order.turnsLeft > 1 ? "s" : ""}</span>
                </div>
                <div class="inventory-list">${reqRows}</div>
                <button class="btn btn-primary btn-sm" data-deliver="${idx}" ${ready ? "" : "disabled"}>
                  ${ready ? `Deliver ${order.slot} (+$${order.reward})` : "Gather Required Items"}
                </button>
              </div>
            `;
          })
          .join("");

        const marketHtml = GOODS.map((g) => {
          const price = state.prices[g.id];
          const stock = state.stock[g.id];
          const owned = state.inventory[g.id];

          return `
            <div class="resource-card">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Owned: ${owned} • Stock: ${stock}</div>
                  </div>
                </div>
                <span class="price-current">$${price}</span>
              </div>
              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${stock >= 1 && state.cash >= price ? "" : "disabled"}>
                  Buy 1 ($${price})
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="2" ${stock >= 2 && state.cash >= price * 2 ? "" : "disabled"}>
                  Buy 2 ($${price * 2})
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
              <h2>Level 2, Phase 3 (Phase 8): Two Simultaneous Customer Orders</h2>
              <p>Turn ${state.turn} • Fulfill both active client orders before their timers run out!</p>
            </div>
            <button id="btn-next-turn" class="btn btn-primary">⏭️ Next Turn (Restock Market)</button>
          </section>

          <div class="stage-grid">
            <div style="display:flex;flex-direction:column;gap:18px">
              <section class="panel">
                <div class="panel-header">
                  <h3>Active Client Orders (2 Simultaneous)</h3>
                  <span class="stage-subtitle">Completed: <strong>${state.ordersCompleted}</strong></span>
                </div>
                <div class="market-grid">${ordersHtml}</div>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>City Supply Market</h3>
                  <span class="stage-subtitle">Stock refreshes each turn</span>
                </div>
                <div class="market-grid">${marketHtml}</div>
              </section>
            </div>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <div class="tip-box">
                💡 <strong>Order Tip:</strong> Deliver the cheaper or more urgent order first to inject its reward cash right back into buying items for the second order!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-deliver]").forEach((btn) => {
          btn.addEventListener("click", () => deliverOrder(Number(btn.dataset.deliver)));
        });

        api.container.querySelector("#btn-next-turn").addEventListener("click", nextTurn);
      }

      rollMarket();
      render();
      return () => {};
    },
  });
})();
