# 🎨 Composants UI Back-Office

Ce dossier contient tous les composants d'interface utilisateur pour les dashboards back-office.

## Structure

- **dashboards/** : Dashboards par rôle (Admin, Agent, Chauffeur)
- **auth/** : Composants d'authentification
- **management/** : Composants de gestion métier
- **shared/** : Composants partagés entre dashboards
- **testing/** : Composants de test et intégration

## Utilisation

```tsx
// Depuis App.tsx
import { AuthenticatedApp } from './back-office/components/auth/AuthenticatedApp';

// Depuis un composant front-office
import { TripManagement } from '../back-office/components/management/shared/TripManagement';
```
