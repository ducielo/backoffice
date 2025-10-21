// Service spécialisé pour la gestion des voyages

import { BaseService } from './BaseService';
import { Trip, ApiResponse, PaginationParams, FilterParams } from '../types';

export class TripService extends BaseService<Trip> {
  constructor() {
    super('/trips');
  }

  // ===========================================
  // OPÉRATIONS CRUD ÉTENDUES
  // ===========================================

  async createTrip(tripData: Partial<Trip>): Promise<ApiResponse<Trip>> {
    const errors = this.validateRequired(tripData, [
      'routeId', 'vehicleId', 'driverId', 'departure', 'arrival', 
      'departureTime', 'arrivalTime', 'price', 'totalSeats'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation des heures
    if (tripData.departureTime && tripData.arrivalTime) {
      const depTime = new Date(tripData.departureTime);
      const arrTime = new Date(tripData.arrivalTime);
      
      if (arrTime <= depTime) {
        return { 
          success: false, 
          errors: ['L\'heure d\'arrivée doit être après l\'heure de départ'] 
        };
      }
    }

    // Validation du prix
    if (tripData.price && tripData.price <= 0) {
      return { 
        success: false, 
        errors: ['Le prix doit être positif'] 
      };
    }

    return this.create(tripData);
  }

  // ===========================================
  // OPÉRATIONS DE STATUT
  // ===========================================

  async startTrip(tripId: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `${this.endpoint}/${tripId}/start`);
  }

  async completeTrip(tripId: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `${this.endpoint}/${tripId}/complete`);
  }

  async cancelTrip(tripId: string, reason: string): Promise<ApiResponse<Trip>> {
    if (!reason.trim()) {
      return { success: false, errors: ['La raison d\'annulation est requise'] };
    }

    return this.request<Trip>('PUT', `${this.endpoint}/${tripId}/cancel`, { reason });
  }

  async delayTrip(tripId: string, delayMinutes: number, reason: string): Promise<ApiResponse<Trip>> {
    if (delayMinutes <= 0) {
      return { success: false, errors: ['Le délai doit être positif'] };
    }

    if (!reason.trim()) {
      return { success: false, errors: ['La raison du retard est requise'] };
    }

    return this.request<Trip>('PUT', `${this.endpoint}/${tripId}/delay`, { delayMinutes, reason });
  }

  // ===========================================
  // RECHERCHE ET FILTRAGE
  // ===========================================

  async searchTrips(searchParams: {
    departure?: string;
    arrival?: string;
    date?: string;
    minPrice?: number;
    maxPrice?: number;
  }): Promise<ApiResponse<Trip[]>> {
    const queryString = this.buildQueryString(searchParams);
    return this.request<Trip[]>('GET', `${this.endpoint}/search${queryString}`);
  }

  async getTripsByRoute(routeId: string, params?: PaginationParams): Promise<ApiResponse<Trip[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Trip[]>('GET', `${this.endpoint}/route/${routeId}${queryString}`);
  }

  async getTripsByDriver(driverId: string, params?: PaginationParams): Promise<ApiResponse<Trip[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Trip[]>('GET', `${this.endpoint}/driver/${driverId}${queryString}`);
  }

  async getTripsByVehicle(vehicleId: string, params?: PaginationParams): Promise<ApiResponse<Trip[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Trip[]>('GET', `${this.endpoint}/vehicle/${vehicleId}${queryString}`);
  }

  async getTripsByStatus(status: string, params?: PaginationParams): Promise<ApiResponse<Trip[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Trip[]>('GET', `${this.endpoint}/status/${status}${queryString}`);
  }

  async getTripsByDateRange(startDate: Date, endDate: Date): Promise<ApiResponse<Trip[]>> {
    const params = {
      startDate: this.formatDate(startDate),
      endDate: this.formatDate(endDate)
    };
    const queryString = this.buildQueryString(params);
    return this.request<Trip[]>('GET', `${this.endpoint}/date-range${queryString}`);
  }

  // ===========================================
  // OPÉRATIONS SPÉCIALISÉES
  // ===========================================

  async duplicateTrip(tripId: string, newDate: Date): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('POST', `${this.endpoint}/${tripId}/duplicate`, {
      newDate: this.formatDate(newDate)
    });
  }

  async bulkCreateTrips(tripsData: Partial<Trip>[]): Promise<ApiResponse<Trip[]>> {
    // Validation de chaque voyage
    for (let i = 0; i < tripsData.length; i++) {
      const errors = this.validateRequired(tripsData[i], [
        'routeId', 'vehicleId', 'driverId', 'departure', 'arrival', 
        'departureTime', 'arrivalTime', 'price', 'totalSeats'
      ]);

      if (errors.length > 0) {
        return { 
          success: false, 
          errors: [`Voyage ${i + 1}: ${errors.join(', ')}`] 
        };
      }
    }

    return this.request<Trip[]>('POST', `${this.endpoint}/bulk`, { trips: tripsData });
  }

  async getTripDetails(tripId: string): Promise<ApiResponse<Trip & {
    route: any;
    vehicle: any;
    driver: any;
    passengers: any[];
    incidents: any[];
  }>> {
    return this.request<Trip & {
      route: any;
      vehicle: any;
      driver: any;
      passengers: any[];
      incidents: any[];
    }>('GET', `${this.endpoint}/${tripId}/details`);
  }

  // ===========================================
  // SIÈGES ET DISPONIBILITÉ
  // ===========================================

  async getAvailableSeats(tripId: string): Promise<ApiResponse<string[]>> {
    return this.request<string[]>('GET', `${this.endpoint}/${tripId}/seats/available`);
  }

  async reserveSeat(tripId: string, seatNumber: string): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `${this.endpoint}/${tripId}/seats/${seatNumber}/reserve`);
  }

  async releaseSeat(tripId: string, seatNumber: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${tripId}/seats/${seatNumber}/reserve`);
  }

  async getSeatMap(tripId: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `${this.endpoint}/${tripId}/seat-map`);
  }

  // ===========================================
  // STATISTIQUES ET RAPPORTS
  // ===========================================

  async getTripStats(period: string): Promise<ApiResponse<{
    totalTrips: number;
    completedTrips: number;
    cancelledTrips: number;
    averageOccupancy: number;
    totalRevenue: number;
    onTimePercentage: number;
  }>> {
    return this.request<{
      totalTrips: number;
      completedTrips: number;
      cancelledTrips: number;
      averageOccupancy: number;
      totalRevenue: number;
      onTimePercentage: number;
    }>('GET', `${this.endpoint}/stats?period=${period}`);
  }

  async getPopularRoutes(period: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/popular-routes?period=${period}`);
  }

  async getOccupancyReport(tripId?: string): Promise<ApiResponse<any>> {
    const url = tripId 
      ? `${this.endpoint}/${tripId}/occupancy` 
      : `${this.endpoint}/occupancy-report`;
    return this.request<any>('GET', url);
  }

  async getRevenueReport(params: { 
    startDate: Date; 
    endDate: Date; 
    groupBy?: 'day' | 'week' | 'month' 
  }): Promise<ApiResponse<any>> {
    const queryParams = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      groupBy: params.groupBy || 'day'
    };
    const queryString = this.buildQueryString(queryParams);
    return this.request<any>('GET', `${this.endpoint}/revenue-report${queryString}`);
  }

  // ===========================================
  // NOTIFICATIONS ET COMMUNICATIONS
  // ===========================================

  async notifyPassengers(tripId: string, notification: {
    type: 'delay' | 'cancellation' | 'gate_change' | 'general';
    message: string;
    priority: 'low' | 'medium' | 'high';
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(notification, ['type', 'message', 'priority']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', `${this.endpoint}/${tripId}/notify-passengers`, notification);
  }

  async sendDriverInstructions(tripId: string, instructions: string): Promise<ApiResponse<void>> {
    if (!instructions.trim()) {
      return { success: false, errors: ['Les instructions ne peuvent pas être vides'] };
    }

    return this.request<void>('POST', `${this.endpoint}/${tripId}/driver-instructions`, { instructions });
  }

  // ===========================================
  // INCIDENTS ET PROBLÈMES
  // ===========================================

  async reportIncident(tripId: string, incident: {
    type: 'mechanical' | 'accident' | 'passenger_issue' | 'route_issue' | 'other';
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    location?: string;
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(incident, ['type', 'severity', 'description']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', `${this.endpoint}/${tripId}/incident`, incident);
  }

  async getIncidents(tripId: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/${tripId}/incidents`);
  }

  async resolveIncident(tripId: string, incidentId: string, resolution: string): Promise<ApiResponse<void>> {
    if (!resolution.trim()) {
      return { success: false, errors: ['La résolution ne peut pas être vide'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/${tripId}/incidents/${incidentId}/resolve`, { resolution });
  }
}