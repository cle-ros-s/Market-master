/**
 * Level 4: Industrial Empire — Phase 1 (Phase 16 overall): Manage Production Facilities
 * Teaches industrial manufacturing: buying raw materials, building production facilities,
 * converting inputs into high-value finished goods, and scaling multi-stage supply chains.
 */
(() => {
  const RAW_MATERIALS = [
    { id: "ore", name: "Raw Ore", emoji: "⛏️", price: 50 },
    { id: "silicon", name: "Silicon Sand", emoji: "🧪", price: 70 },
    { id: "resin", name: "Polymer Resin", emoji: "🛢️", price: 60 },
  ];

  const FACILITIES = [
    {
      id: "steel_mill",
      name: "Steel Mill",
      emoji: "🏭",
      buildCost: 0,
      inputs: { ore: 2 },
      outputId: "steel",
      outputName: "Steel Beams",
      outputEmoji: "🏗️",
      sellPrice: 210,
    },
    {
      id: "chip_foundry",
      name: "Chip Foundry",
      emoji: "🔬",
      buildCost: 600,
      inputs: { silicon: 2, ore: 1 },
      outputId: "chips",
      outputName: "Microchips",
      outputEmoji: "💾",
      sellPrice: 440,
    },
    {
      id: "robotics_plant",
      name: "Robotics Plant",
      emoji: "🤖",
      buildCost: 1100,
      inputs: { resin: 2, chips: 1 },
      outputId: "bots",
      outputName: "Factory Bots",
      outputEmoji: "🦾",
      sellPrice: 920,
    },
  ];

  GameEngine.registerPhase({
    level: 4,
    levelName: "Industrial Empire",
    phase: 1,
    title: "Manage Production Facilities",
    mount(api) {
      const state = {
        cash: 650,
        built: new Set(["steel_mill"]),
        inventory: { ore: 0, silicon: 0, resin: 0, steel: 0, chips: 0, bots: 0 },
        produced: { steel: 0, chips: 0, bots: 0 },
        completed: false,
      };

      function getTotalItems() {
        return Object.values(state.inventory).reduce((s, n) => s + n, 0);
      }

      function canRunFacility(fac) {
        if (!state.built.has(fac.id)) return false;
        return Object.entries(fac.inputs).every(([id, qty]) => state.inventory[id] >= qty);
      }

      function getObjectives() {
        return [
          {
            text: "Produce 3 Steel Beams at the Steel Mill",
            progress: `${Math.min(state.produced.steel, 3)} / 3`,
            done: state.produced.steel >= 3,
          },
          {
            text: "Build Chip Foundry ($600) & produce 2 Microchips",
            progress: `${state.built.has("chip_foundry") ? "Built" : "Locked"} • ${Math.min(state.produced.chips, 2)} / 2`,
            done: state.built.has("chip_foundry") && state.produced.chips >= 2,
          },
          {
            text: "Build Robotics Plant ($1,100) & produce 1 Factory Bot",
            progress: `${state.built.has("robotics_plant") ? "Built" : "Locked"} • ${Math.min(state.produced.bots, 1)} / 1`,
            done: state.built.has("robotics_plant") && state.produced.bots >= 1,
          },
          {
            text: "Reach $2,500+ Cash",
            progress: `$${state.cash.toLocaleString()} / $2,500`,
            done: state.cash >= 2500,
          },
        ];
      }

      function buyRaw(id, qty) {
        if (state.completed) return;
        const mat = RAW_MATERIALS.find((m) => m.id === id);
        const total = mat.price * qty;
        if (state.cash < total) {
          api.showToast(`Not enough cash! Need $${total}.`, "error");
          return;
        }
        state.cash -= total;
        state.inventory[id] += qty;
        render();
      }

      function buildFacility(facId) {
        if (state.completed || state.built.has(facId)) return;
        const fac = FACILITIES.find((f) => f.id === facId);
        if (state.cash < fac.buildCost) {
          api.showToast(`Need $${fac.buildCost.toLocaleString()} to build ${fac.name}.`, "error");
          return;
        }
        state.cash -= fac.buildCost;
        state.built.add(facId);
        api.showToast(`${fac.emoji} Built ${fac.name}! Ready for production.`, "success");
        render();
        checkCompletion();
      }

      function runFacility(facId) {
        if (state.completed) return;
        const fac = FACILITIES.find((f) => f.id === facId);
        if (!canRunFacility(fac)) {
          api.showToast(`Missing required inputs for ${fac.name}.`, "warn");
          return;
        }
        Object.entries(fac.inputs).forEach(([id, qty]) => {
          state.inventory[id] -= qty;
        });
        state.inventory[fac.outputId] += 1;
        state.produced[fac.outputId] += 1;
        api.showToast(`Produced 1× ${fac.outputEmoji} ${fac.outputName}!`, "success");
        render();
        checkCompletion();
      }

      function sellFinished(facId) {
        if (state.completed) return;
        const fac = FACILITIES.find((f) => f.id === facId);
        const qty = state.inventory[fac.outputId];
        if (qty <= 0) return;

        const rev = fac.sellPrice * qty;
        state.inventory[fac.outputId] = 0;
        state.cash += rev;
        api.showToast(`Sold ${qty}× ${fac.outputName} for +$${rev.toLocaleString()}!`, "success");
        render();
        checkCompletion();
      }

      function checkCompletion() {
        const objectives = getObjectives();
        if (!state.completed && objectives.every((o) => o.done)) {
          state.completed = true;
          api.completePhase(
            "Your Industrial Empire is humming! All 3 production facilities are built and turning raw materials into high-value goods.",
            [
              { label: "Final Cash", value: `$${state.cash.toLocaleString()}` },
              { label: "Steel Produced", value: `${state.produced.steel}` },
              { label: "Microchips Produced", value: `${state.produced.chips}` },
              { label: "Factory Bots Produced", value: `${state.produced.bots}` },
            ]
          );
        }
      }

      function render() {
        api.updateHud({ cash: state.cash, inventoryCount: getTotalItems() });
        const objectives = getObjectives();

        const rawHtml = RAW_MATERIALS.map((m) => `
          <div class="inventory-row">
            <span>${m.emoji} <strong>${m.name}</strong> ($${m.price}) • Own: ${state.inventory[m.id]}</span>
            <div style="display:flex;gap:6px">
              <button class="btn btn-secondary btn-sm" data-buy-raw="${m.id}" data-qty="1" ${state.cash >= m.price ? "" : "disabled"}>+1</button>
              <button class="btn btn-secondary btn-sm" data-buy-raw="${m.id}" data-qty="4" ${state.cash >= m.price * 4 ? "" : "disabled"}>+4</button>
            </div>
          </div>
        `).join("");

        const facHtml = FACILITIES.map((fac) => {
          const isBuilt = state.built.has(fac.id);
          const ownedOut = state.inventory[fac.outputId];
          const recipeText = Object.entries(fac.inputs)
            .map(([id, qty]) => `${qty}× ${id}`)
            .join(" + ");

          if (!isBuilt) {
            return `
              <div class="resource-card">
                <div class="resource-top">
                  <div class="resource-title">
                    <span class="resource-emoji">${fac.emoji}</span>
                    <div>
                      <div class="resource-name">${fac.name}</div>
                      <div class="resource-owned">Recipe: ${recipeText} → ${fac.outputName} ($${fac.sellPrice})</div>
                    </div>
                  </div>
                  <span class="price-badge badge-high">Locked</span>
                </div>
                <button class="btn btn-primary btn-sm" data-build="${fac.id}" ${state.cash >= fac.buildCost ? "" : "disabled"}>
                  🏗️ Build Facility ($${fac.buildCost.toLocaleString()})
                </button>
              </div>
            `;
          }

          const ready = canRunFacility(fac);
          return `
            <div class="resource-card ${ready ? "deal-low" : ""}">
              <div class="resource-top">
                <div class="resource-title">
                  <span class="resource-emoji">${fac.emoji}</span>
                  <div>
                    <div class="resource-name">${fac.name}</div>
                    <div class="resource-owned">Recipe: ${recipeText} → ${fac.outputEmoji} ${fac.outputName}</div>
                  </div>
                </div>
                <span class="price-badge badge-low">Active</span>
              </div>

              <div class="price-row">
                <div>
                  <span class="price-meta">In Stock</span>
                  <div class="price-current">${ownedOut}× ${fac.outputEmoji}</div>
                </div>
                <div style="text-align:right">
                  <span class="price-meta">Sell Value</span>
                  <div class="price-current" style="color:var(--primary)">$${fac.sellPrice}</div>
                </div>
              </div>

              <div class="buy-controls">
                <button class="btn btn-secondary btn-sm" data-run="${fac.id}" ${ready ? "" : "disabled"}>
                  ⚙️ Produce 1
                </button>
                <button class="btn btn-primary btn-sm" data-sell="${fac.id}" ${ownedOut >= 1 ? "" : "disabled"}>
                  Sell All ($${ownedOut * fac.sellPrice})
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
              <h2>Level 4, Phase 1 (Phase 16): Manage Production Facilities</h2>
              <p>Buy raw materials, build industrial plants, and convert inputs into high-value finished products!</p>
            </div>
          </section>

          <div class="stage-grid">
            <div style="display:flex;flex-direction:column;gap:18px">
              <section class="panel">
                <div class="panel-header">
                  <h3>🏭 Production Facilities (${state.built.size} / 3 Active)</h3>
                </div>
                <div class="market-grid">${facHtml}</div>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <h3>⛏️ Raw Material Exchange</h3>
                </div>
                <div class="inventory-list">${rawHtml}</div>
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
                💡 <strong>Industrial Tip:</strong> The <strong>Robotics Plant</strong> uses <em>Microchips</em> from your Chip Foundry plus <em>Polymer Resin</em> — keep 1 Microchip in stock instead of selling all of them!
              </div>
            </aside>
          </div>
        `;

        api.container.querySelectorAll("[data-buy-raw]").forEach((btn) => {
          btn.addEventListener("click", () => buyRaw(btn.dataset.buyRaw, Number(btn.dataset.qty)));
        });

        api.container.querySelectorAll("[data-build]").forEach((btn) => {
          btn.addEventListener("click", () => buildFacility(btn.dataset.build));
        });

        api.container.querySelectorAll("[data-run]").forEach((btn) => {
          btn.addEventListener("click", () => runFacility(btn.dataset.run));
        });

        api.container.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => sellFinished(btn.dataset.sell));
        });
      }

      render();
      return () => {};
    },
  });
})();
