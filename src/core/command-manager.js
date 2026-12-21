export class CommandManager {
  constructor(state, onChange) {
    this.state = state;
    this.onChange = onChange;
  }

  snapshot() { return { ...this.state, history: [...this.state.history] }; }

  transact(label, operation) {
    const draft = this.snapshot();
    const before = draft.main + draft.active + draft.reserved + draft.recovery;
    operation(draft);
    const after = draft.main + draft.active + draft.reserved + draft.recovery;
    if (before !== after) throw new Error("Vault conservation check failed. Transaction cancelled.");
    for (const key of ["main", "active", "reserved", "recovery"]) {
      if (!Number.isSafeInteger(draft[key]) || draft[key] < 0) throw new Error("Invalid vault balance. Transaction cancelled.");
    }
    draft.history.push({ time: new Date().toISOString(), label });
    this.state = draft;
    this.onChange(this.snapshot());
    return this.snapshot();
  }

  withdraw(amount) {
    const n = Math.floor(Number(amount));
    if (!Number.isSafeInteger(n) || n <= 0) throw new Error("Enter a positive whole-number withdrawal.");
    return this.transact(`Withdrew ${n.toLocaleString()} units`, s => {
      if (n > s.main) throw new Error("Not enough units in Main Vault.");
      s.main -= n; s.active += n;
    });
  }

  reserve(amount) {
    const n = Math.floor(Number(amount));
    if (!Number.isSafeInteger(n) || n <= 0) throw new Error("Enter a positive whole number.");
    return this.transact(`Reserved ${n.toLocaleString()} units`, s => {
      if (n > s.main) throw new Error("Not enough units in Main Vault.");
      s.main -= n; s.reserved += n;
    });
  }

  release(amount) {
    const n = Math.floor(Number(amount));
    if (!Number.isSafeInteger(n) || n <= 0) throw new Error("Enter a positive whole number.");
    return this.transact(`Released ${n.toLocaleString()} reserved units`, s => {
      if (n > s.reserved) throw new Error("Not enough units in Reserved Vault.");
      s.reserved -= n; s.active += n;
    });
  }

  recover() {
    return this.transact("Moved active swarm to Recovery Vault", s => {
      s.recovery += s.active; s.active = 0;
    });
  }

  returnAll() {
    return this.transact("Returned all deployed and recovered units to Main Vault", s => {
      s.main += s.active + s.recovery;
      s.active = 0; s.recovery = 0;
    });
  }
}