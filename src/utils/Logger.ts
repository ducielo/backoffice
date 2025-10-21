// Système de logging centralisé pour le back-office

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  CRITICAL = 4
}

export interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  module: string;
  action?: string;
  message: string;
  data?: any;
  userId?: string;
  sessionId?: string;
  requestId?: string;
}

export class Logger {
  private static instance: Logger;
  private logs: LogEntry[] = [];
  private maxLogs: number = 10000;
  private currentLevel: LogLevel = LogLevel.INFO;
  private subscribers: Array<(entry: LogEntry) => void> = [];

  private constructor() {}

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  // ===========================================
  // CONFIGURATION
  // ===========================================

  public setLevel(level: LogLevel): void {
    this.currentLevel = level;
  }

  public setMaxLogs(max: number): void {
    this.maxLogs = max;
    this.trimLogs();
  }

  public subscribe(callback: (entry: LogEntry) => void): () => void {
    this.subscribers.push(callback);
    return () => {
      const index = this.subscribers.indexOf(callback);
      if (index > -1) {
        this.subscribers.splice(index, 1);
      }
    };
  }

  // ===========================================
  // MÉTHODES DE LOGGING
  // ===========================================

  public debug(module: string, message: string, data?: any, action?: string): void {
    this.log(LogLevel.DEBUG, module, message, data, action);
  }

  public info(module: string, message: string, data?: any, action?: string): void {
    this.log(LogLevel.INFO, module, message, data, action);
  }

  public warn(module: string, message: string, data?: any, action?: string): void {
    this.log(LogLevel.WARN, module, message, data, action);
  }

  public error(module: string, message: string, error?: Error, data?: any, action?: string): void {
    const logData = {
      ...data,
      error: error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : undefined
    };
    this.log(LogLevel.ERROR, module, message, logData, action);
  }

  public critical(module: string, message: string, error?: Error, data?: any, action?: string): void {
    const logData = {
      ...data,
      error: error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : undefined
    };
    this.log(LogLevel.CRITICAL, module, message, logData, action);
  }

  private log(level: LogLevel, module: string, message: string, data?: any, action?: string): void {
    if (level < this.currentLevel) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      module,
      action,
      message,
      data,
      userId: this.getCurrentUserId(),
      sessionId: this.getCurrentSessionId(),
      requestId: this.getCurrentRequestId()
    };

    this.addEntry(entry);
    this.notifySubscribers(entry);
    this.outputToConsole(entry);
  }

  // ===========================================
  // MÉTHODES SPÉCIALISÉES
  // ===========================================

  public logUserAction(userId: string, module: string, action: string, data?: any): void {
    const entry: LogEntry = {
      timestamp: new Date(),
      level: LogLevel.INFO,
      module,
      action,
      message: `Action utilisateur: ${action}`,
      data,
      userId,
      sessionId: this.getCurrentSessionId(),
      requestId: this.getCurrentRequestId()
    };

    this.addEntry(entry);
    this.notifySubscribers(entry);
  }

  public logSystemEvent(module: string, event: string, data?: any): void {
    this.info(module, `Événement système: ${event}`, data, event);
  }

  public logApiRequest(method: string, url: string, statusCode: number, duration: number, userId?: string): void {
    const level = statusCode >= 400 ? LogLevel.ERROR : LogLevel.INFO;
    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      module: 'api',
      action: 'request',
      message: `${method} ${url} - ${statusCode} (${duration}ms)`,
      data: {
        method,
        url,
        statusCode,
        duration
      },
      userId,
      sessionId: this.getCurrentSessionId(),
      requestId: this.getCurrentRequestId()
    };

    this.addEntry(entry);
    this.notifySubscribers(entry);
  }

  public logDatabaseOperation(operation: string, table: string, duration: number, recordCount?: number): void {
    this.debug('database', `${operation} sur ${table}`, {
      operation,
      table,
      duration,
      recordCount
    }, operation);
  }

  public logAuthEvent(event: string, userId?: string, success: boolean = true, details?: any): void {
    const level = success ? LogLevel.INFO : LogLevel.WARN;
    this.log(level, 'auth', `Événement d'authentification: ${event}`, {
      success,
      ...details
    }, event);
  }

  // ===========================================
  // RECHERCHE ET FILTRAGE
  // ===========================================

  public getLogs(filter?: {
    level?: LogLevel;
    module?: string;
    action?: string;
    userId?: string;
    since?: Date;
    until?: Date;
    limit?: number;
  }): LogEntry[] {
    let filteredLogs = [...this.logs];

    if (filter) {
      if (filter.level !== undefined) {
        filteredLogs = filteredLogs.filter(log => log.level >= filter.level!);
      }

      if (filter.module) {
        filteredLogs = filteredLogs.filter(log => log.module === filter.module);
      }

      if (filter.action) {
        filteredLogs = filteredLogs.filter(log => log.action === filter.action);
      }

      if (filter.userId) {
        filteredLogs = filteredLogs.filter(log => log.userId === filter.userId);
      }

      if (filter.since) {
        filteredLogs = filteredLogs.filter(log => log.timestamp >= filter.since!);
      }

      if (filter.until) {
        filteredLogs = filteredLogs.filter(log => log.timestamp <= filter.until!);
      }

      if (filter.limit) {
        filteredLogs = filteredLogs.slice(-filter.limit);
      }
    }

    return filteredLogs;
  }

  public searchLogs(query: string): LogEntry[] {
    const lowercaseQuery = query.toLowerCase();
    return this.logs.filter(log => 
      log.message.toLowerCase().includes(lowercaseQuery) ||
      log.module.toLowerCase().includes(lowercaseQuery) ||
      (log.action && log.action.toLowerCase().includes(lowercaseQuery))
    );
  }

  // ===========================================
  // STATISTIQUES ET RAPPORTS
  // ===========================================

  public getStats(period: 'hour' | 'day' | 'week' = 'day'): {
    total: number;
    byLevel: Record<string, number>;
    byModule: Record<string, number>;
    errors: number;
    warnings: number;
  } {
    const now = new Date();
    const periodStart = new Date();
    
    switch (period) {
      case 'hour':
        periodStart.setHours(now.getHours() - 1);
        break;
      case 'day':
        periodStart.setDate(now.getDate() - 1);
        break;
      case 'week':
        periodStart.setDate(now.getDate() - 7);
        break;
    }

    const periodLogs = this.logs.filter(log => log.timestamp >= periodStart);

    const stats = {
      total: periodLogs.length,
      byLevel: {} as Record<string, number>,
      byModule: {} as Record<string, number>,
      errors: 0,
      warnings: 0
    };

    periodLogs.forEach(log => {
      // Statistiques par niveau
      const levelName = LogLevel[log.level];
      stats.byLevel[levelName] = (stats.byLevel[levelName] || 0) + 1;

      // Statistiques par module
      stats.byModule[log.module] = (stats.byModule[log.module] || 0) + 1;

      // Compter erreurs et avertissements
      if (log.level >= LogLevel.ERROR) {
        stats.errors++;
      } else if (log.level === LogLevel.WARN) {
        stats.warnings++;
      }
    });

    return stats;
  }

  public getErrorReport(since?: Date): {
    totalErrors: number;
    criticalErrors: number;
    errorsByModule: Record<string, number>;
    recentErrors: LogEntry[];
  } {
    const sinceDate = since || new Date(Date.now() - 24 * 60 * 60 * 1000); // 24h par défaut
    const errors = this.logs.filter(log => 
      log.level >= LogLevel.ERROR && log.timestamp >= sinceDate
    );

    const report = {
      totalErrors: errors.length,
      criticalErrors: errors.filter(log => log.level === LogLevel.CRITICAL).length,
      errorsByModule: {} as Record<string, number>,
      recentErrors: errors.slice(-10) // 10 erreurs les plus récentes
    };

    errors.forEach(error => {
      report.errorsByModule[error.module] = (report.errorsByModule[error.module] || 0) + 1;
    });

    return report;
  }

  // ===========================================
  // EXPORT ET PERSISTANCE
  // ===========================================

  public exportLogs(format: 'json' | 'csv' = 'json', filter?: any): string {
    const logs = this.getLogs(filter);

    if (format === 'csv') {
      const headers = ['timestamp', 'level', 'module', 'action', 'message', 'userId'];
      const csvLines = [headers.join(',')];
      
      logs.forEach(log => {
        const line = [
          log.timestamp.toISOString(),
          LogLevel[log.level],
          log.module,
          log.action || '',
          `"${log.message.replace(/"/g, '""')}"`,
          log.userId || ''
        ].join(',');
        csvLines.push(line);
      });
      
      return csvLines.join('\n');
    }

    return JSON.stringify(logs, null, 2);
  }

  public importLogs(data: string, format: 'json' | 'csv' = 'json'): number {
    let importedLogs: LogEntry[] = [];

    if (format === 'json') {
      try {
        importedLogs = JSON.parse(data);
      } catch (error) {
        throw new Error('Format JSON invalide');
      }
    } else {
      // Implémentation basique du parsing CSV
      const lines = data.split('\n').slice(1); // Ignorer l'en-tête
      importedLogs = lines.map(line => {
        const [timestamp, level, module, action, message, userId] = line.split(',');
        return {
          timestamp: new Date(timestamp),
          level: LogLevel[level as keyof typeof LogLevel],
          module,
          action: action || undefined,
          message: message.replace(/^"|"$/g, '').replace(/""/g, '"'),
          userId: userId || undefined
        } as LogEntry;
      });
    }

    // Validation et ajout des logs
    let imported = 0;
    importedLogs.forEach(log => {
      if (this.isValidLogEntry(log)) {
        this.addEntry(log);
        imported++;
      }
    });

    return imported;
  }

  // ===========================================
  // MÉTHODES UTILITAIRES PRIVÉES
  // ===========================================

  private addEntry(entry: LogEntry): void {
    this.logs.push(entry);
    this.trimLogs();
  }

  private trimLogs(): void {
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
  }

  private notifySubscribers(entry: LogEntry): void {
    this.subscribers.forEach(callback => {
      try {
        callback(entry);
      } catch (error) {
        console.error('Erreur dans un subscriber de logger:', error);
      }
    });
  }

  private outputToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString();
    const level = LogLevel[entry.level];
    const prefix = `[${timestamp}] [${level}] [${entry.module}]`;
    
    const message = entry.action 
      ? `${prefix} ${entry.action}: ${entry.message}`
      : `${prefix} ${entry.message}`;

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(message, entry.data);
        break;
      case LogLevel.INFO:
        console.info(message, entry.data);
        break;
      case LogLevel.WARN:
        console.warn(message, entry.data);
        break;
      case LogLevel.ERROR:
      case LogLevel.CRITICAL:
        console.error(message, entry.data);
        break;
    }
  }

  private getCurrentUserId(): string | undefined {
    // Récupération de l'ID utilisateur depuis le contexte/localStorage
    return localStorage.getItem('karis_user_id') || undefined;
  }

  private getCurrentSessionId(): string | undefined {
    // Récupération de l'ID de session
    return localStorage.getItem('karis_session_id') || undefined;
  }

  private getCurrentRequestId(): string | undefined {
    // Génération ou récupération de l'ID de requête
    return 'req_' + Math.random().toString(36).substr(2, 9);
  }

  private isValidLogEntry(entry: any): boolean {
    return entry &&
           entry.timestamp instanceof Date &&
           typeof entry.level === 'number' &&
           typeof entry.module === 'string' &&
           typeof entry.message === 'string';
  }

  // ===========================================
  // NETTOYAGE ET MAINTENANCE
  // ===========================================

  public clearLogs(): void {
    this.logs = [];
  }

  public clearOldLogs(olderThan: Date): number {
    const initialCount = this.logs.length;
    this.logs = this.logs.filter(log => log.timestamp >= olderThan);
    return initialCount - this.logs.length;
  }

  public destroy(): void {
    this.clearLogs();
    this.subscribers = [];
    console.log('Logger: Système de logging détruit');
  }
}

// ===========================================
// INSTANCE GLOBALE ET UTILITAIRES
// ===========================================

export const logger = Logger.getInstance();

// Fonction utilitaire pour créer un logger spécialisé pour un module
export function createModuleLogger(moduleName: string) {
  return {
    debug: (message: string, data?: any, action?: string) => logger.debug(moduleName, message, data, action),
    info: (message: string, data?: any, action?: string) => logger.info(moduleName, message, data, action),
    warn: (message: string, data?: any, action?: string) => logger.warn(moduleName, message, data, action),
    error: (message: string, error?: Error, data?: any, action?: string) => logger.error(moduleName, message, error, data, action),
    critical: (message: string, error?: Error, data?: any, action?: string) => logger.critical(moduleName, message, error, data, action),
    action: (action: string, message: string, data?: any) => logger.info(moduleName, message, data, action)
  };
}