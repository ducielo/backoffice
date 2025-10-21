/**
 * DisputeService - Gestion des litiges et résolutions
 * Karis Continental Back-Office
 */

import { BaseService } from './BaseService';
import { Dispute, DisputeResolution, DisputeStats, ApiResponse } from '../types';
import { Logger } from '../utils/Logger';
import { EventBus } from '../utils/EventBus';

export class DisputeService extends BaseService<Dispute> {
  private logger = Logger.getInstance();
  private eventBus = EventBus.getInstance();

  constructor() {
    super('/admin/disputes');
    this.logger.info('DisputeService', 'Service initialisé');
  }

  // ============================================
  // GESTION DES LITIGES
  // ============================================

  /**
   * Récupère tous les litiges avec filtres
   */
  async getDisputes(filters?: {
    status?: Dispute['status'];
    type?: Dispute['type'];
    priority?: Dispute['priority'];
    assignedTo?: string;
    dateFrom?: Date;
    dateTo?: Date;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<Dispute[]>> {
    try {
      this.logger.info('DisputeService.getDisputes', 'Récupération des litiges', filters);
      
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.type) queryParams.append('type', filters.type);
      if (filters?.priority) queryParams.append('priority', filters.priority);
      if (filters?.assignedTo) queryParams.append('assignedTo', filters.assignedTo);
      if (filters?.dateFrom) queryParams.append('dateFrom', filters.dateFrom.toISOString());
      if (filters?.dateTo) queryParams.append('dateTo', filters.dateTo.toISOString());
      if (filters?.search) queryParams.append('search', filters.search);
      if (filters?.page) queryParams.append('page', filters.page.toString());
      if (filters?.limit) queryParams.append('limit', filters.limit.toString());

      const response = await this.get<Dispute[]>(`/admin/disputes?${queryParams.toString()}`);
      
      this.eventBus.emit('disputes:fetched', { count: response.data?.length || 0 });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.getDisputes', 'Erreur récupération litiges', error);
      throw error;
    }
  }

  /**
   * Récupère un litige par ID
   */
  async getDisputeById(disputeId: string): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.getDisputeById', `Récupération litige ${disputeId}`);
      return await this.get<Dispute>(`/admin/disputes/${disputeId}`);
    } catch (error) {
      this.logger.error('DisputeService.getDisputeById', 'Erreur récupération litige', error);
      throw error;
    }
  }

  /**
   * Crée un nouveau litige (depuis l'admin)
   */
  async createDispute(disputeData: {
    ticketId: string;
    paymentId?: string;
    bookingReference: string;
    passengerName: string;
    passengerEmail?: string;
    passengerPhone: string;
    type: Dispute['type'];
    priority: Dispute['priority'];
    subject: string;
    description: string;
  }): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.createDispute', 'Création litige', disputeData);
      
      const response = await this.post<Dispute>('/admin/disputes', {
        ...disputeData,
        status: 'open',
        openedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('dispute:created', { disputeId: response.data?.id });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.createDispute', 'Erreur création litige', error);
      throw error;
    }
  }

  /**
   * Assigne un litige à un admin/agent
   */
  async assignDispute(disputeId: string, assignedTo: string, adminId: string): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.assignDispute', `Assignment litige ${disputeId} à ${assignedTo}`);
      
      const response = await this.post<Dispute>(`/admin/disputes/${disputeId}/assign`, {
        assignedTo,
        lastUpdatedBy: adminId
      });
      
      this.eventBus.emit('dispute:assigned', { disputeId, assignedTo });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.assignDispute', 'Erreur assignment litige', error);
      throw error;
    }
  }

  /**
   * Met à jour le statut d'un litige
   */
  async updateDisputeStatus(
    disputeId: string,
    status: Dispute['status'],
    adminId: string
  ): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.updateDisputeStatus', `Mise à jour statut litige ${disputeId}`);
      
      const response = await this.put<Dispute>(`/admin/disputes/${disputeId}/status`, {
        status,
        lastUpdatedBy: adminId,
        respondedAt: status === 'investigating' ? new Date().toISOString() : undefined
      });
      
      this.eventBus.emit('dispute:status-updated', { disputeId, status });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.updateDisputeStatus', 'Erreur mise à jour statut litige', error);
      throw error;
    }
  }

  /**
   * Met à jour la priorité d'un litige
   */
  async updateDisputePriority(
    disputeId: string,
    priority: Dispute['priority'],
    adminId: string
  ): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.updateDisputePriority', `Mise à jour priorité litige ${disputeId}`);
      
      const response = await this.put<Dispute>(`/admin/disputes/${disputeId}/priority`, {
        priority,
        lastUpdatedBy: adminId
      });
      
      this.eventBus.emit('dispute:priority-updated', { disputeId, priority });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.updateDisputePriority', 'Erreur mise à jour priorité', error);
      throw error;
    }
  }

  /**
   * Escalade un litige (augmente la priorité)
   */
  async escalateDispute(disputeId: string, adminId: string, reason?: string): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.escalateDispute', `Escalade litige ${disputeId}`);
      
      const response = await this.post<Dispute>(`/admin/disputes/${disputeId}/escalate`, {
        status: 'escalated',
        priority: 'urgent',
        lastUpdatedBy: adminId,
        escalationReason: reason
      });
      
      this.eventBus.emit('dispute:escalated', { disputeId, reason });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.escalateDispute', 'Erreur escalade litige', error);
      throw error;
    }
  }

  /**
   * Résout un litige
   */
  async resolveDispute(
    disputeId: string,
    resolution: {
      action: DisputeResolution['action'];
      actionDetails: string;
      compensationAmount?: number;
      notes?: string;
      resolvedBy: string;
    }
  ): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.resolveDispute', `Résolution litige ${disputeId}`, resolution);
      
      const response = await this.post<Dispute>(`/admin/disputes/${disputeId}/resolve`, {
        resolution: {
          ...resolution,
          resolvedAt: new Date().toISOString()
        },
        status: 'resolved',
        resolvedAt: new Date().toISOString(),
        lastUpdatedBy: resolution.resolvedBy
      });
      
      this.eventBus.emit('dispute:resolved', { disputeId, resolution });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.resolveDispute', 'Erreur résolution litige', error);
      throw error;
    }
  }

  /**
   * Ferme un litige
   */
  async closeDispute(disputeId: string, adminId: string, notes?: string): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.closeDispute', `Fermeture litige ${disputeId}`);
      
      const response = await this.post<Dispute>(`/admin/disputes/${disputeId}/close`, {
        status: 'closed',
        closedAt: new Date().toISOString(),
        lastUpdatedBy: adminId,
        closureNotes: notes
      });
      
      this.eventBus.emit('dispute:closed', { disputeId });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.closeDispute', 'Erreur fermeture litige', error);
      throw error;
    }
  }

  /**
   * Rejette un litige
   */
  async rejectDispute(disputeId: string, adminId: string, rejectionReason: string): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.rejectDispute', `Rejet litige ${disputeId}`);
      
      const response = await this.post<Dispute>(`/admin/disputes/${disputeId}/reject`, {
        status: 'rejected',
        closedAt: new Date().toISOString(),
        lastUpdatedBy: adminId,
        rejectionReason
      });
      
      this.eventBus.emit('dispute:rejected', { disputeId, rejectionReason });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.rejectDispute', 'Erreur rejet litige', error);
      throw error;
    }
  }

  /**
   * Ajoute une preuve à un litige
   */
  async addDisputeEvidence(
    disputeId: string,
    evidence: {
      type: 'screenshot' | 'receipt' | 'email' | 'photo' | 'document' | 'other';
      url?: string;
      filename?: string;
      description?: string;
    }
  ): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.addDisputeEvidence', `Ajout preuve litige ${disputeId}`);
      
      const response = await this.post<Dispute>(`/admin/disputes/${disputeId}/evidence`, {
        ...evidence,
        uploadedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('dispute:evidence-added', { disputeId });
      return response;
    } catch (error) {
      this.logger.error('DisputeService.addDisputeEvidence', 'Erreur ajout preuve', error);
      throw error;
    }
  }

  /**
   * Ajoute un commentaire/note à un litige
   */
  async addDisputeNote(disputeId: string, note: string, adminId: string): Promise<ApiResponse<Dispute>> {
    try {
      this.logger.info('DisputeService.addDisputeNote', `Ajout note litige ${disputeId}`);
      
      const response = await this.post<Dispute>(`/admin/disputes/${disputeId}/notes`, {
        note,
        addedBy: adminId,
        addedAt: new Date().toISOString()
      });
      
      return response;
    } catch (error) {
      this.logger.error('DisputeService.addDisputeNote', 'Erreur ajout note', error);
      throw error;
    }
  }

  // ============================================
  // STATISTIQUES
  // ============================================

  /**
   * Récupère les statistiques des litiges
   */
  async getDisputeStats(dateFrom?: Date, dateTo?: Date): Promise<ApiResponse<DisputeStats>> {
    try {
      this.logger.info('DisputeService.getDisputeStats', 'Récupération statistiques litiges');
      
      const queryParams = new URLSearchParams();
      if (dateFrom) queryParams.append('dateFrom', dateFrom.toISOString());
      if (dateTo) queryParams.append('dateTo', dateTo.toISOString());

      return await this.get<DisputeStats>(`/admin/disputes/stats?${queryParams.toString()}`);
    } catch (error) {
      this.logger.error('DisputeService.getDisputeStats', 'Erreur statistiques litiges', error);
      throw error;
    }
  }

  /**
   * Exporte les litiges en CSV
   */
  async exportDisputes(filters?: {
    status?: Dispute['status'];
    type?: Dispute['type'];
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<Blob> {
    try {
      this.logger.info('DisputeService.exportDisputes', 'Export litiges CSV', filters);
      
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.type) queryParams.append('type', filters.type);
      if (filters?.dateFrom) queryParams.append('dateFrom', filters.dateFrom.toISOString());
      if (filters?.dateTo) queryParams.append('dateTo', filters.dateTo.toISOString());

      const response = await fetch(`${this.baseURL}/admin/disputes/export?${queryParams.toString()}`, {
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error('Erreur export litiges');
      }

      return await response.blob();
    } catch (error) {
      this.logger.error('DisputeService.exportDisputes', 'Erreur export litiges', error);
      throw error;
    }
  }
}

export default new DisputeService();
