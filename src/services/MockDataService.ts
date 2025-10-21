/**
 * Service de données mockées pour le développement
 * Fournit des données simulées quand le backend n'est pas disponible
 */

import { ApiResponse } from '../types';

export class MockDataService {
  private static mockUsers = [
    { id: '1', name: 'Admin Principal', email: 'admin@karis.ga', role: 'admin', status: 'active' },
    { id: '2', name: 'Agent Libreville', email: 'agent.lbv@karis.ga', role: 'agent', status: 'active' },
    { id: '3', name: 'Chauffeur Senior', email: 'driver001@karis.ga', role: 'driver', status: 'active' },
    { id: '4', name: 'Agent Port-Gentil', email: 'agent.pg@karis.ga', role: 'agent', status: 'active' },
    { id: '5', name: 'Chauffeur Junior', email: 'driver002@karis.ga', role: 'driver', status: 'inactive' }
  ];

  private static mockTrips = [
    {
      id: '1',
      departure: 'Libreville',
      arrival: 'Port-Gentil',
      departureTime: '08:00',
      arrivalTime: '14:30',
      date: '2024-01-15',
      price: 15000,
      availableSeats: 18,
      totalSeats: 18,
      status: 'active',
      vehicleId: '1',
      driverId: '3'
    },
    {
      id: '2',
      departure: 'Port-Gentil',
      arrival: 'Libreville',
      departureTime: '15:30',
      arrivalTime: '22:00',
      date: '2024-01-15',
      price: 15000,
      availableSeats: 12,
      totalSeats: 18,
      status: 'active',
      vehicleId: '1',
      driverId: '3'
    },
    {
      id: '3',
      departure: 'Libreville',
      arrival: 'Franceville',
      departureTime: '06:00',
      arrivalTime: '14:45',
      date: '2024-01-16',
      price: 22000,
      availableSeats: 22,
      totalSeats: 22,
      status: 'scheduled',
      vehicleId: '2',
      driverId: '5'
    }
  ];

  private static mockVehicles = [
    {
      id: '1',
      plateNumber: 'GAB-001-KC',
      model: 'Mercedes Sprinter',
      capacity: 18,
      status: 'active',
      lastMaintenance: '2024-01-01',
      nextMaintenanceKm: 15000,
      amenities: ['Climatisation', 'WiFi', 'Prises USB']
    },
    {
      id: '2',
      plateNumber: 'GAB-002-KC',
      model: 'Iveco Daily',
      capacity: 22,
      status: 'active',
      lastMaintenance: '2024-01-05',
      nextMaintenanceKm: 12000,
      amenities: ['Climatisation', 'Prises USB']
    },
    {
      id: '3',
      plateNumber: 'GAB-003-KC',
      model: 'Toyota Hiace',
      capacity: 14,
      status: 'maintenance',
      lastMaintenance: '2024-01-10',
      nextMaintenanceKm: 8000,
      amenities: ['Climatisation']
    }
  ];

  private static mockTickets = [
    {
      id: '1',
      ticketNumber: 'KC001234',
      tripId: '1',
      passengerName: 'Jean Dupont',
      passengerPhone: '+241 06 12 34 56',
      seatNumber: 12,
      status: 'confirmed',
      amount: 15000,
      paymentMethod: 'cash',
      issueDate: '2024-01-14T10:30:00Z'
    },
    {
      id: '2',
      ticketNumber: 'KC001235',
      tripId: '1',
      passengerName: 'Marie Ondimba',
      passengerPhone: '+241 07 89 12 34',
      seatNumber: 8,
      status: 'confirmed',
      amount: 15000,
      paymentMethod: 'mobile_money',
      issueDate: '2024-01-14T11:15:00Z'
    }
  ];

  private static mockReports = [
    {
      id: '1',
      type: 'financial',
      title: 'Rapport Financier Janvier 2024',
      period: '2024-01',
      data: {
        totalRevenue: 2450000,
        totalTrips: 163,
        avgTicketPrice: 15031
      },
      generatedAt: '2024-01-31T23:59:59Z'
    },
    {
      id: '2',
      type: 'operational',
      title: 'Rapport Opérationnel Janvier 2024',
      period: '2024-01',
      data: {
        totalKm: 45600,
        fuelConsumption: 4560,
        onTimePerformance: 94.2
      },
      generatedAt: '2024-01-31T23:59:59Z'
    }
  ];

  private static async delay(ms: number = 300): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async getUsers(): Promise<ApiResponse<any[]>> {
    await this.delay();
    return {
      success: true,
      data: this.mockUsers,
      message: 'Utilisateurs récupérés avec succès',
      pagination: {
        page: 1,
        limit: 10,
        total: this.mockUsers.length,
        totalPages: 1
      }
    };
  }

  static async getTrips(): Promise<ApiResponse<any[]>> {
    await this.delay();
    return {
      success: true,
      data: this.mockTrips,
      message: 'Trajets récupérés avec succès',
      pagination: {
        page: 1,
        limit: 10,
        total: this.mockTrips.length,
        totalPages: 1
      }
    };
  }

  static async getVehicles(): Promise<ApiResponse<any[]>> {
    await this.delay();
    return {
      success: true,
      data: this.mockVehicles,
      message: 'Véhicules récupérés avec succès',
      pagination: {
        page: 1,
        limit: 10,
        total: this.mockVehicles.length,
        totalPages: 1
      }
    };
  }

  static async getTickets(): Promise<ApiResponse<any[]>> {
    await this.delay();
    return {
      success: true,
      data: this.mockTickets,
      message: 'Billets récupérés avec succès',
      pagination: {
        page: 1,
        limit: 10,
        total: this.mockTickets.length,
        totalPages: 1
      }
    };
  }

  static async getReports(): Promise<ApiResponse<any[]>> {
    await this.delay();
    return {
      success: true,
      data: this.mockReports,
      message: 'Rapports récupérés avec succès',
      pagination: {
        page: 1,
        limit: 10,
        total: this.mockReports.length,
        totalPages: 1
      }
    };
  }

  static async getDashboardData(): Promise<ApiResponse<any>> {
    await this.delay();
    return {
      success: true,
      data: {
        stats: {
          totalTrips: this.mockTrips.length,
          totalUsers: this.mockUsers.length,
          totalVehicles: this.mockVehicles.length,
          totalTickets: this.mockTickets.length,
          revenue: 2450000,
          occupancyRate: 78.5
        },
        recentTrips: this.mockTrips.slice(0, 5),
        recentTickets: this.mockTickets.slice(0, 5)
      },
      message: 'Données dashboard récupérées avec succès'
    };
  }

  static async getSystemStatus(): Promise<ApiResponse<any>> {
    await this.delay();
    return {
      success: true,
      data: {
        status: 'healthy',
        uptime: '99.8%',
        activeConnections: 42,
        lastBackup: '2024-01-15T02:00:00Z',
        services: {
          database: 'online',
          payment: 'online',
          messaging: 'online',
          gps: 'online'
        }
      },
      message: 'Statut système récupéré avec succès'
    };
  }

  static async getRealtimeData(): Promise<ApiResponse<any>> {
    await this.delay();
    return {
      success: true,
      data: {
        activeTrips: this.mockTrips.filter(t => t.status === 'active'),
        onlineDrivers: this.mockUsers.filter(u => u.role === 'driver' && u.status === 'active'),
        pendingTickets: this.mockTickets.filter(t => t.status === 'pending'),
        systemLoad: 65.2,
        responseTime: 142
      },
      message: 'Données temps réel récupérées avec succès'
    };
  }

  static async getRealtimeSupervision(): Promise<ApiResponse<any>> {
    await this.delay();
    return {
      success: true,
      data: {
        ongoingTrips: 3,
        driversOnDuty: 12,
        vehiclesActive: 8,
        alertsCount: 1,
        avgSpeed: 68,
        fuelConsumption: 8.2
      },
      message: 'Supervision temps réel récupérée avec succès'
    };
  }

  // Méthodes CRUD mockées
  static async createTrip(data: any): Promise<ApiResponse<any>> {
    await this.delay();
    const newTrip = {
      id: String(this.mockTrips.length + 1),
      ...data,
      status: 'scheduled'
    };
    this.mockTrips.push(newTrip);
    return {
      success: true,
      data: newTrip,
      message: 'Trajet créé avec succès'
    };
  }

  static async updateTrip(id: string, data: any): Promise<ApiResponse<any>> {
    await this.delay();
    const index = this.mockTrips.findIndex(t => t.id === id);
    if (index !== -1) {
      this.mockTrips[index] = { ...this.mockTrips[index], ...data };
      return {
        success: true,
        data: this.mockTrips[index],
        message: 'Trajet mis à jour avec succès'
      };
    }
    return {
      success: false,
      message: 'Trajet non trouvé',
      errors: ['Trajet non trouvé']
    };
  }

  static async deleteTrip(id: string): Promise<ApiResponse<void>> {
    await this.delay();
    const index = this.mockTrips.findIndex(t => t.id === id);
    if (index !== -1) {
      this.mockTrips.splice(index, 1);
      return {
        success: true,
        message: 'Trajet supprimé avec succès'
      };
    }
    return {
      success: false,
      message: 'Trajet non trouvé',
      errors: ['Trajet non trouvé']
    };
  }

  static async createUser(data: any): Promise<ApiResponse<any>> {
    await this.delay();
    const newUser = {
      id: String(this.mockUsers.length + 1),
      ...data,
      status: 'active'
    };
    this.mockUsers.push(newUser);
    return {
      success: true,
      data: newUser,
      message: 'Utilisateur créé avec succès'
    };
  }

  static async updateUser(id: string, data: any): Promise<ApiResponse<any>> {
    await this.delay();
    const index = this.mockUsers.findIndex(u => u.id === id);
    if (index !== -1) {
      this.mockUsers[index] = { ...this.mockUsers[index], ...data };
      return {
        success: true,
        data: this.mockUsers[index],
        message: 'Utilisateur mis à jour avec succès'
      };
    }
    return {
      success: false,
      message: 'Utilisateur non trouvé',
      errors: ['Utilisateur non trouvé']
    };
  }

  static async deleteUser(id: string): Promise<ApiResponse<void>> {
    await this.delay();
    const index = this.mockUsers.findIndex(u => u.id === id);
    if (index !== -1) {
      this.mockUsers.splice(index, 1);
      return {
        success: true,
        message: 'Utilisateur supprimé avec succès'
      };
    }
    return {
      success: false,
      message: 'Utilisateur non trouvé',
      errors: ['Utilisateur non trouvé']
    };
  }

  static async createVehicle(data: any): Promise<ApiResponse<any>> {
    await this.delay();
    const newVehicle = {
      id: String(this.mockVehicles.length + 1),
      ...data,
      status: 'active'
    };
    this.mockVehicles.push(newVehicle);
    return {
      success: true,
      data: newVehicle,
      message: 'Véhicule créé avec succès'
    };
  }

  static async generateReport(type: string, params: any): Promise<ApiResponse<any>> {
    await this.delay();
    const newReport = {
      id: String(this.mockReports.length + 1),
      type,
      title: `Rapport ${type} généré`,
      period: params.period || '2024-01',
      data: {
        message: `Rapport ${type} généré avec les paramètres`,
        params
      },
      generatedAt: new Date().toISOString()
    };
    this.mockReports.push(newReport);
    return {
      success: true,
      data: newReport,
      message: 'Rapport généré avec succès'
    };
  }
}