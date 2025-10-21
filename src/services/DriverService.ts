// Service Chauffeur - Gestion des opérations de conduite

import { BaseService } from './BaseService';
import { Trip, Vehicle, Driver, ApiResponse } from '../types';

export class DriverService extends BaseService<any> {
  constructor() {
    super('/driver');
  }

  // ===========================================
  // GESTION DES VOYAGES (Chauffeur)
  // ===========================================

  async getMyTrips(status?: string): Promise<ApiResponse<Trip[]>> {
    const params = status ? `?status=${status}` : '';
    return this.request<Trip[]>('GET', `/trips/my${params}`);
  }

  async getTodayTrips(): Promise<ApiResponse<Trip[]>> {
    return this.request<Trip[]>('GET', '/trips/today');
  }

  async getCurrentTrip(): Promise<ApiResponse<Trip | null>> {
    return this.request<Trip | null>('GET', '/trips/current');
  }

  async getUpcomingTrips(): Promise<ApiResponse<Trip[]>> {
    return this.request<Trip[]>('GET', '/trips/upcoming');
  }

  async getTripPassengers(tripId: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `/trips/${tripId}/passengers`);
  }

  async startTrip(tripId: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `/trips/${tripId}/start`);
  }

  async completeTrip(tripId: string, completionData?: any): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `/trips/${tripId}/complete`, completionData);
  }

  async pauseTrip(tripId: string, reason: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `/trips/${tripId}/pause`, { reason });
  }

  async resumeTrip(tripId: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `/trips/${tripId}/resume`);
  }

  async reportTripDelay(tripId: string, delayMinutes: number, reason: string): Promise<ApiResponse<Trip>> {
    return this.request<Trip>('PUT', `/trips/${tripId}/delay`, { delayMinutes, reason });
  }

  // ===========================================
  // GESTION DU VÉHICULE (Chauffeur)
  // ===========================================

  async getMyVehicle(): Promise<ApiResponse<Vehicle | null>> {
    return this.request<Vehicle | null>('GET', '/vehicle/my');
  }

  async updateVehicleLocation(location: { lat: number; lng: number; speed?: number }): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', '/vehicle/location', location);
  }

  async performPreTripInspection(inspection: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(inspection, ['fuelLevel', 'tiresCondition', 'brakesCondition']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/vehicle/pre-trip-inspection', inspection);
  }

  async performPostTripInspection(inspection: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/vehicle/post-trip-inspection', inspection);
  }

  async reportVehicleIssue(issue: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(issue, ['type', 'description', 'severity']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/vehicle/issue', issue);
  }

  async updateFuelLevel(fuelLevel: number): Promise<ApiResponse<void>> {
    if (fuelLevel < 0 || fuelLevel > 100) {
      return { success: false, errors: ['Le niveau de carburant doit être entre 0 et 100%'] };
    }

    return this.request<void>('PUT', '/vehicle/fuel-level', { fuelLevel });
  }

  async recordFuelPurchase(purchase: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(purchase, ['amount', 'liters', 'station', 'receipt']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/vehicle/fuel-purchase', purchase);
  }

  // ===========================================
  // GESTION DU PROFIL (Chauffeur)
  // ===========================================

  async getMyProfile(): Promise<ApiResponse<Driver>> {
    return this.request<Driver>('GET', '/profile/my');
  }

  async updateMyProfile(profileData: Partial<Driver>): Promise<ApiResponse<Driver>> {
    return this.request<Driver>('PUT', '/profile/my', profileData);
  }

  async updateAvailability(available: boolean, reason?: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', '/profile/availability', { available, reason });
  }

  async getMyStats(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/profile/stats?period=${period}`);
  }

  async getMyRating(): Promise<ApiResponse<{ rating: number; totalRatings: number; comments: any[] }>> {
    return this.request<{ rating: number; totalRatings: number; comments: any[] }>('GET', '/profile/rating');
  }

  // ===========================================
  // GESTION DES HORAIRES (Chauffeur)
  // ===========================================

  async getMySchedule(week?: string): Promise<ApiResponse<any[]>> {
    const params = week ? `?week=${week}` : '';
    return this.request<any[]>('GET', `/schedule/my${params}`);
  }

  async requestScheduleChange(request: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(request, ['date', 'reason', 'proposedChange']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/schedule/change-request', request);
  }

  async confirmSchedule(scheduleId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `/schedule/${scheduleId}/confirm`);
  }

  async requestTimeOff(request: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(request, ['startDate', 'endDate', 'reason']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/schedule/time-off-request', request);
  }

  // ===========================================
  // COMMUNICATIONS (Chauffeur)
  // ===========================================

  async sendMessageToDispatch(message: string, priority: 'low' | 'medium' | 'high' = 'medium'): Promise<ApiResponse<void>> {
    if (!message.trim()) {
      return { success: false, errors: ['Le message ne peut pas être vide'] };
    }

    return this.request<void>('POST', '/communications/dispatch', { message, priority });
  }

  async getMyMessages(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/communications/my');
  }

  async markMessageAsRead(messageId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `/communications/${messageId}/read`);
  }

  async getNotifications(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/notifications/my');
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `/notifications/${notificationId}/read`);
  }

  // ===========================================
  // URGENCES ET INCIDENTS (Chauffeur)
  // ===========================================

  async reportEmergency(emergency: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(emergency, ['type', 'description', 'location']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/emergency/report', emergency);
  }

  async reportAccident(accident: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(accident, ['description', 'location', 'severity', 'injured']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/accident/report', accident);
  }

  async reportRouteIssue(issue: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(issue, ['type', 'description', 'location']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/route/issue', issue);
  }

  async requestRoadAssistance(request: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(request, ['type', 'description', 'location']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/assistance/request', request);
  }

  // ===========================================
  // TRACKING ET LOCALISATION (Chauffeur)
  // ===========================================

  async startLocationTracking(): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/tracking/start');
  }

  async stopLocationTracking(): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/tracking/stop');
  }

  async updateLocation(location: { lat: number; lng: number; heading?: number; speed?: number }): Promise<ApiResponse<void>> {
    if (!location.lat || !location.lng) {
      return { success: false, errors: ['Latitude et longitude sont requises'] };
    }

    return this.request<void>('PUT', '/tracking/location', location);
  }

  async getRouteNavigation(tripId: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/navigation/route/${tripId}`);
  }

  async reportTrafficUpdate(update: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/traffic/update', update);
  }

  // ===========================================
  // FINANCES ET TEMPS DE TRAVAIL (Chauffeur)
  // ===========================================

  async recordWorkingTime(timeData: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(timeData, ['startTime', 'endTime', 'breakDuration']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/time/record', timeData);
  }

  async getWorkingTimeReport(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/time/report?period=${period}`);
  }

  async getEarningsReport(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/earnings/report?period=${period}`);
  }

  async recordExpense(expense: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(expense, ['type', 'amount', 'description', 'receipt']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/expenses/record', expense);
  }

  async getExpensesReport(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/expenses/report?period=${period}`);
  }

  // ===========================================
  // FORMATION ET DOCUMENTS (Chauffeur)
  // ===========================================

  async getTrainingModules(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/training/modules');
  }

  async completeTrainingModule(moduleId: string, score?: number): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/training/modules/${moduleId}/complete`, { score });
  }

  async getMyDocuments(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/documents/my');
  }

  async uploadDocument(document: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/documents/upload', document);
  }

  async renewLicense(licenseData: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/license/renew', licenseData);
  }

  // ===========================================
  // FEEDBACK ET ÉVALUATIONS (Chauffeur)
  // ===========================================

  async submitFeedback(feedback: any): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(feedback, ['type', 'message']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', '/feedback/submit', feedback);
  }

  async rateTrip(tripId: string, rating: number, comment?: string): Promise<ApiResponse<void>> {
    if (rating < 1 || rating > 5) {
      return { success: false, errors: ['La note doit être entre 1 et 5'] };
    }

    return this.request<void>('POST', `/trips/${tripId}/rate`, { rating, comment });
  }

  async getPerformanceReview(): Promise<ApiResponse<any>> {
    return this.request<any>('GET', '/performance/review');
  }
}