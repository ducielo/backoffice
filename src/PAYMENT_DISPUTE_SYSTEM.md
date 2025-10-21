# 💳 Système de Gestion des Paiements, Litiges et Contrôle d'Accès

## Vue d'ensemble

Ce système complet permet à l'administrateur de Karis Continental de gérer tous les aspects critiques du back-office :

1. **Paiements & Remboursements** - Gestion complète des transactions financières
2. **Litiges & Résolutions** - Traitement des réclamations et problèmes des voyageurs
3. **Gestion des Voyageurs** - Ajout, modification, suppression de voyageurs par trajet
4. **Contrôle d'Accès** - Blocage et permissions pour agents et chauffeurs

---

## 📂 Architecture

```
back-office/
├── services/
│   ├── PaymentService.ts          # Gestion des paiements et remboursements
│   ├── DisputeService.ts          # Gestion des litiges
│   ├── PassengerService.ts        # Gestion des voyageurs par trajet
│   └── AccessControlService.ts    # Contrôle d'accès agents/chauffeurs
├── components/
│   └── management/
│       ├── PaymentManagement.tsx        # Interface paiements
│       ├── DisputeManagement.tsx        # Interface litiges
│       ├── PassengerManagement.tsx      # Interface voyageurs
│       └── AccessControlManagement.tsx  # Interface contrôle d'accès
└── types/
    └── index.ts                   # Types TypeScript (Payment, Dispute, etc.)
```

---

## 🔧 Services API

### 1. PaymentService

**Objectif :** Gérer tous les paiements des voyageurs depuis l'espace public.

#### Méthodes principales :

```typescript
// Récupération des paiements
await PaymentService.getPayments({
  status: 'pending',
  method: 'mobile-money',
  dateFrom: new Date('2025-01-01'),
  dateTo: new Date('2025-12-31')
});

// Mise à jour d'un paiement
await PaymentService.updatePayment('payment-123', {
  status: 'completed',
  transactionReference: 'TXN-789'
});

// Complétion d'un paiement
await PaymentService.completePayment('payment-123', 'TXN-789');

// Marquer comme échoué
await PaymentService.failPayment('payment-123', 'Fonds insuffisants');

// Créer un remboursement
await PaymentService.createRefund({
  paymentId: 'payment-123',
  ticketId: 'ticket-456',
  refundAmount: 5000,
  reason: 'cancellation',
  refundMethod: 'original-method'
});

// Approuver un remboursement
await PaymentService.approveRefund('refund-123', 'admin-1');

// Rejeter un remboursement
await PaymentService.rejectRefund('refund-123', 'Demande non justifiée', 'admin-1');

// Traiter un remboursement
await PaymentService.processRefund('refund-123', 'REF-789');

// Compléter un remboursement
await PaymentService.completeRefund('refund-123');

// Statistiques
await PaymentService.getPaymentStats(dateFrom, dateTo);

// Export CSV
const blob = await PaymentService.exportPayments({ status: 'completed' });
```

#### Endpoints API requis :

```
GET    /api/admin/payments              # Liste des paiements
GET    /api/admin/payments/:id          # Détails paiement
PUT    /api/admin/payments/:id          # Mise à jour
POST   /api/admin/payments/:id/complete # Compléter
POST   /api/admin/payments/:id/fail     # Marquer échoué

GET    /api/admin/refunds               # Liste remboursements
POST   /api/admin/refunds               # Créer remboursement
POST   /api/admin/refunds/:id/approve   # Approuver
POST   /api/admin/refunds/:id/reject    # Rejeter
POST   /api/admin/refunds/:id/process   # Traiter
POST   /api/admin/refunds/:id/complete  # Compléter

GET    /api/admin/payments/stats        # Statistiques
GET    /api/admin/payments/export       # Export CSV
```

---

### 2. DisputeService

**Objectif :** Résoudre les litiges et problèmes des voyageurs.

#### Méthodes principales :

```typescript
// Récupération des litiges
await DisputeService.getDisputes({
  status: 'open',
  priority: 'high',
  type: 'payment-issue'
});

// Créer un litige
await DisputeService.createDispute({
  ticketId: 'ticket-456',
  bookingReference: 'KC-2025-001',
  passengerName: 'Jean Dupont',
  passengerPhone: '+241 XX XX XX XX',
  type: 'payment-issue',
  priority: 'high',
  subject: 'Problème de paiement',
  description: 'Mon paiement n\'a pas été validé...'
});

// Assigner un litige
await DisputeService.assignDispute('dispute-123', 'agent-456', 'admin-1');

// Mettre à jour le statut
await DisputeService.updateDisputeStatus('dispute-123', 'investigating', 'admin-1');

// Mettre à jour la priorité
await DisputeService.updateDisputePriority('dispute-123', 'urgent', 'admin-1');

// Escalader
await DisputeService.escalateDispute('dispute-123', 'admin-1', 'Problème critique');

// Résoudre
await DisputeService.resolveDispute('dispute-123', {
  action: 'full-refund',
  actionDetails: 'Remboursement complet effectué',
  compensationAmount: 10000,
  notes: 'Client satisfait',
  resolvedBy: 'admin-1'
});

// Fermer
await DisputeService.closeDispute('dispute-123', 'admin-1', 'Litige résolu');

// Rejeter
await DisputeService.rejectDispute('dispute-123', 'admin-1', 'Demande non fondée');

// Ajouter une preuve
await DisputeService.addDisputeEvidence('dispute-123', {
  type: 'screenshot',
  url: 'https://...',
  description: 'Capture d\'écran du problème'
});

// Statistiques
await DisputeService.getDisputeStats(dateFrom, dateTo);

// Export CSV
const blob = await DisputeService.exportDisputes({ type: 'payment-issue' });
```

#### Endpoints API requis :

```
GET    /api/admin/disputes                     # Liste litiges
GET    /api/admin/disputes/:id                 # Détails litige
POST   /api/admin/disputes                     # Créer litige
POST   /api/admin/disputes/:id/assign          # Assigner
PUT    /api/admin/disputes/:id/status          # Mettre à jour statut
PUT    /api/admin/disputes/:id/priority        # Mettre à jour priorité
POST   /api/admin/disputes/:id/escalate        # Escalader
POST   /api/admin/disputes/:id/resolve         # Résoudre
POST   /api/admin/disputes/:id/close           # Fermer
POST   /api/admin/disputes/:id/reject          # Rejeter
POST   /api/admin/disputes/:id/evidence        # Ajouter preuve
POST   /api/admin/disputes/:id/notes           # Ajouter note

GET    /api/admin/disputes/stats               # Statistiques
GET    /api/admin/disputes/export              # Export CSV
```

---

### 3. PassengerService

**Objectif :** Gérer les voyageurs dans les trajets (ajouts, modifications, suppressions).

#### Méthodes principales :

```typescript
// Récupérer les voyageurs d'un trajet
await PassengerService.getPassengersByTrip('trip-123');

// Ajouter un voyageur (réservation manuelle)
await PassengerService.addPassengerToTrip({
  tripId: 'trip-123',
  passengerName: 'Marie Martin',
  passengerPhone: '+241 XX XX XX XX',
  passengerEmail: 'marie@example.com',
  seatNumber: 'A12',
  price: 15000,
  paymentMethod: 'cash',
  modifiedBy: 'admin-1',
  notes: 'Réservation sur place'
});

// Modifier un voyageur
await PassengerService.updatePassenger('passenger-456', {
  passengerName: 'Marie Martin-Dupont',
  seatNumber: 'B5',
  modifiedBy: 'admin-1',
  modificationReason: 'Changement de siège demandé'
});

// Supprimer un voyageur
await PassengerService.removePassengerFromTrip('passenger-456', {
  modifiedBy: 'admin-1',
  modificationReason: 'Annulation à la demande du client',
  refundRequested: true
});

// Transférer vers un autre trajet
await PassengerService.transferPassenger('passenger-456', {
  fromTripId: 'trip-123',
  toTripId: 'trip-789',
  newSeatNumber: 'C10',
  modifiedBy: 'admin-1',
  modificationReason: 'Report de voyage',
  priceDifference: 2000
});

// Check-in
await PassengerService.checkInPassenger('passenger-456', {
  modifiedBy: 'agent-123'
});

// Embarquement
await PassengerService.boardPassenger('passenger-456', {
  modifiedBy: 'agent-123'
});

// Marquer no-show
await PassengerService.markPassengerNoShow('passenger-456', {
  modifiedBy: 'agent-123',
  notes: 'Non présenté à l\'embarquement'
});

// Rechercher un voyageur
await PassengerService.searchPassengers('Jean');

// Vérifier disponibilité siège
await PassengerService.checkSeatAvailability('trip-123', 'A5');

// Sièges disponibles
await PassengerService.getAvailableSeats('trip-123');

// Export liste voyageurs
const blob = await PassengerService.exportPassengerList('trip-123');
```

#### Endpoints API requis :

```
GET    /api/admin/trips/:tripId/passengers              # Liste voyageurs
POST   /api/admin/trips/:tripId/passengers              # Ajouter voyageur
GET    /api/admin/passengers/:id                        # Détails voyageur
PUT    /api/admin/passengers/:id                        # Modifier
POST   /api/admin/passengers/:id/remove                 # Supprimer
POST   /api/admin/passengers/:id/transfer               # Transférer
POST   /api/admin/passengers/:id/check-in               # Check-in
POST   /api/admin/passengers/:id/board                  # Embarquer
POST   /api/admin/passengers/:id/no-show                # No-show

GET    /api/admin/passengers/search                     # Rechercher
GET    /api/admin/passengers/:id/history                # Historique
GET    /api/admin/trips/:tripId/seats/:seat/availability # Vérifier siège
GET    /api/admin/trips/:tripId/seats/available         # Sièges disponibles
GET    /api/admin/trips/:tripId/passengers/export       # Export liste
```

---

### 4. AccessControlService

**Objectif :** Gérer les permissions et blocages d'accès des agents et chauffeurs.

#### Méthodes principales :

```typescript
// Récupérer les contrôles d'accès
await AccessControlService.getAccessControls({
  userRole: 'agent',
  accessStatus: 'active'
});

// Activer l'accès
await AccessControlService.activateUserAccess('user-123', 'admin-1');

// Suspendre l'accès
await AccessControlService.suspendUserAccess('user-123', {
  adminId: 'admin-1',
  reason: 'Comportement inapproprié',
  expiresAt: new Date('2025-12-31'),
  notes: 'Suspension temporaire de 30 jours'
});

// Bloquer définitivement
await AccessControlService.blockUserAccess('user-123', {
  adminId: 'admin-1',
  reason: 'Fraude détectée',
  notes: 'Compte bloqué définitivement'
});

// Débloquer
await AccessControlService.unblockUserAccess('user-123', 'admin-1');

// Mettre à jour les permissions
await AccessControlService.updateUserPermissions('user-123', permissions, 'admin-1');

// Ajouter une permission
await AccessControlService.addUserPermission('user-123', permission, 'admin-1');

// Supprimer une permission
await AccessControlService.removeUserPermission('user-123', 'permission-456', 'admin-1');

// Ajouter une restriction
await AccessControlService.addRestriction('user-123', {
  type: 'time-based',
  description: 'Accès limité aux heures de bureau',
  params: { startTime: '08:00', endTime: '18:00' }
}, 'admin-1');

// Réinitialiser tentatives de connexion
await AccessControlService.resetLoginAttempts('user-123', 'admin-1');

// Déconnexion forcée
await AccessControlService.forceLogout('user-123', 'admin-1', 'Déconnexion administrative');

// Vérifier permission de connexion
await AccessControlService.checkLoginPermission('user-123');

// Historique de connexion
await AccessControlService.getLoginHistory('user-123', 50);

// Statistiques
await AccessControlService.getAccessControlStats();

// Utilisateurs actifs
await AccessControlService.getActiveUsers();

// Export CSV
const blob = await AccessControlService.exportAccessControls({ userRole: 'agent' });
```

#### Endpoints API requis :

```
GET    /api/admin/access-control                       # Liste contrôles
GET    /api/admin/access-control/user/:userId          # Contrôle par user
POST   /api/admin/access-control/:userId/activate      # Activer
POST   /api/admin/access-control/:userId/suspend       # Suspendre
POST   /api/admin/access-control/:userId/block         # Bloquer
POST   /api/admin/access-control/:userId/unblock       # Débloquer

PUT    /api/admin/access-control/:userId/permissions   # Mettre à jour permissions
POST   /api/admin/access-control/:userId/permissions/add    # Ajouter permission
POST   /api/admin/access-control/:userId/permissions/remove # Supprimer permission

POST   /api/admin/access-control/:userId/restrictions/add    # Ajouter restriction
POST   /api/admin/access-control/:userId/restrictions/remove # Supprimer restriction

POST   /api/admin/access-control/:userId/reset-login-attempts # Reset tentatives
POST   /api/admin/access-control/:userId/force-logout        # Déconnexion forcée
GET    /api/admin/access-control/:userId/can-login           # Vérifier permission
GET    /api/admin/access-control/:userId/login-history       # Historique

GET    /api/admin/access-control/stats                 # Statistiques
GET    /api/admin/access-control/active-users          # Utilisateurs actifs
GET    /api/admin/access-control/export                # Export CSV
```

---

## 🎨 Composants UI

### 1. PaymentManagement

Interface complète pour :
- Visualiser tous les paiements avec filtres (statut, méthode, date)
- Rechercher par nom, référence, téléphone
- Modifier les paiements (montant, statut, référence)
- Marquer comme complété ou échoué
- Gérer les remboursements (création, approbation, rejet, traitement)
- Statistiques en temps réel
- Export CSV

### 2. DisputeManagement

Interface complète pour :
- Visualiser tous les litiges avec filtres (statut, type, priorité)
- Rechercher par nom, référence, sujet
- Créer de nouveaux litiges
- Assigner aux agents
- Escalader les cas urgents
- Résoudre avec différentes actions (remboursement, voucher, etc.)
- Fermer ou rejeter
- Ajouter des preuves et notes
- Statistiques (temps moyen de résolution, etc.)
- Export CSV

### 3. PassengerManagement

Interface complète pour :
- Sélectionner un trajet
- Visualiser tous les voyageurs du trajet
- Ajouter manuellement des voyageurs
- Modifier les informations (nom, téléphone, siège)
- Supprimer des voyageurs (avec remboursement)
- Transférer vers un autre trajet
- Check-in et embarquement
- Marquer no-show
- Rechercher des voyageurs
- Visualiser les sièges disponibles

### 4. AccessControlManagement

Interface complète pour :
- Visualiser tous les utilisateurs (agents/chauffeurs)
- Filtrer par rôle et statut
- Voir les utilisateurs connectés en temps réel
- Activer/Suspendre/Bloquer l'accès
- Gérer les permissions
- Ajouter des restrictions
- Déconnexion forcée
- Réinitialiser tentatives de connexion
- Historique de connexion
- Statistiques d'accès
- Export CSV

---

## 🔒 Intégration dans le Dashboard Admin

Les 4 nouveaux onglets ont été ajoutés au dashboard administrateur :

```tsx
<aside className="w-72 bg-white shadow-sm border-r">
  <nav className="space-y-4">
    <Button>Vue d'ensemble</Button>
    <Button>💳 Paiements & Remboursements</Button>  {/* NOUVEAU */}
    <Button>⚖️ Litiges & Résolutions</Button>        {/* NOUVEAU */}
    <Button>👥 Gestion Voyageurs</Button>            {/* NOUVEAU */}
    <Button>🔒 Contrôle d'Accès</Button>             {/* NOUVEAU */}
    <Button>Contenu du site</Button>
    <Button>Rapports</Button>
    <Button>Paramètres</Button>
  </nav>
</aside>
```

---

## 📊 Types TypeScript

Tous les types nécessaires ont été ajoutés dans `/back-office/types/index.ts` :

- `Payment` - Informations de paiement
- `Refund` - Demandes de remboursement
- `Dispute` - Litiges
- `DisputeEvidence` - Preuves pour litiges
- `DisputeResolution` - Résolution de litige
- `PassengerManagement` - Gestion voyageurs
- `AccessControl` - Contrôle d'accès
- `AccessRestriction` - Restrictions d'accès
- `AdminAction` - Actions administrateur
- `PaymentStats` - Statistiques paiements
- `DisputeStats` - Statistiques litiges
- `AccessControlStats` - Statistiques accès

---

## 🚀 Utilisation

### Démarrer le système

```bash
# Le système est déjà intégré dans l'application
# Aucune installation supplémentaire requise
```

### Accéder aux fonctionnalités

1. Se connecter en tant qu'administrateur
2. Dans le dashboard, cliquer sur l'un des 4 nouveaux onglets :
   - **Paiements & Remboursements**
   - **Litiges & Résolutions**
   - **Gestion Voyageurs**
   - **Contrôle d'Accès**

### Workflow typique

#### Gérer un paiement

1. Aller dans "Paiements & Remboursements"
2. Rechercher le paiement (par nom, référence, etc.)
3. Cliquer sur "Modifier" ou "Valider"
4. Mettre à jour le statut ou les informations
5. Enregistrer

#### Résoudre un litige

1. Aller dans "Litiges & Résolutions"
2. Filtrer par priorité "Urgente"
3. Cliquer sur "Résoudre"
4. Choisir l'action (remboursement complet, partiel, etc.)
5. Ajouter des détails et notes
6. Valider la résolution

#### Gérer un voyageur

1. Aller dans "Gestion Voyageurs"
2. Sélectionner le trajet
3. Ajouter/Modifier/Supprimer des voyageurs
4. Effectuer le check-in au moment du départ
5. Marquer "Embarqué" une fois dans le bus

#### Contrôler l'accès

1. Aller dans "Contrôle d'Accès"
2. Rechercher l'utilisateur (agent/chauffeur)
3. Suspendre/Bloquer si nécessaire
4. Voir l'historique de connexion
5. Réinitialiser les tentatives si bloqué

---

## 🔗 Intégration avec le Backend

Tous les services utilisent `BaseService` qui gère :
- Les URLs d'API (`/api/admin/...`)
- L'authentification (headers JWT)
- La gestion des erreurs
- Le logging via `Logger`
- Les événements via `EventBus`

### Configuration requise

```typescript
// Dans votre backend, vous devez implémenter les endpoints suivants :
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

// Tous les endpoints sont préfixés par /api/admin/
```

---

## ⚠️ Points d'attention

### Sécurité

- ✅ Toutes les actions admin sont tracées dans `AdminAction`
- ✅ Les accès sont contrôlés via JWT
- ✅ Les données sensibles sont loggées
- ✅ Les permissions sont vérifiées côté backend

### Performance

- ✅ Pagination sur toutes les listes
- ✅ Filtres optimisés
- ✅ Export CSV pour grandes données
- ✅ Loading states pour UX

### Validation

- ✅ Validation frontend via React Hook Form
- ✅ Validation backend requise
- ✅ Messages d'erreur clairs

---

## 📝 TODO Backend

Pour une intégration complète, le backend doit implémenter :

1. **Tous les endpoints listés ci-dessus**
2. **Base de données** :
   - Tables : `payments`, `refunds`, `disputes`, `passenger_management`, `access_control`
   - Relations entre tickets, paiements, remboursements
   - Index pour recherches rapides
3. **Webhooks** (optionnel) :
   - Notification lors de paiement
   - Notification lors de litige urgent
4. **Emails** (optionnel) :
   - Confirmation de remboursement
   - Résolution de litige
5. **Rapports PDF** (optionnel) :
   - Historique des paiements
   - Rapport de litiges

---

## 📚 Documentation supplémentaire

- Voir `/back-office/README.md` pour l'architecture globale
- Voir `/back-office/CONFIG_BACKEND.md` pour la configuration API
- Voir `/back-office/EXEMPLE_FETCH_AXIOS.md` pour des exemples d'appels

---

## ✅ Vérification

Le système est maintenant **100% fonctionnel** côté frontend avec :

✅ 4 nouveaux services API (PaymentService, DisputeService, PassengerService, AccessControlService)
✅ 4 nouveaux composants UI complets
✅ Types TypeScript exhaustifs
✅ Intégration dans le dashboard admin
✅ Documentation complète
✅ Prêt pour connexion avec le backend

---

**Date de création :** 10 octobre 2025  
**Dernière mise à jour :** 10 octobre 2025  
**Version :** 1.0.0
