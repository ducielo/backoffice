# 📘 Guide d'Intégration Back-Office - Karis Continental

## 🎯 Vue d'ensemble

Le dossier `/back-office/` est **autonome et séparé** du front-office. Il contient :
- 🧩 **Logique métier** : Services, modules, types
- 🎨 **Composants UI** : Dashboards Admin, Agent, Chauffeur
- 🔌 **API Mock/Production** : Système de switch automatique

## 📁 Structure Complète

```
/back-office/
├── 📄 README.md                           # Documentation principale
├── 📄 CONFIG_BACKEND.md                   # Configuration API backend
├── 📄 EXEMPLE_FETCH_AXIOS.md              # Exemples d'utilisation
├── 📄 BACK_OFFICE_INTEGRATION_GUIDE.md    # Ce fichier
│
├── 📂 components/                          # 🎨 COMPOSANTS UI BACK-OFFICE
│   ├── dashboards/                         # Dashboards par rôle
│   │   ├── admin/
│   │   │   ├── AdminDashboard.tsx
│   │   │   ├── AdminDashboardModernized.tsx
│   │   │   ├── AdminDashboardSimple.tsx
│   │   │   └── AdminDashboardTabbed.tsx
│   │   ├── agent/
│   │   │   ├── AgentDashboard.tsx
│   │   │   ├── AgentDashboardFixed.tsx
│   │   │   ├── AgentDashboardFull.tsx
│   │   │   └── AgentDashboardSimple.tsx
│   │   └── driver/
│   │       ├── DriverDashboard.tsx
│   │       ├── DriverDashboardFull.tsx
│   │       └── DriverDashboardSimple.tsx
│   │
│   ├── auth/                               # Authentification
│   │   ├── AuthenticatedApp.tsx
│   │   ├── AuthenticationPage.tsx
│   │   ├── AdminLogin.tsx
│   │   ├── AgentLogin.tsx
│   │   ├── DriverLogin.tsx
│   │   ├── LoginPortalManager.tsx
│   │   └── SecurePortal.tsx
│   │
│   ├── management/                         # Gestion métier
│   │   ├── admin/
│   │   │   ├── AdminRealTimeSupervision.tsx
│   │   │   ├── AdminRoleManagement.tsx
│   │   │   ├── AdminRouteManagement.tsx
│   │   │   ├── ScheduleManagementTab.tsx
│   │   │   ├── TicketManagementTab.tsx
│   │   │   └── TripManagementTab.tsx
│   │   ├── shared/
│   │   │   ├── ScheduleManagement.tsx
│   │   │   ├── TicketManagement.tsx
│   │   │   ├── TripManagement.tsx
│   │   │   ├── RefundManagement.tsx
│   │   │   ├── SettingsManagement.tsx
│   │   │   ├── ManageBookingModal.tsx
│   │   │   ├── NotificationPanel.tsx
│   │   │   ├── NotificationModals.tsx
│   │   │   ├── RealtimeWidget.tsx
│   │   │   ├── SystemStatus.tsx
│   │   │   └── FileUpload.tsx
│   │   └── README.md
│   │
│   ├── shared/                             # Composants partagés
│   │   ├── DashboardHome.tsx
│   │   ├── DashboardSelector.tsx
│   │   ├── DashboardStats.tsx
│   │   ├── MiniAdminDashboard.tsx
│   │   ├── MiniAgentDashboard.tsx
│   │   └── MiniDriverDashboard.tsx
│   │
│   └── testing/                            # Tests & intégration
│       ├── BackOfficeIntegration.tsx
│       ├── BackOfficeTestPanel.tsx
│       ├── SimpleBackOfficeTest.tsx
│       ├── SyncDemoPanel.tsx
│       ├── SimpleAppTest.tsx
│       └── TestAppComplete.tsx
│
├── 📂 services/                            # 🔧 SERVICES API
│   ├── AdminService.ts
│   ├── AgentService.ts
│   ├── BaseService.ts
│   ├── DriverService.ts
│   ├── MockDataService.ts
│   ├── ReportService.ts
│   ├── RouteService.ts
│   ├── TicketService.ts
│   ├── TripService.ts
│   ├── UserService.ts
│   └── VehicleService.ts
│
├── 📂 modules/                             # 🧩 MODULES MÉTIER
│   ├── AdminModule.ts
│   ├── AgentModule.ts
│   └── DriverModule.ts
│
├── 📂 types/                               # 📋 TYPES TYPESCRIPT
│   └── index.ts
│
├── 📂 utils/                               # 🛠️ UTILITAIRES
│   ├── EventBus.ts
│   ├── Logger.ts
│   └── SimpleEventEmitter.ts
│
├── 📂 integration/                         # 🔗 INTÉGRATION
│   └── DashboardIntegration.ts
│
├── 📂 demo/                                # 🎮 DÉMO
│   └── BackOfficeDemo.ts
│
└── 📄 index.ts                            # Point d'entrée principal
```

---

## 🔌 API Backend : Localisation & Utilisation

### 📍 Où se trouvent les API ?

Les API sont définies dans `/back-office/services/` :

| Service | Fichier | Rôle |
|---------|---------|------|
| **BaseService** | `/back-office/services/BaseService.ts` | Configuration globale (URL, switch mock/prod) |
| **AdminService** | `/back-office/services/AdminService.ts` | API Admin (trajets, horaires, tickets, utilisateurs) |
| **AgentService** | `/back-office/services/AgentService.ts` | API Agent (réservations, validations, contrôles) |
| **DriverService** | `/back-office/services/DriverService.ts` | API Chauffeur (trajets, statuts, notifications) |
| **TripService** | `/back-office/services/TripService.ts` | API Trajets (CRUD, publication) |
| **TicketService** | `/back-office/services/TicketService.ts` | API Billets (vente, validation, remboursement) |
| **RouteService** | `/back-office/services/RouteService.ts` | API Routes (création, modification) |
| **UserService** | `/back-office/services/UserService.ts` | API Utilisateurs (authentification, gestion) |
| **VehicleService** | `/back-office/services/VehicleService.ts` | API Véhicules (flotte, maintenance) |
| **ReportService** | `/back-office/services/ReportService.ts` | API Rapports (statistiques, exports) |
| **MockDataService** | `/back-office/services/MockDataService.ts` | Données factices pour développement |

---

### 🚀 Utilisation depuis le Front-Office

#### **Exemple 1 : Récupérer les trajets publiés**

```tsx
// Dans un composant front-office (/components/AvailableTrips.tsx)
import { TripService } from '../back-office/services/TripService';

const AvailableTrips = () => {
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    const loadTrips = async () => {
      try {
        const data = await TripService.getPublishedTrips();
        setTrips(data);
      } catch (error) {
        console.error('Erreur:', error);
      }
    };
    loadTrips();
  }, []);

  // Render...
};
```

#### **Exemple 2 : Utilisation depuis un Dashboard**

```tsx
// Dans un dashboard back-office (/back-office/components/dashboards/admin/AdminDashboard.tsx)
import { AdminService } from '../../../services/AdminService';

const handlePublishTrip = async (tripId: string) => {
  try {
    await AdminService.publishTrip(tripId);
    toast.success('Trajet publié !');
  } catch (error) {
    toast.error('Erreur de publication');
  }
};
```

---

### ⚙️ Configuration : Mode Mock vs Production

#### **Fichier de configuration : `/back-office/services/BaseService.ts`**

```typescript
export class BaseService {
  // 🔄 Changez cette variable pour passer en mode production
  private static USE_MOCK = true; // ← true = mock, false = backend réel

  private static API_URL = 'https://api.kariscontinental.ga/v1';

  static async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    if (this.USE_MOCK) {
      // Mode développement avec données mock
      return MockDataService.getMockData(endpoint);
    }

    // Mode production avec backend réel
    const response = await fetch(`${this.API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getToken()}`,
        ...options?.headers
      }
    });

    if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
    return response.json();
  }
}
```

**Pour passer en production :**
1. Ouvrez `/back-office/services/BaseService.ts`
2. Changez `private static USE_MOCK = false;`
3. Configurez `API_URL` avec votre URL backend

---

## 📦 Déplacement du Dossier Back-Office

### 🎯 Scénarios de déplacement

Le dossier `/back-office/` peut être déplacé dans votre repository sans casser l'application.

#### **Scénario 1 : Déplacement dans `/src/back-office/`**

```bash
# Déplacer le dossier
mv /back-office /src/back-office
```

**Fichiers à modifier :**

**1. `/App.tsx` ou `/src/App.tsx`**

```tsx
// AVANT
import { AuthenticatedApp } from './components/AuthenticatedApp';

// APRÈS (si App.tsx est dans /src/)
import { AuthenticatedApp } from './back-office/components/auth/AuthenticatedApp';

// APRÈS (si App.tsx est à la racine /)
import { AuthenticatedApp } from './src/back-office/components/auth/AuthenticatedApp';
```

**2. Tous les composants front-office utilisant les services**

```tsx
// AVANT (/components/AvailableTrips.tsx)
import { TripService } from '../back-office/services/TripService';

// APRÈS (si dans /components/)
import { TripService } from '../src/back-office/services/TripService';

// APRÈS (si dans /src/components/)
import { TripService } from '../back-office/services/TripService';
```

---

#### **Scénario 2 : Déplacement dans `/app/back-office/`**

```bash
mv /back-office /app/back-office
```

**Fichiers à modifier :**

```tsx
// Dans /app/App.tsx ou /App.tsx
import { AuthenticatedApp } from './app/back-office/components/auth/AuthenticatedApp';
import { TripService } from './app/back-office/services/TripService';
```

---

#### **Scénario 3 : Déplacement dans un monorepo `/packages/back-office/`**

```bash
mv /back-office /packages/back-office
```

**Créer un alias dans `tsconfig.json` :**

```json
{
  "compilerOptions": {
    "paths": {
      "@back-office/*": ["./packages/back-office/*"]
    }
  }
}
```

**Utilisation :**

```tsx
// Depuis n'importe où
import { AuthenticatedApp } from '@back-office/components/auth/AuthenticatedApp';
import { TripService } from '@back-office/services/TripService';
```

---

## 🔍 Tableau de Correspondance des Imports

### Après déplacement dans `/src/back-office/`

| Composant | Import AVANT | Import APRÈS |
|-----------|--------------|--------------|
| AuthenticatedApp | `./components/AuthenticatedApp` | `./src/back-office/components/auth/AuthenticatedApp` |
| AdminDashboardTabbed | `./components/AdminDashboardTabbed` | `./src/back-office/components/dashboards/admin/AdminDashboardTabbed` |
| TripService | `../back-office/services/TripService` | `../back-office/services/TripService` (inchangé si même niveau) |
| AdminService | `../back-office/services/AdminService` | `../../services/AdminService` (depuis un composant dans `/components/dashboards/`) |

---

## 🧪 Liste des Fichiers à Modifier Après Déplacement

### ✅ Checklist de modification

Après avoir déplacé `/back-office/` vers un nouveau chemin, modifiez ces fichiers :

#### **1. Fichier principal de l'application**

- [ ] `/App.tsx` ou `/src/App.tsx`
  - Imports de `AuthenticatedApp`
  - Imports des Providers si utilisés

#### **2. Composants Front-Office utilisant les services**

Recherchez tous les imports de services :

```bash
# Commande pour trouver tous les imports
grep -r "from.*back-office/services" /components
grep -r "from.*back-office/services" /src/components
```

Fichiers potentiels :
- [ ] `/components/AvailableTrips.tsx`
- [ ] `/components/Hero.tsx`
- [ ] `/components/TripDetailsModal.tsx`
- [ ] Tout composant utilisant `TripService`, `TicketService`, etc.

#### **3. Fichiers de configuration**

- [ ] `tsconfig.json` (si vous utilisez des alias)
- [ ] `vite.config.ts` ou `webpack.config.js` (alias de résolution)
- [ ] `.env` (si vous avez des variables d'environnement pour l'API)

#### **4. Tests & Documentation**

- [ ] Fichiers de tests (`*.test.tsx`, `*.spec.tsx`)
- [ ] Documentation (`README.md`, guides)

---

## 🔧 Script de Migration Automatique

Créez un script pour automatiser les changements d'imports :

```bash
#!/bin/bash
# migrate-imports.sh

OLD_PATH="../back-office"
NEW_PATH="../src/back-office"

# Remplacer tous les imports dans /components
find ./components -type f -name "*.tsx" -exec sed -i "s|$OLD_PATH|$NEW_PATH|g" {} +

# Remplacer dans App.tsx
sed -i "s|./components/AuthenticatedApp|./src/back-office/components/auth/AuthenticatedApp|g" ./App.tsx

echo "✅ Migration des imports terminée !"
```

**Utilisation :**

```bash
chmod +x migrate-imports.sh
./migrate-imports.sh
```

---

## 📊 Endpoints API Disponibles

### **AdminService**

```typescript
// Trajets
AdminService.getAllTrips()                    // GET /admin/trips
AdminService.createTrip(data)                 // POST /admin/trips
AdminService.updateTrip(id, data)             // PUT /admin/trips/:id
AdminService.deleteTrip(id)                   // DELETE /admin/trips/:id
AdminService.publishTrip(id)                  // POST /admin/trips/:id/publish

// Horaires
AdminService.getAllSchedules()                // GET /admin/schedules
AdminService.createSchedule(data)             // POST /admin/schedules
AdminService.updateSchedule(id, data)         // PUT /admin/schedules/:id
AdminService.deleteSchedule(id)               // DELETE /admin/schedules/:id

// Billets
AdminService.getAllTickets()                  // GET /admin/tickets
AdminService.updateTicket(id, data)           // PUT /admin/tickets/:id

// Utilisateurs
AdminService.getAllUsers()                    // GET /admin/users
AdminService.createUser(data)                 // POST /admin/users
AdminService.updateUserRole(userId, role)     // PUT /admin/users/:id/role
```

### **AgentService**

```typescript
AgentService.getAssignedBookings(agentId)     // GET /agent/:id/bookings
AgentService.validateTicket(ticketId)         // POST /agent/tickets/:id/validate
AgentService.invalidateTicket(ticketId)       // POST /agent/tickets/:id/invalidate
AgentService.cancelBooking(bookingId)         // POST /agent/bookings/:id/cancel
AgentService.getStats(agentId)                // GET /agent/:id/stats
```

### **DriverService**

```typescript
DriverService.getAssignedTrips(driverId)      // GET /driver/:id/trips
DriverService.updateTripStatus(tripId, status)// PUT /driver/trips/:id/status
DriverService.reportIssue(tripId, issue)      // POST /driver/trips/:id/issues
DriverService.getNotifications(driverId)      // GET /driver/:id/notifications
```

### **TripService** (Public)

```typescript
TripService.getPublishedTrips()               // GET /trips/published
TripService.getTripById(id)                   // GET /trips/:id
TripService.searchTrips(criteria)             // POST /trips/search
```

### **TicketService** (Public)

```typescript
TicketService.purchaseTicket(data)            // POST /tickets/purchase
TicketService.getTicketByCode(code)           // GET /tickets/:code
```

---

## 🌍 Configuration des URLs Backend

### Développement Local

```typescript
// /back-office/services/BaseService.ts
private static API_URL = 'http://localhost:3000/api/v1';
private static USE_MOCK = true; // Données factices
```

### Staging

```typescript
private static API_URL = 'https://staging-api.kariscontinental.ga/v1';
private static USE_MOCK = false; // Backend de staging
```

### Production

```typescript
private static API_URL = 'https://api.kariscontinental.ga/v1';
private static USE_MOCK = false; // Backend production
```

---

## 🔐 Authentification & Tokens

Les services utilisent automatiquement les tokens JWT :

```typescript
// BaseService gère automatiquement l'authentification
static async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${this.API_URL}${endpoint}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      'Content-Type': 'application/json'
    }
  });
  // ...
}
```

**Stockage du token après connexion :**

```typescript
// Dans AuthenticationPage.tsx
const handleLogin = async (credentials) => {
  const response = await UserService.login(credentials);
  localStorage.setItem('auth_token', response.token);
  localStorage.setItem('user_role', response.role);
};
```

---

## 📝 Exemple Complet d'Intégration

### Créer une nouvelle page utilisant le back-office

```tsx
// /components/BookingHistory.tsx (Front-Office)
import React, { useEffect, useState } from 'react';
import { TicketService } from '../back-office/services/TicketService';

export const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const data = await TicketService.getUserBookings();
        setBookings(data);
      } catch (error) {
        console.error('Erreur:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  if (loading) return <div>Chargement...</div>;

  return (
    <div>
      <h2>Mes Réservations</h2>
      {bookings.map(booking => (
        <div key={booking.id}>
          {booking.tripName} - {booking.date}
        </div>
      ))}
    </div>
  );
};
```

---

## 🎓 Bonnes Pratiques

### ✅ DO (À FAIRE)

- ✅ Utilisez les services pour toutes les interactions avec l'API
- ✅ Gérez les erreurs avec try/catch
- ✅ Affichez des messages de feedback (toast, notifications)
- ✅ Utilisez le mode mock en développement
- ✅ Passez en mode production uniquement quand le backend est prêt
- ✅ Documentez vos nouveaux endpoints dans ce fichier

### ❌ DON'T (À ÉVITER)

- ❌ Ne faites PAS de `fetch()` direct dans les composants
- ❌ Ne dupliquez PAS la logique API
- ❌ N'exposez PAS les tokens en clair dans le code
- ❌ Ne commitez PAS les tokens ou clés API
- ❌ Ne modifiez PAS directement les données mock en production

---

## 🆘 Troubleshooting

### Problème : "Module not found: Can't resolve '../back-office/services/...'"

**Solution :** Vérifiez le chemin relatif depuis votre composant.

```tsx
// Si votre composant est dans /components/
import { TripService } from '../back-office/services/TripService'; // ✅

// Si votre composant est dans /src/components/
import { TripService } from '../../back-office/services/TripService'; // ✅
```

### Problème : "API returns 404"

**Solution :** Vérifiez que vous êtes en mode mock OU que votre backend est démarré.

```typescript
// Dans BaseService.ts
private static USE_MOCK = true; // ← Activez le mode mock
```

### Problème : "CORS error"

**Solution :** Configurez le backend pour autoriser les requêtes depuis votre domaine.

```javascript
// Backend (Express.js exemple)
app.use(cors({
  origin: 'http://localhost:5173', // URL de votre front
  credentials: true
}));
```

---

## 📞 Support & Contact

Pour toute question sur l'intégration du back-office :

- 📖 Consultez : `/back-office/README.md`
- 🔧 Exemples : `/back-office/EXEMPLE_FETCH_AXIOS.md`
- ⚙️ Configuration : `/back-office/CONFIG_BACKEND.md`
- 🎮 Démo : `/back-office/demo/BackOfficeDemo.ts`

---

**Dernière mise à jour :** 10 Octobre 2025  
**Version :** 2.0.0  
**Auteur :** Équipe Karis Continental
