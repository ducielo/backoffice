/**
 * Implémentation simple d'EventEmitter pour l'environnement browser
 * Compatible avec l'API standard Node.js EventEmitter
 */

export interface EventListener {
  (...args: any[]): void;
}

export class SimpleEventEmitter {
  private events: { [key: string]: EventListener[] } = {};
  private maxListeners: number = 10;

  constructor() {
    this.events = {};
  }

  /**
   * Ajoute un listener pour un événement
   */
  on(event: string, listener: EventListener): this {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    
    if (this.events[event].length >= this.maxListeners) {
      console.warn(`Attention: Plus de ${this.maxListeners} listeners pour l'événement '${event}'`);
    }
    
    this.events[event].push(listener);
    return this;
  }

  /**
   * Ajoute un listener qui ne s'exécute qu'une seule fois
   */
  once(event: string, listener: EventListener): this {
    const onceListener = (...args: any[]) => {
      this.off(event, onceListener);
      listener(...args);
    };
    return this.on(event, onceListener);
  }

  /**
   * Émet un événement avec des arguments
   */
  emit(event: string, ...args: any[]): boolean {
    if (!this.events[event] || this.events[event].length === 0) {
      return false;
    }

    // Copier le tableau pour éviter les modifications pendant l'itération
    const listeners = [...this.events[event]];
    
    listeners.forEach(listener => {
      try {
        listener(...args);
      } catch (error) {
        console.error(`Erreur dans le listener pour '${event}':`, error);
        // Émettre une erreur si quelqu'un l'écoute
        if (event !== 'error') {
          this.emit('error', error);
        }
      }
    });

    return true;
  }

  /**
   * Retire un listener spécifique ou tous les listeners d'un événement
   */
  off(event: string, listener?: EventListener): this {
    if (!this.events[event]) {
      return this;
    }

    if (listener) {
      this.events[event] = this.events[event].filter(l => l !== listener);
      if (this.events[event].length === 0) {
        delete this.events[event];
      }
    } else {
      delete this.events[event];
    }

    return this;
  }

  /**
   * Alias pour off() (compatibilité)
   */
  removeListener(event: string, listener: EventListener): this {
    return this.off(event, listener);
  }

  /**
   * Retire tous les listeners d'un événement ou de tous les événements
   */
  removeAllListeners(event?: string): this {
    if (event) {
      delete this.events[event];
    } else {
      this.events = {};
    }
    return this;
  }

  /**
   * Retourne la liste des événements ayant des listeners
   */
  eventNames(): string[] {
    return Object.keys(this.events);
  }

  /**
   * Retourne le nombre de listeners pour un événement
   */
  listenerCount(event: string): number {
    return this.events[event] ? this.events[event].length : 0;
  }

  /**
   * Retourne les listeners d'un événement
   */
  listeners(event: string): EventListener[] {
    return this.events[event] ? [...this.events[event]] : [];
  }

  /**
   * Définit le nombre maximum de listeners par événement
   */
  setMaxListeners(n: number): this {
    this.maxListeners = n;
    return this;
  }

  /**
   * Retourne le nombre maximum de listeners par événement
   */
  getMaxListeners(): number {
    return this.maxListeners;
  }

  /**
   * Ajoute un listener au début de la liste
   */
  prependListener(event: string, listener: EventListener): this {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].unshift(listener);
    return this;
  }

  /**
   * Ajoute un listener once au début de la liste
   */
  prependOnceListener(event: string, listener: EventListener): this {
    const onceListener = (...args: any[]) => {
      this.off(event, onceListener);
      listener(...args);
    };
    return this.prependListener(event, onceListener);
  }

  /**
   * Nettoie toutes les ressources
   */
  destroy(): void {
    this.removeAllListeners();
  }
}