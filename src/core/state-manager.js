
export class StateManager {
    constructor(initialState, events) {
        this.state = structuredClone(initialState);
        this.events = events;
    }

    getState() {
        return structuredClone(this.state);
    }

    update(updater, event = "STATE_UPDATED") {
        const draft = structuredClone(this.state);

        const result = updater(draft);

        this.state = result ?? draft;

        this.events.emit(event, {
            state: this.getState()
        });

        return this.getState();
    }

    replace(newState) {
        this.state = structuredClone(newState);

        this.events.emit("STATE_REPLACED", {
            state: this.getState()
        });
    }
}
