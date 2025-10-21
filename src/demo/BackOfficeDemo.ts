/**
 * DÉMONSTRATION DU SYSTÈME BACK-OFFICE KARIS CONTINENTAL
 * 
 * Ce fichier montre comment utiliser toutes les fonctionnalités du back-office
 * avec des exemples concrets pour chaque rôle (Admin, Agent, Chauffeur)
 */

import { BackOfficeFactory, BackOfficeManager } from '../index';
import type {
  Trip,
  User,
  Vehicle,
  Ticket,
  Route,
  Report,
  AdminActions,
  AgentActions,
  DriverActions
} from '../types';

export class BackOfficeDemo {

  // ===========================================
  // DÉMONSTRATION ADMINISTRATEUR
  // ===========================================

  static async demoAdmin(): Promise<void> {
    console.log('🚀 DÉMONSTRATION ADMINISTRATEUR');
    
    try {
      // Initialisation du système
      BackOfficeManager.initialize({
        logLevel: 0, // DEBUG
        maxLogEntries: 5000,
        enableEventBusLogging: true,
        enablePerformanceMonitoring: true
      });

      // Création du module admin
      const adminModule = await BackOfficeFactory.createAdminModule();
      console.log('✅ Module admin initialisé');

      // === GESTION DES UTILISATEURS ===
      console.log('\n📋 GESTION DES UTILISATEURS');
      
      // Créer un nouvel agent
      const newAgent = await adminModule.createUser({
        name: 'Jean Dupont',
        email: 'jean.dupont@karis.ga',
        role: 'agent',
        phone: '+241 01 23 45 67',
        station: 'Libreville Centre',
        permissions: ['ticket_management', 'passenger_management']
      });
      console.log('✅ Agent créé:', newAgent);

      // Créer un nouveau chauffeur
      const newDriver = await adminModule.createUser({
        name: 'Marie Ondimba',
        email: 'marie.ondimba@karis.ga',
        role: 'driver',
        phone: '+241 07 89 12 34',
        licenseNumber: 'GAB123456789',
        experienceYears: 8
      });
      console.log('✅ Chauffeur créé:', newDriver);

      // Lister tous les utilisateurs
      await adminModule.loadUsers();
      const users = await adminModule.getUsers();
      console.log(`✅ ${users.length} utilisateurs chargés`);

      // === GESTION DES VÉHICULES ===
      console.log('\n🚌 GESTION DES VÉHICULES');
      
      const newVehicle = await adminModule.createVehicle({
        plateNumber: 'GAB-001-KC',
        model: 'Mercedes Sprinter',
        capacity: 18,
        amenities: ['Climatisation', 'WiFi', 'Prises USB'],
        lastMaintenance: new Date(),
        nextMaintenanceKm: 15000,
        status: 'active'
      });
      console.log('✅ Véhicule créé:', newVehicle);

      // === GESTION DES TRAJETS ===
      console.log('\n🛣️ GESTION DES TRAJETS');
      
      const newTrip = await adminModule.createTrip({
        routeId: 'LIBREVILLE_PORTGENTIL',
        departure: 'Libreville',
        arrival: 'Port-Gentil',
        departureTime: '08:00',
        arrivalTime: '14:30',
        vehicleId: newVehicle.id,
        driverId: newDriver.id,
        price: 15000,
        availableSeats: 18,
        date: new Date().toISOString().split('T')[0]
      });
      console.log('✅ Trajet créé:', newTrip);

      // === GÉNÉRATION DE RAPPORTS ===
      console.log('\n📊 GÉNÉRATION DE RAPPORTS');
      
      const financialReport = await adminModule.generateReport('financial', {
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        groupBy: 'month'
      });
      console.log('✅ Rapport financier généré');

      const operationalReport = await adminModule.generateReport('operational', {
        period: 'last_30_days',
        includeVehicles: true,
        includeDrivers: true
      });
      console.log('✅ Rapport opérationnel généré');

      // === SUPERVISION TEMPS RÉEL ===
      console.log('\n⚡ SUPERVISION TEMPS RÉEL');
      
      await adminModule.loadRealtimeData();
      const realtimeData = await adminModule.getRealtimeData();
      console.log('✅ Données temps réel chargées:', {
        activeTrips: realtimeData.activeTrips?.length || 0,
        onlineDrivers: realtimeData.onlineDrivers?.length || 0,
        pendingTickets: realtimeData.pendingTickets?.length || 0
      });

    } catch (error) {
      console.error('❌ Erreur démonstration admin:', error);
    }
  }

  // ===========================================
  // DÉMONSTRATION AGENT
  // ===========================================

  static async demoAgent(agentId: string = 'agent_demo_001'): Promise<void> {
    console.log('\n🎫 DÉMONSTRATION AGENT');
    
    try {
      const agentModule = await BackOfficeFactory.createAgentModule(agentId);
      console.log('✅ Module agent initialisé');

      // === GESTION DES BILLETS ===
      console.log('\n🎟️ GESTION DES BILLETS');
      
      const newTicket = await agentModule.issueTicket({
        tripId: 'trip_001',
        passengerName: 'Paul Mba',
        passengerPhone: '+241 06 12 34 56',
        passengerEmail: 'paul.mba@email.ga',
        seatNumber: 12,
        boardingPoint: 'Gare Routière Libreville',
        paymentMethod: 'cash',
        amount: 15000
      });
      console.log('✅ Billet émis:', newTicket);

      // Valider un billet
      const validation = await agentModule.validateTicket('TICKET123456');
      console.log('✅ Billet validé:', validation);

      // === ENREGISTREMENT PASSAGERS ===
      console.log('\n👥 ENREGISTREMENT PASSAGERS');
      
      const checkedInPassenger = await agentModule.checkInPassenger({
        ticketId: newTicket.id,
        arrivalTime: new Date(),
        luggageCount: 2,
        specialRequests: 'Siège près de la fenêtre'
      });
      console.log('✅ Passager enregistré:', checkedInPassenger);

      // === GESTION ÉQUIPE ===
      console.log('\n👨‍💼 GESTION ÉQUIPE');
      
      await agentModule.startShift();
      console.log('✅ Service démarré');

      const team = await agentModule.getTeamStatus();
      console.log('✅ Statut équipe:', team);

      // === TRANSACTIONS FINANCIÈRES ===
      console.log('\n💰 TRANSACTIONS FINANCIÈRES');
      
      const dailyRevenue = await agentModule.getDailyRevenue();
      console.log('✅ Revenus du jour:', dailyRevenue);

      await agentModule.reconcileCash({
        expectedAmount: 150000,
        actualAmount: 148500,
        variance: -1500,
        reason: 'Remboursement billet annulé'
      });
      console.log('✅ Réconciliation effectuée');

    } catch (error) {
      console.error('❌ Erreur démonstration agent:', error);
    }
  }

  // ===========================================
  // DÉMONSTRATION CHAUFFEUR
  // ===========================================

  static async demoDriver(driverId: string = 'driver_demo_001'): Promise<void> {
    console.log('\n🚗 DÉMONSTRATION CHAUFFEUR');
    
    try {
      const driverModule = await BackOfficeFactory.createDriverModule(driverId);
      console.log('✅ Module chauffeur initialisé');

      // === DÉMARRAGE DE SERVICE ===
      console.log('\n🟢 DÉMARRAGE DE SERVICE');
      
      await driverModule.startService();
      console.log('✅ Service démarré');

      // Inspection pré-trajet
      const inspection = await driverModule.performVehicleInspection({
        vehicleId: 'vehicle_001',
        checkItems: [
          { item: 'Freins', status: 'ok' },
          { item: 'Pneus', status: 'ok' },
          { item: 'Éclairage', status: 'ok' },
          { item: 'Niveau carburant', status: 'warning', note: '3/4 plein' }
        ],
        notes: 'Véhicule en bon état général'
      });
      console.log('✅ Inspection véhicule:', inspection);

      // === GESTION DU TRAJET ===
      console.log('\n🛣️ GESTION DU TRAJET');
      
      await driverModule.startTrip('trip_001');
      console.log('✅ Trajet démarré');

      // Mise à jour de position GPS
      await driverModule.updateLocation({
        latitude: 0.3816,
        longitude: 9.4548,
        timestamp: new Date(),
        speed: 65,
        heading: 180
      });
      console.log('✅ Position GPS mise à jour');

      // Signaler un arrêt
      await driverModule.reportStop({
        location: 'Ndjolé',
        type: 'scheduled',
        duration: 15,
        reason: 'Pause réglementaire'
      });
      console.log('✅ Arrêt signalé');

      // Completion du trajet
      await driverModule.completeTrip('trip_001', {
        endTime: new Date(),
        finalMileage: 285,
        fuelRemaining: 65,
        incidentReport: null
      });
      console.log('✅ Trajet terminé');

      // === GESTION DES URGENCES ===
      console.log('\n🚨 GESTION DES URGENCES');
      
      const emergency = await driverModule.reportEmergency({
        type: 'mechanical',
        severity: 'medium',
        location: 'Lambaréné - PK 45',
        description: 'Pneu crevé',
        needsAssistance: true
      });
      console.log('✅ Urgence signalée:', emergency);

      // === TEMPS DE TRAVAIL ===
      console.log('\n⏰ TEMPS DE TRAVAIL');
      
      const workingTime = await driverModule.getWorkingTimeToday();
      console.log('✅ Temps de travail:', workingTime);

      await driverModule.endService();
      console.log('✅ Service terminé');

    } catch (error) {
      console.error('❌ Erreur démonstration chauffeur:', error);
    }
  }

  // ===========================================
  // DÉMONSTRATION COMPLÈTE
  // ===========================================

  static async runFullDemo(): Promise<void> {
    console.log('🌟 DÉMONSTRATION COMPLÈTE DU SYSTÈME BACK-OFFICE KARIS CONTINENTAL');
    console.log('================================================================');

    try {
      // Séquence complète : Admin → Agent → Chauffeur
      await this.demoAdmin();
      await this.demoAgent();
      await this.demoDriver();

      // Statistiques système
      console.log('\n📈 STATISTIQUES SYSTÈME');
      const stats = BackOfficeFactory.getSystemStats();
      console.log('✅ Statistiques:', stats);

      // Rapport de santé
      const healthReport = await BackOfficeFactory.generateHealthReport();
      console.log('✅ Rapport de santé système:', healthReport);

      console.log('\n🎉 DÉMONSTRATION TERMINÉE AVEC SUCCÈS !');
      console.log('Le système back-office Karis Continental est pleinement fonctionnel.');

    } catch (error) {
      console.error('❌ Erreur lors de la démonstration complète:', error);
    } finally {
      // Nettoyage
      await BackOfficeFactory.cleanup();
      console.log('🧹 Nettoyage effectué');
    }
  }

  // ===========================================
  // UTILITAIRES POUR LES TESTS
  // ===========================================

  static async testAdminCanDoEverything(): Promise<boolean> {
    console.log('\n🧪 TEST: L\'admin peut-il tout faire ?');
    
    try {
      const adminModule = await BackOfficeFactory.createAdminModule();

      // Test: peut faire les actions d'agent
      const agentActions = await adminModule.performAgentActions();
      console.log('✅ Actions agent OK');

      // Test: peut faire les actions de chauffeur
      const driverActions = await adminModule.performDriverActions();
      console.log('✅ Actions chauffeur OK');

      // Test: peut superviser en temps réel
      const supervision = await adminModule.getRealtimeSupervision();
      console.log('✅ Supervision temps réel OK');

      return true;
    } catch (error) {
      console.error('❌ Test échoué:', error);
      return false;
    }
  }

  static generateMockData(): any {
    return {
      routes: [
        { id: '1', departure: 'Libreville', arrival: 'Port-Gentil', distance: '285 km', duration: '6h30', price: 15000 },
        { id: '2', departure: 'Libreville', arrival: 'Franceville', distance: '450 km', duration: '8h45', price: 22000 },
        { id: '3', departure: 'Port-Gentil', arrival: 'Lambaréné', distance: '180 km', duration: '3h15', price: 9000 }
      ],
      users: [
        { id: '1', name: 'Admin Principal', role: 'admin', email: 'admin@karis.ga' },
        { id: '2', name: 'Agent Libreville', role: 'agent', email: 'agent.lbv@karis.ga' },
        { id: '3', name: 'Chauffeur Senior', role: 'driver', email: 'driver001@karis.ga' }
      ],
      vehicles: [
        { id: '1', plateNumber: 'GAB-001-KC', model: 'Mercedes Sprinter', capacity: 18, status: 'active' },
        { id: '2', plateNumber: 'GAB-002-KC', model: 'Iveco Daily', capacity: 22, status: 'active' },
        { id: '3', plateNumber: 'GAB-003-KC', model: 'Toyota Hiace', capacity: 14, status: 'maintenance' }
      ],
      trips: [
        { id: '1', route: 'Libreville → Port-Gentil', date: '2024-01-15', time: '08:00', status: 'active' },
        { id: '2', route: 'Port-Gentil → Libreville', date: '2024-01-15', time: '15:30', status: 'scheduled' },
        { id: '3', route: 'Libreville → Franceville', date: '2024-01-16', time: '06:00', status: 'scheduled' }
      ]
    };
  }
}