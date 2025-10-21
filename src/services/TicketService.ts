// Service spécialisé pour la gestion des billets

import { BaseService } from './BaseService';
import { Ticket, ApiResponse, PaginationParams, FilterParams } from '../types';

export class TicketService extends BaseService<Ticket> {
  constructor() {
    super('/tickets');
  }

  // ===========================================
  // GESTION DES BILLETS
  // ===========================================

  async createTicket(ticketData: Partial<Ticket>): Promise<ApiResponse<Ticket>> {
    const errors = this.validateRequired(ticketData, [
      'tripId', 'passengerName', 'passengerPhone', 'seatNumber', 'price'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation du téléphone
    if (ticketData.passengerPhone && !this.validatePhone(ticketData.passengerPhone)) {
      return { success: false, errors: ['Format de téléphone invalide'] };
    }

    // Validation de l'email si fourni
    if (ticketData.passengerEmail && !this.validateEmail(ticketData.passengerEmail)) {
      return { success: false, errors: ['Format d\'email invalide'] };
    }

    // Validation du prix
    if (ticketData.price && ticketData.price <= 0) {
      return { success: false, errors: ['Le prix doit être positif'] };
    }

    // Génération automatique de la référence de réservation
    const ticketWithReference = {
      ...ticketData,
      bookingReference: this.generateBookingReference(),
      status: 'booked',
      paymentStatus: 'pending'
    };

    return this.create(ticketWithReference);
  }

  async updateTicket(id: string, ticketData: Partial<Ticket>): Promise<ApiResponse<Ticket>> {
    // Validation de l'email si fourni
    if (ticketData.passengerEmail && !this.validateEmail(ticketData.passengerEmail)) {
      return { success: false, errors: ['Format d\'email invalide'] };
    }

    // Validation du téléphone si fourni
    if (ticketData.passengerPhone && !this.validatePhone(ticketData.passengerPhone)) {
      return { success: false, errors: ['Format de téléphone invalide'] };
    }

    return this.update(id, ticketData);
  }

  // ===========================================
  // RECHERCHE ET FILTRAGE
  // ===========================================

  async searchTickets(searchTerm: string): Promise<ApiResponse<Ticket[]>> {
    return this.request<Ticket[]>('GET', `${this.endpoint}/search?q=${encodeURIComponent(searchTerm)}`);
  }

  async getTicketsByTrip(tripId: string, params?: PaginationParams): Promise<ApiResponse<Ticket[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Ticket[]>('GET', `${this.endpoint}/trip/${tripId}${queryString}`);
  }

  async getTicketsByStatus(status: string, params?: PaginationParams): Promise<ApiResponse<Ticket[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Ticket[]>('GET', `${this.endpoint}/status/${status}${queryString}`);
  }

  async getTicketsByPaymentStatus(paymentStatus: string, params?: PaginationParams): Promise<ApiResponse<Ticket[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Ticket[]>('GET', `${this.endpoint}/payment-status/${paymentStatus}${queryString}`);
  }

  async getTicketsByPassenger(passengerInfo: string): Promise<ApiResponse<Ticket[]>> {
    return this.request<Ticket[]>('GET', `${this.endpoint}/passenger?info=${encodeURIComponent(passengerInfo)}`);
  }

  async getTicketsByDateRange(startDate: Date, endDate: Date): Promise<ApiResponse<Ticket[]>> {
    const params = {
      startDate: this.formatDate(startDate),
      endDate: this.formatDate(endDate)
    };
    const queryString = this.buildQueryString(params);
    return this.request<Ticket[]>('GET', `${this.endpoint}/date-range${queryString}`);
  }

  async getTicketByReference(bookingReference: string): Promise<ApiResponse<Ticket>> {
    return this.request<Ticket>('GET', `${this.endpoint}/reference/${bookingReference}`);
  }

  // ===========================================
  // OPÉRATIONS SUR LES BILLETS
  // ===========================================

  async checkIn(ticketId: string, agentId: string): Promise<ApiResponse<Ticket>> {
    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/check-in`, { agentId });
  }

  async cancel(ticketId: string, reason: string): Promise<ApiResponse<Ticket>> {
    if (!reason.trim()) {
      return { success: false, errors: ['La raison d\'annulation est requise'] };
    }

    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/cancel`, { reason });
  }

  async refund(ticketId: string, reason: string): Promise<ApiResponse<Ticket>> {
    if (!reason.trim()) {
      return { success: false, errors: ['La raison du remboursement est requise'] };
    }

    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/refund`, { reason });
  }

  async markAsPaid(ticketId: string, paymentData: {
    method: 'cash' | 'mobile-money' | 'card';
    transactionId?: string;
    amount: number;
    currency: string;
  }): Promise<ApiResponse<Ticket>> {
    const errors = this.validateRequired(paymentData, ['method', 'amount', 'currency']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    if (paymentData.amount <= 0) {
      return { success: false, errors: ['Le montant doit être positif'] };
    }

    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/mark-paid`, paymentData);
  }

  async transfer(ticketId: string, transferData: {
    newPassengerName: string;
    newPassengerPhone: string;
    newPassengerEmail?: string;
    transferFee: number;
    reason: string;
  }): Promise<ApiResponse<Ticket>> {
    const errors = this.validateRequired(transferData, [
      'newPassengerName', 'newPassengerPhone', 'transferFee', 'reason'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation du téléphone
    if (!this.validatePhone(transferData.newPassengerPhone)) {
      return { success: false, errors: ['Format de téléphone invalide'] };
    }

    // Validation de l'email si fourni
    if (transferData.newPassengerEmail && !this.validateEmail(transferData.newPassengerEmail)) {
      return { success: false, errors: ['Format d\'email invalide'] };
    }

    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/transfer`, transferData);
  }

  async changeSeat(ticketId: string, newSeatNumber: string): Promise<ApiResponse<Ticket>> {
    if (!newSeatNumber.trim()) {
      return { success: false, errors: ['Le numéro de siège est requis'] };
    }

    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/change-seat`, { newSeatNumber });
  }

  // ===========================================
  // VALIDATION ET VÉRIFICATION
  // ===========================================

  async validateTicket(ticketId: string): Promise<ApiResponse<{
    valid: boolean;
    ticket?: Ticket;
    issues?: string[];
  }>> {
    return this.request<{
      valid: boolean;
      ticket?: Ticket;
      issues?: string[];
    }>('GET', `${this.endpoint}/${ticketId}/validate`);
  }

  async validateBookingReference(bookingReference: string): Promise<ApiResponse<{
    valid: boolean;
    ticket?: Ticket;
  }>> {
    return this.request<{
      valid: boolean;
      ticket?: Ticket;
    }>('GET', `${this.endpoint}/validate-reference/${bookingReference}`);
  }

  async checkSeatAvailability(tripId: string, seatNumber: string): Promise<ApiResponse<{
    available: boolean;
    occupiedBy?: string;
  }>> {
    return this.request<{
      available: boolean;
      occupiedBy?: string;
    }>('GET', `${this.endpoint}/check-seat/${tripId}/${seatNumber}`);
  }

  async getAvailableSeats(tripId: string): Promise<ApiResponse<string[]>> {
    return this.request<string[]>('GET', `${this.endpoint}/available-seats/${tripId}`);
  }

  // ===========================================
  // GESTION DES PRIX ET PROMOTIONS
  // ===========================================

  async calculatePrice(tripId: string, discountCode?: string): Promise<ApiResponse<{
    basePrice: number;
    discount: number;
    finalPrice: number;
    taxes: number;
    total: number;
  }>> {
    const params = discountCode ? `?discount=${encodeURIComponent(discountCode)}` : '';
    return this.request<{
      basePrice: number;
      discount: number;
      finalPrice: number;
      taxes: number;
      total: number;
    }>('GET', `${this.endpoint}/calculate-price/${tripId}${params}`);
  }

  async applyDiscount(ticketId: string, discountCode: string): Promise<ApiResponse<Ticket>> {
    if (!discountCode.trim()) {
      return { success: false, errors: ['Le code de réduction est requis'] };
    }

    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/apply-discount`, { discountCode });
  }

  async removeDiscount(ticketId: string): Promise<ApiResponse<Ticket>> {
    return this.request<Ticket>('PUT', `${this.endpoint}/${ticketId}/remove-discount`);
  }

  async validateDiscountCode(code: string, tripId?: string): Promise<ApiResponse<{
    valid: boolean;
    discount?: number;
    type?: string;
    expiryDate?: Date;
    usageLimit?: number;
    usageCount?: number;
  }>> {
    const params = tripId ? `?tripId=${tripId}` : '';
    return this.request<{
      valid: boolean;
      discount?: number;
      type?: string;
      expiryDate?: Date;
      usageLimit?: number;
      usageCount?: number;
    }>('GET', `${this.endpoint}/validate-discount/${encodeURIComponent(code)}${params}`);
  }

  // ===========================================
  // NOTIFICATIONS ET COMMUNICATIONS
  // ===========================================

  async sendTicketNotification(ticketId: string, notification: {
    type: 'confirmation' | 'reminder' | 'update' | 'cancellation';
    message?: string;
    channel: 'sms' | 'email' | 'both';
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(notification, ['type', 'channel']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<void>('POST', `${this.endpoint}/${ticketId}/notify`, notification);
  }

  async sendBulkNotification(ticketIds: string[], notification: {
    type: 'reminder' | 'update' | 'cancellation';
    message: string;
    channel: 'sms' | 'email' | 'both';
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(notification, ['type', 'message', 'channel']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    if (ticketIds.length === 0) {
      return { success: false, errors: ['Aucun billet sélectionné'] };
    }

    return this.request<void>('POST', `${this.endpoint}/bulk-notify`, { ticketIds, ...notification });
  }

  async resendConfirmation(ticketId: string): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `${this.endpoint}/${ticketId}/resend-confirmation`);
  }

  // ===========================================
  // RAPPORTS ET STATISTIQUES
  // ===========================================

  async getTicketStats(period: string): Promise<ApiResponse<{
    totalTickets: number;
    bookedTickets: number;
    paidTickets: number;
    cancelledTickets: number;
    refundedTickets: number;
    totalRevenue: number;
    averagePrice: number;
    occupancyRate: number;
  }>> {
    return this.request<{
      totalTickets: number;
      bookedTickets: number;
      paidTickets: number;
      cancelledTickets: number;
      refundedTickets: number;
      totalRevenue: number;
      averagePrice: number;
      occupancyRate: number;
    }>('GET', `${this.endpoint}/stats?period=${period}`);
  }

  async getSalesReport(params: {
    startDate: Date;
    endDate: Date;
    groupBy?: 'day' | 'week' | 'month';
    tripId?: string;
    routeId?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      groupBy: params.groupBy || 'day',
      tripId: params.tripId,
      routeId: params.routeId
    };
    const queryString = this.buildQueryString(queryParams);
    return this.request<any>('GET', `${this.endpoint}/sales-report${queryString}`);
  }

  async getRefundReport(period: string): Promise<ApiResponse<any>> {
    return this.request<any>('GET', `${this.endpoint}/refund-report?period=${period}`);
  }

  async getPaymentMethodStats(period: string): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/payment-methods-stats?period=${period}`);
  }

  async getCustomerAnalysis(): Promise<ApiResponse<{
    totalCustomers: number;
    returningCustomers: number;
    averageTicketsPerCustomer: number;
    topCustomers: any[];
  }>> {
    return this.request<{
      totalCustomers: number;
      returningCustomers: number;
      averageTicketsPerCustomer: number;
      topCustomers: any[];
    }>('GET', `${this.endpoint}/customer-analysis`);
  }

  // ===========================================
  // GESTION EN MASSE
  // ===========================================

  async bulkCancel(ticketIds: string[], reason: string): Promise<ApiResponse<{
    cancelled: number;
    failed: string[];
  }>> {
    if (ticketIds.length === 0) {
      return { success: false, errors: ['Aucun billet sélectionné'] };
    }

    if (!reason.trim()) {
      return { success: false, errors: ['La raison d\'annulation est requise'] };
    }

    return this.request<{
      cancelled: number;
      failed: string[];
    }>('PUT', `${this.endpoint}/bulk-cancel`, { ticketIds, reason });
  }

  async bulkRefund(ticketIds: string[], reason: string): Promise<ApiResponse<{
    refunded: number;
    failed: string[];
  }>> {
    if (ticketIds.length === 0) {
      return { success: false, errors: ['Aucun billet sélectionné'] };
    }

    if (!reason.trim()) {
      return { success: false, errors: ['La raison du remboursement est requise'] };
    }

    return this.request<{
      refunded: number;
      failed: string[];
    }>('PUT', `${this.endpoint}/bulk-refund`, { ticketIds, reason });
  }

  async bulkCheckIn(ticketIds: string[], agentId: string): Promise<ApiResponse<{
    checkedIn: number;
    failed: string[];
  }>> {
    if (ticketIds.length === 0) {
      return { success: false, errors: ['Aucun billet sélectionné'] };
    }

    return this.request<{
      checkedIn: number;
      failed: string[];
    }>('PUT', `${this.endpoint}/bulk-check-in`, { ticketIds, agentId });
  }

  // ===========================================
  // EXPORT ET IMPRESSION
  // ===========================================

  async exportTickets(format: 'csv' | 'excel' | 'pdf' = 'csv', filters?: any): Promise<ApiResponse<Blob>> {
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
      return this.handleError(error, 'export des billets');
    }
  }

  private getAuthToken(): string {
    return localStorage.getItem('karis_auth_token') || '';
  }

  async printTicket(ticketId: string, format: 'thermal' | 'a4' = 'thermal'): Promise<ApiResponse<Blob>> {
    try {
      const response = await fetch(`${this.baseUrl}${this.endpoint}/${ticketId}/print?format=${format}`, {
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
      return this.handleError(error, 'impression du billet');
    }
  }

  async printBoardingPass(ticketId: string): Promise<ApiResponse<Blob>> {
    try {
      const response = await fetch(`${this.baseUrl}${this.endpoint}/${ticketId}/boarding-pass`, {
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
      return this.handleError(error, 'impression de la carte d\'embarquement');
    }
  }

  // ===========================================
  // MÉTHODES UTILITAIRES PRIVÉES
  // ===========================================

  private generateBookingReference(): string {
    const prefix = 'KC'; // Karis Continental
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    return `${prefix}${timestamp}${random}`;
  }
}