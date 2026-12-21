
import { CONFIG } from "../config.js";

export class NanoforgeDatabase {
    constructor() {
        this.database = null;
    }

    async open() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(
                CONFIG.DATABASE_NAME,
                CONFIG.DATABASE_VERSION
            );

            request.onupgradeneeded = event => {
                const db = event.target.result;

                if (!db.objectStoreNames.contains("project")) {
                    db.createObjectStore("project");
                }

                if (!db.objectStoreNames.contains("blueprints")) {
                    db.createObjectStore("blueprints", {
                        keyPath: "id"
                    });
                }
            };

            request.onsuccess = () => {
                this.database = request.result;
                resolve(this.database);
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }

    async save(key, value) {
        const db = this.database;

        if (!db) throw new Error("Database is not open.");

        return new Promise((resolve, reject) => {
            const transaction = db.transaction("project", "readwrite");

            transaction.objectStore("project").put(
                structuredClone(value),
                key
            );

            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
        });
    }

    async load(key) {
        const db = this.database;

        if (!db) throw new Error("Database is not open.");

        return new Promise((resolve, reject) => {
            const transaction = db.transaction("project", "readonly");
            const request = transaction.objectStore("project").get(key);

            request.onsuccess = () => resolve(request.result ?? null);
            request.onerror = () => reject(request.error);
        });
    }

    async saveBlueprint(blueprint) {
        const db = this.database;

        if (!db) throw new Error("Database is not open.");

        return new Promise((resolve, reject) => {
            const transaction = db.transaction("blueprints", "readwrite");

            transaction.objectStore("blueprints").put(blueprint);

            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
        });
    }

    async getBlueprints() {
        const db = this.database;

        if (!db) throw new Error("Database is not open.");

        return new Promise((resolve, reject) => {
            const transaction = db.transaction("blueprints", "readonly");
            const request = transaction.objectStore("blueprints").getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
}
