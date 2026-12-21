const DB_NAME = "nanoforge-vault";
const DB_VERSION = 1;
const STORE = "world";
const KEY = "state";
const FALLBACK = "nanoforge-state-v1";

const initial = {
  main: 10000000,
  active: 0,
  reserved: 0,
  recovery: 0,
  selected: "Futuristic Sports Car",
  selectedCategory: "vehicles",
  particleColor: "cyan",
  particleSize: 1.5,
  displayMode: "particles",
  history: []
};

function openDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadState() {
  try {
    const db = await openDB();
    const value = await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    if (value) return { ...initial, ...value };
  } catch (error) {
    console.warn("Using local storage fallback:", error.message);
  }
  try {
    const value = JSON.parse(localStorage.getItem(FALLBACK) || "null");
    return value ? { ...initial, ...value } : { ...initial };
  } catch {
    return { ...initial };
  }
}

export async function saveState(state) {
  const safe = { ...state, history: (state.history || []).slice(-80) };
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(safe, KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
    return "indexeddb";
  } catch (error) {
    localStorage.setItem(FALLBACK, JSON.stringify(safe));
    return "local";
  }
}

export function freshState() {
  return { ...initial, history: [] };
}