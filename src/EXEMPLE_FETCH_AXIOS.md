# 🔍 Exemples d'utilisation de Fetch et Axios

## 📍 Où se trouve le code Fetch/Axios ?

**Fichier** : `/back-office/services/BaseService.ts`  
**Lignes** : 29-56 (fetch natif)

---

## 1️⃣ Code Fetch ACTUEL (déjà implémenté)

Voici le code **exact** qui est déjà dans `/back-office/services/BaseService.ts` :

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

  // ⬇️ VOICI LE CODE FETCH NATIF ⬇️
  // Mode production : vrais appels API
  try {
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.getAuthToken(), // Token JWT automatique
      },
    };

    if (data && method !== 'GET') {
      options.body = JSON.stringify(data); // Conversion en JSON
    }

    // ⭐ APPEL FETCH ICI ⭐
    const response = await fetch(`${this.baseUrl}${url}`, options);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json(); // Parse la réponse JSON
    
  } catch (error) {
    console.error(`API Error [${method} ${url}]:`, error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Une erreur est survenue',
      errors: [error instanceof Error ? error.message : 'Erreur inconnue']
    };
  }
}
```

### Comment ça fonctionne :

1. **Vérification du mode** : Si `isDevelopmentMode = true`, utilise les données mockées
2. **Configuration des headers** : Ajoute automatiquement `Content-Type` et `Authorization`
3. **Appel fetch** : `fetch(url, options)` à la ligne 42
4. **Gestion des erreurs** : Try/catch pour capturer les erreurs réseau
5. **Parsing JSON** : `response.json()` pour convertir la réponse

---

## 2️⃣ Exemples d'appels réels générés

### Exemple A : GET /trips

```typescript
// Dans votre code
const tripService = new TripService();
const result = await tripService.getAll({ page: 1, limit: 10 });
```

**Requête HTTP générée** :

```http
GET https://api.kariscontinental.ga/trips?page=1&limit=10
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

**Code fetch équivalent** :

```javascript
fetch('https://api.kariscontinental.ga/trips?page=1&limit=10', {
  method: 'GET',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  }
})
.then(response => response.json())
.then(data => console.log(data));
```

---

### Exemple B : POST /trips (Créer un voyage)

```typescript
// Dans votre code
const result = await tripService.createTrip({
  departure: 'Libreville',
  arrival: 'Port-Gentil',
  price: 25000
});
```

**Requête HTTP générée** :

```http
POST https://api.kariscontinental.ga/trips
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

{
  "departure": "Libreville",
  "arrival": "Port-Gentil",
  "price": 25000
}
```

**Code fetch équivalent** :

```javascript
fetch('https://api.kariscontinental.ga/trips', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  },
  body: JSON.stringify({
    departure: 'Libreville',
    arrival: 'Port-Gentil',
    price: 25000
  })
})
.then(response => response.json())
.then(data => console.log(data));
```

---

### Exemple C : PUT /trips/:id (Mettre à jour)

```typescript
// Dans votre code
const result = await tripService.update('trip-123', {
  status: 'active'
});
```

**Requête HTTP générée** :

```http
PUT https://api.kariscontinental.ga/trips/trip-123
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

{
  "status": "active"
}
```

---

### Exemple D : DELETE /trips/:id

```typescript
// Dans votre code
const result = await tripService.delete('trip-123');
```

**Requête HTTP générée** :

```http
DELETE https://api.kariscontinental.ga/trips/trip-123
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 3️⃣ Alternative : Utiliser Axios (meilleure gestion des erreurs)

Si vous préférez **axios** au lieu de fetch natif :

### Installation

Axios est déjà disponible, pas besoin d'installer.

### Code de remplacement pour BaseService.ts

**Remplacer la méthode `request()` (lignes 18-57)** par :

```typescript
import axios, { AxiosRequestConfig, AxiosError } from 'axios';

protected async request<R>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  data?: any
): Promise<ApiResponse<R>> {
  // En mode développement, utiliser les données mockées
  if (this.isDevelopmentMode) {
    return this.handleMockRequest<R>(method, url, data);
  }

  // ⬇️ MODE PRODUCTION : AXIOS ⬇️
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

    // ⭐ APPEL AXIOS ICI ⭐
    const response = await axios(config);
    
    // Retourner la réponse standardisée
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
      // Erreur HTTP (4xx, 5xx)
      return {
        success: false,
        errors: axiosError.response.data?.errors || [
          axiosError.response.data?.message || 'Erreur serveur'
        ],
        message: axiosError.response.data?.message || 
                 `Erreur ${axiosError.response.status}`
      };
    } else if (axiosError.request) {
      // Pas de réponse du serveur
      return {
        success: false,
        errors: ['Impossible de contacter le serveur'],
        message: 'Serveur injoignable'
      };
    } else {
      // Erreur de configuration
      return {
        success: false,
        errors: [axiosError.message],
        message: 'Erreur de requête'
      };
    }
  }
}
```

### Avantages d'Axios vs Fetch

| Fonctionnalité | Fetch | Axios |
|----------------|-------|-------|
| Support JSON automatique | ❌ Non (manuel) | ✅ Oui |
| Gestion timeout | ❌ Non natif | ✅ Oui |
| Interception requêtes | ❌ Non | ✅ Oui |
| Gestion erreurs HTTP | ⚠️ Manuelle | ✅ Automatique |
| Annulation requêtes | ⚠️ AbortController | ✅ CancelToken |
| Support IE11 | ❌ Non | ✅ Oui |
| Taille bundle | ✅ 0 KB (natif) | ⚠️ ~5 KB |

---

## 4️⃣ Debugging : Voir les vraies requêtes

### Méthode 1 : Console du navigateur

Ouvrez **DevTools** (F12) → **Network** → **Fetch/XHR**

Vous verrez toutes les requêtes HTTP en temps réel.

### Méthode 2 : Ajouter des logs

Dans `BaseService.ts`, ajouter des logs :

```typescript
protected async request<R>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  data?: any
): Promise<ApiResponse<R>> {
  if (this.isDevelopmentMode) {
    console.log('🔧 MODE MOCK - Pas de vraie requête HTTP');
    return this.handleMockRequest<R>(method, url, data);
  }

  // ⬇️ AJOUT DE LOGS ⬇️
  console.log('🌐 REQUÊTE HTTP:', {
    method,
    url: `${this.baseUrl}${url}`,
    data,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': this.getAuthToken() ? 'Bearer ***' : 'None'
    }
  });

  try {
    const response = await fetch(`${this.baseUrl}${url}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.getAuthToken(),
      },
      body: data && method !== 'GET' ? JSON.stringify(data) : undefined
    });
    
    console.log('✅ RÉPONSE HTTP:', response.status, response.statusText);
    
    const jsonData = await response.json();
    
    console.log('📦 DONNÉES REÇUES:', jsonData);
    
    return jsonData;
  } catch (error) {
    console.error('❌ ERREUR HTTP:', error);
    return {
      success: false,
      errors: [error instanceof Error ? error.message : 'Erreur inconnue']
    };
  }
}
```

---

## 5️⃣ Tester en conditions réelles

### Test 1 : Activer le mode production

```javascript
// Console navigateur
localStorage.setItem('karis_use_real_api', 'true');
window.location.reload();
```

### Test 2 : Faire un appel API

```javascript
// Console navigateur
import { TripService } from './back-office/services/TripService';

const service = new TripService();
const result = await service.getAll();

console.log('Résultat:', result);
// Vous devriez voir la vraie requête HTTP dans DevTools Network
```

### Test 3 : Vérifier les headers

Dans **DevTools** → **Network** → Cliquer sur la requête → **Headers** :

```
Request Headers:
  Content-Type: application/json
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  
Request URL: https://api.kariscontinental.ga/trips?page=1&limit=10
Request Method: GET
Status Code: 200 OK
```

---

## 6️⃣ Gestion des erreurs réseau

### Exemple : Serveur offline

```typescript
// Si le serveur ne répond pas
try {
  const result = await tripService.getAll();
} catch (error) {
  console.error('Erreur réseau:', error);
  // Afficher un message à l'utilisateur
  toast.error('Impossible de contacter le serveur');
}
```

### Exemple : Token expiré (401)

```typescript
const response = await fetch(url, options);

if (response.status === 401) {
  // Token expiré
  localStorage.removeItem('karis_auth_token');
  window.location.href = '/login';
}
```

### Exemple : Validation échouée (422)

```json
// Réponse du backend
{
  "success": false,
  "errors": [
    "Le champ departure est requis",
    "Le prix doit être positif"
  ],
  "message": "Erreur de validation"
}
```

```typescript
const result = await tripService.createTrip(data);

if (!result.success) {
  result.errors?.forEach(error => {
    toast.error(error);
  });
}
```

---

## 🎯 Résumé

| Aspect | État | Localisation |
|--------|------|--------------|
| **Fetch natif** | ✅ Implémenté | `/back-office/services/BaseService.ts` lignes 42-48 |
| **Gestion erreurs** | ✅ Implémenté | Lignes 49-56 |
| **Headers auto** | ✅ Implémenté | Lignes 32-35 |
| **Token JWT** | ✅ Implémenté | Méthode `getAuthToken()` ligne 129-132 |
| **Mode mock** | ✅ Actif par défaut | Variable `isDevelopmentMode` |
| **Mode production** | ⏸️ Désactivé | Passer `isDevelopmentMode = false` |

**Pour activer le vrai backend** :
```javascript
localStorage.setItem('karis_use_real_api', 'true');
```

Ou modifier directement `BaseService.ts` ligne 9 :
```typescript
protected isDevelopmentMode: boolean = false; // ⬅️ Changer à false
```

---

**Dernière mise à jour** : 9 octobre 2025
