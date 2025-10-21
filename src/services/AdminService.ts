// Service Admin - Gestion complète du système Karis Continental

import { BaseService } from './BaseService';
import { User, Trip, Route, Vehicle, Driver, Ticket, Report, SystemStatus, ApiResponse } from '../types';
import { TripService } from './TripService';
import { UserService } from './UserService';
import { VehicleService } from './VehicleService';
import { RouteService } from './RouteService';
import { TicketService } from './TicketService';
import { ReportService } from './ReportService';

export class AdminService extends BaseService<any> {
  private tripService: TripService;
  private userService: UserService;
  private vehicleService: VehicleService;
  private routeService: RouteService;
  private ticketService: TicketService;
  private reportService: ReportService;

  constructor() {
    super('/admin');
    this.tripService = new TripService();
    this.userService = new UserService();
    this.vehicleService = new VehicleService();
    this.routeService = new RouteService();
    this.ticketService = new TicketService();
    this.reportService = new ReportService();
  }

  // ===========================================
  // GESTION GLOBALE DU SYSTÈME
  // ===========================================

  async getSystemStatus(): Promise<ApiResponse<SystemStatus>> {
    return this.request<SystemStatus>('GET', '/system/status');
  }

  async getSystemStats(): Promise<ApiResponse<any>> {
    return this.request<any>('GET', '/system/stats');
  }

  async getDashboardData(): Promise<ApiResponse<any>> {
    try {
      const [trips, users, vehicles, tickets, systemStatus] = await Promise.all([
        this.tripService.getAll({ page: 1, limit: 10 }),
        this.userService.getAll({ page: 1, limit: 10 }),
        this.vehicleService.getAll({ page: 1, limit: 10 }),
        this.ticketService.getAll({ page: 1, limit: 10 }),
        this.getSystemStatus()
      ]);

      return {
        success: true,
        data: {
          recentTrips: trips.data || [],
          recentUsers: users.data || [],
          vehicles: vehicles.data || [],
          recentTickets: tickets.data || [],
          systemStatus: systemStatus.data,
          stats: {
            totalTrips: trips.meta?.total || 0,
            totalUsers: users.meta?.total || 0,
            totalVehicles: vehicles.meta?.total || 0,
            totalTickets: tickets.meta?.total || 0
          }
        }
      };
    } catch (error) {
      return this.handleError(error, 'récupération des données du dashboard');
    }
  }

  // ===========================================
  // DÉLÉGATION AUX SERVICES SPÉCIALISÉS
  // L'admin peut tout faire
  // ===========================================

  // Gestion des voyages (Admin + Agent + Chauffeur)
  async getAllTrips(params?: any): Promise<ApiResponse<Trip[]>> {
    return this.tripService.getAll(params);
  }

  async createTrip(tripData: Partial<Trip>): Promise<ApiResponse<Trip>> {
    return this.tripService.create(tripData);
  }

  async updateTrip(id: string, tripData: Partial<Trip>): Promise<ApiResponse<Trip>> {
    return this.tripService.update(id, tripData);
  }

  async deleteTrip(id: string): Promise<ApiResponse<void>> {
    return this.tripService.delete(id);
  }

  async startTrip(tripId: string): Promise<ApiResponse<Trip>> {
    return this.tripService.startTrip(tripId);
  }

  async completeTrip(tripId: string): Promise<ApiResponse<Trip>> {
    return this.tripService.completeTrip(tripId);
  }

  async cancelTrip(tripId: string, reason: string): Promise<ApiResponse<Trip>> {
    return this.tripService.cancelTrip(tripId, reason);
  }

  // Gestion des utilisateurs (Admin seulement)
  async getAllUsers(params?: any): Promise<ApiResponse<User[]>> {
    return this.userService.getAll(params);
  }

  async createUser(userData: Partial<User>): Promise<ApiResponse<User>> {
    const errors = this.validateRequired(userData, ['email', 'firstName', 'lastName', 'role']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    if (userData.email && !this.validateEmail(userData.email)) {
      return { success: false, errors: ['Email invalide'] };
    }

    return this.userService.create(userData);
  }

  async updateUser(id: string, userData: Partial<User>): Promise<ApiResponse<User>> {
    return this.userService.update(id, userData);
  }

  async deleteUser(id: string): Promise<ApiResponse<void>> {
    return this.userService.delete(id);
  }

  async activateUser(id: string): Promise<ApiResponse<User>> {
    return this.userService.activate(id);
  }

  async deactivateUser(id: string): Promise<ApiResponse<User>> {
    return this.userService.deactivate(id);
  }

  // Gestion des véhicules (Admin + Agent)
  async getAllVehicles(params?: any): Promise<ApiResponse<Vehicle[]>> {
    return this.vehicleService.getAll(params);
  }

  async createVehicle(vehicleData: Partial<Vehicle>): Promise<ApiResponse<Vehicle>> {
    return this.vehicleService.create(vehicleData);
  }

  async updateVehicle(id: string, vehicleData: Partial<Vehicle>): Promise<ApiResponse<Vehicle>> {
    return this.vehicleService.update(id, vehicleData);
  }

  async deleteVehicle(id: string): Promise<ApiResponse<void>> {
    return this.vehicleService.delete(id);
  }

  async assignVehicleToDriver(vehicleId: string, driverId: string): Promise<ApiResponse<Vehicle>> {
    return this.vehicleService.assignToDriver(vehicleId, driverId);
  }

  async setVehicleMaintenance(vehicleId: string, maintenanceData: any): Promise<ApiResponse<Vehicle>> {
    return this.vehicleService.setMaintenance(vehicleId, maintenanceData);
  }

  // Gestion des routes (Admin seulement)
  async getAllRoutes(params?: any): Promise<ApiResponse<Route[]>> {
    return this.routeService.getAll(params);
  }

  async createRoute(routeData: Partial<Route>): Promise<ApiResponse<Route>> {
    return this.routeService.create(routeData);
  }

  async updateRoute(id: string, routeData: Partial<Route>): Promise<ApiResponse<Route>> {
    return this.routeService.update(id, routeData);
  }

  async deleteRoute(id: string): Promise<ApiResponse<void>> {
    return this.routeService.delete(id);
  }

  // Gestion des billets (Admin + Agent)
  async getAllTickets(params?: any): Promise<ApiResponse<Ticket[]>> {
    return this.ticketService.getAll(params);
  }

  async createTicket(ticketData: Partial<Ticket>): Promise<ApiResponse<Ticket>> {
    return this.ticketService.create(ticketData);
  }

  async updateTicket(id: string, ticketData: Partial<Ticket>): Promise<ApiResponse<Ticket>> {
    return this.ticketService.update(id, ticketData);
  }

  async cancelTicket(id: string, reason: string): Promise<ApiResponse<Ticket>> {
    return this.ticketService.cancel(id, reason);
  }

  async checkInTicket(id: string, agentId: string): Promise<ApiResponse<Ticket>> {
    return this.ticketService.checkIn(id, agentId);
  }

  async refundTicket(id: string, reason: string): Promise<ApiResponse<Ticket>> {
    return this.ticketService.refund(id, reason);
  }

  // Gestion des rapports (Admin seulement)
  async generateReport(type: string, params: any): Promise<ApiResponse<Report>> {
    return this.reportService.generate(type, params);
  }

  async getAllReports(params?: any): Promise<ApiResponse<Report[]>> {
    return this.reportService.getAll(params);
  }

  async exportReport(reportId: string, format: 'pdf' | 'excel'): Promise<ApiResponse<Blob>> {
    return this.reportService.export(reportId, format);
  }

  // ===========================================
  // FONCTIONS ADMINISTRATIVES SPÉCIALES
  // ===========================================

  async backupSystem(): Promise<ApiResponse<any>> {
    return this.request<any>('POST', '/system/backup');
  }

  async restoreSystem(backupId: string): Promise<ApiResponse<any>> {
    return this.request<any>('POST', `/system/restore/${backupId}`);
  }

  async clearCache(): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/system/clear-cache');
  }

  async updateSystemSettings(settings: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', '/system/settings', settings);
  }

  async getSystemLogs(params?: any): Promise<ApiResponse<any[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<any[]>('GET', `/system/logs${queryString}`);
  }

  async getAuditLogs(params?: any): Promise<ApiResponse<any[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<any[]>('GET', `/audit/logs${queryString}`);
  }

  // ===========================================
  // ANALYTICS ET STATISTIQUES AVANCÉES
  // ===========================================

  async getAdvancedAnalytics(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `/analytics/advanced?period=${period}`);
  }

  async getRevenueAnalytics(params: any): Promise<ApiResponse<any>> {
    const queryString = this.buildQueryString(params);
    return this.request<any>('GET', `/analytics/revenue${queryString}`);
  }

  async getPerformanceMetrics(): Promise<ApiResponse<any>> {
    return this.request<any>('GET', '/analytics/performance');
  }

  async getCustomerSatisfaction(): Promise<ApiResponse<any>> {
    return this.request<any>('GET', '/analytics/satisfaction');
  }

  // ===========================================
  // GESTION DES NOTIFICATIONS ET ALERTES
  // ===========================================

  async sendSystemNotification(notification: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/notifications/system', notification);
  }

  async broadcastMessage(message: any): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/notifications/broadcast', message);
  }

  async configureAlerts(alertConfig: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', '/alerts/config', alertConfig);
  }

  // ===========================================
  // INTÉGRATIONS ET API EXTERNES
  // ===========================================

  async syncExternalData(): Promise<ApiResponse<void>> {
    return this.request<void>('POST', '/integrations/sync');
  }

  async configureIntegration(integration: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', '/integrations/config', integration);
  }

  async testIntegration(integrationId: string): Promise<ApiResponse<any>> {
    return this.request<any>('POST', `/integrations/${integrationId}/test`);
  }

  // ===========================================
  // MÉTHODES DE CHARGEMENT DE DONNÉES
  // ===========================================

  async getTrips(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/trips');
  }

  async getTickets(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/tickets');
  }

  async getUsers(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/users');
  }

  async getVehicles(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/vehicles');
  }

  async getReports(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', '/reports');
  }

  async getRealtimeData(): Promise<ApiResponse<any>> {
    return this.request<any>('GET', '/realtime');
  }

  async getRealtimeSupervision(): Promise<ApiResponse<any>> {
    return this.request<any>('GET', '/supervision');
  }

  // ===========================================
  // ACTIONS CRUD
  // ===========================================

  async createTrip(tripData: any): Promise<ApiResponse<any>> {
    return this.request<any>('POST', '/trips', tripData);
  }

  async updateTrip(tripId: string, tripData: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', `/trips/${tripId}`, tripData);
  }

  async deleteTrip(tripId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `/trips/${tripId}`);
  }

  async createUser(userData: any): Promise<ApiResponse<any>> {
    return this.request<any>('POST', '/users', userData);
  }

  async updateUser(userId: string, userData: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', `/users/${userId}`, userData);
  }

  async deleteUser(userId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `/users/${userId}`);
  }

  async createVehicle(vehicleData: any): Promise<ApiResponse<any>> {
    return this.request<any>('POST', '/vehicles', vehicleData);
  }

  async generateReport(type: string, params: any): Promise<ApiResponse<any>> {
    return this.request<any>('POST', `/reports/${type}`, params);
  }
}