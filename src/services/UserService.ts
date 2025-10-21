// Service spécialisé pour la gestion des utilisateurs

import { BaseService } from './BaseService';
import { User, Permission, ApiResponse, PaginationParams } from '../types';

export class UserService extends BaseService<User> {
  constructor() {
    super('/users');
  }

  // ===========================================
  // GESTION DES UTILISATEURS
  // ===========================================

  async createUser(userData: Partial<User>): Promise<ApiResponse<User>> {
    const errors = this.validateRequired(userData, ['email', 'firstName', 'lastName', 'role']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation de l'email
    if (userData.email && !this.validateEmail(userData.email)) {
      return { success: false, errors: ['Format d\'email invalide'] };
    }

    // Validation du téléphone si fourni
    if (userData.phone && !this.validatePhone(userData.phone)) {
      return { success: false, errors: ['Format de téléphone invalide'] };
    }

    // Validation du rôle
    const validRoles = ['admin', 'agent', 'driver'];
    if (userData.role && !validRoles.includes(userData.role)) {
      return { success: false, errors: ['Rôle invalide'] };
    }

    return this.create(userData);
  }

  async updateUser(id: string, userData: Partial<User>): Promise<ApiResponse<User>> {
    // Validation de l'email si fourni
    if (userData.email && !this.validateEmail(userData.email)) {
      return { success: false, errors: ['Format d\'email invalide'] };
    }

    // Validation du téléphone si fourni
    if (userData.phone && !this.validatePhone(userData.phone)) {
      return { success: false, errors: ['Format de téléphone invalide'] };
    }

    return this.update(id, userData);
  }

  // ===========================================
  // RECHERCHE ET FILTRAGE
  // ===========================================

  async searchUsers(searchTerm: string, role?: string): Promise<ApiResponse<User[]>> {
    const params: any = { search: searchTerm };
    if (role) params.role = role;
    
    const queryString = this.buildQueryString(params);
    return this.request<User[]>('GET', `${this.endpoint}/search${queryString}`);
  }

  async getUsersByRole(role: 'admin' | 'agent' | 'driver', params?: PaginationParams): Promise<ApiResponse<User[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<User[]>('GET', `${this.endpoint}/role/${role}${queryString}`);
  }

  async getActiveUsers(params?: PaginationParams): Promise<ApiResponse<User[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<User[]>('GET', `${this.endpoint}/active${queryString}`);
  }

  async getInactiveUsers(params?: PaginationParams): Promise<ApiResponse<User[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<User[]>('GET', `${this.endpoint}/inactive${queryString}`);
  }

  // ===========================================
  // ACTIVATION/DÉSACTIVATION
  // ===========================================

  async activate(id: string): Promise<ApiResponse<User>> {
    return this.request<User>('PUT', `${this.endpoint}/${id}/activate`);
  }

  async deactivate(id: string): Promise<ApiResponse<User>> {
    return this.request<User>('PUT', `${this.endpoint}/${id}/deactivate`);
  }

  async bulkActivate(userIds: string[]): Promise<ApiResponse<void>> {
    if (userIds.length === 0) {
      return { success: false, errors: ['Aucun utilisateur sélectionné'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/bulk/activate`, { userIds });
  }

  async bulkDeactivate(userIds: string[]): Promise<ApiResponse<void>> {
    if (userIds.length === 0) {
      return { success: false, errors: ['Aucun utilisateur sélectionné'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/bulk/deactivate`, { userIds });
  }

  // ===========================================
  // GESTION DES PERMISSIONS
  // ===========================================

  async getUserPermissions(userId: string): Promise<ApiResponse<Permission[]>> {
    return this.request<Permission[]>('GET', `${this.endpoint}/${userId}/permissions`);
  }

  async updateUserPermissions(userId: string, permissionIds: string[]): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `${this.endpoint}/${userId}/permissions`, { permissionIds });
  }

  async addPermissionToUser(userId: string, permissionId: string): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `${this.endpoint}/${userId}/permissions/${permissionId}`);
  }

  async removePermissionFromUser(userId: string, permissionId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${userId}/permissions/${permissionId}`);
  }

  async getAllPermissions(): Promise<ApiResponse<Permission[]>> {
    return this.request<Permission[]>('GET', '/permissions');
  }

  async getPermissionsByRole(role: string): Promise<ApiResponse<Permission[]>> {
    return this.request<Permission[]>('GET', `/permissions/role/${role}`);
  }

  // ===========================================
  // AUTHENTIFICATION ET SÉCURITÉ
  // ===========================================

  async resetPassword(userId: string): Promise<ApiResponse<{ temporaryPassword: string }>> {
    return this.request<{ temporaryPassword: string }>('POST', `${this.endpoint}/${userId}/reset-password`);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<ApiResponse<void>> {
    if (!currentPassword || !newPassword) {
      return { success: false, errors: ['Mot de passe actuel et nouveau mot de passe requis'] };
    }

    if (newPassword.length < 8) {
      return { success: false, errors: ['Le nouveau mot de passe doit contenir au moins 8 caractères'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/${userId}/change-password`, {
      currentPassword,
      newPassword
    });
  }

  async lockUser(userId: string, reason: string): Promise<ApiResponse<void>> {
    if (!reason.trim()) {
      return { success: false, errors: ['La raison du verrouillage est requise'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/${userId}/lock`, { reason });
  }

  async unlockUser(userId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `${this.endpoint}/${userId}/unlock`);
  }

  async getUserSessions(userId: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/${userId}/sessions`);
  }

  async revokeUserSession(userId: string, sessionId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${userId}/sessions/${sessionId}`);
  }

  // ===========================================
  // PROFILS ET DONNÉES PERSONNELLES
  // ===========================================

  async updateProfile(userId: string, profileData: any): Promise<ApiResponse<User>> {
    // Validation de l'email si fourni
    if (profileData.email && !this.validateEmail(profileData.email)) {
      return { success: false, errors: ['Format d\'email invalide'] };
    }

    // Validation du téléphone si fourni
    if (profileData.phone && !this.validatePhone(profileData.phone)) {
      return { success: false, errors: ['Format de téléphone invalide'] };
    }

    return this.request<User>('PUT', `${this.endpoint}/${userId}/profile`, profileData);
  }

  async uploadAvatar(userId: string, avatarFile: File): Promise<ApiResponse<{ avatarUrl: string }>> {
    const formData = new FormData();
    formData.append('avatar', avatarFile);

    try {
      const response = await fetch(`${this.baseUrl}${this.endpoint}/${userId}/avatar`, {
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
      return this.handleError(error, 'upload de l\'avatar');
    }
  }

  private getAuthToken(): string {
    return localStorage.getItem('karis_auth_token') || '';
  }

  async deleteAvatar(userId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${userId}/avatar`);
  }

  // ===========================================
  // ACTIVITÉ ET HISTORIQUE
  // ===========================================

  async getUserActivity(userId: string, params?: {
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
    return this.request<any[]>('GET', `${this.endpoint}/${userId}/activity${queryString}`);
  }

  async getUserLoginHistory(userId: string, limit: number = 20): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/${userId}/login-history?limit=${limit}`);
  }

  async getUserStats(userId: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `${this.endpoint}/${userId}/stats`);
  }

  // ===========================================
  // NOTIFICATIONS ET PRÉFÉRENCES
  // ===========================================

  async getUserNotificationSettings(userId: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `${this.endpoint}/${userId}/notification-settings`);
  }

  async updateNotificationSettings(userId: string, settings: any): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `${this.endpoint}/${userId}/notification-settings`, settings);
  }

  async sendNotificationToUser(userId: string, notification: {
    title: string;
    message: string;
    type: string;
    priority: 'low' | 'medium' | 'high';
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(notification, ['title', 'message', 'type', 'priority']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', `${this.endpoint}/${userId}/notifications`, notification);
  }

  // ===========================================
  // IMPORT/EXPORT ET GESTION EN MASSE
  // ===========================================

  async exportUsers(format: 'csv' | 'excel' = 'csv', filters?: any): Promise<ApiResponse<Blob>> {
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
      return this.handleError(error, 'export des utilisateurs');
    }
  }

  async importUsers(file: File): Promise<ApiResponse<{ 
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
      return this.handleError(error, 'import des utilisateurs');
    }
  }

  async bulkDelete(userIds: string[]): Promise<ApiResponse<{ deleted: number; failed: string[] }>> {
    if (userIds.length === 0) {
      return { success: false, errors: ['Aucun utilisateur sélectionné'] };
    }

    return this.request<{ deleted: number; failed: string[] }>('DELETE', `${this.endpoint}/bulk`, { userIds });
  }

  async bulkUpdateRole(userIds: string[], newRole: 'admin' | 'agent' | 'driver'): Promise<ApiResponse<void>> {
    if (userIds.length === 0) {
      return { success: false, errors: ['Aucun utilisateur sélectionné'] };
    }

    const validRoles = ['admin', 'agent', 'driver'];
    if (!validRoles.includes(newRole)) {
      return { success: false, errors: ['Rôle invalide'] };
    }

    return this.request<void>('PUT', `${this.endpoint}/bulk/role`, { userIds, role: newRole });
  }
}