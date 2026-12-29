/**
 * Level 3: Business Expansion — Phase 3 (Phase 13 overall): Manage Transportation Expenses
 * Teaches load consolidation, choosing destination regions, and upgrading delivery
 * vehicles to slash per-unit shipping costs.
 */
(() => {
  const VEHICLES = [
    { id: "van", name: "Delivery Van", emoji: "🚐", cap: 4, tripCost: 40, upgradeCost: 0 },
    { id: "truck", name: "Box Truck", emoji: "🚚", cap: 10, tripCost: 65, upgradeCost: 420 },
    { id: "semi", name: "Freight Semi", emoji: "🚛", cap: 20, tripCost: 95, upgradeCost: 800 },
  ];

  const REGIONS = [
    { id: "north", name: "North District", bonusGood: "coffee", mult: 1.35 },
    { id: "harbor", name: "Harbor Port", bonusGood: "electronics", mult: 1.4 },
    { id: "valley", name: "Tech Valley", bonusGood: "solar", mult: 1.42 },
  ];

  const GOODS = [
    { id: "coffee", name: "Coffee Crates", emoji: "☕", buy: 45, baseSell: 72 },
    { id: "electronics", name: "Audio Gear", emoji: "🎧", buy: 85, baseSell: 132 },
    { id: "solar", name: "Solar Panels", emoji: "⚡", buy: 140, baseSell: 215 },
  ];

  GameEngine.registerPhase({
    level: 3,
    levelName: "Business Expansion",
    phase: 3,
    title: "Manage Transportation Expenses",
    mount(api) {
      const state = {
        cash: 550,
        vehicleIdx: 0,
        selectedRegion: "north",
        netProfit: 0,
        transportSpent: 0,
        fullLoadTrips: 0,
        totalTrips: 0,
        completed: false,
        inventory: { coffee: 0, electronics: 0, solar: 0 },
      };

      function getVehicle() {
        return VEHICLES[state.vehicleIdx];
      }

      function getTotalCargo() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function getSellPrice(goodId, regionId) {
        const g = GOODS.find((x) => x.id === goodId);
        const r = REGIONS.find((x) => x.id === regionId);
        return r.bonusGood === goodId ? Math.round(g.baseSell * r.mult) : g.baseSell;
      }

      function getObjectives() {
        return [
          {
            text: "Upgrade fleet to at least a Box Truck ($420)",
            progress: state.vehicleIdx >= 1 ? `Active: ${getVehicle().name}` : "Current: Delivery Van",
            done: state.vehicleIdx >= 1,
          },
          {
            text: "Complete 2 Full-Load Dispatches (100% vehicle capacity)",
            progress: `${Math.min(state.fullLoadTrips, 2)} / 2 full loads`,
            done: state.fullLoadTrips >= 2,
          },
          {
            text: "Earn $900+ Net Profit (after transport costs)",
            progress: `$${state.netProfit.toLocaleString()} / $900`,
            done: state.netProfit >= 900,
          },
          {
            text: "Reach $1,400+ Cash",
            progress: `$${state.cash.toLocaleString()} / $1,400`,
            done: state.cash >= 1400,
          },
        ];
      }

      function buyGood(id, qty) {
        if (state.completed) return;
        const g = GOODS.find((x) => x.id === id);
        const cap = getVehicle().cap;
        const free = cap - getTotalCargo();
        if (free < qty) {
          api.showToast(`Vehicle loading bay full! Max ${cap} units per trip.`, "warn");
          return;
        }
        const cost = g.buy * qty;
        if (state.cash < cost) {
          api.showToast(`Not enough cash! Need $${cost}.`, "error");
          return;
        }
        state.cash -= cost;
        state.inventory[id] += qty;
        render();
      }

      function dispatchShipment() {
        if (state.completed) return;
        const cargo = getTotalCargo();
        if (cargo <= 0) {
          api.showToast("Load cargo before dispatching a shipment!", "warn");
          return;
        }

        const v = getVehicle();
        if (state.cash < v.tripCost) {
          api.showToast(`Need $${v.tripCost} cash to pay for fuel & driver!`, "error");
          return;
        }

        let revenue = 0;
        let goodsCost = 0;
        GOODS.forEach((g) => {
          const qty = state.inventory[g.id];
          if (qty > 0) {
            revenue += getSellPrice(g.id, state.selectedRegion) * qty;
            goodsCost += g.buy * qty;
            state.inventory[g.id] = 0;
          }
        });

        const tripProfit = revenue - goodsCost - v.tripCost;
        state.cash = state.cash - v.tripCost + revenue;
        state.transportSpent += v.tripCost;
        state.netProfit += tripProfit;
        state.totalTrips += 1;

        const isFull = cargo >= v.cap;
        if (isFull) state.fullLoadTrips += 1;

        const regionName = REGIONS.find((r) => r.id === state.selectedRegion).name;
        api.showToast(
          `${isFull ? "Full-Load " : ""}Shipment to ${regionName} delivered! Net ${tripProfit >= 0 ? "+" : "-"}$${Math.abs(tripProfit)} (Fuel: -$${v.tripCost}).`,
          tripProfit >= 0 ? "success" : "error"
        );

        render();
        checkCompletion();
      }

      function upgradeVehicle() {
        if (state.completed || state.vehicleIdx >= VEHICLES.length - 1) return;
        const next = VEHICLES[state.vehicleIdx + 1];
        if (state.cash < next.upgradeCost) {
          api.showToast(`Need $${next.upgradeCost} to purchase ${next.name}.`, "error");
          return;
        }
        state.cash -= next.upgradeCost;
        state.vehicleIdx += 1;
        api.showToast(`${next.emoji} Upgraded to ${next.name} (${next.cap} cap, $${next.tripCost}/trip)!`, "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "You've mastered logistics & transportation costs — consolidating full loads and scaling your fleet slashes shipping expenses!",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Net Profit", value: `+$${state.netProfit.toLocaleString()}` },
              { label: "Transport Spent", value: `$${state.transportSpent.toLocaleString()}` },
              { label: "Full-Load Trips", value: `${state.fullLoadTrips}` },
            ]
          );
        }
      }

      function render() {
        const v = getVehicle();
        const nextV = VEHICLES[state.vehicleIdx + 1] || null;
        const cargo = getTotalCargo();
        const fillPct = Math.min(100, Math.round((cargo / v.cap) * 100));

        api.updateHud({ cash: state.cash, inventoryCount: cargo });
        const objectives = getObjectives();

        // Estimate current shipment profit
        let estRev = 0;
        let estCost = 0;
        GOODS.forEach((g) => {
          estRev += getSellPrice(g.id, state.selectedRegion) * state.inventory[g.id];
          estCost += g.buy * state.inventory[g.id];
        });
        const estNet = cargo > 0 ? estRev - estCost - v.tripCost : 0;

        const regionBtns = REGIONS.map((r) => {
          const bonusItem = GOODS.find((g) => g.id === r.bonusGood);
          return `
            <button class="btn btn-sm ${state.selectedRegion === r.id ? "btn-primary" : "btn-secondary"}" data-region="${r.id}">
              ${r.name} (${bonusItem.emoji} Bonus)
            </button>`;
        }).join("");

        const cardsHtml = GOODS.map((g) => {
          const loaded = state.inventory[g.id];
          const sellPrice = getSellPrice(g.id, state.selectedRegion);
          const isBonus = REGIONS.find((r) => r.id === state.selectedRegion).bonusGood === g.id;
          const free = v.cap - cargo;

          return `
            <div class="resource-card ${isBonus ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${g.emoji}</span>
                  <div>
                    <div class="resource-name">${g.name}</div>
                    <div class="resource-owned">Loaded: ${loaded} units</div>
                  </div>
                </div>
                <span class="price-badge ${isBonus ? "badge-low" : "badge-fair"}">${isBonus ? "🔥 Region Bonus" : "Standard"}</span>
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">Depot Buy</span>
                  <div class="price-current">$${g.buy}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Region Sell</span>
                  <div class="price-current" style="color:var(--primary)">$${sellPrice}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="1" ${free >= 1 && state.cash >= g.buy ? "" : "disabled"}>
                  Load 1 ($${g.buy})
                </button>
                <button class="btn btn-secondary btn-sm" data-buy="${g.id}" data-qty="4" ${free >= 4 && state.cash >= g.buy * 4 ? "" : "disabled"}>
                  Load 4 ($${g.buy * 4})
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
              <h2>Level 3, Phase 3 (Phase 13): Manage Transportation Expenses</h2>
              <p>Active Fleet: <strong>${v.emoji} ${v.name}</strong> (${v.cap} cap • $${v.tripCost}/trip) • Consolidate full loads to cut shipping cost per unit!</p>
            </div>
            ${
              nextV
                ? `<button id="btn-upgrade-fleet" class="btn btn-secondary" ${state.cash >= nextV.upgradeCost ? "" : "disabled"}>
                    ${nextV.emoji} Buy ${nextV.name} ($${nextV.upgradeCost})
                  </button>`
                : `<button class="btn btn-secondary" disabled>✓ Max Fleet Owned</button>`
            }
          </section>

          <div class="stage-grid">
            <section class="panel">
              <div class="panel-header" style="flex-wrap:wrap">
                <h3>Loading Bay: ${cargo} / ${v.cap} units</h3>
                <div style="display:flex;gap:6px;flex-wrap:wrap">${regionBtns}</div>
              </div>

              <div class="capacity-bar-wrap">
                <div class="capacity-bar-fill ${fillPct === 100 ? "" : "warn"}" style="width:${fillPct}%"></div>
              </div>

              <div class="market-grid" style="margin-bottom:16px">${cardsHtml}</div>

              <button id="btn-dispatch" class="btn btn-primary" style="width:100%" ${cargo > 0 && state.cash >= v.tripCost ? "" : "disabled"}>
                ${
                  cargo > 0
                    ? `${v.emoji} Dispatch ${cargo}/${v.cap} Units (Fuel -$${v.tripCost} • Est. Net ${estNet >= 0 ? "+" : "-"}$${Math.abs(estNet)})`
                    : "Load Cargo to Dispatch Shipment"
                }
              </button>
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
                  <h3>Logistics Ledger</h3>
                </div>
                <div class="inventory-list">
                  <div class="inventory-row">
                    <span>Trips Dispatched</span>
                    <strong>${state.totalTrips}</strong>
                  </div>
                  <div class="inventory-row">
                    <span>Transport Costs</span>
                    <strong style="color:var(--danger)">-$${state.transportSpent}</strong>
                  </div>
                  <div class="inventory-row">
                    <span>Net Profit</span>
                    <strong style="color:var(--primary)">+$${state.netProfit}</strong>
                  </div>
                </div>
              </section>

              <div class="tip-box">
                💡 <strong>Logistics Tip:</strong> Always fill your vehicle to <strong>100% capacity</strong> and match the cargo to the selected region's <strong>🔥 Bonus</strong>!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-region]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.selectedRegion = btn.dataset.region;
            render();
          });
        });

        api.container.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => buyGood(btn.dataset.buy, Number(btn.dataset.qty)));
        });

        api.container.querySelector("#btn-dispatch").addEventListener("click", dispatchShipment);

        const fleetBtn = api.container.querySelector("#btn-upgrade-fleet");
        if (fleetBtn) fleetBtn.addEventListener("click", upgradeVehicle);
      }

      render();
      return () => {};
    },
  });
})();
