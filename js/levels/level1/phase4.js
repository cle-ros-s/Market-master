/**
 * Level 1: Local Market — Phase 4: Respond to Changing Customer Demand
 * Teaches players to read demand events, act on next-round forecasts,
 * buy during Low Demand, and sell during Surging Demand.
 */
(() => {
  const GOODS = [
    { id: "apples", name: "Fresh Apples", emoji: "🍎", base: 10 },
    { id: "wheat", name: "Golden Wheat", emoji: "🌾", base: 15 },
    { id: "cotton", name: "Raw Cotton", emoji: "🧶", base: 24 },
    { id: "pots", name: "Clay Pots", emoji: "🏺", base: 32 },
  ];

  const EVENTS = [
    {
      id: "bakeoff",
      title: "Village Bake-Off",
      desc: "Bakers are paying top dollar for Fresh Apples and Golden Wheat!",
      surge: ["apples", "wheat"],
      low: ["pots"],
    },
    {
      id: "pottery_fair",
      title: "Artisan Pottery Fair",
      desc: "Collectors are lining up for Clay Pots while Raw Cotton sits quiet.",
      surge: ["pots"],
      low: ["cotton", "apples"],
    },
    {
      id: "textile_craze",
      title: "Textile Craze",
      desc: "Tailors are desperate for Raw Cotton! Wheat stalls are discounting.",
      surge: ["cotton"],
      low: ["wheat"],
    },
    {
      id: "harvest_feast",
      title: "Harvest Feast",
      desc: "Families are stocking up on Fresh Apples and Clay Pots for the feast!",
      surge: ["apples", "pots"],
      low: ["cotton"],
    },
    {
      id: "mill_rush",
      title: "Flour Mill Rush",
      desc: "The local mill is buying all Golden Wheat and Raw Cotton sacks!",
      surge: ["wheat", "cotton"],
      low: ["apples"],
    },
  ];

  function pickDifferentEvent(excludeId) {
    const pool = EVENTS.filter((e) => e.id !== excludeId);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  GameEngine.registerPhase({
    level: 1,
    levelName: "Local Market",
    phase: 4,
    title: "Respond to Changing Customer Demand",
    mount(api) {
      const firstEvent = EVENTS[0];
      const state = {
        cash: 180,
        round: 1,
        currentEvent: firstEvent,
        nextEvent: pickDifferentEvent(firstEvent.id),
        surgeSales: 0,
        lowBuys: 0,
        forecastPlays: 0,
        completed: false,
        inventory: { apples: 0, wheat: 0, cotton: 0, pots: 0 },
        // Track items already owned at the start of the round for Forecast Play credit
        roundStartInventory: { apples: 0, wheat: 0, cotton: 0, pots: 0 },
      };

      function getDemandState(id) {
        if (state.currentEvent.surge.includes(id)) return "surge";
        if (state.currentEvent.low.includes(id)) return "low";
        return "normal";
      }

      function getPrices(good) {
        const demand = getDemandState(good.id);
        if (demand === "surge") {
          return {
            buy: Math.round(good.base * 1.35),
            sell: Math.round(good.base * 1.65),
          };
        }
        if (demand === "low") {
          return {
            buy: Math.round(good.base * 0.72),
            sell: Math.round(good.base * 0.8),
          };
        }
        return {
          buy: good.base,
          sell: Math.round(good.base * 1.15),
        };
      }

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getObjectives() {
        return [
          {
            text: "Sell at least 4 items during Surging Demand (🔥)",
            progress: `${Math.min(state.surgeSales, 4)} / 4`,
            done: state.surgeSales >= 4,
          },
          {
            text: "Buy at least 3 items during Low Demand (❄️)",
            progress: `${Math.min(state.lowBuys, 3)} / 3`,
            done: state.lowBuys >= 3,
          },
          {
            text: "Complete 2 Forecast Plays (stock up before a surge)",
            progress: `${Math.min(state.forecastPlays, 2)} / 2`,
            done: state.forecastPlays >= 2,
          },
          {
            text: "Reach $380+ Cash",
            progress: `$${state.cash} / $380`,
            done: state.cash >= 380,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        if (!good) return;

        const { buy } = getPrices(good);
        const total = buy * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }

        state.cash -= total;
        state.inventory[id] += qty;

        const demand = getDemandState(id);
        if (demand === "low") {
          state.lowBuys += qty;
          api.showToast(`Smart buy! Snagged ${qty}× ${good.name} at Low Demand ($${total}).`, "success");
        } else {
          api.showToast(`Bought ${qty}× ${good.name} for $${total}.`, "success");
        }

        render();
        checkCompletion();
      }

      function sellGood(id, qty) {
        if (state.completed) return;
        const good = GOODS.find((g) => g.id === id);
        if (!good || state.inventory[id] < qty) return;

        const { sell } = getPrices(good);
        const revenue = sell * qty;
        const demand = getDemandState(id);

        state.inventory[id] -= qty;
        state.cash += revenue;

        if (demand === "surge") {
          state.surgeSales += qty;
          if (state.roundStartInventory[id] > 0) {
            const credit = Math.min(qty, state.roundStartInventory[id]);
            state.roundStartInventory[id] -= credit;
            state.forecastPlays += credit;
            api.showToast(`Forecast Play! Sold ${qty}× ${good.name} into the surge for +$${revenue}!`, "success");
          } else {
            api.showToast(`Surge sale! Sold ${qty}× ${good.name} for +$${revenue}.`, "success");
          }
        } else {
          api.showToast(`Sold ${qty}× ${good.name} for +$${revenue}.`, "success");
        }

        render();
        checkCompletion();
      }

      function nextRound() {
        if (state.completed) return;
        state.round += 1;
        state.currentEvent = state.nextEvent;
        state.nextEvent = pickDifferentEvent(state.currentEvent.id);
        state.roundStartInventory = { ...state.inventory };
        api.showToast(`Round ${state.round}: ${state.currentEvent.title} has begun!`, "success");
        render();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered reading customer demand! Buying low and preparing for upcoming surges is how market pros win.",
            [
              { label: "Final Cash", value: `$${state.cash}` },
              { label: "Rounds Played", value: `Round ${state.round}` },
              { label: "Surge Sales", value: `${state.surgeSales}` },
              { label: "Forecast Plays", value: `${state.forecastPlays}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const forecastNames = state.nextEvent.surge
          .map((id) => {
            const g = GOODS.find((x) => x.id === id);
            return `${g.emoji} ${g.name}`;
          })
          .join(" & ");

        const cardsHtml = GOODS.map((good) => {
          const owned = state.inventory[good.id];
          const demand = getDemandState(good.id);
          const { buy, sell } = getPrices(good);

          let badge = `<span class="price-badge badge-fair">📈 Normal</span>`;
          let cardCls = "";
          if (demand === "surge") {
            badge = `<span class="price-badge badge-low">🔥 Surging</span>`;
            cardCls = "deal-low";
          } else if (demand === "low") {
            badge = `<span class="price-badge badge-high">❄️ Low Demand</span>`;
          }

          return `
            <div class="resource-card ${cardCls}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${good.emoji}</span>
                  <div>
                    <div class="resource-name">${good.name}</div>
                    <div class="resource-owned">Owned: ${owned}</div>
                  </div>
                </div>
                ${badge}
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
                <button class="btn btn-secondary btn-sm" data-buy="${good.id}" ${state.cash >= buy ? "" : "disabled"}>
                  Buy 1 ($${buy})
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${good.id}" ${owned >= 1 ? "" : "disabled"}>
                  Sell 1 ($${sell})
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
              <h2>Phase 4: Respond to Changing Customer Demand</h2>
              <p>Round ${state.round} • <strong>${state.currentEvent.title}:</strong> ${state.currentEvent.desc}</p>
            </div>
            <button id="btn-next-round" class="btn btn-primary">⏭️ Next Market Round</button>
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header">
                <h3>Live Demand Board</h3>
                <span class="stage-subtitle">Next Forecast: <strong>${forecastNames}</strong></span>
              </div>
              <div class="market-grid">${cardsHtml}</div>
            </section>

            <aside class="sidebar-stack">
              <section class="panel">
                <div class="panel-header">
                  <h3>Phase 4 Objectives</h3>
                </div>
                <ul class="objective-list">${objectivesHtml}</ul>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>Market Rumor (Next Round)</h3>
                </div>
                <div class="inventory-list">
                  <div class="inventory-row">
                    <span>Upcoming Event</span>
                    <strong>${state.nextEvent.title}</strong>
                  </div>
                  <div class="inventory-row">
                    <span>Expected Surge</span>
                    <strong>${forecastNames}</strong>
                  </div>
                </div>
              </section>

              <div class="tip-box">
                💡 <strong>Merchant Tip:</strong> Stock up on <strong>${forecastNames}</strong> now, then click <em>Next Market Round</em> to sell into the surge for a <strong>Forecast Play</strong>!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, 1));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellGood(btn.dataset.sell, 1));
        });

        api.container.querySelector("#btn-next-round").addEventListener("click", nextRound);
      }

      render();
      return () => {};
    },
  });
})();
