import "./style.css";
import { loadState, saveState, freshState } from "./core/database.js";
import { CommandManager } from "./core/command-manager.js";
import { SwarmEngine } from "./core/engine.js";

const $ = id => document.getElementById(id);
const fmt = n => Number(n).toLocaleString("en-US");
const categories = {
  vehicles: ["Sports Car","Racing Car","Electric Car","Motorcycle","Superbike","Formula Racing Car","Truck","Pickup Truck","Bus","Train","Bullet Train","Submarine","Speedboat","Sailboat","Helicopter","Airplane","Fighter Jet","Cargo Plane","Hovercraft","Space Rover"],
  space: ["Planet","Moon","Saturn","Rocket","Space Station","Satellite","Asteroid","Comet","Galaxy","Nebula","Solar System","Lunar Lander","Space Telescope","Space Probe","Meteor"],
  nature: ["Rose","Sunflower","Tulip","Lotus","Tree","Pine Tree","Bonsai","Cactus","Mushroom","Leaf","Flower","Waterfall","Mountain","Volcano","Crystal"],
  animals: ["Butterfly","Eagle","Dragon","Wolf","Lion","Tiger","Horse","Dolphin","Shark","Whale","Fish","Turtle","Snake","Owl","Phoenix"],
  architecture: ["House","Castle","Skyscraper","Bridge","Tower","Lighthouse","Temple","Palace","Stadium","Pyramid","Windmill","Cabin","Space Colony","Fortress"],
  technology: ["Robot","Android","Computer","Laptop","Smartphone","Drone","Mechanical Arm","Engine","Circuit Board","Server Rack","Artificial Heart","Microchip","Satellite Dish","Power Core","Exoskeleton"],
  fantasy: ["Magic Sword","Shield","Dragon Egg","Wizard Tower","Flying Ship","Crystal Staff","Fantasy Castle","Golem","Fairy House","Treasure Chest","Magic Portal","Ancient Relic","Fantasy Helmet","Phoenix Statue","Mythical Beast"],
  objects: ["Chair","Table","Clock","Lamp","Camera","Globe","Key","Crown","Ring","Bottle","Vase","Book","Glasses","Guitar","Chess Piece"],
  abstract: ["Geometric Sphere","Torus Structure","Molecular Chain","Crystal Formation","Helix","Floating Rings","Energy Core","Fractal Sculpture","Polyhedron","Mechanical Sculpture","Orbital Structure","Knot","Lattice","Prism","Infinity Loop"],
  ironman: ["Mark I Prototype","Mark II Silver","Mark III Classic Red Gold","Mark IV Red Gold","Mark V Suitcase Armor","Mark VI Triangle Reactor","Mark VII Avengers Armor","Mark XLII Modular Armor","Mark XLIII Age of Ultron","Mark XLIV Hulkbuster","Mark XLV Ultron Prime","Mark XLVI Civil War","Mark XLVII Homecoming","Mark L Bleeding Edge","Mark LXXXV Endgame","War Machine Armor","Iron Patriot Armor","Rescue Armor"]
};
const modifiers = ["Futuristic","Classic","Miniature","Giant","Armoured","Crystal","Transparent","Mechanical","Cybernetic","Ancient","Advanced","Elegant","Heavy Duty","Lightweight","Stealth","Golden","Silver","Neon","Quantum","Alien","Industrial","Organic","Sculpted","Floating","Reinforced","Modular","High-Tech","Retro","Experimental","Royal"];
const catalogue = [];
for (let i = 0; catalogue.length < 1500; i++) {
  for (const [category, bases] of Object.entries(categories)) {
    if (category === "ironman") {
      for (const name of bases) catalogue.push({ category, base: name, name });
      continue;
    }
    const base = bases[Math.floor(i / modifiers.length) % bases.length];
    const modifier = modifiers[i % modifiers.length];
    catalogue.push({ category, base, name: modifier + " " + base });
    if (catalogue.length >= 1500) break;
  }
}
let state, commands, engine, currentAmount = 2500, selectedName = "Futuristic Sports Car", filterCategory = "all", visibleItems = [];
let saveTimer;

$("app").innerHTML = `
  <header class="topbar">
    <a class="brand" href="#" aria-label="Nanoforge home"><span class="brand-mark">N</span><span>NANOFORGE<small>SWARM FOUNDRY // GEN 09</small></span></a>
    <div class="top-status"><span class="pulse"></span> SYSTEM OPERATIONAL <i></i> <span id="clock">--:--:--</span></div>
    <button class="icon-button" id="resetView" title="Reset camera">⌖</button>
  </header>
  <main class="workspace">
    <aside class="sidebar">
      <div class="side-tabs"><button class="tab active" data-tab="forge">FORGE</button><button class="tab" data-tab="vaults">VAULTS</button><button class="tab" data-tab="logs">LOG</button></div>
      <section class="tab-panel active" id="tab-forge">
        <div class="eyebrow">01 / CENTRAL SWARM</div><h1>Construction Bay</h1><p class="muted">Configure a swarm, select a blueprint and form a physical silhouette in the chamber.</p>
        <div class="metric-card"><div class="metric-top"><span>MAIN VAULT BALANCE</span><span class="live-tag">● LIVE</span></div><strong id="mainBalance">10,000,000</strong><div class="metric-foot"><span>UNIT RESERVE</span><span>10M CAPACITY</span></div></div>
        <div class="mini-metrics"><div><span>DEPLOYED</span><b id="activeBalance">0</b></div><div><span>RESERVED</span><b id="reservedBalance">0</b></div></div>
        <div class="section-head"><span>SWARM DEPLOYMENT</span><span class="hint">01</span></div>
        <label class="field-label" for="amount">UNITS TO WITHDRAW <b id="amountText">2,500</b></label>
        <input id="amount" type="number" min="1" max="10000000" step="1" value="2500" />
        <input id="amountRange" type="range" min="100" max="1000000" step="100" value="2500" />
        <div class="quick-picks"><button data-amount="500">500</button><button data-amount="2500">2.5K</button><button data-amount="10000">10K</button><button data-amount="50000">50K</button><button data-amount="250000">250K</button></div>
        <button class="action primary" id="withdraw">↓ &nbsp; WITHDRAW TO ACTIVE</button>
        <div class="section-head"><span>BLUEPRINT LIBRARY</span><span class="hint">02 / 1500</span></div>
        <input class="search" id="search" placeholder="⌕  Search 1,500 blueprints..." autocomplete="off" />
        <div class="filter-row"><select id="category"><option value="all">ALL CATEGORIES</option>${Object.keys(categories).map(c=>`<option value="${c}">${c.toUpperCase()}</option>`).join("")}</select><span id="resultCount">1,500 RESULTS</span></div>
        <div class="blueprint-list" id="blueprints"></div>
        <div class="selected-blueprint"><div class="blueprint-icon">◇</div><div><small>SELECTED BLUEPRINT</small><b id="selectedName">Futuristic Sports Car</b></div><span class="selected-dot"></span></div>
        <div class="section-head"><span>CONSTRUCTION CONTROLS</span><span class="hint">03</span></div>
        <button class="action primary" id="assemble">✦ &nbsp; ASSEMBLE OBJECT</button>
        <div class="button-row"><button class="action" id="disperse">RECALL SWARM</button><button class="action" id="pause">PAUSE SWARM</button></div>
        <button class="action subtle" id="returnAll">↶ &nbsp; RETURN DEPLOYED UNITS</button>
        <div class="section-head"><span>PARTICLE CONFIGURATION</span><span class="hint">04</span></div>
        <label class="field-label" for="particleSize">PARTICLE SCALE <b id="sizeValue">1.5×</b></label><input id="particleSize" type="range" min=".6" max="3" step=".1" value="1.5"/>
        <div class="color-options"><button class="swatch active" data-color="cyan" title="Cyan"></button><button class="swatch blue" data-color="blue" title="Blue"></button><button class="swatch purple" data-color="purple" title="Purple"></button><button class="swatch green" data-color="green" title="Green"></button><button class="swatch gold" data-color="gold" title="Gold"></button><button class="swatch rainbow" data-color="rainbow" title="Spectrum">✦</button></div>
        <div class="notice" id="notice" role="status">Vault integrity verified. All units accounted for.</div>
      </section>
      <section class="tab-panel" id="tab-vaults">
        <div class="eyebrow">02 / STORAGE NETWORK</div><h1>Vault Management</h1><p class="muted">Four linked vaults. Every transfer is atomic and the total population is conserved.</p>
        <div class="vault-card main-vault"><span class="vault-symbol">▦</span><div><small>MAIN VAULT</small><b id="vMain">10,000,000</b><em>Available units</em></div></div>
        <div class="vault-card"><span class="vault-symbol">◉</span><div><small>ACTIVE VAULT</small><b id="vActive">0</b><em>Deployed swarm units</em></div></div>
        <div class="vault-card"><span class="vault-symbol">⬡</span><div><small>RESERVED VAULT</small><b id="vReserved">0</b><em>Held for later use</em></div></div>
        <div class="vault-card"><span class="vault-symbol">↺</span><div><small>RECOVERY VAULT</small><b id="vRecovery">0</b><em>Dispersed / recovered units</em></div></div>
        <div class="section-head"><span>RESERVATION TRANSFER</span><span class="hint">05</span></div>
        <label class="field-label" for="reserveAmount">UNITS <b>MAIN → RESERVED</b></label><input id="reserveAmount" type="number" min="1" value="1000"/>
        <button class="action primary" id="reserve">RESERVE UNITS</button>
        <label class="field-label space-top" for="releaseAmount">UNITS <b>RESERVED → ACTIVE</b></label><input id="releaseAmount" type="number" min="1" value="1000"/>
        <button class="action" id="release">RELEASE TO ACTIVE</button>
        <button class="action subtle space-top" id="recover">MOVE ACTIVE TO RECOVERY</button>
        <button class="action subtle" id="returnRecovery">RETURN RECOVERY TO MAIN</button>
        <div class="integrity"><span>POPULATION INTEGRITY</span><b id="integrity">10,000,000 / 10,000,000</b><div class="integrity-bar"><i></i></div><small>Transfers cannot create or destroy units.</small></div>
      </section>
      <section class="tab-panel" id="tab-logs">
        <div class="eyebrow">03 / EVENT STREAM</div><h1>System Log</h1><p class="muted">Recent vault transactions and operator actions.</p><div class="log-list" id="logs"></div>
      </section>
    </aside>
    <section class="viewport">
      <div class="viewport-top"><div><span class="eyebrow">LIVE SIMULATION / 3D CHAMBER</span><h2 id="chamberTitle">MOLECULAR CONSTRUCTION CHAMBER</h2></div><div class="view-actions"><button class="view-mode active" data-mode="particles">PARTICLES</button><button class="view-mode" data-mode="solid">SOLID</button><button class="view-mode" data-mode="wireframe">WIREFRAME</button></div></div>
      <div class="engine-host" id="engineHost"></div>
      <div class="chamber-label"><span class="pulse"></span> CONSTRUCTION FIELD ACTIVE <small>DRAG TO ORBIT · SCROLL TO ZOOM</small></div>
      <div class="object-readout"><small>ACTIVE BLUEPRINT</small><b id="readoutName">NONE</b><span id="readoutUnits">0 UNITS DEPLOYED</span></div>
      <div class="bottom-telemetry"><div><small>VISIBLE MICRO BOTS</small><b id="telemetryCount">0</b></div><div><small>FORMATION</small><b id="formation">IDLE</b></div><div><small>FABRICATION</small><b id="progressReadout">0%</b></div><div><small>VAULT INTEGRITY</small><b class="good">100%</b></div><div><small>RENDER ENGINE</small><b>THREE.JS</b></div></div>
    </section>
  </main>
`;

async function boot() {
  state = await loadState();
  selectedName = state.selected || selectedName;
  commands = new CommandManager(state, next => { state = next; renderBalances(); scheduleSave(); });
  engine = new SwarmEngine($("engineHost"));
  engine.onRecallComplete = () => { $("progressReadout").textContent = "0%"; renderBalances(); };
  engine.onProgress = (progress, mode) => { $("progressReadout").textContent = Math.round(progress * 100) + "%"; if (mode === "formed") $("formation").textContent = "FORMED"; else if (mode === "assemble") $("formation").textContent = "FORMING"; else if (mode === "recall") $("formation").textContent = "RECALLING"; };
  engine.color = state.particleColor || "cyan";
  engine.setSize(state.particleSize || 1.5);
  $("particleSize").value = state.particleSize || 1.5;
  $("sizeValue").textContent = Number(state.particleSize || 1.5).toFixed(1) + "×";
  document.querySelectorAll("[data-color]").forEach(b => b.classList.toggle("active", b.dataset.color === (state.particleColor || "cyan")));
  bindUI();
  renderBalances();
  renderCatalogue();
  renderLogs();
  $("selectedName").textContent = state.selected;
  $("readoutName").textContent = "AWAITING BLUEPRINT";
  $("clock").textContent = new Date().toLocaleTimeString();
  setInterval(() => $("clock").textContent = new Date().toLocaleTimeString(), 1000);
  if (state.active > 0) {
    $("telemetryCount").textContent = fmt(state.active);
    $("readoutUnits").textContent = fmt(Math.min(state.active, 30000)) + " VISIBLE / " + fmt(state.active) + " ACTIVE UNITS";
  }
  notify("Vault online. Select a blueprint to begin.");
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await saveState(state); } catch (e) { notify("Could not persist state: " + e.message, true); }
  }, 180);
}
function notify(message, error = false) {
  const el = $("notice"); el.textContent = message; el.classList.toggle("error", error);
}
function renderBalances() {
  for (const [id, key] of [["mainBalance","main"],["activeBalance","active"],["reservedBalance","reserved"],["vMain","main"],["vActive","active"],["vReserved","reserved"],["vRecovery","recovery"]]) $(id).textContent = fmt(state[key]);
  $("integrity").textContent = fmt(state.main + state.active + state.reserved + state.recovery) + " / 10,000,000";
  $("telemetryCount").textContent = fmt(state.active);
  $("readoutUnits").textContent = engine?.swarm ? fmt(engine.count) + " MICRO BOTS VISIBLE / " + fmt(state.active) + " ACTIVE" : "NOT ASSEMBLED / " + fmt(state.active) + " ACTIVE";
  $("logs").innerHTML = state.history.slice().reverse().slice(0, 40).map(x => `<div class="log-entry"><i></i><div><b>${escapeHTML(x.label)}</b><small>${new Date(x.time).toLocaleString()}</small></div></div>`).join("") || '<div class="empty">No transactions recorded yet.</div>';
}
function renderLogs() { renderBalances(); }
function escapeHTML(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function renderCatalogue() {
  const q = $("search").value.trim().toLowerCase();
  filterCategory = $("category").value;
  visibleItems = catalogue.filter(item => (filterCategory === "all" || item.category === filterCategory) && item.name.toLowerCase().includes(q));
  $("resultCount").textContent = visibleItems.length.toLocaleString() + " RESULTS";
  $("blueprints").innerHTML = visibleItems.slice(0, 100).map((item, i) => `<button class="blueprint-item ${item.name === selectedName ? "chosen" : ""}" data-index="${i}"><span class="bp-glyph">${glyph(item.category)}</span><span>${escapeHTML(item.name)}</span><small>${item.category.toUpperCase()}</small></button>`).join("") || '<div class="empty">No matching blueprints.</div>';
  $("blueprints").querySelectorAll(".blueprint-item").forEach(btn => btn.addEventListener("click", () => selectBlueprint(visibleItems[Number(btn.dataset.index)])));
}
function glyph(category) { return ({vehicles:"▰",space:"◌",nature:"✿",animals:"⌁",architecture:"⌂",technology:"⌘",fantasy:"✧",objects:"◇",abstract:"◈",ironman:"⬡"})[category] || "◇"; }
function selectBlueprint(item) {
  if (!item) return;
  selectedName = item.name;
  state.selected = item.name;
  state.selectedCategory = item.category;
  $("selectedName").textContent = item.name;
  $("readoutName").textContent = item.name.toUpperCase();
  $("chamberTitle").textContent = item.name.toUpperCase() + " / BLUEPRINT";
  renderCatalogue(); scheduleSave();
  notify("Blueprint selected: " + item.name);
}
function bindUI() {
  $("search").addEventListener("input", renderCatalogue);
  $("category").addEventListener("change", renderCatalogue);
  $("amount").addEventListener("input", () => { currentAmount = Math.max(1, Number($("amount").value) || 1); $("amountText").textContent = fmt(currentAmount); if (currentAmount <= 1000000) $("amountRange").value = currentAmount; });
  $("amountRange").addEventListener("input", () => { currentAmount = Number($("amountRange").value); $("amount").value = currentAmount; $("amountText").textContent = fmt(currentAmount); });
  document.querySelectorAll("[data-amount]").forEach(b => b.addEventListener("click", () => { currentAmount = Number(b.dataset.amount); $("amount").value = currentAmount; $("amountRange").value = Math.min(currentAmount, 1000000); $("amountText").textContent = fmt(currentAmount); }));
  $("withdraw").addEventListener("click", () => safe(() => { commands.withdraw($("amount").value); notify(fmt(currentAmount) + " units transferred to Active Vault."); }));
  $("reserve").addEventListener("click", () => safe(() => { commands.reserve($("reserveAmount").value); notify("Units secured in Reserved Vault."); }));
  $("release").addEventListener("click", () => safe(() => { commands.release($("releaseAmount").value); notify("Reserved units released to Active Vault."); }));
  $("recover").addEventListener("click", () => safe(() => { commands.recover(); notify("Recall initiated. Active units transferred to Recovery Vault."); engine.recall(); $("formation").textContent = "RECALLING"; $("readoutUnits").textContent = "RECALLING TO VAULT"; }));
  $("returnRecovery").addEventListener("click", () => safe(() => { const n = state.recovery; commands.transact("Returned " + fmt(n) + " recovery units to Main Vault", s => { s.main += s.recovery; s.recovery = 0; }); notify("Recovery Vault returned to Main Vault."); }));
  $("returnAll").addEventListener("click", () => safe(() => { commands.returnAll(); engine.showVault(); $("formation").textContent = "IDLE"; $("readoutName").textContent = "NONE"; notify("All deployed and recovered units returned to Main Vault."); }));
  $("disperse").addEventListener("click", () => safe(() => { commands.recover(); engine.recall(); $("formation").textContent = "RECALLING"; $("readoutUnits").textContent = "RECALLING TO VAULT"; notify("Swarm recall initiated. Units are returning to the vault."); }));
  $("assemble").addEventListener("click", () => safe(() => {
    if (!state.active) throw new Error("Withdraw units to Active Vault before assembly.");
    const count = engine.construct(selectedName, Math.min(state.active, 30000));
    engine.currentName = selectedName;
    $("formation").textContent = "FORMING";
    $("readoutName").textContent = selectedName.toUpperCase();
    notify("Assembly started: " + fmt(count) + " microbots forming the object. " + fmt(state.active) + " units in Active Vault.");
  }));
  $("pause").addEventListener("click", () => { const paused = engine.pause(); $("pause").textContent = paused ? "RESUME SWARM" : "PAUSE SWARM"; $("formation").textContent = paused ? "PAUSED" : "ACTIVE"; });
  $("particleSize").addEventListener("input", e => { engine.setSize(e.target.value); $("sizeValue").textContent = Number(e.target.value).toFixed(1) + "×"; state.particleSize = Number(e.target.value); scheduleSave(); });
  document.querySelectorAll("[data-color]").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll("[data-color]").forEach(x => x.classList.remove("active")); b.classList.add("active");
    state.particleColor = b.dataset.color; engine.color = b.dataset.color; if (engine.swarm) { engine.setColor(b.dataset.color); engine.currentName = selectedName; } scheduleSave();
  }));
  document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll("[data-mode]").forEach(x => x.classList.remove("active")); b.classList.add("active");
    engine.setMode(b.dataset.mode); state.displayMode = b.dataset.mode; scheduleSave();
    $("formation").textContent = b.dataset.mode.toUpperCase();
  }));
  document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll("[data-tab]").forEach(x => x.classList.toggle("active", x === b));
    document.querySelectorAll(".tab-panel").forEach(x => x.classList.toggle("active", x.id === "tab-" + b.dataset.tab));
  }));
  $("resetView").addEventListener("click", () => { engine.camera.position.set(7,5,9); engine.controls.target.set(0,.3,0); engine.controls.update(); });
}
function safe(fn) {
  try { fn(); renderBalances(); }
  catch (e) { notify(e.message || "Command failed.", true); }
}
window.addEventListener("beforeunload", () => { if (state) saveState(state); if (engine) engine.dispose(); });
boot().catch(error => { console.error(error); $("app").innerHTML = '<div class="fatal"><h1>NANOFORGE FAILED TO START</h1><p>' + escapeHTML(error.message) + '</p><button onclick="location.reload()">RETRY</button></div>'; });