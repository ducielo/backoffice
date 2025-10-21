# 🚌 Système Back-Office Karis Continental

## 🌟 Vue d'ensemble

Le système back-office de Karis Continental est une architecture complète et modulaire qui centralise toutes les opérations métier de la plateforme de transport. Il est conçu pour être facilement exploitable pour la création d'APIs backend et offre une intégration transparente avec les dashboards frontend.

## 🏗️ Architecture

### Structure du projet
```
back-office/
├── components/      # 🎨 COMPOSANTS UI BACK-OFFICE (NOUVEAU)
│   ├── dashboards/  # Dashboards Admin, Agent, Chauffeur
│   ├── auth/        # Authentification et login
│   ├── management/  # Composants de gestion métier
│   ├── shared/      # Composants partagés entre dashboards
│   └── testing/     # Composants de test et intégration
├── types/           # Types TypeScript centralisés
├── services/        # Services spécialisés par fonctionnalité
├── modules/         # Modules métier avec orchestration
├── utils/           # Utilitaires système (EventBus, Logger)
├── integration/     # Intégration avec les dashboards
├── demo/            # Démonstrations et exemples
└── index.ts         # Point d'entrée principal
```

### 🎯 Séparation Front-Office / Back-Office

**Front-Office (`/components/`)** : Composants publics uniquement
- Header, Hero, Features, Footer
- AvailableTrips, DestinationCards
- Composants visibles par les utilisateurs finaux

**Back-Office (`/back-office/components/`)** : Composants privés uniquement
- AdminDashboard, AgentDashboard, DriverDashboard
- Composants de gestion, authentification
- Tous les dashboards et panels d'administration

Cette séparation garantit :
✅ **Maintenance facile** : Code front et back clairement séparés
✅ **Sécurité** : Composants admin isolés
✅ **Déploiement indépendant** : Le back-office peut être déployé séparément

### 🔧 Services Disponibles

#### **AdminService** - Le super-administrateur
- ✅ Gestion complète des utilisateurs (création, modification, suppression)
- ✅ Gestion des voyages (planification, modification, annulation)
- ✅ Gestion des véhicules et maintenance
- ✅ Gestion des billets et remboursements
- ✅ **Accès complet aux fonctionnalités Agent et Chauffeur**
- ✅ Rapports avancés et analytics
- ✅ Sauvegarde système et logs d'audit

#### **PaymentService** - Gestion des paiements (NOUVEAU)
- ✅ Gestion complète des paiements des voyageurs
- ✅ Traitement des remboursements
- ✅ Mise à jour des statuts de paiement
- ✅ Statistiques et exports de paiements
- ✅ Approbation/rejet des demandes de remboursement
- ✅ Suivi des transactions et références

#### **DisputeService** - Gestion des litiges (NOUVEAU)
- ✅ Résolution des problèmes et réclamations
- ✅ Processus de remboursement au bénéfice des voyageurs
- ✅ Système de priorisation et escalade
- ✅ Gestion des preuves et documents
- ✅ Assignation et suivi des litiges
- ✅ Statistiques et rapports de résolution

#### **PassengerService** - Gestion des voyageurs (NOUVEAU)
- ✅ Ajout manuel de voyageurs aux trajets
- ✅ Modification des informations voyageurs
- ✅ Suppression et annulation de réservations
- ✅ Transfert de voyageurs entre trajets
- ✅ Check-in et embarquement
- ✅ Historique des modifications

#### **AccessControlService** - Contrôle d'accès (NOUVEAU)
- ✅ Blocage et déblocage d'utilisateurs
- ✅ Gestion des permissions agents/chauffeurs
- ✅ Contrôle de connexion avec identifiants
- ✅ Suspension temporaire ou définitive
- ✅ Historique de connexion et activités
- ✅ Réinitialisation des tentatives de connexion

#### **AgentService** - Opérations terrain
- ✅ Gestion des équipes de travail
- ✅ Émission et validation des billets
- ✅ Enregistrement des passagers
- ✅ Supervision des voyages
- ✅ Gestion financière (cash, réconciliation)
- ✅ Communication avec chauffeurs

#### **DriverService** - Opérations de conduite
- ✅ Gestion du statut de service
- ✅ Démarrage/completion des voyages
- ✅ Inspections véhicule
- ✅ Tracking GPS et localisation
- ✅ Signalement d'urgences
- ✅ Gestion temps de travail et dépenses

## 📚 Documentation Complète

- **[BACK_OFFICE_INTEGRATION_GUIDE.md](./BACK_OFFICE_INTEGRATION_GUIDE.md)** : Guide complet d'intégration et de déplacement du dossier
- **[GUIDE_MIGRATION_COMPOSANTS.md](./GUIDE_MIGRATION_COMPOSANTS.md)** : Guide détaillé de migration des composants UI
- **[CONFIG_BACKEND.md](./CONFIG_BACKEND.md)** : Configuration du backend (mock/production)
- **[EXEMPLE_FETCH_AXIOS.md](./EXEMPLE_FETCH_AXIOS.md)** : Exemples d'utilisation des APIs

## 🚀 Utilisation

### Utilisation des composants UI

```tsx
// Depuis App.tsx - Import du composant principal
import { AuthenticatedApp } from './back-office/components/auth/AuthenticatedApp';

// Dans votre application
<AuthenticatedApp 
  role={user.role} 
  onLogout={handleLogout} 
/>
```

```tsx
// Depuis un composant front-office - Utiliser les services
import { TripService } from '../back-office/services/TripService';

const trips = await TripService.getPublishedTrips();
```

### Initialisation du système

```typescript
import { BackOfficeManager, BackOfficeFactory } from './back-office';

// Initialisation
BackOfficeManager.initialize({
  logLevel: 1, // INFO
  maxLogEntries: 1000,
  enableEventBusLogging: true,
  enablePerformanceMonitoring: true
});

// Création d'un module admin
const adminModule = await BackOfficeFactory.createAdminModule();

// Création d'un module agent
const agentModule = await BackOfficeFactory.createAgentModule('agent-001');

// Création d'un module chauffeur
const driverModule = await BackOfficeFactory.createDriverModule('driver-001');
```

### Exemples d'utilisation

#### **Administrateur - Gestion complète**
```typescript
const adminModule = await BackOfficeFactory.createAdminModule();

// Créer un nouveau trajet
const trip = await adminModule.createTrip({
  departure: 'Libreville',
  arrival: 'Port-Gentil',
  departureTime: '08:00',
  price: 15000,
  vehicleId: 'vehicle-001',
  driverId: 'driver-001'
});

// Générer un rapport financier
const report = await adminModule.generateReport('financial', {
  startDate: '2024-01-01',
  endDate: '2024-12-31'
});

// L'admin peut aussi faire les actions d'agent/chauffeur
const agentActions = await adminModule.performAgentActions();
const driverActions = await adminModule.performDriverActions();
```

#### **Agent - Gestion des billets**
```typescript
const agentModule = await BackOfficeFactory.createAgentModule('agent-001');

// Émettre un billet
const ticket = await agentModule.issueTicket({
  tripId: 'trip-001',
  passengerName: 'Jean Dupont',
  passengerPhone: '+241 06 12 34 56',
  seatNumber: 12,
  paymentMethod: 'cash',
  amount: 15000
});

// Valider un billet
const validation = await agentModule.validateTicket('TICKET123456');

// Réconciliation financière
await agentModule.reconcileCash({
  expectedAmount: 150000,
  actualAmount: 148500,
  variance: -1500
});
```

#### **Chauffeur - Gestion des trajets**
```typescript
const driverModule = await BackOfficeFactory.createDriverModule('driver-001');

// Démarrer le service
await driverModule.startService();

// Inspection véhicule
const inspection = await driverModule.performVehicleInspection({
  vehicleId: 'vehicle-001',
  checkItems: [
    { item: 'Freins', status: 'ok' },
    { item: 'Pneus', status: 'ok' }
  ]
});

// Démarrer un trajet
await driverModule.startTrip('trip-001');

// Mettre à jour la position GPS
await driverModule.updateLocation({
  latitude: 0.3816,
  longitude: 9.4548,
  speed: 65
});

// Signaler une urgence
const emergency = await driverModule.reportEmergency({
  type: 'mechanical',
  severity: 'medium',
  description: 'Pneu crevé'
});
```

## 🔌 Intégration avec les Dashboards

### Hook React pour l'intégration
```typescript
import { useBackOffice } from './components/hooks/useBackOffice';

function AdminDashboard() {
  const backOffice = useBackOffice({ 
    role: 'admin',
    userId: 'admin-001' 
  });

  useEffect(() => {
    if (backOffice.isInitialized) {
      backOffice.loadSectionData('dashboard');
    }
  }, [backOffice.isInitialized]);

  const handleCreateTrip = async (tripData) => {
    const result = await backOffice.executeAction('createTrip', tripData);
    return result;
  };

  return (
    <div>
      {backOffice.isLoading && <div>Chargement...</div>}
      {/* Interface dashboard */}
    </div>
  );
}
```

### Composant d'intégration
```typescript
import { BackOfficeIntegration } from './components/BackOfficeIntegration';

<BackOfficeIntegration 
  role="admin" 
  activeSection="trips"
  onDataLoaded={(data) => console.log('Données chargées:', data)}
  onError={(error) => console.error('Erreur:', error)}
/>
```

## 📊 Système de Monitoring

### EventBus centralisé
```typescript
import { eventBus } from './back-office';

// Écouter les événements
eventBus.subscribe('trip:created', (data) => {
  console.log('Nouveau trajet créé:', data);
});

// Publier des événements
eventBus.publish('user:action', {
  userId: 'admin-001',
  action: 'create_trip',
  data: tripData
});
```

### Logger avancé
```typescript
import { logger } from './back-office';

// Différents niveaux de log
logger.debug('module', 'Message de debug', { data: 'debug' });
logger.info('module', 'Information', { data: 'info' });
logger.warn('module', 'Avertissement', { data: 'warning' });
logger.error('module', 'Erreur', new Error('Erreur test'));

// Recherche dans les logs
const searchResults = logger.searchLogs('trip', {
  level: 'error',
  startDate: '2024-01-01'
});

// Export des logs
const csvLogs = logger.exportLogs('csv');
```

## 🧪 Tests et Validation

### Panneau de test intégré
Le système inclut un panneau de test complet accessible via les paramètres du dashboard admin :

```typescript
import { BackOfficeTestPanel } from './components/BackOfficeTestPanel';

// Tests automatisés pour :
// - Initialisation du système
// - Modules Admin/Agent/Chauffeur
// - Permissions et accès
// - Intégration dashboard
// - EventBus et Logger
```

### Démonstration complète
```typescript
import { BackOfficeDemo } from './back-office/demo/BackOfficeDemo';

// Démonstration complète du système
await BackOfficeDemo.runFullDemo();

// Tests spécifiques
await BackOfficeDemo.demoAdmin();
await BackOfficeDemo.demoAgent('agent-001');
await BackOfficeDemo.demoDriver('driver-001');

// Vérifier que l'admin peut tout faire
const canDoEverything = await BackOfficeDemo.testAdminCanDoEverything();
```

## 📦 Préparation pour les APIs Backend

### Structure prête pour REST APIs
Chaque service correspond directement à des endpoints API :

```
POST   /api/admin/trips          ← AdminService.createTrip()
GET    /api/admin/users          ← AdminService.getUsers()
PUT    /api/admin/users/:id      ← AdminService.updateUser()
DELETE /api/admin/users/:id      ← AdminService.deleteUser()

POST   /api/agent/tickets        ← AgentService.issueTicket()
POST   /api/agent/validate       ← AgentService.validateTicket()

POST   /api/driver/start-trip    ← DriverService.startTrip()
POST   /api/driver/update-gps    ← DriverService.updateLocation()
```

### Types TypeScript exportables
```typescript
// Tous les types sont centralisés et exportables
export interface Trip {
  id: string;
  departure: string;
  arrival: string;
  departureTime: string;
  price: number;
  // ...
}

export interface CreateTripRequest {
  departure: string;
  arrival: string;
  departureTime: string;
  price: number;
  vehicleId: string;
  driverId: string;
}
```

## 🔐 Système de Permissions

### Hiérarchie des rôles
```
ADMIN
├── Toutes les permissions
├── Accès aux fonctions Agent
├── Accès aux fonctions Chauffeur
└── Supervision complète

AGENT
├── Gestion billets
├── Gestion passagers
├── Gestion équipe
└── Rapports terrain

CHAUFFEUR
├── Gestion trajets
├── Inspections véhicule
├── Signalements
└── Données GPS
```

### Validation des permissions
```typescript
// Le système vérifie automatiquement les permissions
if (userRole === 'admin') {
  // Accès complet
} else if (userRole === 'agent') {
  // Actions limitées aux opérations terrain
} else if (userRole === 'driver') {
  // Actions limitées à la conduite
}
```

## 📈 Monitoring et Statistiques

### Statistiques système
```typescript
const stats = BackOfficeFactory.getSystemStats();
console.log({
  activeModules: stats.activeModules,
  logEntries: stats.logEntries,
  eventBusStats: stats.eventBusStats,
  memoryUsage: stats.memoryUsage
});
```

### Rapport de santé
```typescript
const healthReport = await BackOfficeFactory.generateHealthReport();
console.log({
  systemStatus: healthReport.system.status,
  errorCount: healthReport.errors.length,
  moduleCount: healthReport.modules.total
});
```

## 🚀 Prochaines étapes

1. **Développement Backend** : Utiliser cette structure pour créer les APIs REST
2. **Base de données** : Mapper les types TypeScript vers les schémas DB
3. **Authentification** : Intégrer JWT et gestion des sessions
4. **Temps réel** : Ajouter WebSocket pour les mises à jour live
5. **Tests unitaires** : Créer une suite de tests complète
6. **Documentation API** : Générer la doc Swagger/OpenAPI

## 💡 Avantages

✅ **Architecture modulaire** : Chaque service est indépendant et testable
✅ **Types TypeScript** : Sécurité de type et autocomplete
✅ **Permissions robustes** : L'admin peut vraiment tout faire
✅ **Monitoring intégré** : Logs, événements, statistiques
✅ **Prêt pour production** : Structure d'entreprise
✅ **Facilement extensible** : Ajout simple de nouvelles fonctionnalités

Le système back-office Karis Continental est maintenant **pleinement opérationnel** et prêt pour le développement d'APIs backend robustes ! 🎉