
import { CONFIG } from "../config.js";

export class NanoforgeEngine {
    constructor(stateManager, events) {
        this.stateManager = stateManager;
        this.events = events;
        this.running = false;
        this.lastUpdate = 0;
        this.frameId = null;
    }

    start() {
        if (this.running) return;

        this.running = true;
        this.lastUpdate = performance.now();

        this.events.emit("ENGINE_STARTED");
        this.tick();
    }

    pause() {
        this.running = false;

        if (this.frameId !== null) {
            cancelAnimationFrame(this.frameId);
            this.frameId = null;
        }

        this.events.emit("ENGINE_PAUSED");
    }

    tick = () => {
        if (!this.running) return;

        const now = performance.now();
        const delta = Math.min((now - this.lastUpdate) / 1000, 0.1);

        this.lastUpdate = now;

        this.update(delta);

        this.frameId = requestAnimationFrame(this.tick);
    };

    update(delta) {
        this.stateManager.update(state => {
            if (!state.simulation.active) return;

            state.simulation.elapsed += delta;
            state.simulation.frames++;

            return state;
        });
    }

    setPopulation(amount) {
        const population = Math.max(
            0,
            Math.min(CONFIG.MAX_POPULATION, Math.floor(amount))
        );

        this.stateManager.update(state => {
            state.nanites.population = population;
            return state;
        });

        this.events.emit("POPULATION_CHANGED", {
            population
        });
    }

    reset() {
        this.pause();

        this.stateManager.update(state => {
            state.simulation.elapsed = 0;
            state.simulation.frames = 0;
            state.simulation.active = false;
            return state;
        });

        this.events.emit("ENGINE_RESET");
    }
}
