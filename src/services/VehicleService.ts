// Service spécialisé pour la gestion des véhicules

import { BaseService } from './BaseService';
import { Vehicle, Driver, ApiResponse, PaginationParams } from '../types';

export class VehicleService extends BaseService<Vehicle> {
  constructor() {
    super('/vehicles');
  }

  // ===========================================
  // GESTION DES VÉHICULES
  // ===========================================

  async createVehicle(vehicleData: Partial<Vehicle>): Promise<ApiResponse<Vehicle>> {
    const errors = this.validateRequired(vehicleData, [
      'plateNumber', 'model', 'brand', 'capacity'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation de la capacité
    if (vehicleData.capacity && vehicleData.capacity <= 0) {
      return { success: false, errors: ['La capacité doit être positive'] };
    }

    // Validation du numéro de plaque (format Gabon)
    if (vehicleData.plateNumber) {
      const plateRegex = /^[A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{1,2}$/i;
      if (!plateRegex.test(vehicleData.plateNumber)) {
        return { success: false, errors: ['Format de plaque d\'immatriculation invalide'] };
      }
    }

    return this.create(vehicleData);
  }

  async updateVehicle(id: string, vehicleData: Partial<Vehicle>): Promise<ApiResponse<Vehicle>> {
    // Validation de la capacité si fournie
    if (vehicleData.capacity && vehicleData.capacity <= 0) {
      return { success: false, errors: ['La capacité doit être positive'] };
    }

    return this.update(id, vehicleData);
  }

  // ===========================================
  // RECHERCHE ET FILTRAGE
  // ===========================================

  async searchVehicles(searchTerm: string): Promise<ApiResponse<Vehicle[]>> {
    return this.request<Vehicle[]>('GET', `${this.endpoint}/search?q=${encodeURIComponent(searchTerm)}`);
  }

  async getVehiclesByStatus(status: 'active' | 'maintenance' | 'inactive', params?: PaginationParams): Promise<ApiResponse<Vehicle[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Vehicle[]>('GET', `${this.endpoint}/status/${status}${queryString}`);
  }

  async getAvailableVehicles(params?: PaginationParams): Promise<ApiResponse<Vehicle[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Vehicle[]>('GET', `${this.endpoint}/available${queryString}`);
  }

  async getVehiclesByBrand(brand: string, params?: PaginationParams): Promise<ApiResponse<Vehicle[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Vehicle[]>('GET', `${this.endpoint}/brand/${encodeURIComponent(brand)}${queryString}`);
  }

  async getVehiclesByCapacityRange(minCapacity: number, maxCapacity: number): Promise<ApiResponse<Vehicle[]>> {
    const params = { minCapacity, maxCapacity };
    const queryString = this.buildQueryString(params);
    return this.request<Vehicle[]>('GET', `${this.endpoint}/capacity-range${queryString}`);
  }

  // ===========================================
  // AFFECTATION ET GESTION DES CHAUFFEURS
  // ===========================================

  async assignToDriver(vehicleId: string, driverId: string): Promise<ApiResponse<Vehicle>> {
    return this.request<Vehicle>('PUT', `${this.endpoint}/${vehicleId}/assign-driver`, { driverId });
  }

  async unassignFromDriver(vehicleId: string): Promise<ApiResponse<Vehicle>> {
    return this.request<Vehicle>('PUT', `${this.endpoint}/${vehicleId}/unassign-driver`);
  }

  async getAssignedDriver(vehicleId: string): Promise<ApiResponse<Driver | null>> {
    return this.request<Driver | null>('GET', `${this.endpoint}/${vehicleId}/driver`);
  }

  async getUnassignedVehicles(): Promise<ApiResponse<Vehicle[]>> {
    return this.request<Vehicle[]>('GET', `${this.endpoint}/unassigned`);
  }

  // ===========================================
  // MAINTENANCE ET ENTRETIEN
  // ===========================================

  async setMaintenance(vehicleId: string, maintenanceData: {
    type: 'routine' | 'repair' | 'inspection';
    description: string;
    scheduledDate: Date;
    estimatedDuration: number; // en heures
    cost?: number;
    provider?: string;
  }): Promise<ApiResponse<Vehicle>> {
    const errors = this.validateRequired(maintenanceData, [
      'type', 'description', 'scheduledDate', 'estimatedDuration'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    if (maintenanceData.estimatedDuration <= 0) {
      return { success: false, errors: ['La durée estimée doit être positive'] };
    }

    if (maintenanceData.cost && maintenanceData.cost < 0) {
      return { success: false, errors: ['Le coût ne peut pas être négatif'] };
    }

    return this.request<Vehicle>('PUT', `${this.endpoint}/${vehicleId}/maintenance`, {
      ...maintenanceData,
      scheduledDate: this.formatDate(maintenanceData.scheduledDate)
    });
  }

  async completeMaintenance(vehicleId: string, completionData: {
    actualCost?: number;
    notes?: string;
    nextMaintenanceDate?: Date;
  }): Promise<ApiResponse<Vehicle>> {
    const data = {
      ...completionData,
      nextMaintenanceDate: completionData.nextMaintenanceDate 
        ? this.formatDate(completionData.nextMaintenanceDate) 
        : undefined
    };

    return this.request<Vehicle>('PUT', `${this.endpoint}/${vehicleId}/maintenance/complete`, data);
  }

  async getMaintenanceHistory(vehicleId: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/${vehicleId}/maintenance/history`);
  }

  async getUpcomingMaintenance(days: number = 30): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/maintenance/upcoming?days=${days}`);
  }

  async getOverdueMaintenance(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/maintenance/overdue`);
  }

  async scheduleMaintenanceReminder(vehicleId: string, reminderData: {
    reminderDate: Date;
    message: string;
    recipients: string[];
  }): Promise<ApiResponse<void>> {
    const data = {
      ...reminderData,
      reminderDate: this.formatDate(reminderData.reminderDate)
    };

    return this.request<void>('POST', `${this.endpoint}/${vehicleId}/maintenance/reminder`, data);
  }

  // ===========================================
  // INSPECTIONS ET CONTRÔLES
  // ===========================================

  async recordInspection(vehicleId: string, inspection: {
    type: 'pre-trip' | 'post-trip' | 'routine' | 'safety';
    inspectorId: string;
    checklist: Record<string, boolean>;
    notes?: string;
    issues?: string[];
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(inspection, ['type', 'inspectorId', 'checklist']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', `${this.endpoint}/${vehicleId}/inspections`, inspection);
  }

  async getInspections(vehicleId: string, params?: {
    type?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<ApiResponse<any[]>> {
    const queryParams = {
      type: params?.type,
      startDate: params?.startDate ? this.formatDate(params.startDate) : undefined,
      endDate: params?.endDate ? this.formatDate(params.endDate) : undefined,
      limit: params?.limit || 50
    };
    const queryString = this.buildQueryString(queryParams);
    return this.request<any[]>('GET', `${this.endpoint}/${vehicleId}/inspections${queryString}`);
  }

  async getFailedInspections(params?: PaginationParams): Promise<ApiResponse<any[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<any[]>('GET', `${this.endpoint}/inspections/failed${queryString}`);
  }

  // ===========================================
  // INCIDENTS ET PROBLÈMES
  // ===========================================

  async reportIssue(vehicleId: string, issue: {
    type: 'mechanical' | 'electrical' | 'cosmetic' | 'safety' | 'other';
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    reportedBy: string;
    location?: string;
    photos?: string[];
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(issue, ['type', 'severity', 'description', 'reportedBy']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', `${this.endpoint}/${vehicleId}/issues`, issue);
  }

  async getIssues(vehicleId: string, status?: 'open' | 'in_progress' | 'resolved'): Promise<ApiResponse<any[]>> {
    const params = status ? `?status=${status}` : '';
    return this.request<any[]>('GET', `${this.endpoint}/${vehicleId}/issues${params}`);
  }

  async resolveIssue(vehicleId: string, issueId: string, resolution: {
    description: string;
    cost?: number;
    resolvedBy: string;
    partsUsed?: string[];
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(resolution, ['description', 'resolvedBy']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('PUT', `${this.endpoint}/${vehicleId}/issues/${issueId}/resolve`, resolution);
  }

  async getCriticalIssues(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/issues/critical`);
  }

  // ===========================================
  // LOCALISATION ET TRACKING
  // ===========================================

  async updateLocation(vehicleId: string, location: {
    latitude: number;
    longitude: number;
    heading?: number;
    speed?: number;
  }): Promise<ApiResponse<void>> {
    if (!location.latitude || !location.longitude) {
      return { success: false, errors: ['Latitude et longitude sont requises'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/${vehicleId}/location`, location);
  }

  async getLocation(vehicleId: string): Promise<ApiResponse<{
    latitude: number;
    longitude: number;
    heading?: number;
    speed?: number;
    lastUpdate: Date;
  }>> {
    return this.request<{
      latitude: number;
      longitude: number;
      heading?: number;
      speed?: number;
      lastUpdate: Date;
    }>('GET', `${this.endpoint}/${vehicleId}/location`);
  }

  async getLocationHistory(vehicleId: string, params: {
    startDate: Date;
    endDate: Date;
  }): Promise<ApiResponse<any[]>> {
    const queryParams = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate)
    };
    const queryString = this.buildQueryString(queryParams);
    return this.request<any[]>('GET', `${this.endpoint}/${vehicleId}/location/history${queryString}`);
  }

  async getAllVehicleLocations(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/locations/all`);
  }

  // ===========================================
  // CARBURANT ET CONSOMMATION
  // ===========================================

  async recordFuelPurchase(vehicleId: string, purchase: {
    amount: number;
    liters: number;
    pricePerLiter: number;
    station: string;
    driverId: string;
    receipt?: string;
    odometer?: number;
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(purchase, [
      'amount', 'liters', 'pricePerLiter', 'station', 'driverId'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    if (purchase.amount <= 0 || purchase.liters <= 0 || purchase.pricePerLiter <= 0) {
      return { success: false, errors: ['Montant, litres et prix par litre doivent être positifs'] };
    }

    return this.request<void>('POST', `${this.endpoint}/${vehicleId}/fuel-purchases`, purchase);
  }

  async getFuelPurchases(vehicleId: string, params?: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<ApiResponse<any[]>> {
    const queryParams = {
      startDate: params?.startDate ? this.formatDate(params.startDate) : undefined,
      endDate: params?.endDate ? this.formatDate(params.endDate) : undefined,
      limit: params?.limit || 50
    };
    const queryString = this.buildQueryString(queryParams);
    return this.request<any[]>('GET', `${this.endpoint}/${vehicleId}/fuel-purchases${queryString}`);
  }

  async getFuelConsumptionStats(vehicleId: string, period: string): Promise<ApiResponse<{
    averageConsumption: number;
    totalLiters: number;
    totalCost: number;
    efficiency: number;
  }>> {
    return this.request<{
      averageConsumption: number;
      totalLiters: number;
      totalCost: number;
      efficiency: number;
    }>('GET', `${this.endpoint}/${vehicleId}/fuel-stats?period=${period}`);
  }

  // ===========================================
  // DOCUMENTS ET ASSURANCE
  // ===========================================

  async uploadDocument(vehicleId: string, document: {
    type: 'registration' | 'insurance' | 'inspection' | 'manual' | 'other';
    title: string;
    expiryDate?: Date;
    file: File;
  }): Promise<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('file', document.file);
    formData.append('type', document.type);
    formData.append('title', document.title);
    if (document.expiryDate) {
      formData.append('expiryDate', this.formatDate(document.expiryDate));
    }

    try {
      const response = await fetch(`${this.baseUrl}${this.endpoint}/${vehicleId}/documents`, {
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
      return this.handleError(error, 'upload du document');
    }
  }

  private getAuthToken(): string {
    return localStorage.getItem('karis_auth_token') || '';
  }

  async getDocuments(vehicleId: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/${vehicleId}/documents`);
  }

  async deleteDocument(vehicleId: string, documentId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${vehicleId}/documents/${documentId}`);
  }

  async getExpiringDocuments(days: number = 30): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/documents/expiring?days=${days}`);
  }

  // ===========================================
  // STATISTIQUES ET RAPPORTS
  // ===========================================

  async getVehicleStats(vehicleId: string): Promise<ApiResponse<{
    totalTrips: number;
    totalDistance: number;
    averageSpeed: number;
    utilization: number;
    maintenanceCost: number;
    fuelCost: number;
  }>> {
    return this.request<{
      totalTrips: number;
      totalDistance: number;
      averageSpeed: number;
      utilization: number;
      maintenanceCost: number;
      fuelCost: number;
    }>('GET', `${this.endpoint}/${vehicleId}/stats`);
  }

  async getFleetStats(): Promise<ApiResponse<{
    totalVehicles: number;
    activeVehicles: number;
    inMaintenanceVehicles: number;
    averageAge: number;
    totalMaintenanceCost: number;
    averageUtilization: number;
  }>> {
    return this.request<{
      totalVehicles: number;
      activeVehicles: number;
      inMaintenanceVehicles: number;
      averageAge: number;
      totalMaintenanceCost: number;
      averageUtilization: number;
    }>('GET', `${this.endpoint}/fleet/stats`);
  }

  async getPerformanceReport(vehicleId: string, period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `${this.endpoint}/${vehicleId}/performance?period=${period}`);
  }

  async getMaintenanceCostReport(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `${this.endpoint}/maintenance/cost-report?period=${period}`);
  }
}