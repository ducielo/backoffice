/**
 * PaymentService - Gestion des paiements et remboursements
 * Karis Continental Back-Office
 */

import { BaseService } from './BaseService';
import { Payment, Refund, PaymentStats, ApiResponse } from '../types';
import { Logger } from '../utils/Logger';
import { EventBus } from '../utils/EventBus';

export class PaymentService extends BaseService<Payment> {
  private logger = Logger.getInstance();
  private eventBus = EventBus.getInstance();

  constructor() {
    super('/admin/payments');
    this.logger.info('PaymentService', 'Service initialisé');
  }

  // ============================================
  // GESTION DES PAIEMENTS
  // ============================================

  /**
   * Récupère tous les paiements avec filtres
   */
  async getPayments(filters?: {
    status?: Payment['status'];
    method?: Payment['method'];
    dateFrom?: Date;
    dateTo?: Date;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<Payment[]>> {
    try {
      this.logger.info('PaymentService.getPayments', 'Récupération des paiements', filters);
      
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.method) queryParams.append('method', filters.method);
      if (filters?.dateFrom) queryParams.append('dateFrom', filters.dateFrom.toISOString());
      if (filters?.dateTo) queryParams.append('dateTo', filters.dateTo.toISOString());
      if (filters?.search) queryParams.append('search', filters.search);
      if (filters?.page) queryParams.append('page', filters.page.toString());
      if (filters?.limit) queryParams.append('limit', filters.limit.toString());

      const response = await this.get<Payment[]>(`/admin/payments?${queryParams.toString()}`);
      
      this.eventBus.emit('payments:fetched', { count: response.data?.length || 0 });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.getPayments', 'Erreur récupération paiements', error);
      throw error;
    }
  }

  /**
   * Récupère un paiement par ID
   */
  async getPaymentById(paymentId: string): Promise<ApiResponse<Payment>> {
    try {
      this.logger.info('PaymentService.getPaymentById', `Récupération paiement ${paymentId}`);
      return await this.get<Payment>(`/admin/payments/${paymentId}`);
    } catch (error) {
      this.logger.error('PaymentService.getPaymentById', 'Erreur récupération paiement', error);
      throw error;
    }
  }

  /**
   * Met à jour un paiement (admin)
   */
  async updatePayment(
    paymentId: string,
    updates: Partial<Pick<Payment, 'status' | 'amount' | 'method' | 'provider' | 'transactionReference' | 'failureReason'>>
  ): Promise<ApiResponse<Payment>> {
    try {
      this.logger.info('PaymentService.updatePayment', `Mise à jour paiement ${paymentId}`, updates);
      
      const response = await this.put<Payment>(`/admin/payments/${paymentId}`, updates);
      
      this.eventBus.emit('payment:updated', { paymentId, updates });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.updatePayment', 'Erreur mise à jour paiement', error);
      throw error;
    }
  }

  /**
   * Marque un paiement comme complété
   */
  async completePayment(paymentId: string, transactionReference?: string): Promise<ApiResponse<Payment>> {
    try {
      this.logger.info('PaymentService.completePayment', `Complétion paiement ${paymentId}`);
      
      const response = await this.post<Payment>(`/admin/payments/${paymentId}/complete`, {
        transactionReference,
        completedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('payment:completed', { paymentId });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.completePayment', 'Erreur complétion paiement', error);
      throw error;
    }
  }

  /**
   * Marque un paiement comme échoué
   */
  async failPayment(paymentId: string, failureReason: string): Promise<ApiResponse<Payment>> {
    try {
      this.logger.info('PaymentService.failPayment', `Échec paiement ${paymentId}`);
      
      const response = await this.post<Payment>(`/admin/payments/${paymentId}/fail`, {
        failureReason,
        status: 'failed'
      });
      
      this.eventBus.emit('payment:failed', { paymentId, failureReason });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.failPayment', 'Erreur échec paiement', error);
      throw error;
    }
  }

  // ============================================
  // GESTION DES REMBOURSEMENTS
  // ============================================

  /**
   * Récupère tous les remboursements
   */
  async getRefunds(filters?: {
    status?: Refund['status'];
    reason?: Refund['reason'];
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<Refund[]>> {
    try {
      this.logger.info('PaymentService.getRefunds', 'Récupération des remboursements', filters);
      
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.reason) queryParams.append('reason', filters.reason);
      if (filters?.dateFrom) queryParams.append('dateFrom', filters.dateFrom.toISOString());
      if (filters?.dateTo) queryParams.append('dateTo', filters.dateTo.toISOString());
      if (filters?.page) queryParams.append('page', filters.page.toString());
      if (filters?.limit) queryParams.append('limit', filters.limit.toString());

      const response = await this.get<Refund[]>(`/admin/refunds?${queryParams.toString()}`);
      
      this.eventBus.emit('refunds:fetched', { count: response.data?.length || 0 });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.getRefunds', 'Erreur récupération remboursements', error);
      throw error;
    }
  }

  /**
   * Crée une demande de remboursement
   */
  async createRefund(refundData: {
    paymentId: string;
    ticketId: string;
    refundAmount: number;
    reason: Refund['reason'];
    reasonDetails?: string;
    refundMethod: Refund['refundMethod'];
  }): Promise<ApiResponse<Refund>> {
    try {
      this.logger.info('PaymentService.createRefund', 'Création remboursement', refundData);
      
      const response = await this.post<Refund>('/admin/refunds', refundData);
      
      this.eventBus.emit('refund:created', { refundId: response.data?.id });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.createRefund', 'Erreur création remboursement', error);
      throw error;
    }
  }

  /**
   * Approuve un remboursement
   */
  async approveRefund(refundId: string, adminId: string): Promise<ApiResponse<Refund>> {
    try {
      this.logger.info('PaymentService.approveRefund', `Approbation remboursement ${refundId}`);
      
      const response = await this.post<Refund>(`/admin/refunds/${refundId}/approve`, {
        approvedBy: adminId,
        approvedAt: new Date().toISOString(),
        status: 'approved'
      });
      
      this.eventBus.emit('refund:approved', { refundId, adminId });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.approveRefund', 'Erreur approbation remboursement', error);
      throw error;
    }
  }

  /**
   * Rejette un remboursement
   */
  async rejectRefund(refundId: string, rejectionReason: string, adminId: string): Promise<ApiResponse<Refund>> {
    try {
      this.logger.info('PaymentService.rejectRefund', `Rejet remboursement ${refundId}`);
      
      const response = await this.post<Refund>(`/admin/refunds/${refundId}/reject`, {
        rejectionReason,
        approvedBy: adminId,
        status: 'rejected'
      });
      
      this.eventBus.emit('refund:rejected', { refundId, rejectionReason });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.rejectRefund', 'Erreur rejet remboursement', error);
      throw error;
    }
  }

  /**
   * Traite un remboursement (effectue le remboursement)
   */
  async processRefund(refundId: string, refundReference: string): Promise<ApiResponse<Refund>> {
    try {
      this.logger.info('PaymentService.processRefund', `Traitement remboursement ${refundId}`);
      
      const response = await this.post<Refund>(`/admin/refunds/${refundId}/process`, {
        refundReference,
        status: 'processing',
        processedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('refund:processing', { refundId, refundReference });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.processRefund', 'Erreur traitement remboursement', error);
      throw error;
    }
  }

  /**
   * Complète un remboursement
   */
  async completeRefund(refundId: string): Promise<ApiResponse<Refund>> {
    try {
      this.logger.info('PaymentService.completeRefund', `Complétion remboursement ${refundId}`);
      
      const response = await this.post<Refund>(`/admin/refunds/${refundId}/complete`, {
        status: 'completed',
        completedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('refund:completed', { refundId });
      return response;
    } catch (error) {
      this.logger.error('PaymentService.completeRefund', 'Erreur complétion remboursement', error);
      throw error;
    }
  }

  // ============================================
  // STATISTIQUES
  // ============================================

  /**
   * Récupère les statistiques de paiements
   */
  async getPaymentStats(dateFrom?: Date, dateTo?: Date): Promise<ApiResponse<PaymentStats>> {
    try {
      this.logger.info('PaymentService.getPaymentStats', 'Récupération statistiques paiements');
      
      const queryParams = new URLSearchParams();
      if (dateFrom) queryParams.append('dateFrom', dateFrom.toISOString());
      if (dateTo) queryParams.append('dateTo', dateTo.toISOString());

      return await this.get<PaymentStats>(`/admin/payments/stats?${queryParams.toString()}`);
    } catch (error) {
      this.logger.error('PaymentService.getPaymentStats', 'Erreur statistiques paiements', error);
      throw error;
    }
  }

  /**
   * Exporte les paiements en CSV
   */
  async exportPayments(filters?: {
    status?: Payment['status'];
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<Blob> {
    try {
      this.logger.info('PaymentService.exportPayments', 'Export paiements CSV', filters);
      
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.dateFrom) queryParams.append('dateFrom', filters.dateFrom.toISOString());
      if (filters?.dateTo) queryParams.append('dateTo', filters.dateTo.toISOString());

      // Note: Cette méthode devra être implémentée différemment selon l'API
      // Pour l'instant, on retourne un mock
      const response = await fetch(`${this.baseURL}/admin/payments/export?${queryParams.toString()}`, {
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error('Erreur export paiements');
      }

      return await response.blob();
    } catch (error) {
      this.logger.error('PaymentService.exportPayments', 'Erreur export paiements', error);
      throw error;
    }
  }
}

export default new PaymentService();
