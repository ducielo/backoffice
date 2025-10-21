/**
 * PassengerService - Gestion des voyageurs par trajet
 * Karis Continental Back-Office
 */

import { BaseService } from './BaseService';
import { PassengerManagement, Ticket, ApiResponse } from '../types';
import { Logger } from '../utils/Logger';
import { EventBus } from '../utils/EventBus';

export class PassengerService extends BaseService<PassengerManagement> {
  private logger = Logger.getInstance();
  private eventBus = EventBus.getInstance();

  constructor() {
    super('/admin/passengers');
    this.logger.info('PassengerService', 'Service initialisé');
  }

  // ============================================
  // GESTION DES VOYAGEURS PAR TRAJET
  // ============================================

  /**
   * Récupère tous les voyageurs d'un trajet
   */
  async getPassengersByTrip(tripId: string): Promise<ApiResponse<PassengerManagement[]>> {
    try {
      this.logger.info('PassengerService.getPassengersByTrip', `Récupération voyageurs trajet ${tripId}`);
      
      const response = await this.get<PassengerManagement[]>(`/admin/trips/${tripId}/passengers`);
      
      this.eventBus.emit('passengers:fetched', { tripId, count: response.data?.length || 0 });
      return response;
    } catch (error) {
      this.logger.error('PassengerService.getPassengersByTrip', 'Erreur récupération voyageurs', error);
      throw error;
    }
  }

  /**
   * Récupère les détails d'un voyageur
   */
  async getPassengerById(passengerId: string): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.getPassengerById', `Récupération voyageur ${passengerId}`);
      return await this.get<PassengerManagement>(`/admin/passengers/${passengerId}`);
    } catch (error) {
      this.logger.error('PassengerService.getPassengerById', 'Erreur récupération voyageur', error);
      throw error;
    }
  }

  /**
   * Ajoute un voyageur à un trajet (réservation manuelle)
   */
  async addPassengerToTrip(data: {
    tripId: string;
    passengerName: string;
    passengerPhone: string;
    passengerEmail?: string;
    seatNumber: string;
    price: number;
    paymentMethod: 'cash' | 'mobile-money' | 'card';
    modifiedBy: string;
    notes?: string;
  }): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.addPassengerToTrip', 'Ajout voyageur manuel', data);
      
      const response = await this.post<PassengerManagement>(`/admin/trips/${data.tripId}/passengers`, {
        ...data,
        status: 'confirmed',
        action: 'add',
        createdAt: new Date().toISOString()
      });
      
      this.eventBus.emit('passenger:added', { 
        tripId: data.tripId, 
        passengerId: response.data?.id 
      });
      
      return response;
    } catch (error) {
      this.logger.error('PassengerService.addPassengerToTrip', 'Erreur ajout voyageur', error);
      throw error;
    }
  }

  /**
   * Modifie les informations d'un voyageur
   */
  async updatePassenger(
    passengerId: string,
    updates: {
      passengerName?: string;
      passengerPhone?: string;
      passengerEmail?: string;
      seatNumber?: string;
      status?: PassengerManagement['status'];
      modifiedBy: string;
      modificationReason: string;
      notes?: string;
    }
  ): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.updatePassenger', `Modification voyageur ${passengerId}`, updates);
      
      const response = await this.put<PassengerManagement>(`/admin/passengers/${passengerId}`, {
        ...updates,
        action: 'modify',
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('passenger:updated', { passengerId, updates });
      return response;
    } catch (error) {
      this.logger.error('PassengerService.updatePassenger', 'Erreur modification voyageur', error);
      throw error;
    }
  }

  /**
   * Supprime un voyageur d'un trajet (annulation)
   */
  async removePassengerFromTrip(
    passengerId: string,
    data: {
      modifiedBy: string;
      modificationReason: string;
      refundRequested?: boolean;
      notes?: string;
    }
  ): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.removePassengerFromTrip', `Suppression voyageur ${passengerId}`);
      
      const response = await this.post<PassengerManagement>(`/admin/passengers/${passengerId}/remove`, {
        ...data,
        status: 'cancelled',
        action: 'remove',
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('passenger:removed', { passengerId, refundRequested: data.refundRequested });
      return response;
    } catch (error) {
      this.logger.error('PassengerService.removePassengerFromTrip', 'Erreur suppression voyageur', error);
      throw error;
    }
  }

  /**
   * Transfère un voyageur vers un autre trajet
   */
  async transferPassenger(
    passengerId: string,
    data: {
      fromTripId: string;
      toTripId: string;
      newSeatNumber?: string;
      modifiedBy: string;
      modificationReason: string;
      priceDifference?: number;
      notes?: string;
    }
  ): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.transferPassenger', `Transfert voyageur ${passengerId}`, data);
      
      const response = await this.post<PassengerManagement>(`/admin/passengers/${passengerId}/transfer`, {
        ...data,
        status: 'transferred',
        action: 'transfer',
        transferredFrom: data.fromTripId,
        transferredTo: data.toTripId,
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('passenger:transferred', { 
        passengerId, 
        fromTripId: data.fromTripId,
        toTripId: data.toTripId 
      });
      
      return response;
    } catch (error) {
      this.logger.error('PassengerService.transferPassenger', 'Erreur transfert voyageur', error);
      throw error;
    }
  }

  /**
   * Marque un voyageur comme "no-show" (non présenté)
   */
  async markPassengerNoShow(
    passengerId: string,
    data: {
      modifiedBy: string;
      notes?: string;
    }
  ): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.markPassengerNoShow', `No-show voyageur ${passengerId}`);
      
      const response = await this.post<PassengerManagement>(`/admin/passengers/${passengerId}/no-show`, {
        ...data,
        status: 'no-show',
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('passenger:no-show', { passengerId });
      return response;
    } catch (error) {
      this.logger.error('PassengerService.markPassengerNoShow', 'Erreur no-show voyageur', error);
      throw error;
    }
  }

  /**
   * Effectue le check-in d'un voyageur
   */
  async checkInPassenger(
    passengerId: string,
    data: {
      modifiedBy: string;
      notes?: string;
    }
  ): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.checkInPassenger', `Check-in voyageur ${passengerId}`);
      
      const response = await this.post<PassengerManagement>(`/admin/passengers/${passengerId}/check-in`, {
        ...data,
        status: 'checked-in',
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('passenger:checked-in', { passengerId });
      return response;
    } catch (error) {
      this.logger.error('PassengerService.checkInPassenger', 'Erreur check-in voyageur', error);
      throw error;
    }
  }

  /**
   * Marque un voyageur comme embarqué
   */
  async boardPassenger(
    passengerId: string,
    data: {
      modifiedBy: string;
      notes?: string;
    }
  ): Promise<ApiResponse<PassengerManagement>> {
    try {
      this.logger.info('PassengerService.boardPassenger', `Embarquement voyageur ${passengerId}`);
      
      const response = await this.post<PassengerManagement>(`/admin/passengers/${passengerId}/board`, {
        ...data,
        status: 'boarded',
        updatedAt: new Date().toISOString()
      });
      
      this.eventBus.emit('passenger:boarded', { passengerId });
      return response;
    } catch (error) {
      this.logger.error('PassengerService.boardPassenger', 'Erreur embarquement voyageur', error);
      throw error;
    }
  }

  /**
   * Recherche un voyageur par nom, email ou téléphone
   */
  async searchPassengers(searchTerm: string): Promise<ApiResponse<PassengerManagement[]>> {
    try {
      this.logger.info('PassengerService.searchPassengers', `Recherche voyageurs: ${searchTerm}`);
      
      const response = await this.get<PassengerManagement[]>(`/admin/passengers/search?q=${encodeURIComponent(searchTerm)}`);
      
      return response;
    } catch (error) {
      this.logger.error('PassengerService.searchPassengers', 'Erreur recherche voyageurs', error);
      throw error;
    }
  }

  /**
   * Récupère l'historique des modifications d'un voyageur
   */
  async getPassengerHistory(passengerId: string): Promise<ApiResponse<PassengerManagement[]>> {
    try {
      this.logger.info('PassengerService.getPassengerHistory', `Historique voyageur ${passengerId}`);
      return await this.get<PassengerManagement[]>(`/admin/passengers/${passengerId}/history`);
    } catch (error) {
      this.logger.error('PassengerService.getPassengerHistory', 'Erreur historique voyageur', error);
      throw error;
    }
  }

  /**
   * Vérifie la disponibilité d'un siège
   */
  async checkSeatAvailability(tripId: string, seatNumber: string): Promise<ApiResponse<{ available: boolean }>> {
    try {
      this.logger.info('PassengerService.checkSeatAvailability', `Vérification siège ${seatNumber} trajet ${tripId}`);
      return await this.get<{ available: boolean }>(`/admin/trips/${tripId}/seats/${seatNumber}/availability`);
    } catch (error) {
      this.logger.error('PassengerService.checkSeatAvailability', 'Erreur vérification siège', error);
      throw error;
    }
  }

  /**
   * Récupère la liste des sièges disponibles pour un trajet
   */
  async getAvailableSeats(tripId: string): Promise<ApiResponse<string[]>> {
    try {
      this.logger.info('PassengerService.getAvailableSeats', `Sièges disponibles trajet ${tripId}`);
      return await this.get<string[]>(`/admin/trips/${tripId}/seats/available`);
    } catch (error) {
      this.logger.error('PassengerService.getAvailableSeats', 'Erreur récupération sièges', error);
      throw error;
    }
  }

  /**
   * Exporte la liste des voyageurs d'un trajet en CSV
   */
  async exportPassengerList(tripId: string): Promise<Blob> {
    try {
      this.logger.info('PassengerService.exportPassengerList', `Export liste voyageurs trajet ${tripId}`);
      
      const response = await fetch(`${this.baseURL}/admin/trips/${tripId}/passengers/export`, {
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error('Erreur export liste voyageurs');
      }

      return await response.blob();
    } catch (error) {
      this.logger.error('PassengerService.exportPassengerList', 'Erreur export liste', error);
      throw error;
    }
  }
}

export default new PassengerService();
