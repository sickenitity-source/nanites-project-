
export class CommandManager {
    constructor(events) {
        this.events = events;
        this.commands = new Map();
    }

    register(name, handler) {
        if (this.commands.has(name)) {
            throw new Error("Command already exists: " + name);
        }

        this.commands.set(name, handler);
    }

    async execute(name, payload = {}) {
        const command = this.commands.get(name);

        if (!command) {
            throw new Error("Unknown command: " + name);
        }

        this.events.emit("COMMAND_STARTED", {
            name,
            payload
        });

        try {
            const result = await command(payload);

            this.events.emit("COMMAND_COMPLETED", {
                name,
                result
            });

            return result;

        } catch (error) {
            this.events.emit("COMMAND_FAILED", {
                name,
                error: error.message
            });

            throw error;
        }
    }
}
