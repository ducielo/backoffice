// Module Agent (Contrôleur) - Gestion des opérations terrain

import { AgentService } from '../services/AgentService';
import { SimpleEventEmitter } from '../utils/SimpleEventEmitter';

export class AgentModule extends SimpleEventEmitter {
  private agentService: AgentService;
  private isInitialized: boolean = false;
  private currentShift: any = null;
  private agentId: string | null = null;

  constructor(agentId?: string) {
    super();
    this.agentService = new AgentService();
    this.agentId = agentId || null;
  }

  // ===========================================
  // INITIALISATION ET CONFIGURATION
  // ===========================================

  async initialize(agentId: string): Promise<void> {
    try {
      this.emit('initialization:start');
      this.agentId = agentId;
      
      // Configuration des événements
      this.setupEventListeners();
      
      // Chargement des données initiales
      await this.loadInitialData();
      
      this.isInitialized = true;
      this.emit('initialization:complete');
      
      console.log('AgentModule: Initialisation complète pour l\'agent', agentId);
    } catch (error) {
      this.emit('initialization:error', error);
      throw error;
    }
  }

  private setupEventListeners(): void {
    this.on('shift:started', this.handleShiftStart.bind(this));
    this.on('shift:ended', this.handleShiftEnd.bind(this));
    this.on('ticket:issued', this.handleTicketIssued.bind(this));
    this.on('trip:status-changed', this.handleTripStatusChange.bind(this));
  }

  private async loadInitialData(): Promise<void> {
    try {
      const [todayTrips, myTickets, notifications] = await Promise.all([
        this.agentService.getTodayTrips(),
        this.agentService.getMyTickets({ page: 1, limit: 20 }),
        this.agentService.getMyNotifications()
      ]);
      
      this.emit('data:loaded', { todayTrips, myTickets, notifications });
    } catch (error) {
      console.error('Erreur lors du chargement des données initiales:', error);
      throw error;
    }
  }

  // ===========================================
  // GESTION DES ÉQUIPES DE TRAVAIL
  // ===========================================

  async startShift(): Promise<any> {
    this.ensureInitialized();
    
    try {
      this.emit('shift:starting');
      const result = await this.agentService.startShift();
      
      if (result.success) {
        this.currentShift = {
          startTime: new Date(),
          agentId: this.agentId
        };
        
        this.emit('shift:started', this.currentShift);
        this.logAction('shift_started');
      } else {
        this.emit('shift:start-failed', result.errors);
      }
      
      return result;
    } catch (error) {
      this.emit('shift:start-error', error);
      throw error;
    }
  }

  async endShift(): Promise<any> {
    try {
      this.emit('shift:ending');
      const result = await this.agentService.endShift();
      
      if (result.success) {
        const endTime = new Date();
        const shiftDuration = this.currentShift 
          ? endTime.getTime() - this.currentShift.startTime.getTime()
          : 0;
        
        const shiftSummary = {
          ...this.currentShift,
          endTime,
          duration: shiftDuration,
          summary: result.data
        };
        
        this.emit('shift:ended', shiftSummary);
        this.logAction('shift_ended', { duration: shiftDuration });
        this.currentShift = null;
      }
      
      return result;
    } catch (error) {
      this.emit('shift:end-error', error);
      throw error;
    }
  }

  async getShiftSummary(date?: string): Promise<any> {
    return await this.agentService.getShiftSummary(date);
  }

  isOnShift(): boolean {
    return this.currentShift !== null;
  }

  // ===========================================
  // GESTION DES VOYAGES
  // ===========================================

  async getTodayTrips(): Promise<any> {
    this.ensureInitialized();
    return await this.agentService.getTodayTrips();
  }

  async getMyTrips(params?: any): Promise<any> {
    return await this.agentService.getMyTrips(params);
  }

  async getTripDetails(tripId: string): Promise<any> {
    try {
      const result = await this.agentService.getTripDetails(tripId);
      
      if (result.success) {
        this.emit('trip:details-loaded', { tripId, details: result.data });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:details-error', error);
      throw error;
    }
  }

  async updateTripStatus(tripId: string, status: string, notes?: string): Promise<any> {
    try {
      this.emit('trip:status-updating', { tripId, status });
      const result = await this.agentService.updateTripStatus(tripId, status, notes);
      
      if (result.success) {
        this.emit('trip:status-updated', { tripId, status, notes });
        this.logAction('trip_status_updated', { tripId, status });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:status-update-error', error);
      throw error;
    }
  }

  async reportTripDelay(tripId: string, delayMinutes: number, reason: string): Promise<any> {
    try {
      const result = await this.agentService.reportTripDelay(tripId, delayMinutes, reason);
      
      if (result.success) {
        this.emit('trip:delay-reported', { tripId, delayMinutes, reason });
        this.logAction('trip_delay_reported', { tripId, delayMinutes });
        
        // Notification automatique aux passagers
        await this.notifyPassengersOfDelay(tripId, delayMinutes, reason);
      }
      
      return result;
    } catch (error) {
      this.emit('trip:delay-report-error', error);
      throw error;
    }
  }

  async reportTripIncident(tripId: string, incident: any): Promise<any> {
    try {
      const result = await this.agentService.reportTripIncident(tripId, incident);
      
      if (result.success) {
        this.emit('trip:incident-reported', { tripId, incident });
        this.logAction('trip_incident_reported', { tripId, type: incident.type });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:incident-report-error', error);
      throw error;
    }
  }

  // ===========================================
  // GESTION DES BILLETS
  // ===========================================

  async createTicket(ticketData: any): Promise<any> {
    this.ensureInitialized();
    
    try {
      this.emit('ticket:creating', ticketData);
      const result = await this.agentService.createTicket(ticketData);
      
      if (result.success) {
        this.emit('ticket:created', result.data);
        this.logAction('ticket_created', { 
          ticketId: result.data?.id,
          tripId: ticketData.tripId 
        });
        
        // Envoi automatique de la confirmation
        await this.sendTicketConfirmation(result.data);
      } else {
        this.emit('ticket:creation-failed', result.errors);
      }
      
      return result;
    } catch (error) {
      this.emit('ticket:creation-error', error);
      throw error;
    }
  }

  async getMyTickets(params?: any): Promise<any> {
    return await this.agentService.getMyTickets(params);
  }

  async getTicketsByTrip(tripId: string): Promise<any> {
    return await this.agentService.getTicketsByTrip(tripId);
  }

  async checkInPassenger(ticketId: string): Promise<any> {
    try {
      this.emit('passenger:checking-in', ticketId);
      const result = await this.agentService.checkInPassenger(ticketId);
      
      if (result.success) {
        this.emit('passenger:checked-in', { ticketId, checkedInBy: this.agentId });
        this.logAction('passenger_checked_in', { ticketId });
      }
      
      return result;
    } catch (error) {
      this.emit('passenger:checkin-error', error);
      throw error;
    }
  }

  async cancelTicket(ticketId: string, reason: string): Promise<any> {
    try {
      const result = await this.agentService.cancelTicket(ticketId, reason);
      
      if (result.success) {
        this.emit('ticket:cancelled', { ticketId, reason });
        this.logAction('ticket_cancelled', { ticketId, reason });
      }
      
      return result;
    } catch (error) {
      this.emit('ticket:cancellation-error', error);
      throw error;
    }
  }

  async processRefund(ticketId: string, refundData: any): Promise<any> {
    try {
      const result = await this.agentService.processRefund(ticketId, refundData);
      
      if (result.success) {
        this.emit('ticket:refunded', { ticketId, refundData });
        this.logAction('ticket_refunded', { ticketId });
      }
      
      return result;
    } catch (error) {
      this.emit('ticket:refund-error', error);
      throw error;
    }
  }

  async searchTickets(searchTerm: string): Promise<any> {
    return await this.agentService.searchTickets(searchTerm);
  }

  async validateTicket(ticketId: string): Promise<any> {
    try {
      const result = await this.agentService.validateTicket(ticketId);
      
      if (result.success) {
        this.emit('ticket:validated', { ticketId, valid: result.data?.valid });
      }
      
      return result;
    } catch (error) {
      this.emit('ticket:validation-error', error);
      throw error;
    }
  }

  // ===========================================
  // GESTION DES VÉHICULES
  // ===========================================

  async getAvailableVehicles(): Promise<any> {
    return await this.agentService.getAvailableVehicles();
  }

  async getVehicleStatus(vehicleId: string): Promise<any> {
    return await this.agentService.getVehicleStatus(vehicleId);
  }

  async reportVehicleIssue(vehicleId: string, issue: any): Promise<any> {
    try {
      const result = await this.agentService.reportVehicleIssue(vehicleId, issue);
      
      if (result.success) {
        this.emit('vehicle:issue-reported', { vehicleId, issue });
        this.logAction('vehicle_issue_reported', { vehicleId, type: issue.type });
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:issue-report-error', error);
      throw error;
    }
  }

  async updateVehicleLocation(vehicleId: string, location: any): Promise<any> {
    return await this.agentService.updateVehicleLocation(vehicleId, location);
  }

  async performVehicleInspection(vehicleId: string, inspection: any): Promise<any> {
    try {
      const result = await this.agentService.performVehicleInspection(vehicleId, inspection);
      
      if (result.success) {
        this.emit('vehicle:inspection-completed', { vehicleId, inspection });
        this.logAction('vehicle_inspection_completed', { vehicleId });
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:inspection-error', error);
      throw error;
    }
  }

  // ===========================================
  // GESTION DES CHAUFFEURS
  // ===========================================

  async getAvailableDrivers(): Promise<any> {
    return await this.agentService.getAvailableDrivers();
  }

  async getDriverStatus(driverId: string): Promise<any> {
    return await this.agentService.getDriverStatus(driverId);
  }

  async assignDriverToTrip(driverId: string, tripId: string): Promise<any> {
    try {
      const result = await this.agentService.assignDriverToTrip(driverId, tripId);
      
      if (result.success) {
        this.emit('driver:assigned-to-trip', { driverId, tripId });
        this.logAction('driver_assigned_to_trip', { driverId, tripId });
      }
      
      return result;
    } catch (error) {
      this.emit('driver:assignment-error', error);
      throw error;
    }
  }

  async reportDriverIssue(driverId: string, issue: any): Promise<any> {
    try {
      const result = await this.agentService.reportDriverIssue(driverId, issue);
      
      if (result.success) {
        this.emit('driver:issue-reported', { driverId, issue });
        this.logAction('driver_issue_reported', { driverId });
      }
      
      return result;
    } catch (error) {
      this.emit('driver:issue-report-error', error);
      throw error;
    }
  }

  // ===========================================
  // RAPPORTS ET STATISTIQUES
  // ===========================================

  async getDailyReport(date: string): Promise<any> {
    return await this.agentService.getDailyReport(date);
  }

  async getMyPerformance(period: string): Promise<any> {
    return await this.agentService.getMyPerformance(period);
  }

  async getTicketSalesStats(period: string): Promise<any> {
    return await this.agentService.getTicketSalesStats(period);
  }

  async getTripCompletionStats(period: string): Promise<any> {
    return await this.agentService.getTripCompletionStats(period);
  }

  // ===========================================
  // COMMUNICATIONS
  // ===========================================

  async sendMessageToDriver(driverId: string, message: string): Promise<any> {
    try {
      const result = await this.agentService.sendMessageToDriver(driverId, message);
      
      if (result.success) {
        this.emit('message:sent-to-driver', { driverId, message });
        this.logAction('message_sent_to_driver', { driverId });
      }
      
      return result;
    } catch (error) {
      this.emit('message:send-error', error);
      throw error;
    }
  }

  async sendNotificationToPassengers(tripId: string, notification: any): Promise<any> {
    try {
      const result = await this.agentService.sendNotificationToPassengers(tripId, notification);
      
      if (result.success) {
        this.emit('notification:sent-to-passengers', { tripId, notification });
        this.logAction('notification_sent_to_passengers', { tripId });
      }
      
      return result;
    } catch (error) {
      this.emit('notification:send-error', error);
      throw error;
    }
  }

  async getMyNotifications(): Promise<any> {
    return await this.agentService.getMyNotifications();
  }

  async markNotificationAsRead(notificationId: string): Promise<any> {
    return await this.agentService.markNotificationAsRead(notificationId);
  }

  // ===========================================
  // GESTION FINANCIÈRE ET TRANSACTIONS
  // ===========================================

  async recordCashTransaction(transaction: any): Promise<any> {
    try {
      const result = await this.agentService.recordCashTransaction(transaction);
      
      if (result.success) {
        this.emit('transaction:recorded', transaction);
        this.logAction('cash_transaction_recorded', { 
          amount: transaction.amount,
          type: transaction.type 
        });
      }
      
      return result;
    } catch (error) {
      this.emit('transaction:record-error', error);
      throw error;
    }
  }

  async reconcileCash(reconciliation: any): Promise<any> {
    try {
      const result = await this.agentService.reconcileCash(reconciliation);
      
      if (result.success) {
        this.emit('cash:reconciled', reconciliation);
        this.logAction('cash_reconciled', reconciliation);
      }
      
      return result;
    } catch (error) {
      this.emit('cash:reconciliation-error', error);
      throw error;
    }
  }

  // ===========================================
  // URGENCES ET SUPPORT
  // ===========================================

  async reportEmergency(emergency: any): Promise<any> {
    try {
      const result = await this.agentService.reportEmergency(emergency);
      
      if (result.success) {
        this.emit('emergency:reported', emergency);
        this.logAction('emergency_reported', { type: emergency.type });
      }
      
      return result;
    } catch (error) {
      this.emit('emergency:report-error', error);
      throw error;
    }
  }

  async requestSupport(request: any): Promise<any> {
    try {
      const result = await this.agentService.requestSupport(request);
      
      if (result.success) {
        this.emit('support:requested', request);
        this.logAction('support_requested', { type: request.type });
      }
      
      return result;
    } catch (error) {
      this.emit('support:request-error', error);
      throw error;
    }
  }

  async getActiveIncidents(): Promise<any> {
    return await this.agentService.getActiveIncidents();
  }

  async updateIncidentStatus(incidentId: string, status: string, notes?: string): Promise<any> {
    try {
      const result = await this.agentService.updateIncidentStatus(incidentId, status, notes);
      
      if (result.success) {
        this.emit('incident:status-updated', { incidentId, status });
        this.logAction('incident_status_updated', { incidentId, status });
      }
      
      return result;
    } catch (error) {
      this.emit('incident:status-update-error', error);
      throw error;
    }
  }

  // ===========================================
  // UTILITAIRES ET VALIDATIONS
  // ===========================================

  async checkSeatAvailability(tripId: string, seatNumber: string): Promise<any> {
    return await this.agentService.checkSeatAvailability(tripId, seatNumber);
  }

  async getAvailableSeats(tripId: string): Promise<any> {
    return await this.agentService.getAvailableSeats(tripId);
  }

  async calculatePrice(tripId: string, discountCode?: string): Promise<any> {
    return await this.agentService.calculatePrice(tripId, discountCode);
  }

  async validateDiscountCode(code: string): Promise<any> {
    return await this.agentService.validateDiscountCode(code);
  }

  // ===========================================
  // MÉTHODES UTILITAIRES PRIVÉES
  // ===========================================

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('AgentModule n\'est pas initialisé. Appelez initialize() d\'abord.');
    }
  }

  private async sendTicketConfirmation(ticketData: any): Promise<void> {
    try {
      // Logique d'envoi de confirmation
      this.emit('ticket:confirmation-sent', ticketData);
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la confirmation:', error);
    }
  }

  private async notifyPassengersOfDelay(tripId: string, delayMinutes: number, reason: string): Promise<void> {
    try {
      const notification = {
        type: 'delay',
        message: `Retard de ${delayMinutes} minutes: ${reason}`,
        priority: 'high'
      };
      
      await this.sendNotificationToPassengers(tripId, notification);
    } catch (error) {
      console.error('Erreur lors de la notification de retard:', error);
    }
  }

  private logAction(action: string, data?: any): void {
    const logEntry = {
      timestamp: new Date(),
      action,
      module: 'agent',
      agentId: this.agentId,
      data
    };
    
    this.emit('action:logged', logEntry);
    console.log('AgentModule Action:', logEntry);
  }

  // ===========================================
  // GESTIONNAIRES D'ÉVÉNEMENTS
  // ===========================================

  private handleShiftStart(shiftData: any): void {
    console.log('AgentModule: Équipe démarrée', shiftData);
  }

  private handleShiftEnd(shiftSummary: any): void {
    console.log('AgentModule: Équipe terminée', shiftSummary);
  }

  private handleTicketIssued(ticketData: any): void {
    console.log('AgentModule: Billet émis', ticketData);
  }

  private handleTripStatusChange(changeData: any): void {
    console.log('AgentModule: Statut de voyage modifié', changeData);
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

  public getAgentId(): string | null {
    return this.agentId;
  }

  public getCurrentShift(): any {
    return this.currentShift;
  }

  public destroy(): void {
    if (this.currentShift) {
      console.warn('AgentModule: Destruction pendant une équipe active');
    }
    
    this.removeAllListeners();
    this.isInitialized = false;
    this.currentShift = null;
    console.log('AgentModule: Module détruit');
  }
}