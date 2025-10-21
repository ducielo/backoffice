// Module principal de l'administrateur - Orchestration de toutes les fonctionnalités

import { AdminService } from '../services/AdminService';
import { AgentService } from '../services/AgentService';
import { DriverService } from '../services/DriverService';
import { SimpleEventEmitter } from '../utils/SimpleEventEmitter';

export class AdminModule extends SimpleEventEmitter {
  private adminService: AdminService;
  private agentService: AgentService;
  private driverService: DriverService;
  private isInitialized: boolean = false;

  constructor() {
    super();
    this.adminService = new AdminService();
    this.agentService = new AgentService();
    this.driverService = new DriverService();
  }

  // ===========================================
  // INITIALISATION ET CONFIGURATION
  // ===========================================

  async initialize(): Promise<void> {
    try {
      this.emit('initialization:start');
      
      // Configuration des événements
      this.setupEventListeners();
      
      // Chargement des données initiales
      await this.loadInitialData();
      
      this.isInitialized = true;
      this.emit('initialization:complete');
      
      console.log('AdminModule: Initialisation complète');
    } catch (error) {
      this.emit('initialization:error', error);
      throw error;
    }
  }

  private setupEventListeners(): void {
    // Écoute des événements système
    this.on('system:alert', this.handleSystemAlert.bind(this));
    this.on('user:action', this.logUserAction.bind(this));
    this.on('data:changed', this.handleDataChange.bind(this));
  }

  private async loadInitialData(): Promise<void> {
    try {
      const dashboardData = await this.adminService.getDashboardData();
      const systemStatus = await this.adminService.getSystemStatus();
      
      this.emit('data:loaded', { dashboardData, systemStatus });
    } catch (error) {
      console.error('Erreur lors du chargement des données initiales:', error);
      throw error;
    }
  }

  // ===========================================
  // GESTIONNAIRES D'ÉVÉNEMENTS
  // ===========================================

  private handleSystemAlert(alertData: any): void {
    console.log('Alerte système reçue:', alertData);
    // Logique de traitement des alertes système
    this.emit('alert:processed', alertData);
  }

  private logUserAction(actionData: any): void {
    console.log('Action utilisateur:', actionData);
    // Logique de logging des actions utilisateur
    this.emit('action:logged', actionData);
  }

  private handleDataChange(changeData: any): void {
    console.log('Changement de données:', changeData);
    // Logique de traitement des changements de données
    this.emit('data:processed', changeData);
  }

  // ===========================================
  // GESTION GLOBALE DU DASHBOARD
  // ===========================================

  async getDashboardData(): Promise<any> {
    this.ensureInitialized();
    
    try {
      const result = await this.adminService.getDashboardData();
      this.emit('dashboard:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('dashboard:error', error);
      throw error;
    }
  }

  async refreshDashboard(): Promise<void> {
    this.emit('dashboard:refreshing');
    
    try {
      const data = await this.getDashboardData();
      this.emit('dashboard:refreshed', data);
    } catch (error) {
      this.emit('dashboard:refresh-error', error);
      throw error;
    }
  }

  async getSystemStatus(): Promise<any> {
    return await this.adminService.getSystemStatus();
  }

  // ===========================================
  // GESTION DES UTILISATEURS (Admin)
  // ===========================================

  async createUser(userData: any): Promise<any> {
    this.ensureInitialized();
    
    try {
      this.emit('user:creating', userData);
      const result = await this.adminService.createUser(userData);
      
      if (result.success) {
        this.emit('user:created', result.data);
        this.logAction('user_created', { userId: result.data?.id, role: userData.role });
      } else {
        this.emit('user:creation-failed', result.errors);
      }
      
      return result;
    } catch (error) {
      this.emit('user:creation-error', error);
      throw error;
    }
  }

  async updateUser(userId: string, userData: any): Promise<any> {
    try {
      this.emit('user:updating', { userId, userData });
      const result = await this.adminService.updateUser(userId, userData);
      
      if (result.success) {
        this.emit('user:updated', result.data);
        this.logAction('user_updated', { userId });
      }
      
      return result;
    } catch (error) {
      this.emit('user:update-error', error);
      throw error;
    }
  }

  async deleteUser(userId: string): Promise<any> {
    try {
      this.emit('user:deleting', userId);
      const result = await this.adminService.deleteUser(userId);
      
      if (result.success) {
        this.emit('user:deleted', userId);
        this.logAction('user_deleted', { userId });
      }
      
      return result;
    } catch (error) {
      this.emit('user:deletion-error', error);
      throw error;
    }
  }

  async getUserList(params?: any): Promise<any> {
    return await this.adminService.getAllUsers(params);
  }

  // ===========================================
  // GESTION DES VOYAGES (Admin + Agent + Chauffeur)
  // ===========================================

  async createTrip(tripData: any): Promise<any> {
    try {
      this.emit('trip:creating', tripData);
      const result = await this.adminService.createTrip(tripData);
      
      if (result.success) {
        this.emit('trip:created', result.data);
        this.logAction('trip_created', { tripId: result.data?.id });
        
        // Notification aux agents concernés
        await this.notifyAgentsOfNewTrip(result.data);
      }
      
      return result;
    } catch (error) {
      this.emit('trip:creation-error', error);
      throw error;
    }
  }

  async updateTrip(tripId: string, tripData: any): Promise<any> {
    try {
      const result = await this.adminService.updateTrip(tripId, tripData);
      
      if (result.success) {
        this.emit('trip:updated', result.data);
        this.logAction('trip_updated', { tripId });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:update-error', error);
      throw error;
    }
  }

  async startTrip(tripId: string): Promise<any> {
    try {
      const result = await this.adminService.startTrip(tripId);
      
      if (result.success) {
        this.emit('trip:started', result.data);
        this.logAction('trip_started', { tripId });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:start-error', error);
      throw error;
    }
  }

  async completeTrip(tripId: string): Promise<any> {
    try {
      const result = await this.adminService.completeTrip(tripId);
      
      if (result.success) {
        this.emit('trip:completed', result.data);
        this.logAction('trip_completed', { tripId });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:completion-error', error);
      throw error;
    }
  }

  async cancelTrip(tripId: string, reason: string): Promise<any> {
    try {
      const result = await this.adminService.cancelTrip(tripId, reason);
      
      if (result.success) {
        this.emit('trip:cancelled', { tripId, reason });
        this.logAction('trip_cancelled', { tripId, reason });
        
        // Notification aux passagers
        await this.notifyPassengersOfCancellation(tripId, reason);
      }
      
      return result;
    } catch (error) {
      this.emit('trip:cancellation-error', error);
      throw error;
    }
  }

  // ===========================================
  // GESTION DES VÉHICULES (Admin + Agent)
  // ===========================================

  async createVehicle(vehicleData: any): Promise<any> {
    try {
      this.emit('vehicle:creating', vehicleData);
      const result = await this.adminService.createVehicle(vehicleData);
      
      if (result.success) {
        this.emit('vehicle:created', result.data);
        this.logAction('vehicle_created', { vehicleId: result.data?.id });
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:creation-error', error);
      throw error;
    }
  }

  async assignVehicleToDriver(vehicleId: string, driverId: string): Promise<any> {
    try {
      const result = await this.adminService.assignVehicleToDriver(vehicleId, driverId);
      
      if (result.success) {
        this.emit('vehicle:assigned', { vehicleId, driverId });
        this.logAction('vehicle_assigned', { vehicleId, driverId });
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:assignment-error', error);
      throw error;
    }
  }

  async setVehicleMaintenance(vehicleId: string, maintenanceData: any): Promise<any> {
    try {
      const result = await this.adminService.setVehicleMaintenance(vehicleId, maintenanceData);
      
      if (result.success) {
        this.emit('vehicle:maintenance-scheduled', { vehicleId, maintenanceData });
        this.logAction('vehicle_maintenance_scheduled', { vehicleId });
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:maintenance-error', error);
      throw error;
    }
  }

  // ===========================================
  // GESTION DES BILLETS (Admin + Agent)
  // ===========================================

  async createTicket(ticketData: any): Promise<any> {
    try {
      this.emit('ticket:creating', ticketData);
      const result = await this.adminService.createTicket(ticketData);
      
      if (result.success) {
        this.emit('ticket:created', result.data);
        this.logAction('ticket_created', { ticketId: result.data?.id });
      }
      
      return result;
    } catch (error) {
      this.emit('ticket:creation-error', error);
      throw error;
    }
  }

  async checkInTicket(ticketId: string, agentId: string): Promise<any> {
    try {
      const result = await this.adminService.checkInTicket(ticketId, agentId);
      
      if (result.success) {
        this.emit('ticket:checked-in', { ticketId, agentId });
        this.logAction('ticket_checked_in', { ticketId, agentId });
      }
      
      return result;
    } catch (error) {
      this.emit('ticket:checkin-error', error);
      throw error;
    }
  }

  async refundTicket(ticketId: string, reason: string): Promise<any> {
    try {
      const result = await this.adminService.refundTicket(ticketId, reason);
      
      if (result.success) {
        this.emit('ticket:refunded', { ticketId, reason });
        this.logAction('ticket_refunded', { ticketId, reason });
      }
      
      return result;
    } catch (error) {
      this.emit('ticket:refund-error', error);
      throw error;
    }
  }

  // ===========================================
  // ACCÈS AUX FONCTIONNALITÉS AGENT
  // ===========================================

  async getAgentTrips(params?: any): Promise<any> {
    return await this.agentService.getMyTrips(params);
  }

  async getAgentTodayTrips(): Promise<any> {
    return await this.agentService.getTodayTrips();
  }

  async reportTripDelay(tripId: string, delayMinutes: number, reason: string): Promise<any> {
    try {
      const result = await this.agentService.reportTripDelay(tripId, delayMinutes, reason);
      
      if (result.success) {
        this.emit('trip:delay-reported', { tripId, delayMinutes, reason });
        this.logAction('trip_delay_reported', { tripId, delayMinutes });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:delay-report-error', error);
      throw error;
    }
  }

  async reportVehicleIssue(vehicleId: string, issue: any): Promise<any> {
    try {
      const result = await this.agentService.reportVehicleIssue(vehicleId, issue);
      
      if (result.success) {
        this.emit('vehicle:issue-reported', { vehicleId, issue });
        this.logAction('vehicle_issue_reported', { vehicleId });
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:issue-report-error', error);
      throw error;
    }
  }

  // ===========================================
  // ACCÈS AUX FONCTIONNALITÉS CHAUFFEUR
  // ===========================================

  async getDriverTrips(status?: string): Promise<any> {
    return await this.driverService.getMyTrips(status);
  }

  async getDriverTodayTrips(): Promise<any> {
    return await this.driverService.getTodayTrips();
  }

  async updateDriverLocation(location: any): Promise<any> {
    return await this.driverService.updateVehicleLocation(location);
  }

  async recordDriverFuelPurchase(purchase: any): Promise<any> {
    return await this.driverService.recordFuelPurchase(purchase);
  }

  // ===========================================
  // RAPPORTS ET ANALYTICS
  // ===========================================

  async generateReport(type: string, params: any): Promise<any> {
    try {
      this.emit('report:generating', { type, params });
      const result = await this.adminService.generateReport(type, params);
      
      if (result.success) {
        this.emit('report:generated', result.data);
        this.logAction('report_generated', { type });
      }
      
      return result;
    } catch (error) {
      this.emit('report:generation-error', error);
      throw error;
    }
  }

  async getAdvancedAnalytics(period: string): Promise<any> {
    return await this.adminService.getAdvancedAnalytics(period);
  }

  async getRevenueAnalytics(params: any): Promise<any> {
    return await this.adminService.getRevenueAnalytics(params);
  }

  // ===========================================
  // NOTIFICATIONS ET COMMUNICATIONS
  // ===========================================

  async sendSystemNotification(notification: any): Promise<any> {
    try {
      const result = await this.adminService.sendSystemNotification(notification);
      
      if (result.success) {
        this.emit('notification:sent', notification);
      }
      
      return result;
    } catch (error) {
      this.emit('notification:send-error', error);
      throw error;
    }
  }

  async broadcastMessage(message: any): Promise<any> {
    try {
      const result = await this.adminService.broadcastMessage(message);
      
      if (result.success) {
        this.emit('message:broadcasted', message);
        this.logAction('message_broadcasted', { type: message.type });
      }
      
      return result;
    } catch (error) {
      this.emit('message:broadcast-error', error);
      throw error;
    }
  }

  // ===========================================
  // FONCTIONS ADMINISTRATIVES SPÉCIALES
  // ===========================================

  async backupSystem(): Promise<any> {
    try {
      this.emit('system:backup-started');
      const result = await this.adminService.backupSystem();
      
      if (result.success) {
        this.emit('system:backup-completed', result.data);
        this.logAction('system_backup_created');
      }
      
      return result;
    } catch (error) {
      this.emit('system:backup-error', error);
      throw error;
    }
  }

  async clearCache(): Promise<any> {
    try {
      const result = await this.adminService.clearCache();
      
      if (result.success) {
        this.emit('system:cache-cleared');
        this.logAction('system_cache_cleared');
      }
      
      return result;
    } catch (error) {
      this.emit('system:cache-clear-error', error);
      throw error;
    }
  }

  async getSystemLogs(params?: any): Promise<any> {
    return await this.adminService.getSystemLogs(params);
  }

  async getAuditLogs(params?: any): Promise<any> {
    return await this.adminService.getAuditLogs(params);
  }

  // ===========================================
  // MÉTHODES UTILITAIRES PRIVÉES
  // ===========================================

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('AdminModule n\'est pas initialisé. Appelez initialize() d\'abord.');
    }
  }

  private async notifyAgentsOfNewTrip(tripData: any): Promise<void> {
    try {
      const notification = {
        type: 'trip_created',
        title: 'Nouveau voyage créé',
        message: `Voyage ${tripData.departure} → ${tripData.arrival} créé`,
        data: { tripId: tripData.id }
      };
      
      await this.sendSystemNotification(notification);
    } catch (error) {
      console.error('Erreur lors de la notification aux agents:', error);
    }
  }

  private async notifyPassengersOfCancellation(tripId: string, reason: string): Promise<void> {
    try {
      // Cette fonction serait implémentée pour notifier les passagers
      this.emit('passengers:notified', { tripId, reason });
    } catch (error) {
      console.error('Erreur lors de la notification aux passagers:', error);
    }
  }

  private logAction(action: string, data?: any): void {
    const logEntry = {
      timestamp: new Date(),
      action,
      module: 'admin',
      data
    };
    
    this.emit('action:logged', logEntry);
    console.log('AdminModule Action:', logEntry);
  }

  private handleSystemAlert(alert: any): void {
    console.log('AdminModule: Alerte système reçue', alert);
    // Traitement des alertes système
  }

  private handleDataChange(changeInfo: any): void {
    console.log('AdminModule: Changement de données détecté', changeInfo);
    // Traitement des changements de données
  }

  // ===========================================
  // MÉTHODES DE CHARGEMENT DE DONNÉES
  // ===========================================

  async loadTrips(): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.getTrips();
      this.emit('trips:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('trips:error', error);
      throw error;
    }
  }

  async loadTickets(): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.getTickets();
      this.emit('tickets:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('tickets:error', error);
      throw error;
    }
  }

  async loadUsers(): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.getUsers();
      this.emit('users:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('users:error', error);
      throw error;
    }
  }

  async loadVehicles(): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.getVehicles();
      this.emit('vehicles:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('vehicles:error', error);
      throw error;
    }
  }

  async loadReports(): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.getReports();
      this.emit('reports:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('reports:error', error);
      throw error;
    }
  }

  async loadDashboardData(): Promise<any> {
    return this.getDashboardData();
  }

  async loadRealtimeData(): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.getRealtimeData();
      this.emit('realtime:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('realtime:error', error);
      throw error;
    }
  }

  async getRealtimeData(): Promise<any> {
    return this.loadRealtimeData();
  }

  // ===========================================
  // ACTIONS MÉTIER
  // ===========================================

  async createTrip(tripData: any): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.createTrip(tripData);
      this.emit('trip:created', result.data);
      return result;
    } catch (error) {
      this.emit('trip:create-error', error);
      throw error;
    }
  }

  async updateTrip(tripId: string, tripData: any): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.updateTrip(tripId, tripData);
      this.emit('trip:updated', result.data);
      return result;
    } catch (error) {
      this.emit('trip:update-error', error);
      throw error;
    }
  }

  async deleteTrip(tripId: string): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.deleteTrip(tripId);
      this.emit('trip:deleted', { tripId });
      return result;
    } catch (error) {
      this.emit('trip:delete-error', error);
      throw error;
    }
  }

  async createUser(userData: any): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.createUser(userData);
      this.emit('user:created', result.data);
      return result;
    } catch (error) {
      this.emit('user:create-error', error);
      throw error;
    }
  }

  async updateUser(userId: string, userData: any): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.updateUser(userId, userData);
      this.emit('user:updated', result.data);
      return result;
    } catch (error) {
      this.emit('user:update-error', error);
      throw error;
    }
  }

  async deleteUser(userId: string): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.deleteUser(userId);
      this.emit('user:deleted', { userId });
      return result;
    } catch (error) {
      this.emit('user:delete-error', error);
      throw error;
    }
  }

  async createVehicle(vehicleData: any): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.createVehicle(vehicleData);
      this.emit('vehicle:created', result.data);
      return result;
    } catch (error) {
      this.emit('vehicle:create-error', error);
      throw error;
    }
  }

  async generateReport(type: string, params: any): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.generateReport(type, params);
      this.emit('report:generated', result.data);
      return result;
    } catch (error) {
      this.emit('report:generate-error', error);
      throw error;
    }
  }

  // ===========================================
  // ACTIONS HÉRITÉES DES AUTRES RÔLES
  // ===========================================

  async performAgentActions(): Promise<any> {
    this.ensureInitialized();
    // L'admin peut faire toutes les actions d'agent
    console.log('AdminModule: Exécution des actions Agent');
    return { success: true, message: 'Actions Agent disponibles' };
  }

  async performDriverActions(): Promise<any> {
    this.ensureInitialized();
    // L'admin peut faire toutes les actions de chauffeur
    console.log('AdminModule: Exécution des actions Chauffeur');
    return { success: true, message: 'Actions Chauffeur disponibles' };
  }

  async getRealtimeSupervision(): Promise<any> {
    this.ensureInitialized();
    try {
      const result = await this.adminService.getRealtimeSupervision();
      this.emit('supervision:loaded', result.data);
      return result;
    } catch (error) {
      this.emit('supervision:error', error);
      throw error;
    }
  }

  // ===========================================
  // MÉTHODES PUBLIQUES D'INTERACTION
  // ===========================================

  public on(event: string, listener: (...args: any[]) => void): this {
    return super.on(event, listener);
  }

  public emit(event: string, ...args: any[]): boolean {
    return super.emit(event, ...args);
  }

  public destroy(): void {
    this.removeAllListeners();
    this.isInitialized = false;
    console.log('AdminModule: Module détruit');
  }
}