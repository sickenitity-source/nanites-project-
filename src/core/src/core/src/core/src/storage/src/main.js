
import { CONFIG } from "./config.js";
import { EventBus } from "./core/event-bus.js";
import { StateManager } from "./core/state-manager.js";
import { CommandManager } from "./core/command-manager.js";
import { NanoforgeEngine } from "./core/engine.js";
import { NanoforgeDatabase } from "./storage/database.js";
import "./style.css";

const events = new EventBus();

const initialState = {
    simulation: {
        active: false,
        elapsed: 0,
        frames: 0
    },

    nanites: {
        population: CONFIG.DEFAULT_POPULATION,
        active: 0,
        idle: CONFIG.DEFAULT_POPULATION
    },

    inventory: {
        total: CONFIG.INITIAL_INVENTORY,
        available: CONFIG.INITIAL_INVENTORY,
        reserved: 0
    },

    operator: {
        authority: CONFIG.OPERATOR_AUTHORITY,
        automation: CONFIG.AUTOMATION_MODE
    }
};

const state = new StateManager(initialState, events);
const commands = new CommandManager(events);
const engine = new NanoforgeEngine(state, events);
const database = new NanoforgeDatabase();

window.NANOFORGE = {
    config: CONFIG,
    events,
    state,
    commands,
    engine,
    database
};

async function initialize() {
    try {
        await database.open();

        const savedState = await database.load("simulation-state");

        if (savedState) {
            state.replace(savedState);
        }
    } catch (error) {
        console.warn("Local storage unavailable:", error);
    }

    document.querySelector("#app").innerHTML = `
        <main class="shell">
            <header class="topbar">
                <div>
                    <div class="eyebrow">NANOTECH SIMULATION PLATFORM</div>
                    <h1>NANOFORGE <span>2.0</span></h1>
                </div>
                <div class="system-status">
                    <span class="status-dot"></span>
                    SYSTEM READY
                </div>
            </header>

            <section class="dashboard">
                <div class="panel hero">
                    <div class="eyebrow">OPERATOR CONTROL</div>
                    <h2>Fabrication chamber</h2>
                    <p>Simulation environment initialized.</p>

                    <div class="controls">
                        <button id="start">START</button>
                        <button id="pause" class="secondary">PAUSE</button>
                        <button id="reset" class="secondary">RESET</button>
                    </div>
                </div>

                <div class="panel">
                    <div class="eyebrow">NANITE POPULATION</div>
                    <div class="metric" id="population">100,000</div>
                    <p>Configured nanites</p>
                </div>

                <div class="panel">
                    <div class="eyebrow">VIRTUAL INVENTORY</div>
                    <div class="metric" id="inventory">10,000,000</div>
                    <p>Available units</p>
                </div>

                <div class="panel">
                    <div class="eyebrow">SIMULATION TIME</div>
                    <div class="metric" id="elapsed">0.0s</div>
                    <p id="engine-status">PAUSED</p>
                </div>
            </section>

            <footer>
                NANOFORGE 2.0 · OPERATOR CONTROL SYSTEM
            </footer>
        </main>
    `;

    document.querySelector("#start").addEventListener("click", () => {
        state.update(s => {
            s.simulation.active = true;
            return s;
        });

        engine.start();
        render();
    });

    document.querySelector("#pause").addEventListener("click", () => {
        engine.pause();

        state.update(s => {
            s.simulation.active = false;
            return s;
        });

        render();
    });

    document.querySelector("#reset").addEventListener("click", () => {
        engine.reset();
        render();
    });

    function render() {
        const current = state.getState();

        document.querySelector("#population").textContent =
            current.nanites.population.toLocaleString();

        document.querySelector("#inventory").textContent =
            current.inventory.available.toLocaleString();

        document.querySelector("#elapsed").textContent =
            current.simulation.elapsed.toFixed(1) + "s";

        document.querySelector("#engine-status").textContent =
            current.simulation.active ? "RUNNING" : "PAUSED";
    }

    events.on("STATE_UPDATED", render);

    setInterval(async () => {
        try {
            await database.save("simulation-state", state.getState());
        } catch (error) {
            console.warn("Save failed:", error);
        }
    }, 5000);

    render();
}

initialize();
