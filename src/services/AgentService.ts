// Service Agent (Contrôleur) - Gestion des opérations terrain

import { BaseService } from './BaseService';
import { Trip, Ticket, Vehicle, Driver, ApiResponse } from '../types';

export class AgentService extends BaseService<any> {
  constructor() {
    super('/agent');
  }

  // ===========================================
  // GESTION DES VOYAGES (Agent)
  // ===========================================

  async getMyTrips(params?: any): Promise<ApiResponse<Trip[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Trip[]>('GET', `/trips/my${queryString}`);
  }

  async getTodayTrips(): Promise<ApiResponse<Trip[]>> {
    return this.request<Trip[]>('GET', '/trips/today');
  }

  async getActiveTripsByRoute(routeId: string): Promise<ApiResponse<Trip[]>> {
    return this.request<Trip[]>('GET', `/trips/route/${routeId}/active`);
  }

  async getTripDetails(tripId: string): Promise<ApiResponse<Trip & { passengers: Ticket[] }>> {
    return this.request<Trip & { passengers: Ticket[] }>('GET', `/trips/${tripId}/details`);
  }

  async updateTripStatus(tripId: string, status: string, notes?: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `/trips/${tripId}/status`, { status, notes });
  }

  async reportTripDelay(tripId: string, delayMinutes: number, reason: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `/trips/${tripId}/delay`, { delayMinutes, reason });
  }

  async reportTripIncident(tripId: string, incident: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/trips/${tripId}/incident`, incident);
  }

  // ===========================================
  // GESTION DES BILLETS (Agent)
  // ===========================================

  async getMyTickets(params?: any): Promise<ApiResponse<Ticket[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Ticket[]>('GET', `/tickets/my${queryString}`);
  }

  async getTicketsByTrip(tripId: string): Promise<ApiResponse<Ticket[]>> {
    return this.request<Ticket[]>('GET', `/tickets/trip/${tripId}`);
  }

  async createTicket(ticketData: Partial<Ticket>): Promise<ApiResponse<Ticket>> {
    // Validation des données requises
    const errors = this.validateRequired(ticketData, [
      'tripId', 'passengerName', 'passengerPhone', 'seatNumber', 'price'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation du téléphone
    if (ticketData.passengerPhone && !this.validatePhone(ticketData.passengerPhone)) {
      return { success: false, errors: ['Numéro de téléphone invalide'] };
    }

    // Validation de l'email si fourni
    if (ticketData.passengerEmail && !this.validateEmail(ticketData.passengerEmail)) {
      return { success: false, errors: ['Adresse email invalide'] };
    }

    return this.request<Ticket>('POST', '/tickets', ticketData);
  }

  async updateTicket(ticketId: string, ticketData: Partial<Ticket>): Promise<ApiResponse<Ticket>> {
    return this.request<Ticket>('PUT', `/tickets/${ticketId}`, ticketData);
  }

  async checkInPassenger(ticketId: string): Promise<ApiResponse<Ticket>> {
    return this.request<Ticket>('PUT', `/tickets/${ticketId}/check-in`);
  }

  async cancelTicket(ticketId: string, reason: string): Promise<ApiResponse<Ticket>> {
    return this.request<Ticket>('PUT', `/tickets/${ticketId}/cancel`, { reason });
  }

  async processRefund(ticketId: string, refundData: any): Promise<ApiResponse<Ticket>> {
    return this.request<Ticket>('POST', `/tickets/${ticketId}/refund`, refundData);
  }

  async searchTickets(searchTerm: string): Promise<ApiResponse<Ticket[]>> {
    return this.request<Ticket[]>('GET', `/tickets/search?q=${encodeURIComponent(searchTerm)}`);
  }

  async validateTicket(ticketId: string): Promise<ApiResponse<{ valid: boolean; ticket?: Ticket }>> {
    return this.request<{ valid: boolean; ticket?: Ticket }>('GET', `/tickets/${ticketId}/validate`);
  }

  // ===========================================
  // GESTION DES VÉHICULES (Agent)
  // ===========================================

  async getAvailableVehicles(): Promise<ApiResponse<Vehicle[]>> {
    return this.request<Vehicle[]>('GET', '/vehicles/available');
  }

  async getVehicleStatus(vehicleId: string): Promise<ApiResponse<Vehicle & { currentTrip?: Trip }>> {
    return this.request<Vehicle & { currentTrip?: Trip }>('GET', `/vehicles/${vehicleId}/status`);
  }

  async reportVehicleIssue(vehicleId: string, issue: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/vehicles/${vehicleId}/issue`, issue);
  }

  async updateVehicleLocation(vehicleId: string, location: { lat: number; lng: number }): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `/vehicles/${vehicleId}/location`, location);
  }

  async performVehicleInspection(vehicleId: string, inspection: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/vehicles/${vehicleId}/inspection`, inspection);
  }

  // ===========================================
  // GESTION DES CHAUFFEURS (Agent)
  // ===========================================

  async getAvailableDrivers(): Promise<ApiResponse<Driver[]>> {
    return this.request<Driver[]>('GET', '/drivers/available');
  }

  async getDriverStatus(driverId: string): Promise<ApiResponse<Driver & { currentTrip?: Trip }>> {
    return this.request<Driver & { currentTrip?: Trip }>('GET', `/drivers/${driverId}/status`);
  }

  async assignDriverToTrip(driverId: string, tripId: string): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/drivers/${driverId}/assign-trip`, { tripId });
  }

  async reportDriverIssue(driverId: string, issue: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/drivers/${driverId}/issue`, issue);
  }

  // ===========================================
  // RAPPORTS ET STATISTIQUES (Agent)
  // ===========================================

  async getDailyReport(date: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/reports/daily?date=${date}`);
  }

  async getMyPerformance(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/reports/performance?period=${period}`);
  }

  async getTicketSalesStats(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/reports/ticket-sales?period=${period}`);
  }

  async getTripCompletionStats(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/reports/trip-completion?period=${period}`);
  }

  // ===========================================
  // COMMUNICATIONS ET NOTIFICATIONS (Agent)
  // ===========================================

  async sendMessageToDriver(driverId: string, message: string): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/communications/driver`, { driverId, message });
  }

  async sendNotificationToPassengers(tripId: string, notification: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/communications/passengers`, { tripId, ...notification });
  }

  async getMyNotifications(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/notifications/my');
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `/notifications/${notificationId}/read`);
  }

  // ===========================================
  // OPÉRATIONS TERRAIN SPÉCIFIQUES (Agent)
  // ===========================================

  async startShift(): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/shift/start');
  }

  async endShift(): Promise<ApiResponse<any>> {
    return this.request<any>('POST', '/shift/end');
  }

  async getShiftSummary(date?: string): Promise<ApiResponse<any>> {
    const url = date ? `/shift/summary?date=${date}` : '/shift/summary';
    return this.request<any>('GET', url);
  }

  async recordCashTransaction(transaction: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/transactions/cash', transaction);
  }

  async reconcileCash(reconciliation: any): Promise<ApiResponse<any>> {
    return this.request<any>('POST', '/cash/reconcile', reconciliation);
  }

  async requestSupport(request: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/support/request', request);
  }

  // ===========================================
  // URGENCES ET INCIDENTS (Agent)
  // ===========================================

  async reportEmergency(emergency: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/emergency/report', emergency);
  }

  async updateIncidentStatus(incidentId: string, status: string, notes?: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `/incidents/${incidentId}/status`, { status, notes });
  }

  async getActiveIncidents(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/incidents/active');
  }

  // ===========================================
  // UTILITAIRES ET VALIDATIONS (Agent)
  // ===========================================

  async checkSeatAvailability(tripId: string, seatNumber: string): Promise<ApiResponse<{ available: boolean }>> {
    return this.request<{ available: boolean }>('GET', `/trips/${tripId}/seats/${seatNumber}/availability`);
  }

  async getAvailableSeats(tripId: string): Promise<ApiResponse<string[]>> {
    return this.request<string[]>('GET', `/trips/${tripId}/seats/available`);
  }

  async calculatePrice(tripId: string, discountCode?: string): Promise<ApiResponse<{ price: number; discount?: number }>> {
    const params = discountCode ? `?discount=${encodeURIComponent(discountCode)}` : '';
    return this.request<{ price: number; discount?: number }>('GET', `/trips/${tripId}/price${params}`);
  }

  async validateDiscountCode(code: string): Promise<ApiResponse<{ valid: boolean; discount?: number }>> {
    return this.request<{ valid: boolean; discount?: number }>('GET', `/discounts/validate?code=${encodeURIComponent(code)}`);
  }
}