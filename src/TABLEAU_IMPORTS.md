# 📋 Tableau des Chemins d'Imports - Back-Office

## 🎯 Guide de référence rapide

Ce fichier contient tous les chemins d'imports à utiliser selon l'emplacement de votre composant dans `/back-office/components/`.

---

## 📊 Tableau Général

### Depuis n'importe quel composant back-office

| Vers | Depuis dashboards/admin/ | Depuis dashboards/agent/ | Depuis dashboards/driver/ | Depuis auth/ | Depuis management/admin/ | Depuis management/shared/ | Depuis shared/ | Depuis testing/ |
|------|--------------------------|--------------------------|---------------------------|--------------|--------------------------|---------------------------|----------------|-----------------|
| **Components UI (shadcn)** |
| `/components/ui/button` | `../../../../components/ui/button` | `../../../../components/ui/button` | `../../../../components/ui/button` | `../../../components/ui/button` | `../../../../components/ui/button` | `../../../../components/ui/button` | `../../../components/ui/button` | `../../../components/ui/button` |
| `/components/ui/card` | `../../../../components/ui/card` | `../../../../components/ui/card` | `../../../../components/ui/card` | `../../../components/ui/card` | `../../../../components/ui/card` | `../../../../components/ui/card` | `../../../components/ui/card` | `../../../components/ui/card` |
| `/components/ui/*` | `../../../../components/ui/*` | `../../../../components/ui/*` | `../../../../components/ui/*` | `../../../components/ui/*` | `../../../../components/ui/*` | `../../../../components/ui/*` | `../../../components/ui/*` | `../../../components/ui/*` |
| **Contextes** |
| `/components/contexts/AdminContentProvider` | `../../../../components/contexts/AdminContentProvider` | `../../../../components/contexts/AdminContentProvider` | `../../../../components/contexts/AdminContentProvider` | `../../../components/contexts/AdminContentProvider` | `../../../../components/contexts/AdminContentProvider` | `../../../../components/contexts/AdminContentProvider` | `../../../components/contexts/AdminContentProvider` | `../../../components/contexts/AdminContentProvider` |
| `/components/contexts/PublicDataContext` | `../../../../components/contexts/PublicDataContext` | `../../../../components/contexts/PublicDataContext` | `../../../../components/contexts/PublicDataContext` | `../../../components/contexts/PublicDataContext` | `../../../../components/contexts/PublicDataContext` | `../../../../components/contexts/PublicDataContext` | `../../../components/contexts/PublicDataContext` | `../../../components/contexts/PublicDataContext` |
| `/components/AuthContext` | `../../../../components/AuthContext` | `../../../../components/AuthContext` | `../../../../components/AuthContext` | `../../../components/AuthContext` | `../../../../components/AuthContext` | `../../../../components/AuthContext` | `../../../components/AuthContext` | `../../../components/AuthContext` |
| **Services** |
| `/back-office/services/AdminService` | `../../../services/AdminService` | `../../../services/AdminService` | `../../../services/AdminService` | `../../services/AdminService` | `../../../services/AdminService` | `../../../services/AdminService` | `../../services/AdminService` | `../../services/AdminService` |
| `/back-office/services/AgentService` | `../../../services/AgentService` | `../../../services/AgentService` | `../../../services/AgentService` | `../../services/AgentService` | `../../../services/AgentService` | `../../../services/AgentService` | `../../services/AgentService` | `../../services/AgentService` |
| `/back-office/services/TripService` | `../../../services/TripService` | `../../../services/TripService` | `../../../services/TripService` | `../../services/TripService` | `../../../services/TripService` | `../../../services/TripService` | `../../services/TripService` | `../../services/TripService` |
| **Hooks** |
| `/components/hooks/useBackOffice` | `../../../../components/hooks/useBackOffice` | `../../../../components/hooks/useBackOffice` | `../../../../components/hooks/useBackOffice` | `../../../components/hooks/useBackOffice` | `../../../../components/hooks/useBackOffice` | `../../../../components/hooks/useBackOffice` | `../../../components/hooks/useBackOffice` | `../../../components/hooks/useBackOffice` |
| `/components/hooks/useNotifications` | `../../../../components/hooks/useNotifications` | `../../../../components/hooks/useNotifications` | `../../../../components/hooks/useNotifications` | `../../../components/hooks/useNotifications` | `../../../../components/hooks/useNotifications` | `../../../../components/hooks/useNotifications` | `../../../components/hooks/useNotifications` | `../../../components/hooks/useNotifications` |
| **Composants Management** |
| `/back-office/components/management/shared/TripManagement` | `../../management/shared/TripManagement` | `../../management/shared/TripManagement` | `../../management/shared/TripManagement` | `../management/shared/TripManagement` | `../shared/TripManagement` | `../shared/TripManagement` (même niveau) | `../management/shared/TripManagement` | `../management/shared/TripManagement` |
| `/back-office/components/management/admin/AdminRoleManagement` | `../../management/admin/AdminRoleManagement` | `../../management/admin/AdminRoleManagement` | `../../management/admin/AdminRoleManagement` | `../management/admin/AdminRoleManagement` | `./AdminRoleManagement` (même dossier) | `../admin/AdminRoleManagement` | `../management/admin/AdminRoleManagement` | `../management/admin/AdminRoleManagement` |
| **Composants Shared** |
| `/back-office/components/shared/DashboardStats` | `../../shared/DashboardStats` | `../../shared/DashboardStats` | `../../shared/DashboardStats` | `../shared/DashboardStats` | `../../shared/DashboardStats` | `./DashboardStats` (même dossier) | `../shared/DashboardStats` | `../shared/DashboardStats` |

---

## 🔍 Exemples Concrets par Dossier

### 1️⃣ Depuis `/back-office/components/dashboards/admin/AdminDashboardTabbed.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';
import { Tabs } from '../../../../components/ui/tabs';
import { Dialog } from '../../../../components/ui/dialog';

// ✅ Contextes
import { useAdminContent } from '../../../../components/contexts/AdminContentProvider';
import { usePublicData } from '../../../../components/contexts/PublicDataContext';
import { useAuth } from '../../../../components/AuthContext';

// ✅ Services
import { AdminService } from '../../../services/AdminService';
import { TripService } from '../../../services/TripService';
import { TicketService } from '../../../services/TicketService';

// ✅ Hooks
import { useBackOffice } from '../../../../components/hooks/useBackOffice';
import { useNotifications } from '../../../../components/hooks/useNotifications';

// ✅ Composants de gestion
import { TripManagement } from '../../management/shared/TripManagement';
import { ScheduleManagement } from '../../management/shared/ScheduleManagement';
import { AdminRoleManagement } from '../../management/admin/AdminRoleManagement';

// ✅ Composants partagés
import { DashboardStats } from '../../shared/DashboardStats';
import { DashboardHome } from '../../shared/DashboardHome';

// ✅ Icônes
import { Home, Bus, Users } from 'lucide-react';

// ✅ Autres
import { toast } from 'sonner';
import { motion } from 'motion/react';
```

---

### 2️⃣ Depuis `/back-office/components/dashboards/agent/AgentDashboardFixed.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';

// ✅ Contextes
import { useOperationalData } from '../../../../components/contexts/OperationalDataContext';
import { useAuth } from '../../../../components/AuthContext';

// ✅ Services
import { AgentService } from '../../../services/AgentService';
import { TicketService } from '../../../services/TicketService';

// ✅ Composants de gestion
import { ManageBookingModal } from '../../management/shared/ManageBookingModal';
import { TicketManagement } from '../../management/shared/TicketManagement';

// ✅ Composants partagés
import { DashboardStats } from '../../shared/DashboardStats';
```

---

### 3️⃣ Depuis `/back-office/components/dashboards/driver/DriverDashboardSimple.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';

// ✅ Contextes
import { useOperationalData } from '../../../../components/contexts/OperationalDataContext';

// ✅ Services
import { DriverService } from '../../../services/DriverService';
import { TripService } from '../../../services/TripService';

// ✅ Composants de gestion
import { RealtimeWidget } from '../../management/shared/RealtimeWidget';
import { SystemStatus } from '../../management/shared/SystemStatus';

// ✅ Composants partagés
import { DashboardStats } from '../../shared/DashboardStats';
```

---

### 4️⃣ Depuis `/back-office/components/auth/AuthenticatedApp.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Button } from '../../../components/ui/button';

// ✅ Dashboards
import { AdminDashboardTabbed } from '../dashboards/admin/AdminDashboardTabbed';
import { AgentDashboardFixed } from '../dashboards/agent/AgentDashboardFixed';
import { DriverDashboardSimple } from '../dashboards/driver/DriverDashboardSimple';

// ✅ Icônes
import { LogOut, Shield, Users, Truck } from 'lucide-react';

// ✅ Autres
import { motion } from 'motion/react';
```

---

### 5️⃣ Depuis `/back-office/components/management/admin/AdminRoleManagement.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';
import { Select } from '../../../../components/ui/select';

// ✅ Contextes
import { useRolePermission } from '../../../../components/contexts/RolePermissionContext';

// ✅ Services
import { AdminService } from '../../../services/AdminService';
import { UserService } from '../../../services/UserService';

// ✅ Composants partagés
import { DashboardStats } from '../../shared/DashboardStats';
```

---

### 6️⃣ Depuis `/back-office/components/management/shared/TripManagement.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';
import { Dialog } from '../../../../components/ui/dialog';

// ✅ Contextes
import { useAdminContent } from '../../../../components/contexts/AdminContentProvider';
import { usePublicData } from '../../../../components/contexts/PublicDataContext';

// ✅ Services
import { TripService } from '../../../services/TripService';
import { RouteService } from '../../../services/RouteService';

// ✅ Autres composants de gestion (même niveau)
import { ScheduleManagement } from './ScheduleManagement';
import { TicketManagement } from './TicketManagement';

// ✅ Composants partagés
import { DashboardStats } from '../../shared/DashboardStats';
```

---

### 7️⃣ Depuis `/back-office/components/shared/DashboardStats.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Card } from '../../../components/ui/card';

// ✅ Contextes
import { useOperationalData } from '../../../components/contexts/OperationalDataContext';

// ✅ Services
import { ReportService } from '../../services/ReportService';

// ✅ Icônes
import { TrendingUp, Users, DollarSign } from 'lucide-react';

// ✅ Autres composants partagés (même dossier)
import { DashboardHome } from './DashboardHome';
```

---

### 8️⃣ Depuis `/back-office/components/testing/BackOfficeTestPanel.tsx`

```tsx
// ✅ Components UI (shadcn)
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { Tabs } from '../../../components/ui/tabs';

// ✅ Services
import { AdminService } from '../../services/AdminService';
import { AgentService } from '../../services/AgentService';
import { DriverService } from '../../services/DriverService';

// ✅ Modules
import { AdminModule } from '../../modules/AdminModule';
import { AgentModule } from '../../modules/AgentModule';

// ✅ Utils
import { Logger } from '../../utils/Logger';
import { EventBus } from '../../utils/EventBus';
```

---

## 🧮 Formule de calcul

### Règle générale

Pour calculer le chemin depuis un composant back-office :

**Vers `/components/` :**
```
Nombre de '../' = Profondeur dans /back-office/components/
```

**Exemples :**
- Depuis `/back-office/components/auth/` → 3 niveaux → `../../../components/`
- Depuis `/back-office/components/dashboards/admin/` → 4 niveaux → `../../../../components/`
- Depuis `/back-office/components/management/shared/` → 4 niveaux → `../../../../components/`

**Vers `/back-office/services/` :**
```
Remonter jusqu'à /back-office/, puis descendre dans services/
```

**Exemples :**
- Depuis `/back-office/components/auth/` → `../../services/`
- Depuis `/back-office/components/dashboards/admin/` → `../../../services/`
- Depuis `/back-office/components/management/shared/` → `../../../services/`

---

## 📝 Template de Migration

### Template pour un composant Dashboard Admin

```tsx
// /back-office/components/dashboards/admin/MonComposant.tsx

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';

// Components UI (shadcn) - 4 niveaux
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';
import { Tabs } from '../../../../components/ui/tabs';
import { Dialog } from '../../../../components/ui/dialog';

// Contextes - 4 niveaux
import { useAdminContent } from '../../../../components/contexts/AdminContentProvider';
import { useAuth } from '../../../../components/AuthContext';

// Services - 3 niveaux
import { AdminService } from '../../../services/AdminService';
import { TripService } from '../../../services/TripService';

// Composants de gestion - 2 niveaux
import { TripManagement } from '../../management/shared/TripManagement';

// Composants partagés - 2 niveaux
import { DashboardStats } from '../../shared/DashboardStats';

// Icônes
import { Home, Bus, Settings } from 'lucide-react';

// Autres
import { toast } from 'sonner';

interface MonComposantProps {
  // Props...
}

export const MonComposant: React.FC<MonComposantProps> = (props) => {
  // Code du composant...
  return <div>Mon Composant</div>;
};
```

---

### Template pour un composant Management Shared

```tsx
// /back-office/components/management/shared/MonComposant.tsx

import React, { useState, useEffect } from 'react';

// Components UI (shadcn) - 4 niveaux
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';

// Contextes - 4 niveaux
import { useAdminContent } from '../../../../components/contexts/AdminContentProvider';

// Services - 3 niveaux
import { TripService } from '../../../services/TripService';

// Autres composants de gestion (même dossier) - 0 niveau
import { ScheduleManagement } from './ScheduleManagement';

// Composants partagés - 2 niveaux
import { DashboardStats } from '../../shared/DashboardStats';

// Icônes
import { Plus, Edit, Trash } from 'lucide-react';

interface MonComposantProps {
  // Props...
}

export const MonComposant: React.FC<MonComposantProps> = (props) => {
  // Code du composant...
  return <div>Mon Composant</div>;
};
```

---

### Template pour un composant Auth

```tsx
// /back-office/components/auth/MonComposant.tsx

import React, { useState } from 'react';

// Components UI (shadcn) - 3 niveaux
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';

// Contextes - 3 niveaux
import { useAuth } from '../../../components/AuthContext';

// Services - 2 niveaux
import { UserService } from '../../services/UserService';

// Icônes
import { Lock, User } from 'lucide-react';

interface MonComposantProps {
  // Props...
}

export const MonComposant: React.FC<MonComposantProps> = (props) => {
  // Code du composant...
  return <div>Mon Composant</div>;
};
```

---

## 🔄 Checklist de vérification des imports

Avant de sauvegarder un composant migré, vérifiez :

- [ ] Tous les imports `./ui/` sont remplacés par `../../../../components/ui/` (ou le bon nombre de niveaux)
- [ ] Tous les imports `./contexts/` sont remplacés par `../../../../components/contexts/`
- [ ] Tous les imports `../back-office/services/` sont remplacés par `../../../services/` (ou le bon nombre)
- [ ] Les imports entre composants back-office utilisent des chemins relatifs corrects
- [ ] Les imports d'icônes (`lucide-react`) sont inchangés
- [ ] Les imports de bibliothèques (`motion/react`, `sonner`) sont inchangés
- [ ] Aucun import absolu n'est utilisé (sauf pour les packages npm)

---

## 💡 Astuces

### Astuce 1 : Compter les niveaux

```bash
# Votre fichier actuel
/back-office/components/dashboards/admin/MonComposant.tsx

# Compter combien de dossiers jusqu'à la racine
back-office/ → components/ → dashboards/ → admin/ = 4 niveaux

# Donc pour aller vers /components/ :
../../../../components/

# Et pour aller vers /back-office/services/ :
../../../services/
```

### Astuce 2 : Utiliser un éditeur avec autocomplete

VSCode et autres éditeurs modernes suggèrent automatiquement les chemins relatifs. Commencez à taper `../` et laissez l'autocomplete vous aider.

### Astuce 3 : Tester après chaque import

Ajoutez les imports un par un et testez l'application après chaque ajout pour repérer rapidement les erreurs.

---

**Date de création :** 10 Octobre 2025  
**Version :** 1.0.0  
**Utilisation :** Référence lors de la migration des composants
