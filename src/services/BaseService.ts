// Service de base pour toutes les interactions API du back-office

import { ApiResponse, PaginationParams, FilterParams } from '../types';
import { MockDataService } from './MockDataService';

export abstract class BaseService<T> {
  protected baseUrl: string = '/api'; // À configurer selon l'environnement
  protected endpoint: string;
  protected isDevelopmentMode: boolean = true; // Mode développement par défaut

  constructor(endpoint: string) {
    this.endpoint = endpoint;
    // Détecter si on est en mode développement (pas de backend disponible)
    this.isDevelopmentMode = !window.location.hostname.includes('api') && 
                             !localStorage.getItem('karis_use_real_api');
  }

  protected async request<R>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any
  ): Promise<ApiResponse<R>> {
    // En mode développement, utiliser les données mockées
    if (this.isDevelopmentMode) {
      return this.handleMockRequest<R>(method, url, data);
    }

    // Mode production : vrais appels API
    try {
      const options: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': this.getAuthToken(),
        },
      };

      if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
      }

      const response = await fetch(`${this.baseUrl}${url}`, options);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error [${method} ${url}]:`, error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Une erreur est survenue',
        errors: [error instanceof Error ? error.message : 'Erreur inconnue']
      };
    }
  }

  private async handleMockRequest<R>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any
  ): Promise<ApiResponse<R>> {
    console.log(`🔧 Mode développement - Mock API [${method} ${url}]`, data || '');

    try {
      // Router les requêtes vers les bonnes méthodes mockées
      if (method === 'GET') {
        if (url.includes('/users')) return await MockDataService.getUsers() as ApiResponse<R>;
        if (url.includes('/trips')) return await MockDataService.getTrips() as ApiResponse<R>;
        if (url.includes('/vehicles')) return await MockDataService.getVehicles() as ApiResponse<R>;
        if (url.includes('/tickets')) return await MockDataService.getTickets() as ApiResponse<R>;
        if (url.includes('/reports')) return await MockDataService.getReports() as ApiResponse<R>;
        if (url.includes('/dashboard')) return await MockDataService.getDashboardData() as ApiResponse<R>;
        if (url.includes('/system/status')) return await MockDataService.getSystemStatus() as ApiResponse<R>;
        if (url.includes('/realtime')) return await MockDataService.getRealtimeData() as ApiResponse<R>;
        if (url.includes('/supervision')) return await MockDataService.getRealtimeSupervision() as ApiResponse<R>;
      }

      if (method === 'POST') {
        if (url.includes('/trips')) return await MockDataService.createTrip(data) as ApiResponse<R>;
        if (url.includes('/users')) return await MockDataService.createUser(data) as ApiResponse<R>;
        if (url.includes('/vehicles')) return await MockDataService.createVehicle(data) as ApiResponse<R>;
        if (url.includes('/reports/')) {
          const type = url.split('/reports/')[1];
          return await MockDataService.generateReport(type, data) as ApiResponse<R>;
        }
      }

      if (method === 'PUT') {
        if (url.includes('/trips/')) {
          const id = url.split('/trips/')[1];
          return await MockDataService.updateTrip(id, data) as ApiResponse<R>;
        }
        if (url.includes('/users/')) {
          const id = url.split('/users/')[1];
          return await MockDataService.updateUser(id, data) as ApiResponse<R>;
        }
      }

      if (method === 'DELETE') {
        if (url.includes('/trips/')) {
          const id = url.split('/trips/')[1];
          return await MockDataService.deleteTrip(id) as ApiResponse<R>;
        }
        if (url.includes('/users/')) {
          const id = url.split('/users/')[1];
          return await MockDataService.deleteUser(id) as ApiResponse<R>;
        }
      }

      // Réponse par défaut pour les endpoints non mockés
      return {
        success: true,
        data: {} as R,
        message: `Mock response pour ${method} ${url}`
      };

    } catch (error) {
      console.error(`Mock API Error [${method} ${url}]:`, error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erreur mock API',
        errors: [error instanceof Error ? error.message : 'Erreur inconnue']
      };
    }
  }

  private getAuthToken(): string {
    // Récupération du token d'authentification (localStorage, cookies, etc.)
    return localStorage.getItem('karis_auth_token') || '';
  }

  // Méthodes HTTP de base
  protected async get<R = T>(url: string): Promise<ApiResponse<R>> {
    return this.request<R>('GET', url);
  }

  protected async post<R = T>(url: string, data?: any): Promise<ApiResponse<R>> {
    return this.request<R>('POST', url, data);
  }

  protected async put<R = T>(url: string, data?: any): Promise<ApiResponse<R>> {
    return this.request<R>('PUT', url, data);
  }

  protected async deleteRequest<R = void>(url: string): Promise<ApiResponse<R>> {
    return this.request<R>('DELETE', url);
  }

  // Méthodes CRUD de base
  async getAll(params?: PaginationParams & FilterParams): Promise<ApiResponse<T[]>> {
    const queryParams = params ? new URLSearchParams(params as any).toString() : '';
    const url = `${this.endpoint}${queryParams ? `?${queryParams}` : ''}`;
    return this.request<T[]>('GET', url);
  }

  async getById(id: string): Promise<ApiResponse<T>> {
    return this.request<T>('GET', `${this.endpoint}/${id}`);
  }

  async create(data: Partial<T>): Promise<ApiResponse<T>> {
    return this.request<T>('POST', this.endpoint, data);
  }

  async update(id: string, data: Partial<T>): Promise<ApiResponse<T>> {
    return this.request<T>('PUT', `${this.endpoint}/${id}`, data);
  }

  async delete(id: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${id}`);
  }

  // Méthodes utilitaires
  protected buildQueryString(params: Record<string, any>): string {
    const filtered = Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    
    return filtered.length > 0 ? `?${filtered.join('&')}` : '';
  }

  protected formatDate(date: Date): string {
    return date.toISOString();
  }

  protected parseDate(dateString: string): Date {
    return new Date(dateString);
  }

  // Gestion des erreurs centralisée
  protected handleError(error: any, operation: string): ApiResponse<any> {
    console.error(`Erreur lors de ${operation}:`, error);
    
    return {
      success: false,
      message: `Erreur lors de ${operation}`,
      errors: [error.message || 'Erreur inconnue']
    };
  }

  // Validation des données
  protected validateRequired(data: any, requiredFields: string[]): string[] {
    const errors: string[] = [];
    
    for (const field of requiredFields) {
      if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
        errors.push(`Le champ ${field} est requis`);
      }
    }
    
    return errors;
  }

  protected validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  protected validatePhone(phone: string): boolean {
    const phoneRegex = /^(\+241|241|0)[0-9]{8}$/; // Format Gabon
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }
}