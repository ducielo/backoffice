// Intégration du back-office avec les dashboards existants

import { BackOfficeFactory, BackOfficeManager, eventBus, logger } from '../index';
import { createModuleLogger } from '../utils/Logger';

export class DashboardIntegration {
  private static moduleLogger = createModuleLogger('DashboardIntegration');
  private static activeConnections: Map<string, any> = new Map();

  // ===========================================
  // INITIALISATION DES DASHBOARDS
  // ===========================================

  public static async initializeDashboard(
    role: 'admin' | 'agent' | 'driver',
    userId: string,
    userEmail: string
  ): Promise<{
    module: any;
    dashboardData: any;
    permissions: string[];
  }> {
    try {
      this.moduleLogger.info('Initialisation dashboard', { role, userId, userEmail });

      // Initialiser le back-office si pas déjà fait
      if (!BackOfficeManager.isReady()) {
        BackOfficeManager.initialize({
          logLevel: 0, // DEBUG
          maxLogEntries: 5000,
          enableEventBusLogging: true,
          enablePerformanceMonitoring: true
        });
      }

      // Créer le module spécialisé
      const module = await BackOfficeFactory.initializeForDashboard(role, userId);
      
      // Enregistrer la connexion
      this.registerConnection(userId, {
        module,
        role,
        email: userEmail,
        connectedAt: new Date()
      });

      // Charger les données initiales du dashboard
      const dashboardData = await this.loadDashboardData(module, role);
      
      // Obtenir les permissions
      const permissions = this.getUserPermissions(role);

      // Configurer les événements temps réel
      this.setupRealTimeEvents(userId, role);

      this.moduleLogger.info('Dashboard initialisé avec succès', { role, userId });

      return {
        module,
        dashboardData,
        permissions
      };
    } catch (error) {
      this.moduleLogger.error('Erreur d\'initialisation dashboard', error, { role, userId });
      throw error;
    }
  }

  private static async loadDashboardData(module: any, role: string): Promise<any> {
    try {
      switch (role) {
        case 'admin':
          return await this.loadAdminDashboardData(module);
        case 'agent':
          return await this.loadAgentDashboardData(module);
        case 'driver':
          return await this.loadDriverDashboardData(module);
        default:
          throw new Error(`Rôle non supporté: ${role}`);
      }
    } catch (error) {
      this.moduleLogger.error('Erreur de chargement des données dashboard', error, { role });
      throw error;
    }
  }

  private static async loadAdminDashboardData(adminModule: any): Promise<any> {
    const [
      dashboardData,
      systemStatus,
      recentUsers,
      recentTrips,
      analytics
    ] = await Promise.all([
      adminModule.getDashboardData(),
      adminModule.getSystemStatus(),
      adminModule.getUserList({ page: 1, limit: 10 }),
      adminModule.getAllTrips({ page: 1, limit: 10 }),
      adminModule.getAdvancedAnalytics('week')
    ]);

    return {
      overview: dashboardData.data,
      systemStatus: systemStatus.data,
      recentActivity: {
        users: recentUsers.data || [],
        trips: recentTrips.data || []
      },
      analytics: analytics.data,
      notifications: [],
      quickActions: this.getAdminQuickActions()
    };
  }

  private static async loadAgentDashboardData(agentModule: any): Promise<any> {
    const [
      todayTrips,
      myTickets,
      availableVehicles,
      notifications,
      performance
    ] = await Promise.all([
      agentModule.getTodayTrips(),
      agentModule.getMyTickets({ page: 1, limit: 20 }),
      agentModule.getAvailableVehicles(),
      agentModule.getMyNotifications(),
      agentModule.getMyPerformance('week')
    ]);

    return {
      todayTrips: todayTrips.data || [],
      myTickets: myTickets.data || [],
      availableVehicles: availableVehicles.data || [],
      notifications: notifications.data || [],
      performance: performance.data,
      quickActions: this.getAgentQuickActions(),
      shiftStatus: agentModule.isOnShift()
    };
  }

  private static async loadDriverDashboardData(driverModule: any): Promise<any> {
    const [
      todayTrips,
      currentTrip,
      myVehicle,
      myProfile,
      notifications
    ] = await Promise.all([
      driverModule.getTodayTrips(),
      driverModule.getCurrentTrip(),
      driverModule.getMyVehicle(),
      driverModule.getMyProfile(),
      driverModule.getNotifications()
    ]);

    return {
      todayTrips: todayTrips.data || [],
      currentTrip: currentTrip.data,
      myVehicle: myVehicle.data,
      myProfile: myProfile.data,
      notifications: notifications.data || [],
      quickActions: this.getDriverQuickActions(),
      dutyStatus: driverModule.isOnDutyStatus()
    };
  }

  // ===========================================
  // GESTION DES CONNEXIONS
  // ===========================================

  private static registerConnection(userId: string, connectionData: any): void {
    // Fermer l'ancienne connexion s'il y en a une
    const existingConnection = this.activeConnections.get(userId);
    if (existingConnection) {
      this.closeConnection(userId);
    }

    this.activeConnections.set(userId, connectionData);
    
    // Enregistrer dans le factory
    BackOfficeFactory.registerModule(userId, connectionData.module);

    // Événement de connexion
    eventBus.publish('dashboard:connected', {
      userId,
      role: connectionData.role,
      email: connectionData.email
    });
  }

  public static closeConnection(userId: string): void {
    const connection = this.activeConnections.get(userId);
    if (connection) {
      try {
        // Destruction du module
        connection.module.destroy();
        
        // Suppression de la connexion
        this.activeConnections.delete(userId);
        BackOfficeFactory.unregisterModule(userId);

        // Événement de déconnexion
        eventBus.publish('dashboard:disconnected', {
          userId,
          role: connection.role,
          duration: Date.now() - connection.connectedAt.getTime()
        });

        this.moduleLogger.info('Connexion fermée', { userId });
      } catch (error) {
        this.moduleLogger.error('Erreur lors de la fermeture de connexion', error, { userId });
      }
    }
  }

  public static getActiveConnection(userId: string): any | null {
    return this.activeConnections.get(userId) || null;
  }

  public static getActiveConnections(): Array<{
    userId: string;
    role: string;
    email: string;
    connectedAt: Date;
  }> {
    return Array.from(this.activeConnections.entries()).map(([userId, connection]) => ({
      userId,
      role: connection.role,
      email: connection.email,
      connectedAt: connection.connectedAt
    }));
  }

  // ===========================================
  // PERMISSIONS ET ACTIONS
  // ===========================================

  private static getUserPermissions(role: string): string[] {
    const permissions: Record<string, string[]> = {
      admin: [
        'manage_users', 'manage_vehicles', 'manage_routes', 'manage_trips',
        'manage_tickets', 'view_reports', 'manage_system', 'view_analytics',
        'manage_drivers', 'manage_agents', 'backup_system', 'view_logs'
      ],
      agent: [
        'manage_tickets', 'view_trips', 'manage_passengers', 'view_vehicles',
        'report_issues', 'check_in_passengers', 'process_refunds', 'view_reports'
      ],
      driver: [
        'view_my_trips', 'update_location', 'report_issues', 'manage_vehicle',
        'record_expenses', 'view_schedule', 'request_support'
      ]
    };

    return permissions[role] || [];
  }

  private static getAdminQuickActions(): Array<{
    id: string;
    label: string;
    icon: string;
    action: string;
  }> {
    return [
      { id: 'create_trip', label: 'Créer un voyage', icon: 'plus', action: 'createTrip' },
      { id: 'manage_users', label: 'Gérer les utilisateurs', icon: 'users', action: 'manageUsers' },
      { id: 'view_reports', label: 'Voir les rapports', icon: 'chart', action: 'viewReports' },
      { id: 'system_backup', label: 'Sauvegarde système', icon: 'download', action: 'systemBackup' }
    ];
  }

  private static getAgentQuickActions(): Array<{
    id: string;
    label: string;
    icon: string;
    action: string;
  }> {
    return [
      { id: 'issue_ticket', label: 'Émettre un billet', icon: 'ticket', action: 'issueTicket' },
      { id: 'check_in', label: 'Enregistrer passager', icon: 'check', action: 'checkInPassenger' },
      { id: 'vehicle_status', label: 'Statut véhicules', icon: 'truck', action: 'viewVehicleStatus' },
      { id: 'report_issue', label: 'Signaler un problème', icon: 'alert', action: 'reportIssue' }
    ];
  }

  private static getDriverQuickActions(): Array<{
    id: string;
    label: string;
    icon: string;
    action: string;
  }> {
    return [
      { id: 'start_trip', label: 'Démarrer voyage', icon: 'play', action: 'startTrip' },
      { id: 'report_location', label: 'Mettre à jour position', icon: 'map-pin', action: 'updateLocation' },
      { id: 'vehicle_inspection', label: 'Inspection véhicule', icon: 'clipboard', action: 'vehicleInspection' },
      { id: 'contact_dispatch', label: 'Contacter dispatch', icon: 'phone', action: 'contactDispatch' }
    ];
  }

  // ===========================================
  // ÉVÉNEMENTS TEMPS RÉEL
  // ===========================================

  private static setupRealTimeEvents(userId: string, role: string): void {
    // Événements spécifiques au rôle
    const eventPrefix = `realtime:${role}:${userId}`;

    switch (role) {
      case 'admin':
        this.setupAdminRealTimeEvents(userId);
        break;
      case 'agent':
        this.setupAgentRealTimeEvents(userId);
        break;
      case 'driver':
        this.setupDriverRealTimeEvents(userId);
        break;
    }

    // Événements généraux
    eventBus.subscribe('system:alert', (data) => {
      this.sendRealTimeUpdate(userId, 'system_alert', data);
    });

    eventBus.subscribe('notification:new', (data) => {
      if (data.recipients?.includes(userId) || !data.recipients) {
        this.sendRealTimeUpdate(userId, 'notification', data);
      }
    });
  }

  private static setupAdminRealTimeEvents(userId: string): void {
    // Événements pour l'admin
    eventBus.subscribe('user:created', (data) => {
      this.sendRealTimeUpdate(userId, 'user_created', data);
    });

    eventBus.subscribe('trip:created', (data) => {
      this.sendRealTimeUpdate(userId, 'trip_created', data);
    });

    eventBus.subscribe('system:status-change', (data) => {
      this.sendRealTimeUpdate(userId, 'system_status', data);
    });
  }

  private static setupAgentRealTimeEvents(userId: string): void {
    // Événements pour l'agent
    eventBus.subscribe('trip:status-updated', (data) => {
      this.sendRealTimeUpdate(userId, 'trip_update', data);
    });

    eventBus.subscribe('ticket:created', (data) => {
      this.sendRealTimeUpdate(userId, 'ticket_created', data);
    });

    eventBus.subscribe('vehicle:issue-reported', (data) => {
      this.sendRealTimeUpdate(userId, 'vehicle_issue', data);
    });
  }

  private static setupDriverRealTimeEvents(userId: string): void {
    // Événements pour le chauffeur
    eventBus.subscribe(`driver:${userId}:trip-assigned`, (data) => {
      this.sendRealTimeUpdate(userId, 'trip_assigned', data);
    });

    eventBus.subscribe(`driver:${userId}:message`, (data) => {
      this.sendRealTimeUpdate(userId, 'message', data);
    });

    eventBus.subscribe('emergency:reported', (data) => {
      this.sendRealTimeUpdate(userId, 'emergency', data);
    });
  }

  private static sendRealTimeUpdate(userId: string, type: string, data: any): void {
    const connection = this.activeConnections.get(userId);
    if (connection) {
      // Émission d'événement pour le composant dashboard
      eventBus.publish(`dashboard:${userId}:update`, {
        type,
        data,
        timestamp: new Date()
      });
    }
  }

  // ===========================================
  // ACTIONS DU DASHBOARD
  // ===========================================

  public static async executeAction(
    userId: string,
    action: string,
    parameters: any = {}
  ): Promise<any> {
    try {
      const connection = this.getActiveConnection(userId);
      if (!connection) {
        throw new Error('Aucune connexion active trouvée');
      }

      const { module, role } = connection;

      this.moduleLogger.info('Exécution action dashboard', { userId, action, role });

      // Vérification des permissions
      const hasPermission = this.checkActionPermission(role, action);
      if (!hasPermission) {
        throw new Error('Permission insuffisante pour cette action');
      }

      // Exécution de l'action
      const result = await this.executeModuleAction(module, action, parameters);

      // Log de l'action
      logger.logUserAction(userId, 'dashboard', action, parameters);

      return result;
    } catch (error) {
      this.moduleLogger.error('Erreur d\'exécution action', error, { userId, action });
      throw error;
    }
  }

  private static checkActionPermission(role: string, action: string): boolean {
    const permissions = this.getUserPermissions(role);
    const actionPermissionMap: Record<string, string> = {
      'createTrip': 'manage_trips',
      'manageUsers': 'manage_users',
      'issueTicket': 'manage_tickets',
      'checkInPassenger': 'manage_passengers',
      'startTrip': 'view_my_trips',
      'updateLocation': 'update_location'
    };

    const requiredPermission = actionPermissionMap[action];
    return !requiredPermission || permissions.includes(requiredPermission);
  }

  private static async executeModuleAction(module: any, action: string, parameters: any): Promise<any> {
    const actionMap: Record<string, string> = {
      'createTrip': 'createTrip',
      'issueTicket': 'createTicket',
      'checkInPassenger': 'checkInPassenger',
      'startTrip': 'startTrip',
      'updateLocation': 'updateLocation',
      'reportIssue': 'reportVehicleIssue'
    };

    const methodName = actionMap[action];
    if (!methodName || typeof module[methodName] !== 'function') {
      throw new Error(`Action non supportée: ${action}`);
    }

    return await module[methodName](parameters);
  }

  // ===========================================
  // MÉTHODES UTILITAIRES
  // ===========================================

  public static async refreshDashboardData(userId: string): Promise<any> {
    const connection = this.getActiveConnection(userId);
    if (!connection) {
      throw new Error('Aucune connexion active trouvée');
    }

    return await this.loadDashboardData(connection.module, connection.role);
  }

  public static getConnectionStats(): {
    totalConnections: number;
    connectionsByRole: Record<string, number>;
    averageSessionDuration: number;
  } {
    const connections = Array.from(this.activeConnections.values());
    const now = Date.now();

    const connectionsByRole = connections.reduce((acc, conn) => {
      acc[conn.role] = (acc[conn.role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const avgDuration = connections.length > 0
      ? connections.reduce((sum, conn) => sum + (now - conn.connectedAt.getTime()), 0) / connections.length
      : 0;

    return {
      totalConnections: connections.length,
      connectionsByRole,
      averageSessionDuration: avgDuration
    };
  }

  // ===========================================
  // NETTOYAGE
  // ===========================================

  public static async cleanup(): Promise<void> {
    this.moduleLogger.info('Nettoyage des connexions dashboard');

    // Fermer toutes les connexions
    for (const userId of this.activeConnections.keys()) {
      this.closeConnection(userId);
    }

    this.activeConnections.clear();
    this.moduleLogger.info('Nettoyage terminé');
  }
}