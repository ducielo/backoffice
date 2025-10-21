// Bus d'événements centralisé pour la communication inter-modules

import { SimpleEventEmitter } from './SimpleEventEmitter';

export class EventBus extends SimpleEventEmitter {
  private static instance: EventBus;
  private subscribers: Map<string, Set<Function>> = new Map();
  private eventHistory: Array<{ event: string; data: any; timestamp: Date }> = [];
  private maxHistorySize: number = 1000;

  private constructor() {
    super();
    this.setMaxListeners(100); // Augmenter la limite des listeners
  }

  public static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  // ===========================================
  // MÉTHODES DE PUBLICATION ET SOUSCRIPTION
  // ===========================================

  public publish(event: string, data?: any): void {
    const eventData = {
      event,
      data,
      timestamp: new Date(),
      source: this.getCallerInfo()
    };

    // Ajouter à l'historique
    this.addToHistory(eventData);

    // Émettre l'événement
    this.emit(event, eventData);

    // Émettre un événement générique pour le monitoring
    this.emit('*', eventData);

    console.log(`EventBus: Événement publié - ${event}`, eventData);
  }

  public subscribe(event: string, callback: Function): () => void {
    // Ajouter le callback à la liste des abonnés
    if (!this.subscribers.has(event)) {
      this.subscribers.set(event, new Set());
    }
    this.subscribers.get(event)!.add(callback);

    // Écouter l'événement
    this.on(event, callback);

    // Retourner une fonction de désabonnement
    return () => {
      this.unsubscribe(event, callback);
    };
  }

  public unsubscribe(event: string, callback: Function): void {
    const eventSubscribers = this.subscribers.get(event);
    if (eventSubscribers) {
      eventSubscribers.delete(callback);
      if (eventSubscribers.size === 0) {
        this.subscribers.delete(event);
      }
    }

    this.removeListener(event, callback);
  }

  public unsubscribeAll(event?: string): void {
    if (event) {
      this.subscribers.delete(event);
      this.removeAllListeners(event);
    } else {
      this.subscribers.clear();
      this.removeAllListeners();
    }
  }

  // ===========================================
  // ÉVÉNEMENTS SYSTÈME SPÉCIALISÉS
  // ===========================================

  public publishSystemEvent(type: 'info' | 'warning' | 'error' | 'critical', message: string, data?: any): void {
    this.publish(`system:${type}`, {
      message,
      level: type,
      ...data
    });
  }

  public publishUserAction(action: string, userId: string, module: string, data?: any): void {
    this.publish('user:action', {
      action,
      userId,
      module,
      data
    });
  }

  public publishDataChange(entity: string, operation: 'create' | 'update' | 'delete', entityId: string, data?: any): void {
    this.publish('data:change', {
      entity,
      operation,
      entityId,
      data
    });
  }

  public publishNotification(type: string, title: string, message: string, recipients?: string[], data?: any): void {
    this.publish('notification:new', {
      type,
      title,
      message,
      recipients,
      data
    });
  }

  // ===========================================
  // ÉVÉNEMENTS MÉTIER SPÉCIALISÉS
  // ===========================================

  public publishTripEvent(event: string, tripId: string, data?: any): void {
    this.publish(`trip:${event}`, {
      tripId,
      ...data
    });
  }

  public publishTicketEvent(event: string, ticketId: string, data?: any): void {
    this.publish(`ticket:${event}`, {
      ticketId,
      ...data
    });
  }

  public publishVehicleEvent(event: string, vehicleId: string, data?: any): void {
    this.publish(`vehicle:${event}`, {
      vehicleId,
      ...data
    });
  }

  public publishDriverEvent(event: string, driverId: string, data?: any): void {
    this.publish(`driver:${event}`, {
      driverId,
      ...data
    });
  }

  public publishAgentEvent(event: string, agentId: string, data?: any): void {
    this.publish(`agent:${event}`, {
      agentId,
      ...data
    });
  }

  // ===========================================
  // GESTION DE L'HISTORIQUE
  // ===========================================

  private addToHistory(eventData: any): void {
    this.eventHistory.push(eventData);
    
    // Maintenir la taille de l'historique
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  public getEventHistory(filter?: {
    event?: string;
    since?: Date;
    limit?: number;
  }): Array<any> {
    let history = [...this.eventHistory];

    if (filter) {
      if (filter.event) {
        history = history.filter(item => item.event === filter.event);
      }
      
      if (filter.since) {
        history = history.filter(item => item.timestamp >= filter.since!);
      }
      
      if (filter.limit) {
        history = history.slice(-filter.limit);
      }
    }

    return history;
  }

  public clearHistory(): void {
    this.eventHistory = [];
  }

  // ===========================================
  // MONITORING ET DEBUGGING
  // ===========================================

  public getSubscriberCount(event?: string): number {
    if (event) {
      return this.subscribers.get(event)?.size || 0;
    }
    
    let total = 0;
    this.subscribers.forEach(subscribers => {
      total += subscribers.size;
    });
    return total;
  }

  public getSubscribedEvents(): string[] {
    return Array.from(this.subscribers.keys());
  }

  public getStats(): {
    totalEvents: number;
    subscribedEvents: number;
    totalSubscribers: number;
    historySize: number;
  } {
    return {
      totalEvents: this.eventHistory.length,
      subscribedEvents: this.subscribers.size,
      totalSubscribers: this.getSubscriberCount(),
      historySize: this.eventHistory.length
    };
  }

  // ===========================================
  // MIDDLEWARE ET INTERCEPTION
  // ===========================================

  public addMiddleware(middleware: (eventData: any) => any): void {
    this.on('*', (eventData) => {
      try {
        middleware(eventData);
      } catch (error) {
        console.error('EventBus: Erreur dans le middleware', error);
      }
    });
  }

  public addEventLogger(): void {
    this.addMiddleware((eventData) => {
      console.log(`[EventBus] ${eventData.event}:`, eventData);
    });
  }

  public addEventPersistence(persistFunction: (eventData: any) => void): void {
    this.addMiddleware((eventData) => {
      try {
        persistFunction(eventData);
      } catch (error) {
        console.error('EventBus: Erreur de persistance', error);
      }
    });
  }

  // ===========================================
  // GESTION DES ERREURS
  // ===========================================

  public onError(callback: (error: Error, eventData?: any) => void): void {
    this.on('error', callback);
  }

  private handleError(error: Error, eventData?: any): void {
    console.error('EventBus: Erreur d\'événement', error, eventData);
    this.emit('error', error, eventData);
  }

  // ===========================================
  // ÉVÉNEMENTS PROGRAMMÉS ET CONDITIONNELS
  // ===========================================

  public scheduleEvent(event: string, data: any, delay: number): NodeJS.Timeout {
    return setTimeout(() => {
      this.publish(event, data);
    }, delay);
  }

  public publishConditional(condition: () => boolean, event: string, data?: any): boolean {
    if (condition()) {
      this.publish(event, data);
      return true;
    }
    return false;
  }

  public once(event: string, callback: Function): void {
    const wrappedCallback = (eventData: any) => {
      callback(eventData);
      this.unsubscribe(event, wrappedCallback);
    };
    
    this.subscribe(event, wrappedCallback);
  }

  // ===========================================
  // GROUPES D'ÉVÉNEMENTS
  // ===========================================

  public createEventGroup(groupName: string): EventGroup {
    return new EventGroup(this, groupName);
  }

  // ===========================================
  // MÉTHODES UTILITAIRES
  // ===========================================

  private getCallerInfo(): string {
    const stack = new Error().stack;
    if (stack) {
      const lines = stack.split('\n');
      // Trouver la ligne qui ne contient pas 'EventBus'
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].includes('EventBus')) {
          return lines[i].trim();
        }
      }
    }
    return 'unknown';
  }

  public destroy(): void {
    this.unsubscribeAll();
    this.clearHistory();
    console.log('EventBus: Bus d\'événements détruit');
  }
}

// ===========================================
// CLASSE GROUPE D'ÉVÉNEMENTS
// ===========================================

export class EventGroup {
  private eventBus: EventBus;
  private groupName: string;
  private events: Set<string> = new Set();

  constructor(eventBus: EventBus, groupName: string) {
    this.eventBus = eventBus;
    this.groupName = groupName;
  }

  public publish(event: string, data?: any): void {
    const fullEvent = `${this.groupName}:${event}`;
    this.events.add(fullEvent);
    this.eventBus.publish(fullEvent, data);
  }

  public subscribe(event: string, callback: Function): () => void {
    const fullEvent = `${this.groupName}:${event}`;
    this.events.add(fullEvent);
    return this.eventBus.subscribe(fullEvent, callback);
  }

  public unsubscribeAll(): void {
    this.events.forEach(event => {
      this.eventBus.unsubscribeAll(event);
    });
    this.events.clear();
  }

  public getEvents(): string[] {
    return Array.from(this.events);
  }
}

// ===========================================
// INSTANCE GLOBALE
// ===========================================

export const eventBus = EventBus.getInstance();