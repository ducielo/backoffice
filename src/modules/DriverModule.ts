// Module Chauffeur - Gestion des opérations de conduite

import { DriverService } from '../services/DriverService';
import { SimpleEventEmitter } from '../utils/SimpleEventEmitter';

export class DriverModule extends SimpleEventEmitter {
  private driverService: DriverService;
  private isInitialized: boolean = false;
  private driverId: string | null = null;
  private currentTrip: any = null;
  private trackingInterval: number | null = null;
  private isOnDuty: boolean = false;

  constructor(driverId?: string) {
    super();
    this.driverService = new DriverService();
    this.driverId = driverId || null;
  }

  // ===========================================
  // INITIALISATION ET CONFIGURATION
  // ===========================================

  async initialize(driverId: string): Promise<void> {
    try {
      this.emit('initialization:start');
      this.driverId = driverId;
      
      // Configuration des événements
      this.setupEventListeners();
      
      // Chargement des données initiales
      await this.loadInitialData();
      
      this.isInitialized = true;
      this.emit('initialization:complete');
      
      console.log('DriverModule: Initialisation complète pour le chauffeur', driverId);
    } catch (error) {
      this.emit('initialization:error', error);
      throw error;
    }
  }

  private setupEventListeners(): void {
    this.on('trip:started', this.handleTripStart.bind(this));
    this.on('trip:completed', this.handleTripComplete.bind(this));
    this.on('duty:started', this.handleDutyStart.bind(this));
    this.on('duty:ended', this.handleDutyEnd.bind(this));
    this.on('emergency:reported', this.handleEmergencyReported.bind(this));
  }

  private async loadInitialData(): Promise<void> {
    try {
      const [todayTrips, currentTrip, myProfile, myVehicle] = await Promise.all([
        this.driverService.getTodayTrips(),
        this.driverService.getCurrentTrip(),
        this.driverService.getMyProfile(),
        this.driverService.getMyVehicle()
      ]);
      
      if (currentTrip.data) {
        this.currentTrip = currentTrip.data;
      }
      
      this.emit('data:loaded', { todayTrips, currentTrip, myProfile, myVehicle });
    } catch (error) {
      console.error('Erreur lors du chargement des données initiales:', error);
      throw error;
    }
  }

  // ===========================================
  // GESTION DU STATUT DE SERVICE
  // ===========================================

  async startDuty(): Promise<any> {
    this.ensureInitialized();
    
    try {
      this.emit('duty:starting');
      
      // Inspection pré-service du véhicule
      const vehicleInspection = await this.performPreDutyInspection();
      
      if (!vehicleInspection.success) {
        this.emit('duty:start-failed', vehicleInspection.errors);
        return vehicleInspection;
      }
      
      // Mise à jour de la disponibilité
      const result = await this.driverService.updateAvailability(true);
      
      if (result.success) {
        this.isOnDuty = true;
        this.startLocationTracking();
        this.emit('duty:started');
        this.logAction('duty_started');
      }
      
      return result;
    } catch (error) {
      this.emit('duty:start-error', error);
      throw error;
    }
  }

  async endDuty(): Promise<any> {
    try {
      this.emit('duty:ending');
      
      // Vérification qu'aucun voyage n'est en cours
      if (this.currentTrip) {
        return {
          success: false,
          errors: ['Impossible de terminer le service pendant un voyage']
        };
      }
      
      // Inspection post-service du véhicule
      const vehicleInspection = await this.performPostDutyInspection();
      
      // Arrêt du tracking
      this.stopLocationTracking();
      
      // Mise à jour de la disponibilité
      const result = await this.driverService.updateAvailability(false);
      
      if (result.success) {
        this.isOnDuty = false;
        this.emit('duty:ended', { 
          vehicleInspection: vehicleInspection.data 
        });
        this.logAction('duty_ended');
      }
      
      return result;
    } catch (error) {
      this.emit('duty:end-error', error);
      throw error;
    }
  }

  isOnDutyStatus(): boolean {
    return this.isOnDuty;
  }

  // ===========================================
  // GESTION DES VOYAGES
  // ===========================================

  async getTodayTrips(): Promise<any> {
    this.ensureInitialized();
    return await this.driverService.getTodayTrips();
  }

  async getMyTrips(status?: string): Promise<any> {
    return await this.driverService.getMyTrips(status);
  }

  async getCurrentTrip(): Promise<any> {
    return await this.driverService.getCurrentTrip();
  }

  async getUpcomingTrips(): Promise<any> {
    return await this.driverService.getUpcomingTrips();
  }

  async getTripPassengers(tripId: string): Promise<any> {
    return await this.driverService.getTripPassengers(tripId);
  }

  async startTrip(tripId: string): Promise<any> {
    this.ensureInitialized();
    
    try {
      this.emit('trip:starting', tripId);
      
      // Vérification que le chauffeur est en service
      if (!this.isOnDuty) {
        return {
          success: false,
          errors: ['Vous devez être en service pour démarrer un voyage']
        };
      }
      
      const result = await this.driverService.startTrip(tripId);
      
      if (result.success) {
        this.currentTrip = result.data;
        this.emit('trip:started', result.data);
        this.logAction('trip_started', { tripId });
        
        // Notification automatique aux passagers
        await this.notifyPassengersOfTripStart(tripId);
      } else {
        this.emit('trip:start-failed', result.errors);
      }
      
      return result;
    } catch (error) {
      this.emit('trip:start-error', error);
      throw error;
    }
  }

  async completeTrip(tripId: string, completionData?: any): Promise<any> {
    try {
      this.emit('trip:completing', tripId);
      const result = await this.driverService.completeTrip(tripId, completionData);
      
      if (result.success) {
        this.currentTrip = null;
        this.emit('trip:completed', { tripId, data: result.data });
        this.logAction('trip_completed', { tripId });
        
        // Inspection post-voyage automatique
        await this.performPostTripInspection();
      }
      
      return result;
    } catch (error) {
      this.emit('trip:completion-error', error);
      throw error;
    }
  }

  async pauseTrip(tripId: string, reason: string): Promise<any> {
    try {
      const result = await this.driverService.pauseTrip(tripId, reason);
      
      if (result.success) {
        this.emit('trip:paused', { tripId, reason });
        this.logAction('trip_paused', { tripId, reason });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:pause-error', error);
      throw error;
    }
  }

  async resumeTrip(tripId: string): Promise<any> {
    try {
      const result = await this.driverService.resumeTrip(tripId);
      
      if (result.success) {
        this.emit('trip:resumed', tripId);
        this.logAction('trip_resumed', { tripId });
      }
      
      return result;
    } catch (error) {
      this.emit('trip:resume-error', error);
      throw error;
    }
  }

  async reportTripDelay(tripId: string, delayMinutes: number, reason: string): Promise<any> {
    try {
      const result = await this.driverService.reportTripDelay(tripId, delayMinutes, reason);
      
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

  // ===========================================
  // GESTION DU VÉHICULE
  // ===========================================

  async getMyVehicle(): Promise<any> {
    return await this.driverService.getMyVehicle();
  }

  async performPreTripInspection(inspection?: any): Promise<any> {
    try {
      const inspectionData = inspection || await this.generateDefaultInspection();
      const result = await this.driverService.performPreTripInspection(inspectionData);
      
      if (result.success) {
        this.emit('vehicle:pre-trip-inspection-completed', inspectionData);
        this.logAction('pre_trip_inspection_completed');
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:inspection-error', error);
      throw error;
    }
  }

  async performPostTripInspection(inspection?: any): Promise<any> {
    try {
      const inspectionData = inspection || await this.generateDefaultInspection();
      const result = await this.driverService.performPostTripInspection(inspectionData);
      
      if (result.success) {
        this.emit('vehicle:post-trip-inspection-completed', inspectionData);
        this.logAction('post_trip_inspection_completed');
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:inspection-error', error);
      throw error;
    }
  }

  async reportVehicleIssue(issue: any): Promise<any> {
    try {
      const result = await this.driverService.reportVehicleIssue(issue);
      
      if (result.success) {
        this.emit('vehicle:issue-reported', issue);
        this.logAction('vehicle_issue_reported', { type: issue.type, severity: issue.severity });
        
        // Alerte automatique si critique
        if (issue.severity === 'critical') {
          await this.reportEmergency({
            type: 'vehicle_breakdown',
            description: issue.description,
            location: await this.getCurrentLocation()
          });
        }
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:issue-report-error', error);
      throw error;
    }
  }

  async updateFuelLevel(fuelLevel: number): Promise<any> {
    try {
      const result = await this.driverService.updateFuelLevel(fuelLevel);
      
      if (result.success) {
        this.emit('vehicle:fuel-level-updated', fuelLevel);
        this.logAction('fuel_level_updated', { fuelLevel });
        
        // Alerte si carburant faible
        if (fuelLevel < 25) {
          this.emit('vehicle:low-fuel-warning', fuelLevel);
        }
      }
      
      return result;
    } catch (error) {
      this.emit('vehicle:fuel-update-error', error);
      throw error;
    }
  }

  async recordFuelPurchase(purchase: any): Promise<any> {
    try {
      const result = await this.driverService.recordFuelPurchase(purchase);
      
      if (result.success) {
        this.emit('fuel:purchase-recorded', purchase);
        this.logAction('fuel_purchase_recorded', { 
          amount: purchase.amount,
          liters: purchase.liters 
        });
      }
      
      return result;
    } catch (error) {
      this.emit('fuel:purchase-error', error);
      throw error;
    }
  }

  // ===========================================
  // LOCALISATION ET TRACKING
  // ===========================================

  async startLocationTracking(): Promise<void> {
    if (this.trackingInterval) {
      return; // Déjà démarré
    }
    
    try {
      await this.driverService.startLocationTracking();
      
      // Mise à jour de la localisation toutes les 30 secondes
      this.trackingInterval = setInterval(async () => {
        try {
          const location = await this.getCurrentLocation();
          if (location) {
            await this.updateLocation(location);
          }
        } catch (error) {
          console.error('Erreur de mise à jour de localisation:', error);
        }
      }, 30000);
      
      this.emit('tracking:started');
      this.logAction('location_tracking_started');
    } catch (error) {
      this.emit('tracking:start-error', error);
      throw error;
    }
  }

  async stopLocationTracking(): Promise<void> {
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }
    
    try {
      await this.driverService.stopLocationTracking();
      this.emit('tracking:stopped');
      this.logAction('location_tracking_stopped');
    } catch (error) {
      this.emit('tracking:stop-error', error);
      throw error;
    }
  }

  async updateLocation(location: any): Promise<any> {
    try {
      const result = await this.driverService.updateLocation(location);
      
      if (result.success) {
        this.emit('location:updated', location);
      }
      
      return result;
    } catch (error) {
      this.emit('location:update-error', error);
      throw error;
    }
  }

  async getRouteNavigation(tripId: string): Promise<any> {
    return await this.driverService.getRouteNavigation(tripId);
  }

  async reportTrafficUpdate(update: any): Promise<any> {
    try {
      const result = await this.driverService.reportTrafficUpdate(update);
      
      if (result.success) {
        this.emit('traffic:update-reported', update);
        this.logAction('traffic_update_reported');
      }
      
      return result;
    } catch (error) {
      this.emit('traffic:update-error', error);
      throw error;
    }
  }

  // ===========================================
  // PROFIL ET HORAIRES
  // ===========================================

  async getMyProfile(): Promise<any> {
    return await this.driverService.getMyProfile();
  }

  async updateMyProfile(profileData: any): Promise<any> {
    try {
      const result = await this.driverService.updateMyProfile(profileData);
      
      if (result.success) {
        this.emit('profile:updated', result.data);
        this.logAction('profile_updated');
      }
      
      return result;
    } catch (error) {
      this.emit('profile:update-error', error);
      throw error;
    }
  }

  async getMySchedule(week?: string): Promise<any> {
    return await this.driverService.getMySchedule(week);
  }

  async requestScheduleChange(request: any): Promise<any> {
    try {
      const result = await this.driverService.requestScheduleChange(request);
      
      if (result.success) {
        this.emit('schedule:change-requested', request);
        this.logAction('schedule_change_requested');
      }
      
      return result;
    } catch (error) {
      this.emit('schedule:change-request-error', error);
      throw error;
    }
  }

  async requestTimeOff(request: any): Promise<any> {
    try {
      const result = await this.driverService.requestTimeOff(request);
      
      if (result.success) {
        this.emit('time-off:requested', request);
        this.logAction('time_off_requested', { 
          startDate: request.startDate,
          endDate: request.endDate 
        });
      }
      
      return result;
    } catch (error) {
      this.emit('time-off:request-error', error);
      throw error;
    }
  }

  // ===========================================
  // COMMUNICATIONS
  // ===========================================

  async sendMessageToDispatch(message: string, priority: 'low' | 'medium' | 'high' = 'medium'): Promise<any> {
    try {
      const result = await this.driverService.sendMessageToDispatch(message, priority);
      
      if (result.success) {
        this.emit('message:sent-to-dispatch', { message, priority });
        this.logAction('message_sent_to_dispatch', { priority });
      }
      
      return result;
    } catch (error) {
      this.emit('message:send-error', error);
      throw error;
    }
  }

  async getMyMessages(): Promise<any> {
    return await this.driverService.getMyMessages();
  }

  async markMessageAsRead(messageId: string): Promise<any> {
    return await this.driverService.markMessageAsRead(messageId);
  }

  async getNotifications(): Promise<any> {
    return await this.driverService.getNotifications();
  }

  async markNotificationAsRead(notificationId: string): Promise<any> {
    return await this.driverService.markNotificationAsRead(notificationId);
  }

  // ===========================================
  // URGENCES ET INCIDENTS
  // ===========================================

  async reportEmergency(emergency: any): Promise<any> {
    try {
      // Ajout automatique de la localisation si non fournie
      if (!emergency.location) {
        emergency.location = await this.getCurrentLocation();
      }
      
      const result = await this.driverService.reportEmergency(emergency);
      
      if (result.success) {
        this.emit('emergency:reported', emergency);
        this.logAction('emergency_reported', { type: emergency.type });
        
        // Arrêt automatique du voyage si en cours
        if (this.currentTrip) {
          await this.pauseTrip(this.currentTrip.id, 'Urgence signalée');
        }
      }
      
      return result;
    } catch (error) {
      this.emit('emergency:report-error', error);
      throw error;
    }
  }

  async reportAccident(accident: any): Promise<any> {
    try {
      const result = await this.driverService.reportAccident(accident);
      
      if (result.success) {
        this.emit('accident:reported', accident);
        this.logAction('accident_reported', { severity: accident.severity });
        
        // Mise hors service automatique
        await this.endDuty();
      }
      
      return result;
    } catch (error) {
      this.emit('accident:report-error', error);
      throw error;
    }
  }

  async reportRouteIssue(issue: any): Promise<any> {
    try {
      const result = await this.driverService.reportRouteIssue(issue);
      
      if (result.success) {
        this.emit('route:issue-reported', issue);
        this.logAction('route_issue_reported', { type: issue.type });
      }
      
      return result;
    } catch (error) {
      this.emit('route:issue-report-error', error);
      throw error;
    }
  }

  async requestRoadAssistance(request: any): Promise<any> {
    try {
      const result = await this.driverService.requestRoadAssistance(request);
      
      if (result.success) {
        this.emit('assistance:requested', request);
        this.logAction('road_assistance_requested', { type: request.type });
      }
      
      return result;
    } catch (error) {
      this.emit('assistance:request-error', error);
      throw error;
    }
  }

  // ===========================================
  // FINANCES ET TEMPS DE TRAVAIL
  // ===========================================

  async recordWorkingTime(timeData: any): Promise<any> {
    try {
      const result = await this.driverService.recordWorkingTime(timeData);
      
      if (result.success) {
        this.emit('time:recorded', timeData);
        this.logAction('working_time_recorded');
      }
      
      return result;
    } catch (error) {
      this.emit('time:record-error', error);
      throw error;
    }
  }

  async getWorkingTimeReport(period: string): Promise<any> {
    return await this.driverService.getWorkingTimeReport(period);
  }

  async getEarningsReport(period: string): Promise<any> {
    return await this.driverService.getEarningsReport(period);
  }

  async recordExpense(expense: any): Promise<any> {
    try {
      const result = await this.driverService.recordExpense(expense);
      
      if (result.success) {
        this.emit('expense:recorded', expense);
        this.logAction('expense_recorded', { type: expense.type, amount: expense.amount });
      }
      
      return result;
    } catch (error) {
      this.emit('expense:record-error', error);
      throw error;
    }
  }

  // ===========================================
  // MÉTHODES UTILITAIRES PRIVÉES
  // ===========================================

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('DriverModule n\'est pas initialisé. Appelez initialize() d\'abord.');
    }
  }

  private async getCurrentLocation(): Promise<any> {
    return new Promise((resolve) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              speed: position.coords.speed,
              heading: position.coords.heading
            });
          },
          (error) => {
            console.error('Erreur de géolocalisation:', error);
            resolve(null);
          }
        );
      } else {
        resolve(null);
      }
    });
  }

  private async generateDefaultInspection(): Promise<any> {
    return {
      fuelLevel: 100, // À ajuster selon le niveau réel
      tiresCondition: 'good',
      brakesCondition: 'good',
      lightsCondition: 'good',
      engineCondition: 'good',
      notes: 'Inspection automatique'
    };
  }

  private async performPreDutyInspection(): Promise<any> {
    // Inspection pré-service obligatoire
    const inspection = await this.generateDefaultInspection();
    return this.performPreTripInspection(inspection);
  }

  private async performPostDutyInspection(): Promise<any> {
    // Inspection post-service
    const inspection = await this.generateDefaultInspection();
    return this.performPostTripInspection(inspection);
  }

  private async notifyPassengersOfTripStart(tripId: string): Promise<void> {
    try {
      // Cette fonction pourrait envoyer des notifications via l'agent service
      this.emit('passengers:trip-start-notified', tripId);
    } catch (error) {
      console.error('Erreur lors de la notification aux passagers:', error);
    }
  }

  private logAction(action: string, data?: any): void {
    const logEntry = {
      timestamp: new Date(),
      action,
      module: 'driver',
      driverId: this.driverId,
      tripId: this.currentTrip?.id,
      data
    };
    
    this.emit('action:logged', logEntry);
    console.log('DriverModule Action:', logEntry);
  }

  // ===========================================
  // GESTIONNAIRES D'ÉVÉNEMENTS
  // ===========================================

  private handleTripStart(tripData: any): void {
    console.log('DriverModule: Voyage démarré', tripData);
  }

  private handleTripComplete(completionData: any): void {
    console.log('DriverModule: Voyage terminé', completionData);
  }

  private handleDutyStart(): void {
    console.log('DriverModule: Service démarré');
  }

  private handleDutyEnd(): void {
    console.log('DriverModule: Service terminé');
  }

  private handleEmergencyReported(emergency: any): void {
    console.log('DriverModule: Urgence signalée', emergency);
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

  public getDriverId(): string | null {
    return this.driverId;
  }

  public getCurrentTripData(): any {
    return this.currentTrip;
  }

  public isTrackingLocation(): boolean {
    return this.trackingInterval !== null;
  }

  public destroy(): void {
    if (this.trackingInterval) {
      this.stopLocationTracking();
    }
    
    if (this.currentTrip) {
      console.warn('DriverModule: Destruction pendant un voyage actif');
    }
    
    this.removeAllListeners();
    this.isInitialized = false;
    this.currentTrip = null;
    this.isOnDuty = false;
    console.log('DriverModule: Module détruit');
  }
}