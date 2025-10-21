// Point d'entrée principal du système back-office Karis Continental

export * from './types';
export * from './services/BaseService';
export * from './services/MockDataService';
export * from './services/AdminService';
export * from './services/AgentService';
export * from './services/DriverService';
export * from './services/TripService';
export * from './services/UserService';
export * from './services/VehicleService';
export * from './services/RouteService';
export * from './services/TicketService';
export * from './services/ReportService';

export * from './modules/AdminModule';
export * from './modules/AgentModule';
export * from './modules/DriverModule';

export * from './utils/EventBus';
export * from './utils/Logger';
export * from './utils/SimpleEventEmitter';

// ===========================================
// FACTORY POUR CRÉER LES MODULES
// ===========================================

import { AdminModule } from './modules/AdminModule';
import { AgentModule } from './modules/AgentModule';
import { DriverModule } from './modules/DriverModule';
import { eventBus } from './utils/EventBus';
import { logger, createModuleLogger } from './utils/Logger';

export class BackOfficeFactory {
  private static moduleLogger = createModuleLogger('BackOfficeFactory');

  // ===========================================
  // CRÉATION DES MODULES
  // ===========================================

  public static async createAdminModule(): Promise<AdminModule> {
    try {
      this.moduleLogger.info('Création du module administrateur');
      
      const adminModule = new AdminModule();
      await adminModule.initialize();
      
      this.setupModuleEventLogging(adminModule, 'admin');
      
      this.moduleLogger.info('Module administrateur créé avec succès');
      return adminModule;
    } catch (error) {
      this.moduleLogger.error('Erreur lors de la création du module administrateur', error);
      throw error;
    }
  }

  public static async createAgentModule(agentId: string): Promise<AgentModule> {
    try {
      this.moduleLogger.info('Création du module agent', { agentId });
      
      const agentModule = new AgentModule();
      await agentModule.initialize(agentId);
      
      this.setupModuleEventLogging(agentModule, 'agent', agentId);
      
      this.moduleLogger.info('Module agent créé avec succès', { agentId });
      return agentModule;
    } catch (error) {
      this.moduleLogger.error('Erreur lors de la création du module agent', error, { agentId });
      throw error;
    }
  }

  public static async createDriverModule(driverId: string): Promise<DriverModule> {
    try {
      this.moduleLogger.info('Création du module chauffeur', { driverId });
      
      const driverModule = new DriverModule();
      await driverModule.initialize(driverId);
      
      this.setupModuleEventLogging(driverModule, 'driver', driverId);
      
      this.moduleLogger.info('Module chauffeur créé avec succès', { driverId });
      return driverModule;
    } catch (error) {
      this.moduleLogger.error('Erreur lors de la création du module chauffeur', error, { driverId });
      throw error;
    }
  }

  // ===========================================
  // CONFIGURATION DES MODULES
  // ===========================================

  private static setupModuleEventLogging(module: any, moduleType: string, userId?: string): void {
    // Logging automatique des actions du module
    module.on('action:logged', (logEntry: any) => {
      logger.logUserAction(
        userId || 'system',
        moduleType,
        logEntry.action,
        logEntry.data
      );
    });

    // Propagation des événements vers le bus central
    module.on('*', (eventData: any) => {
      eventBus.publish(`module:${moduleType}:${eventData.event}`, {
        moduleType,
        userId,
        ...eventData
      });
    });
  }

  // ===========================================
  // UTILITAIRES POUR LES DASHBOARDS
  // ===========================================

  public static async initializeForDashboard(role: 'admin' | 'agent' | 'driver', userId: string): Promise<any> {
    try {
      this.moduleLogger.info('Initialisation pour dashboard', { role, userId });

      let module: any;

      switch (role) {
        case 'admin':
          module = await this.createAdminModule();
          break;
        case 'agent':
          module = await this.createAgentModule(userId);
          break;
        case 'driver':
          module = await this.createDriverModule(userId);
          break;
        default:
          throw new Error(`Rôle invalide: ${role}`);
      }

      // Configuration globale pour les dashboards
      this.setupDashboardLogging(role, userId);

      this.moduleLogger.info('Initialisation dashboard complète', { role, userId });
      return module;
    } catch (error) {
      this.moduleLogger.error('Erreur d\'initialisation dashboard', error, { role, userId });
      throw error;
    }
  }

  private static setupDashboardLogging(role: string, userId: string): void {
    // Configuration du logging pour les dashboards
    logger.setLevel(0); // DEBUG pour le développement
    
    // Logging des événements système
    eventBus.subscribe('system:*', (eventData) => {
      logger.logSystemEvent('dashboard', eventData.event, {
        role,
        userId,
        ...eventData.data
      });
    });

    // Logging des erreurs non gérées
    window.addEventListener('error', (event) => {
      logger.error('dashboard', 'Erreur JavaScript non gérée', event.error, {
        role,
        userId,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    });
  }

  // ===========================================
  // GESTION DES CONNEXIONS MULTIPLES
  // ===========================================

  private static activeModules: Map<string, any> = new Map();

  public static getActiveModule(userId: string): any | null {
    return this.activeModules.get(userId) || null;
  }

  public static registerModule(userId: string, module: any): void {
    // Nettoyer l'ancien module s'il existe
    const existingModule = this.activeModules.get(userId);
    if (existingModule) {
      try {
        existingModule.destroy();
      } catch (error) {
        this.moduleLogger.warn('Erreur lors de la destruction de l\'ancien module', { userId });
      }
    }

    this.activeModules.set(userId, module);
    this.moduleLogger.info('Module enregistré', { userId });
  }

  public static unregisterModule(userId: string): void {
    const module = this.activeModules.get(userId);
    if (module) {
      try {
        module.destroy();
      } catch (error) {
        this.moduleLogger.warn('Erreur lors de la destruction du module', { userId });
      }
      this.activeModules.delete(userId);
      this.moduleLogger.info('Module désenregistré', { userId });
    }
  }

  public static getActiveModuleCount(): number {
    return this.activeModules.size;
  }

  public static getActiveUsers(): string[] {
    return Array.from(this.activeModules.keys());
  }

  // ===========================================
  // NETTOYAGE ET MAINTENANCE
  // ===========================================

  public static async cleanup(): Promise<void> {
    try {
      this.moduleLogger.info('Début du nettoyage des modules');

      // Destruction de tous les modules actifs
      for (const [userId, module] of this.activeModules.entries()) {
        try {
          module.destroy();
          this.moduleLogger.info('Module détruit', { userId });
        } catch (error) {
          this.moduleLogger.error('Erreur lors de la destruction du module', error, { userId });
        }
      }

      this.activeModules.clear();

      // Nettoyage du système de logging
      logger.clearOldLogs(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)); // 7 jours

      this.moduleLogger.info('Nettoyage terminé');
    } catch (error) {
      this.moduleLogger.error('Erreur lors du nettoyage', error);
      throw error;
    }
  }

  // ===========================================
  // MONITORING ET STATISTIQUES
  // ===========================================

  public static getSystemStats(): {
    activeModules: number;
    logEntries: any;
    eventBusStats: any;
    memoryUsage?: any;
  } {
    return {
      activeModules: this.activeModules.size,
      logEntries: logger.getStats(),
      eventBusStats: eventBus.getStats(),
      memoryUsage: (performance as any).memory ? {
        used: Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024),
        total: Math.round((performance as any).memory.totalJSHeapSize / 1024 / 1024),
        limit: Math.round((performance as any).memory.jsHeapSizeLimit / 1024 / 1024)
      } : undefined
    };
  }

  public static async generateHealthReport(): Promise<any> {
    const stats = this.getSystemStats();
    const errorReport = logger.getErrorReport();
    
    return {
      timestamp: new Date(),
      system: {
        status: 'healthy', // À déterminer selon les métriques
        ...stats
      },
      errors: errorReport,
      modules: {
        total: this.activeModules.size,
        details: Array.from(this.activeModules.entries()).map(([userId, module]) => ({
          userId,
          type: module.constructor.name,
          initialized: true // À améliorer
        }))
      }
    };
  }
}

// ===========================================
// CONFIGURATION GLOBALE
// ===========================================

export interface BackOfficeConfig {
  apiBaseUrl?: string;
  logLevel?: number;
  maxLogEntries?: number;
  enableEventBusLogging?: boolean;
  enablePerformanceMonitoring?: boolean;
}

export class BackOfficeManager {
  private static config: BackOfficeConfig = {};
  private static isInitialized = false;

  public static initialize(config: BackOfficeConfig = {}): void {
    if (this.isInitialized) {
      logger.warn('BackOfficeManager', 'Déjà initialisé');
      return;
    }

    this.config = { ...config };

    // Configuration du logger
    if (config.logLevel !== undefined) {
      logger.setLevel(config.logLevel);
    }

    if (config.maxLogEntries) {
      logger.setMaxLogs(config.maxLogEntries);
    }

    // Configuration du bus d'événements
    if (config.enableEventBusLogging) {
      eventBus.addEventLogger();
    }

    this.isInitialized = true;
    logger.info('BackOfficeManager', 'Système back-office initialisé', config);
  }

  public static getConfig(): BackOfficeConfig {
    return { ...this.config };
  }

  public static isReady(): boolean {
    return this.isInitialized;
  }

  public static async shutdown(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    logger.info('BackOfficeManager', 'Arrêt du système back-office');
    
    await BackOfficeFactory.cleanup();
    
    eventBus.destroy();
    logger.destroy();
    
    this.isInitialized = false;
    logger.info('BackOfficeManager', 'Système back-office arrêté');
  }
}

// ===========================================
// EXPORT PRINCIPAL
// ===========================================

// Les classes sont déjà exportées ci-dessus, pas besoin de les ré-export
export { eventBus, logger };