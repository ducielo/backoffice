# 🔧 Configuration Backend - Karis Continental

## 📍 Situation Actuelle

Actuellement, **`fetch` est déjà implémenté** dans `/back-office/services/BaseService.ts` (lignes 29-56), mais le système fonctionne en **mode MOCK** par défaut pour permettre le développement sans backend.

---

## 🔄 Passer du Mode Mock au Mode Production

### Option 1 : Via le navigateur (Test rapide)

Ouvrez la console du navigateur et tapez :

```javascript
// Activer le vrai backend
localStorage.setItem('karis_use_real_api', 'true');
window.location.reload();

// Revenir au mode mock
localStorage.removeItem('karis_use_real_api');
window.location.reload();
```

---

### Option 2 : Modifier BaseService.ts (Permanent)

**Fichier** : `/back-office/services/BaseService.ts`

**Lignes 7-15** :

```typescript
// AVANT (Mode Mock actuel)
export abstract class BaseService<T> {
  protected baseUrl: string = '/api';
  protected endpoint: string;
  protected isDevelopmentMode: boolean = true; // ⬅️ Mode mock activé

  constructor(endpoint: string) {
    this.endpoint = endpoint;
    this.isDevelopmentMode = !window.location.hostname.includes('api') && 
                             !localStorage.getItem('karis_use_real_api');
  }
```

```typescript
// APRÈS (Mode Production)
export abstract class BaseService<T> {
  protected baseUrl: string = 'https://api.kariscontinental.ga'; // ⬅️ URL de votre API
  protected endpoint: string;
  protected isDevelopmentMode: boolean = false; // ⬅️ Mode production activé

  constructor(endpoint: string) {
    this.endpoint = endpoint;
    // Le mode dev est désactivé en production
    this.isDevelopmentMode = false;
  }
```

---

### Option 3 : Variables d'environnement (Recommandé)

**1. Créer un fichier `.env` à la racine du projet** :

```bash
# Backend API URL
REACT_APP_API_URL=https://api.kariscontinental.ga

# Mode Mock (true = données test, false = vrai backend)
REACT_APP_USE_MOCK=false

# Token d'authentification (optionnel)
REACT_APP_DEFAULT_AUTH_TOKEN=
```

**2. Modifier `/back-office/services/BaseService.ts`** :

```typescript
export abstract class BaseService<T> {
  protected baseUrl: string = process.env.REACT_APP_API_URL || 'http://localhost:8000';
  protected endpoint: string;
  protected isDevelopmentMode: boolean;

  constructor(endpoint: string) {
    this.endpoint = endpoint;
    
    // Utiliser la variable d'environnement
    this.isDevelopmentMode = process.env.REACT_APP_USE_MOCK === 'true' || 
                             !localStorage.getItem('karis_use_real_api');
  }
```

**3. Pour le développement local** (`.env.development`) :

```bash
REACT_APP_API_URL=http://localhost:8000
REACT_APP_USE_MOCK=true
```

**4. Pour la production** (`.env.production`) :

```bash
REACT_APP_API_URL=https://api.kariscontinental.ga
REACT_APP_USE_MOCK=false
```

---

## 🌐 Utiliser Axios au lieu de Fetch

Si vous préférez **axios** (meilleure gestion des erreurs, intercepteurs, etc.) :

### 1. Importer axios dans BaseService.ts

```typescript
import axios, { AxiosRequestConfig, AxiosError } from 'axios';
```

### 2. Remplacer la méthode `request()`

**Dans `/back-office/services/BaseService.ts`**, remplacer les lignes 18-57 par :

```typescript
protected async request<R>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  data?: any
): Promise<ApiResponse<R>> {
  // En mode développement, utiliser les données mockées
  if (this.isDevelopmentMode) {
    return this.handleMockRequest<R>(method, url, data);
  }

  // Mode production : vrais appels API avec axios
  try {
    const config: AxiosRequestConfig = {
      method,
      url: `${this.baseUrl}${url}`,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.getAuthToken(),
      },
      data: method !== 'GET' ? data : undefined,
      params: method === 'GET' ? data : undefined,
      timeout: 30000, // 30 secondes
    };

    const response = await axios(config);
    
    // Format de réponse standardisé
    return {
      success: true,
      data: response.data.data || response.data,
      meta: response.data.meta,
      message: response.data.message
    };

  } catch (error) {
    const axiosError = error as AxiosError<any>;
    
    console.error(`API Error [${method} ${url}]:`, axiosError);
    
    // Gestion détaillée des erreurs
    if (axiosError.response) {
      // Le serveur a répondu avec un code d'erreur
      return {
        success: false,
        errors: axiosError.response.data?.errors || [axiosError.response.data?.message || 'Erreur serveur'],
        message: axiosError.response.data?.message || `Erreur ${axiosError.response.status}`
      };
    } else if (axiosError.request) {
      // La requête a été envoyée mais pas de réponse
      return {
        success: false,
        errors: ['Impossible de contacter le serveur'],
        message: 'Pas de connexion au serveur'
      };
    } else {
      // Erreur lors de la configuration de la requête
      return {
        success: false,
        errors: [axiosError.message],
        message: 'Erreur de configuration'
      };
    }
  }
}
```

### 3. Ajouter des intercepteurs (optionnel)

Créer un fichier `/back-office/services/AxiosConfig.ts` :

```typescript
import axios from 'axios';

// Configuration globale axios
export const axiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur de requête (ajouter le token automatiquement)
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('karis_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur de réponse (gérer les erreurs globalement)
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Rediriger vers login si 401 Unauthorized
    if (error.response?.status === 401) {
      localStorage.removeItem('karis_auth_token');
      window.location.href = '/login';
    }
    
    // Afficher une notification toast pour les erreurs 500
    if (error.response?.status >= 500) {
      console.error('Erreur serveur:', error);
      // toast.error('Erreur serveur, veuillez réessayer');
    }
    
    return Promise.reject(error);
  }
);

export default axiosInstance;
```

Puis dans `BaseService.ts` :

```typescript
import axiosInstance from './AxiosConfig';

// Utiliser axiosInstance au lieu de axios
const response = await axiosInstance({
  method,
  url,
  data: method !== 'GET' ? data : undefined,
  params: method === 'GET' ? data : undefined,
});
```

---

## 📡 Spécifications Backend

Votre backend doit respecter ces spécifications :

### 1. Base URL

- **Production** : `https://api.kariscontinental.ga`
- **Développement** : `http://localhost:8000`
- **Staging** : `https://staging-api.kariscontinental.ga`

### 2. Headers requis

Toutes les requêtes doivent inclure :

```http
Content-Type: application/json
Authorization: Bearer {jwt_token}
Accept: application/json
```

### 3. Format de réponse standardisé

#### ✅ Succès

```json
{
  "success": true,
  "data": {
    "id": "trip-123",
    "departure": "Libreville",
    "arrival": "Port-Gentil"
  },
  "meta": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "totalPages": 8
  },
  "message": "Opération réussie"
}
```

#### ❌ Erreur

```json
{
  "success": false,
  "errors": [
    "Le champ departure est requis",
    "Le prix doit être positif"
  ],
  "message": "Validation échouée"
}
```

### 4. Codes HTTP

| Code | Signification | Utilisation |
|------|---------------|-------------|
| 200 | OK | Requête réussie (GET, PUT) |
| 201 | Created | Ressource créée (POST) |
| 204 | No Content | Suppression réussie (DELETE) |
| 400 | Bad Request | Données invalides |
| 401 | Unauthorized | Non authentifié |
| 403 | Forbidden | Pas de permission |
| 404 | Not Found | Ressource introuvable |
| 422 | Unprocessable | Erreur de validation |
| 500 | Server Error | Erreur serveur |

---

## 🔐 Authentification JWT

### 1. Login

**Endpoint** : `POST /auth/login`

**Requête** :
```json
{
  "email": "admin@kariscontinental.ga",
  "password": "Admin@2025"
}
```

**Réponse** :
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "user-123",
      "email": "admin@kariscontinental.ga",
      "role": "admin",
      "firstName": "Admin",
      "lastName": "Karis"
    },
    "expiresIn": 86400
  }
}
```

### 2. Stockage du token

Dans le frontend, après login :

```typescript
// Stocker le token
const loginResult = await authService.login(email, password);
if (loginResult.success) {
  localStorage.setItem('karis_auth_token', loginResult.data.token);
  localStorage.setItem('karis_user', JSON.stringify(loginResult.data.user));
}
```

### 3. Utilisation du token

Le token est automatiquement ajouté par `BaseService.ts` via la méthode `getAuthToken()` :

```typescript
private getAuthToken(): string {
  const token = localStorage.getItem('karis_auth_token');
  return token ? `Bearer ${token}` : '';
}
```

---

## 📝 Exemples de Requêtes Backend

### Exemple 1 : Créer un voyage

**Frontend (automatique via TripService)** :

```typescript
import { TripService } from '../back-office/services/TripService';

const tripService = new TripService();
const result = await tripService.createTrip({
  routeId: 'route-123',
  vehicleId: 'vehicle-456',
  driverId: 'driver-789',
  departure: 'Libreville',
  arrival: 'Port-Gentil',
  departureTime: new Date('2025-10-15T08:00:00'),
  arrivalTime: new Date('2025-10-15T16:00:00'),
  price: 25000,
  totalSeats: 45
});
```

**Requête HTTP générée** :

```http
POST https://api.kariscontinental.ga/trips
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

{
  "routeId": "route-123",
  "vehicleId": "vehicle-456",
  "driverId": "driver-789",
  "departure": "Libreville",
  "arrival": "Port-Gentil",
  "departureTime": "2025-10-15T08:00:00.000Z",
  "arrivalTime": "2025-10-15T16:00:00.000Z",
  "price": 25000,
  "totalSeats": 45
}
```

**Réponse attendue du backend** :

```json
{
  "success": true,
  "data": {
    "id": "trip-1001",
    "routeId": "route-123",
    "vehicleId": "vehicle-456",
    "driverId": "driver-789",
    "departure": "Libreville",
    "arrival": "Port-Gentil",
    "departureTime": "2025-10-15T08:00:00.000Z",
    "arrivalTime": "2025-10-15T16:00:00.000Z",
    "price": 25000,
    "availableSeats": 45,
    "totalSeats": 45,
    "status": "scheduled",
    "createdAt": "2025-10-09T12:30:00.000Z",
    "updatedAt": "2025-10-09T12:30:00.000Z"
  },
  "message": "Voyage créé avec succès"
}
```

### Exemple 2 : Lister les voyages avec pagination

**Frontend** :

```typescript
const result = await tripService.getAll({
  page: 1,
  limit: 20,
  status: 'active'
});
```

**Requête HTTP** :

```http
GET https://api.kariscontinental.ga/trips?page=1&limit=20&status=active
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Réponse backend** :

```json
{
  "success": true,
  "data": [
    {
      "id": "trip-1001",
      "departure": "Libreville",
      "arrival": "Port-Gentil",
      "status": "active",
      ...
    },
    ...
  ],
  "meta": {
    "total": 156,
    "page": 1,
    "limit": 20,
    "totalPages": 8
  }
}
```

---

## 🧪 Tester la Configuration

### Test 1 : Vérifier que fetch fonctionne

Dans la console du navigateur :

```javascript
// Activer le mode production
localStorage.setItem('karis_use_real_api', 'true');

// Tester une requête
import { TripService } from './back-office/services/TripService';
const service = new TripService();
const result = await service.getAll();
console.log(result);
```

### Test 2 : Vérifier les endpoints backend

Utilisez **Postman** ou **curl** pour tester vos endpoints :

```bash
# Tester le login
curl -X POST https://api.kariscontinental.ga/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@kariscontinental.ga","password":"Admin@2025"}'

# Tester la liste des voyages (avec token)
curl -X GET https://api.kariscontinental.ga/trips \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🚨 Dépannage

### Problème : CORS Error

**Solution** : Configurer CORS sur votre backend

**Backend Node.js/Express** :
```javascript
const cors = require('cors');
app.use(cors({
  origin: ['http://localhost:3000', 'https://kariscontinental.ga'],
  credentials: true
}));
```

**Backend Laravel** :
```php
// config/cors.php
'allowed_origins' => ['http://localhost:3000', 'https://kariscontinental.ga'],
'allowed_methods' => ['GET', 'POST', 'PUT', 'DELETE'],
'allowed_headers' => ['Content-Type', 'Authorization'],
```

### Problème : 401 Unauthorized

**Solution** : Vérifier le token JWT

```javascript
// Vérifier le token stocké
console.log(localStorage.getItem('karis_auth_token'));

// Se reconnecter
localStorage.removeItem('karis_auth_token');
// Puis faire un nouveau login
```

### Problème : Les données mockées s'affichent toujours

**Solution** : Vérifier le mode

```javascript
// Dans la console
console.log('Mode développement:', 
  !window.location.hostname.includes('api') && 
  !localStorage.getItem('karis_use_real_api')
);

// Forcer le mode production
localStorage.setItem('karis_use_real_api', 'true');
window.location.reload();
```

---

## 📚 Ressources

- **Documentation API complète** : `/API_BACKEND_DOCUMENTATION.md`
- **Types TypeScript** : `/back-office/types/index.ts`
- **Services** : `/back-office/services/`
- **BaseService** : `/back-office/services/BaseService.ts`

---

**Dernière mise à jour** : 9 octobre 2025  
**Version** : 1.0.0
