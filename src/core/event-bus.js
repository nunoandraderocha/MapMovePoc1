export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(eventName, listener) {
    let listeners = this.listeners.get(eventName);
    if (!listeners) {
      listeners = new Set();
      this.listeners.set(eventName, listeners);
    }

    listeners.add(listener);
    return () => this.off(eventName, listener);
  }

  off(eventName, listener) {
    const listeners = this.listeners.get(eventName);
    if (!listeners) return;

    listeners.delete(listener);
    if (listeners.size === 0) this.listeners.delete(eventName);
  }

  emit(eventName, payload) {
    const listeners = this.listeners.get(eventName);
    if (!listeners) return;

    for (const listener of [...listeners]) {
      listener(payload);
    }
  }
}

export const gameEvents = new EventBus();
