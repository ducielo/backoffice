/**
 * AccessControlService - Gestion du contrôle d'accès agents/chauffeurs
 * Karis Continental Back-Office
 */

import { BaseService } from './BaseService';
import { AccessControl, AccessRestriction, AccessControlStats, User, Permission, ApiResponse } from '../types';
import { Logger } from '../utils/Logger';
import { EventBus } from '../utils/EventBus';

export class AccessControlService extends BaseService<AccessControl> {
  private logger = Logger.getInstance();
  private eventBus = EventBus.getInstance();

  constructor() {
    super('/admin/access-control');
    this.logger.info('AccessControlService', 'Service initialisé');
  }

  // ============================================
  // GESTION DES ACCÈS UTILISATEURS
  // ============================================

  /**
   * Récupère tous les contrôles d'accès avec filtres
   */
  async getAccessControls(filters?: {
    userRole?: 'agent' | 'driver';
    accessStatus?: AccessControl['accessStatus'];
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<AccessControl[]>> {
    try {
      this.logger.info('AccessControlService.getAccessControls', 'Récupération contrôles accès', filters);
      
      const queryParams = new URLSearchParams();
      if (filters?.userRole) queryParams.append('userRole', filters.userRole);
      if (filters?.accessStatus) queryParams.append('accessStatus', filters.accessStatus);
      if (filters?.search) queryParams.append('search', filters.search);
      if (filters?.page) queryParams.append('page', filters.page.toString());
      if (filters?.limit) queryParams.append('limit', filters.limit.toString());

      const response = await this.get<AccessControl[]>(`/admin/access-control?${queryParams.toString()}`);
      
      this.eventBus.emit('access-controls:fetched', { count: response.data?.length || 0 });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.getAccessControls', 'Erreur récupération contrôles', error);
      throw error;
    }
  }

  /**
   * Récupère le contrôle d'accès d'un utilisateur
   */
  async getAccessControlByUserId(userId: string): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.getAccessControlByUserId', `Récupération contrôle user ${userId}`);
      return await this.get<AccessControl>(`/admin/access-control/user/${userId}`);
    } catch (error) {
      this.logger.error('AccessControlService.getAccessControlByUserId', 'Erreur récupération contrôle', error);
      throw error;
    }
  }

  /**
   * Active l'accès d'un utilisateur
   */
  async activateUserAccess(userId: string, adminId: string): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.activateUserAccess', `Activation accès user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/activate`, {
        accessStatus: 'active',
        updatedBy: adminId,
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('access:activated', { userId, adminId });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.activateUserAccess', 'Erreur activation accès', error);
      throw error;
    }
  }

  /**
   * Suspend l'accès d'un utilisateur
   */
  async suspendUserAccess(
    userId: string,
    data: {
      adminId: string;
      reason: string;
      expiresAt?: Date;
      notes?: string;
    }
  ): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.suspendUserAccess', `Suspension accès user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/suspend`, {
        accessStatus: 'suspended',
        suspensionReason: data.reason,
        suspendedBy: data.adminId,
        suspendedAt: new Date().toISOString(),
        suspensionExpiresAt: data.expiresAt?.toISOString(),
        notes: data.notes
      });
      
      this.eventBus.emit('access:suspended', { userId, reason: data.reason, adminId: data.adminId });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.suspendUserAccess', 'Erreur suspension accès', error);
      throw error;
    }
  }

  /**
   * Bloque définitivement l'accès d'un utilisateur
   */
  async blockUserAccess(
    userId: string,
    data: {
      adminId: string;
      reason: string;
      notes?: string;
    }
  ): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.blockUserAccess', `Blocage accès user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/block`, {
        accessStatus: 'blocked',
        blockReason: data.reason,
        blockedBy: data.adminId,
        blockedAt: new Date().toISOString(),
        notes: data.notes
      });
      
      this.eventBus.emit('access:blocked', { userId, reason: data.reason, adminId: data.adminId });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.blockUserAccess', 'Erreur blocage accès', error);
      throw error;
    }
  }

  /**
   * Débloque l'accès d'un utilisateur
   */
  async unblockUserAccess(userId: string, adminId: string): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.unblockUserAccess', `Déblocage accès user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/unblock`, {
        accessStatus: 'active',
        blockedBy: null,
        blockedAt: null,
        blockReason: null,
        updatedBy: adminId,
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('access:unblocked', { userId, adminId });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.unblockUserAccess', 'Erreur déblocage accès', error);
      throw error;
    }
  }

  // ============================================
  // GESTION DES PERMISSIONS
  // ============================================

  /**
   * Met à jour les permissions d'un utilisateur
   */
  async updateUserPermissions(
    userId: string,
    permissions: Permission[],
    adminId: string
  ): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.updateUserPermissions', `Mise à jour permissions user ${userId}`);
      
      const response = await this.put<AccessControl>(`/admin/access-control/${userId}/permissions`, {
        permissions,
        updatedBy: adminId,
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('permissions:updated', { userId, permissionsCount: permissions.length });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.updateUserPermissions', 'Erreur mise à jour permissions', error);
      throw error;
    }
  }

  /**
   * Ajoute une permission à un utilisateur
   */
  async addUserPermission(
    userId: string,
    permission: Permission,
    adminId: string
  ): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.addUserPermission', `Ajout permission user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/permissions/add`, {
        permission,
        updatedBy: adminId
      });
      
      this.eventBus.emit('permission:added', { userId, permission: permission.name });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.addUserPermission', 'Erreur ajout permission', error);
      throw error;
    }
  }

  /**
   * Supprime une permission d'un utilisateur
   */
  async removeUserPermission(
    userId: string,
    permissionId: string,
    adminId: string
  ): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.removeUserPermission', `Suppression permission user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/permissions/remove`, {
        permissionId,
        updatedBy: adminId
      });
      
      this.eventBus.emit('permission:removed', { userId, permissionId });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.removeUserPermission', 'Erreur suppression permission', error);
      throw error;
    }
  }

  // ============================================
  // GESTION DES RESTRICTIONS
  // ============================================

  /**
   * Ajoute une restriction à un utilisateur
   */
  async addRestriction(
    userId: string,
    restriction: Omit<AccessRestriction, 'appliedAt'>,
    adminId: string
  ): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.addRestriction', `Ajout restriction user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/restrictions/add`, {
        restriction: {
          ...restriction,
          appliedAt: new Date().toISOString()
        },
        updatedBy: adminId
      });
      
      this.eventBus.emit('restriction:added', { userId, restrictionType: restriction.type });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.addRestriction', 'Erreur ajout restriction', error);
      throw error;
    }
  }

  /**
   * Supprime une restriction d'un utilisateur
   */
  async removeRestriction(
    userId: string,
    restrictionType: AccessRestriction['type'],
    adminId: string
  ): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.removeRestriction', `Suppression restriction user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/restrictions/remove`, {
        restrictionType,
        updatedBy: adminId
      });
      
      this.eventBus.emit('restriction:removed', { userId, restrictionType });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.removeRestriction', 'Erreur suppression restriction', error);
      throw error;
    }
  }

  // ============================================
  // AUTHENTIFICATION & SÉCURITÉ
  // ============================================

  /**
   * Réinitialise le compteur de tentatives de connexion
   */
  async resetLoginAttempts(userId: string, adminId: string): Promise<ApiResponse<AccessControl>> {
    try {
      this.logger.info('AccessControlService.resetLoginAttempts', `Reset tentatives user ${userId}`);
      
      const response = await this.post<AccessControl>(`/admin/access-control/${userId}/reset-login-attempts`, {
        loginAttempts: 0,
        lastFailedLogin: null,
        updatedBy: adminId
      });
      
      this.eventBus.emit('login-attempts:reset', { userId });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.resetLoginAttempts', 'Erreur reset tentatives', error);
      throw error;
    }
  }

  /**
   * Force la déconnexion d'un utilisateur
   */
  async forceLogout(userId: string, adminId: string, reason?: string): Promise<ApiResponse<{ success: boolean }>> {
    try {
      this.logger.info('AccessControlService.forceLogout', `Déconnexion forcée user ${userId}`);
      
      const response = await this.post<{ success: boolean }>(`/admin/access-control/${userId}/force-logout`, {
        reason,
        loggedOutBy: adminId,
        loggedOutAt: new Date().toISOString()
      });
      
      this.eventBus.emit('user:force-logout', { userId, adminId, reason });
      return response;
    } catch (error) {
      this.logger.error('AccessControlService.forceLogout', 'Erreur déconnexion forcée', error);
      throw error;
    }
  }

  /**
   * Vérifie si un utilisateur peut se connecter
   */
  async checkLoginPermission(userId: string): Promise<ApiResponse<{ 
    canLogin: boolean; 
    reason?: string;
    accessControl?: AccessControl;
  }>> {
    try {
      this.logger.info('AccessControlService.checkLoginPermission', `Vérification connexion user ${userId}`);
      return await this.get<{ canLogin: boolean; reason?: string; accessControl?: AccessControl }>(
        `/admin/access-control/${userId}/can-login`
      );
    } catch (error) {
      this.logger.error('AccessControlService.checkLoginPermission', 'Erreur vérification connexion', error);
      throw error;
    }
  }

  /**
   * Récupère l'historique de connexion d'un utilisateur
   */
  async getLoginHistory(userId: string, limit: number = 50): Promise<ApiResponse<Array<{
    timestamp: Date;
    ipAddress?: string;
    deviceInfo?: string;
    success: boolean;
    failureReason?: string;
  }>>> {
    try {
      this.logger.info('AccessControlService.getLoginHistory', `Historique connexion user ${userId}`);
      return await this.get(`/admin/access-control/${userId}/login-history?limit=${limit}`);
    } catch (error) {
      this.logger.error('AccessControlService.getLoginHistory', 'Erreur historique connexion', error);
      throw error;
    }
  }

  // ============================================
  // STATISTIQUES
  // ============================================

  /**
   * Récupère les statistiques de contrôle d'accès
   */
  async getAccessControlStats(): Promise<ApiResponse<AccessControlStats>> {
    try {
      this.logger.info('AccessControlService.getAccessControlStats', 'Récupération statistiques accès');
      return await this.get<AccessControlStats>('/admin/access-control/stats');
    } catch (error) {
      this.logger.error('AccessControlService.getAccessControlStats', 'Erreur statistiques accès', error);
      throw error;
    }
  }

  /**
   * Récupère les utilisateurs actuellement connectés
   */
  async getActiveUsers(): Promise<ApiResponse<Array<{
    userId: string;
    userName: string;
    userRole: 'agent' | 'driver';
    loginTime: Date;
    lastActivity: Date;
    ipAddress?: string;
  }>>> {
    try {
      this.logger.info('AccessControlService.getActiveUsers', 'Récupération utilisateurs actifs');
      return await this.get('/admin/access-control/active-users');
    } catch (error) {
      this.logger.error('AccessControlService.getActiveUsers', 'Erreur utilisateurs actifs', error);
      throw error;
    }
  }

  /**
   * Exporte les contrôles d'accès en CSV
   */
  async exportAccessControls(filters?: {
    userRole?: 'agent' | 'driver';
    accessStatus?: AccessControl['accessStatus'];
  }): Promise<Blob> {
    try {
      this.logger.info('AccessControlService.exportAccessControls', 'Export contrôles accès CSV', filters);
      
      const queryParams = new URLSearchParams();
      if (filters?.userRole) queryParams.append('userRole', filters.userRole);
      if (filters?.accessStatus) queryParams.append('accessStatus', filters.accessStatus);

      const response = await fetch(`${this.baseURL}/admin/access-control/export?${queryParams.toString()}`, {
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error('Erreur export contrôles accès');
      }

      return await response.blob();
    } catch (error) {
      this.logger.error('AccessControlService.exportAccessControls', 'Erreur export', error);
      throw error;
    }
  }
}

export default new AccessControlService();
