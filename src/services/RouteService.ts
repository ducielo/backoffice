// Service spécialisé pour la gestion des routes

import { BaseService } from './BaseService';
import { Route, RouteStop, ApiResponse, PaginationParams, Province } from '../types';

export class RouteService extends BaseService<Route> {
  constructor() {
    super('/routes');
  }

  // ===========================================
  // GESTION DES ROUTES
  // ===========================================

  async createRoute(routeData: Partial<Route>): Promise<ApiResponse<Route>> {
    const errors = this.validateRequired(routeData, [
      'name', 'departure', 'arrival', 'duration', 'distance', 'basePrice'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation des valeurs numériques
    if (routeData.duration && routeData.duration <= 0) {
      return { success: false, errors: ['La durée doit être positive'] };
    }

    if (routeData.distance && routeData.distance <= 0) {
      return { success: false, errors: ['La distance doit être positive'] };
    }

    if (routeData.basePrice && routeData.basePrice <= 0) {
      return { success: false, errors: ['Le prix de base doit être positif'] };
    }

    // Validation des arrêts si fournis
    if (routeData.stops && routeData.stops.length > 0) {
      const stopErrors = this.validateStops(routeData.stops);
      if (stopErrors.length > 0) {
        return { success: false, errors: stopErrors };
      }
    }

    return this.create(routeData);
  }

  async updateRoute(id: string, routeData: Partial<Route>): Promise<ApiResponse<Route>> {
    // Validation des valeurs numériques si fournies
    if (routeData.duration && routeData.duration <= 0) {
      return { success: false, errors: ['La durée doit être positive'] };
    }

    if (routeData.distance && routeData.distance <= 0) {
      return { success: false, errors: ['La distance doit être positive'] };
    }

    if (routeData.basePrice && routeData.basePrice <= 0) {
      return { success: false, errors: ['Le prix de base doit être positif'] };
    }

    return this.update(id, routeData);
  }

  // ===========================================
  // RECHERCHE ET FILTRAGE
  // ===========================================

  async searchRoutes(searchParams: {
    departure?: string;
    arrival?: string;
    province?: Province;
    maxDuration?: number;
    maxPrice?: number;
    isActive?: boolean;
  }): Promise<ApiResponse<Route[]>> {
    const queryString = this.buildQueryString(searchParams);
    return this.request<Route[]>('GET', `${this.endpoint}/search${queryString}`);
  }

  async getRoutesByProvince(province: Province, params?: PaginationParams): Promise<ApiResponse<Route[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Route[]>('GET', `${this.endpoint}/province/${province}${queryString}`);
  }

  async getActiveRoutes(params?: PaginationParams): Promise<ApiResponse<Route[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Route[]>('GET', `${this.endpoint}/active${queryString}`);
  }

  async getInactiveRoutes(params?: PaginationParams): Promise<ApiResponse<Route[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Route[]>('GET', `${this.endpoint}/inactive${queryString}`);
  }

  async getRoutesByDistance(minDistance: number, maxDistance: number): Promise<ApiResponse<Route[]>> {
    const params = { minDistance, maxDistance };
    const queryString = this.buildQueryString(params);
    return this.request<Route[]>('GET', `${this.endpoint}/distance-range${queryString}`);
  }

  async getRoutesByDuration(minDuration: number, maxDuration: number): Promise<ApiResponse<Route[]>> {
    const params = { minDuration, maxDuration };
    const queryString = this.buildQueryString(params);
    return this.request<Route[]>('GET', `${this.endpoint}/duration-range${queryString}`);
  }

  // ===========================================
  // GESTION DES ARRÊTS
  // ===========================================

  async addStop(routeId: string, stop: Omit<RouteStop, 'id'>): Promise<ApiResponse<RouteStop>> {
    const errors = this.validateRequired(stop, ['name', 'order']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    if (stop.order < 0) {
      return { success: false, errors: ['L\'ordre de l\'arrêt doit être positif'] };
    }

    // Validation des heures si fournies
    if (stop.arrivalTime && !this.validateTimeFormat(stop.arrivalTime)) {
      return { success: false, errors: ['Format d\'heure d\'arrivée invalide (HH:mm)'] };
    }

    if (stop.departureTime && !this.validateTimeFormat(stop.departureTime)) {
      return { success: false, errors: ['Format d\'heure de départ invalide (HH:mm)'] };
    }

    return this.request<RouteStop>('POST', `${this.endpoint}/${routeId}/stops`, stop);
  }

  async updateStop(routeId: string, stopId: string, stopData: Partial<RouteStop>): Promise<ApiResponse<RouteStop>> {
    // Validation des heures si fournies
    if (stopData.arrivalTime && !this.validateTimeFormat(stopData.arrivalTime)) {
      return { success: false, errors: ['Format d\'heure d\'arrivée invalide (HH:mm)'] };
    }

    if (stopData.departureTime && !this.validateTimeFormat(stopData.departureTime)) {
      return { success: false, errors: ['Format d\'heure de départ invalide (HH:mm)'] };
    }

    return this.request<RouteStop>('PUT', `${this.endpoint}/${routeId}/stops/${stopId}`, stopData);
  }

  async removeStop(routeId: string, stopId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${routeId}/stops/${stopId}`);
  }

  async getStops(routeId: string): Promise<ApiResponse<RouteStop[]>> {
    return this.request<RouteStop[]>('GET', `${this.endpoint}/${routeId}/stops`);
  }

  async reorderStops(routeId: string, stopIds: string[]): Promise<ApiResponse<RouteStop[]>> {
    if (stopIds.length === 0) {
      return { success: false, errors: ['Aucun arrêt fourni'] };
    }

    return this.request<RouteStop[]>('PUT', `${this.endpoint}/${routeId}/stops/reorder`, { stopIds });
  }

  // ===========================================
  // ACTIVATION/DÉSACTIVATION
  // ===========================================

  async activateRoute(routeId: string): Promise<ApiResponse<Route>> {
    return this.request<Route>('PUT', `${this.endpoint}/${routeId}/activate`);
  }

  async deactivateRoute(routeId: string, reason?: string): Promise<ApiResponse<Route>> {
    return this.request<Route>('PUT', `${this.endpoint}/${routeId}/deactivate`, { reason });
  }

  async bulkActivate(routeIds: string[]): Promise<ApiResponse<void>> {
    if (routeIds.length === 0) {
      return { success: false, errors: ['Aucune route sélectionnée'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/bulk/activate`, { routeIds });
  }

  async bulkDeactivate(routeIds: string[], reason?: string): Promise<ApiResponse<void>> {
    if (routeIds.length === 0) {
      return { success: false, errors: ['Aucune route sélectionnée'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/bulk/deactivate`, { routeIds, reason });
  }

  // ===========================================
  // PLANIFICATION ET HORAIRES
  // ===========================================

  async getSchedule(routeId: string, date?: Date): Promise<ApiResponse<any[]>> {
    const params = date ? { date: this.formatDate(date) } : {};
    const queryString = this.buildQueryString(params);
    return this.request<any[]>('GET', `${this.endpoint}/${routeId}/schedule${queryString}`);
  }

  async createScheduleTemplate(routeId: string, template: {
    name: string;
    departureTimes: string[];
    validDays: number[]; // 0-6 (dimanche à samedi)
    validFrom: Date;
    validTo?: Date;
  }): Promise<ApiResponse<any>> {
    const errors = this.validateRequired(template, ['name', 'departureTimes', 'validDays', 'validFrom']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation des heures de départ
    for (const time of template.departureTimes) {
      if (!this.validateTimeFormat(time)) {
        return { success: false, errors: [`Format d'heure invalide: ${time}`] };
      }
    }

    // Validation des jours valides
    if (template.validDays.some(day => day < 0 || day > 6)) {
      return { success: false, errors: ['Les jours valides doivent être entre 0 (dimanche) et 6 (samedi)'] };
    }

    const data = {
      ...template,
      validFrom: this.formatDate(template.validFrom),
      validTo: template.validTo ? this.formatDate(template.validTo) : undefined
    };

    return this.request<any>('POST', `${this.endpoint}/${routeId}/schedule-template`, data);
  }

  async getScheduleTemplates(routeId: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/${routeId}/schedule-templates`);
  }

  async applyScheduleTemplate(routeId: string, templateId: string, params: {
    startDate: Date;
    endDate: Date;
    excludeDates?: Date[];
  }): Promise<ApiResponse<void>> {
    const data = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      excludeDates: params.excludeDates?.map(date => this.formatDate(date))
    };

    return this.request<void>('POST', `${this.endpoint}/${routeId}/apply-schedule/${templateId}`, data);
  }

  // ===========================================
  // ANALYSE ET STATISTIQUES
  // ===========================================

  async getRouteStats(routeId: string, period: string): Promise<ApiResponse<{
    totalTrips: number;
    completedTrips: number;
    cancelledTrips: number;
    averageOccupancy: number;
    totalRevenue: number;
    averageDelay: number;
    customerSatisfaction?: number;
  }>> {
    return this.request<{
      totalTrips: number;
      completedTrips: number;
      cancelledTrips: number;
      averageOccupancy: number;
      totalRevenue: number;
      averageDelay: number;
      customerSatisfaction?: number;
    }>('GET', `${this.endpoint}/${routeId}/stats?period=${period}`);
  }

  async getPopularRoutes(period: string, limit: number = 10): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/popular?period=${period}&limit=${limit}`);
  }

  async getProfitabilityReport(routeId?: string): Promise<ApiResponse<any>> {
    const url = routeId 
      ? `${this.endpoint}/${routeId}/profitability` 
      : `${this.endpoint}/profitability-report`;
    return this.request<any>('GET', url);
  }

  async getPerformanceMetrics(routeId: string, params: {
    startDate: Date;
    endDate: Date;
    metrics: string[];
  }): Promise<ApiResponse<any>> {
    const data = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      metrics: params.metrics
    };
    const queryString = this.buildQueryString(data);
    return this.request<any>('GET', `${this.endpoint}/${routeId}/performance${queryString}`);
  }

  // ===========================================
  // OPTIMISATION ET RECOMMANDATIONS
  // ===========================================

  async getRouteOptimization(routeId: string): Promise<ApiResponse<{
    currentEfficiency: number;
    recommendations: any[];
    potentialSavings: number;
    optimizedSchedule?: any;
  }>> {
    return this.request<{
      currentEfficiency: number;
      recommendations: any[];
      potentialSavings: number;
      optimizedSchedule?: any;
    }>('GET', `${this.endpoint}/${routeId}/optimization`);
  }

  async suggestNewRoutes(criteria: {
    minDemand: number;
    maxDistance: number;
    targetProfit: number;
    excludeExisting: boolean;
  }): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('POST', `${this.endpoint}/suggestions`, criteria);
  }

  async analyzeRouteCompetition(routeId: string): Promise<ApiResponse<{
    competitors: any[];
    marketShare: number;
    priceComparison: any;
    recommendations: string[];
  }>> {
    return this.request<{
      competitors: any[];
      marketShare: number;
      priceComparison: any;
      recommendations: string[];
    }>('GET', `${this.endpoint}/${routeId}/competition-analysis`);
  }

  // ===========================================
  // IMPORT/EXPORT
  // ===========================================

  async exportRoutes(format: 'csv' | 'excel' = 'csv', filters?: any): Promise<ApiResponse<Blob>> {
    const params = { format, ...filters };
    const queryString = this.buildQueryString(params);
    
    try {
      const response = await fetch(`${this.baseUrl}${this.endpoint}/export${queryString}`, {
        method: 'GET',
        headers: {
          'Authorization': this.getAuthToken(),
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      return { success: true, data: blob };
    } catch (error) {
      return this.handleError(error, 'export des routes');
    }
  }

  private getAuthToken(): string {
    return localStorage.getItem('karis_auth_token') || '';
  }

  async importRoutes(file: File): Promise<ApiResponse<{ 
    imported: number; 
    failed: number; 
    errors: string[] 
  }>> {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${this.baseUrl}${this.endpoint}/import`, {
        method: 'POST',
        headers: {
          'Authorization': this.getAuthToken(),
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      return this.handleError(error, 'import des routes');
    }
  }

  // ===========================================
  // MÉTHODES UTILITAIRES PRIVÉES
  // ===========================================

  private validateStops(stops: RouteStop[]): string[] {
    const errors: string[] = [];
    const orders = stops.map(stop => stop.order);
    
    // Vérifier les ordres uniques
    if (new Set(orders).size !== orders.length) {
      errors.push('Les ordres des arrêts doivent être uniques');
    }

    // Vérifier les heures
    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i];
      
      if (stop.arrivalTime && !this.validateTimeFormat(stop.arrivalTime)) {
        errors.push(`Arrêt ${i + 1}: format d'heure d'arrivée invalide`);
      }
      
      if (stop.departureTime && !this.validateTimeFormat(stop.departureTime)) {
        errors.push(`Arrêt ${i + 1}: format d'heure de départ invalide`);
      }
      
      if (stop.arrivalTime && stop.departureTime && stop.arrivalTime >= stop.departureTime) {
        errors.push(`Arrêt ${i + 1}: l'heure de départ doit être après l'heure d'arrivée`);
      }
    }

    return errors;
  }

  private validateTimeFormat(time: string): boolean {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  }
}