# 🔧 Guide d'Implémentation Backend - Paiements, Litiges, Voyageurs & Contrôle d'Accès

## Introduction

Ce guide fournit toutes les informations nécessaires pour implémenter les endpoints backend requis par les 4 nouveaux services du système Karis Continental.

---

## 📋 Endpoints Requis

### 1. Paiements & Remboursements

#### Base URL
```
/api/admin/payments
/api/admin/refunds
```

#### Structure des tables SQL

```sql
-- Table des paiements
CREATE TABLE payments (
  id VARCHAR(50) PRIMARY KEY,
  ticket_id VARCHAR(50) NOT NULL,
  booking_reference VARCHAR(50) NOT NULL,
  passenger_name VARCHAR(255) NOT NULL,
  passenger_email VARCHAR(255),
  passenger_phone VARCHAR(50) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'XAF',
  method ENUM('cash', 'mobile-money', 'card', 'bank-transfer') NOT NULL,
  provider VARCHAR(50),
  transaction_reference VARCHAR(100),
  status ENUM('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded', 'partially-refunded') NOT NULL,
  failure_reason TEXT,
  metadata JSON,
  initiated_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  processed_by VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES tickets(id),
  INDEX idx_booking_ref (booking_reference),
  INDEX idx_status (status),
  INDEX idx_passenger (passenger_name, passenger_phone)
);

-- Table des remboursements
CREATE TABLE refunds (
  id VARCHAR(50) PRIMARY KEY,
  payment_id VARCHAR(50) NOT NULL,
  ticket_id VARCHAR(50) NOT NULL,
  original_amount DECIMAL(10, 2) NOT NULL,
  refund_amount DECIMAL(10, 2) NOT NULL,
  refund_percentage DECIMAL(5, 2) NOT NULL,
  reason ENUM('cancellation', 'dispute', 'overpayment', 'service-failure', 'duplicate', 'other') NOT NULL,
  reason_details TEXT,
  status ENUM('requested', 'pending-approval', 'approved', 'processing', 'completed', 'rejected', 'failed') NOT NULL,
  requested_by ENUM('passenger', 'admin', 'agent', 'system') NOT NULL,
  requested_by_id VARCHAR(50),
  approved_by VARCHAR(50),
  approved_at TIMESTAMP,
  rejection_reason TEXT,
  refund_method ENUM('original-method', 'mobile-money', 'bank-transfer', 'cash') NOT NULL,
  refund_reference VARCHAR(100),
  processed_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id),
  FOREIGN KEY (ticket_id) REFERENCES tickets(id),
  INDEX idx_status (status),
  INDEX idx_payment (payment_id)
);
```

#### Endpoints à implémenter

```javascript
// GET /api/admin/payments
app.get('/api/admin/payments', authenticate, authorizeAdmin, async (req, res) => {
  const { status, method, dateFrom, dateTo, search, page = 1, limit = 50 } = req.query;
  
  let query = 'SELECT * FROM payments WHERE 1=1';
  const params = [];
  
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  
  if (method) {
    query += ' AND method = ?';
    params.push(method);
  }
  
  if (dateFrom) {
    query += ' AND initiated_at >= ?';
    params.push(dateFrom);
  }
  
  if (dateTo) {
    query += ' AND initiated_at <= ?';
    params.push(dateTo);
  }
  
  if (search) {
    query += ' AND (passenger_name LIKE ? OR booking_reference LIKE ? OR transaction_reference LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), offset);
  
  const payments = await db.query(query, params);
  
  res.json({
    success: true,
    data: payments,
    meta: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: payments.length
    }
  });
});

// GET /api/admin/payments/:id
app.get('/api/admin/payments/:id', authenticate, authorizeAdmin, async (req, res) => {
  const payment = await db.query('SELECT * FROM payments WHERE id = ?', [req.params.id]);
  
  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment not found' });
  }
  
  res.json({ success: true, data: payment });
});

// PUT /api/admin/payments/:id
app.put('/api/admin/payments/:id', authenticate, authorizeAdmin, async (req, res) => {
  const { status, amount, transactionReference, failureReason } = req.body;
  
  await db.query(
    'UPDATE payments SET status = ?, amount = ?, transaction_reference = ?, failure_reason = ?, updated_at = NOW() WHERE id = ?',
    [status, amount, transactionReference, failureReason, req.params.id]
  );
  
  const payment = await db.query('SELECT * FROM payments WHERE id = ?', [req.params.id]);
  
  // Log action
  await logAdminAction(req.user.id, 'payment-update', 'payment', req.params.id, { status, amount });
  
  res.json({ success: true, data: payment });
});

// POST /api/admin/payments/:id/complete
app.post('/api/admin/payments/:id/complete', authenticate, authorizeAdmin, async (req, res) => {
  const { transactionReference } = req.body;
  
  await db.query(
    'UPDATE payments SET status = "completed", transaction_reference = ?, completed_at = NOW(), updated_at = NOW() WHERE id = ?',
    [transactionReference, req.params.id]
  );
  
  const payment = await db.query('SELECT * FROM payments WHERE id = ?', [req.params.id]);
  
  // Envoyer notification au voyageur
  await sendPaymentConfirmationEmail(payment.passenger_email, payment);
  await sendPaymentConfirmationSMS(payment.passenger_phone, payment);
  
  await logAdminAction(req.user.id, 'payment-complete', 'payment', req.params.id, { transactionReference });
  
  res.json({ success: true, data: payment });
});

// POST /api/admin/payments/:id/fail
app.post('/api/admin/payments/:id/fail', authenticate, authorizeAdmin, async (req, res) => {
  const { failureReason } = req.body;
  
  await db.query(
    'UPDATE payments SET status = "failed", failure_reason = ?, updated_at = NOW() WHERE id = ?',
    [failureReason, req.params.id]
  );
  
  const payment = await db.query('SELECT * FROM payments WHERE id = ?', [req.params.id]);
  
  // Notification échec paiement
  await sendPaymentFailureEmail(payment.passenger_email, payment, failureReason);
  
  await logAdminAction(req.user.id, 'payment-fail', 'payment', req.params.id, { failureReason });
  
  res.json({ success: true, data: payment });
});

// GET /api/admin/refunds
app.get('/api/admin/refunds', authenticate, authorizeAdmin, async (req, res) => {
  const { status, reason, dateFrom, dateTo, page = 1, limit = 50 } = req.query;
  
  let query = 'SELECT * FROM refunds WHERE 1=1';
  const params = [];
  
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  
  if (reason) {
    query += ' AND reason = ?';
    params.push(reason);
  }
  
  if (dateFrom) {
    query += ' AND created_at >= ?';
    params.push(dateFrom);
  }
  
  if (dateTo) {
    query += ' AND created_at <= ?';
    params.push(dateTo);
  }
  
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), offset);
  
  const refunds = await db.query(query, params);
  
  res.json({ success: true, data: refunds });
});

// POST /api/admin/refunds
app.post('/api/admin/refunds', authenticate, authorizeAdmin, async (req, res) => {
  const { paymentId, ticketId, refundAmount, reason, reasonDetails, refundMethod } = req.body;
  
  // Récupérer le paiement original
  const payment = await db.query('SELECT * FROM payments WHERE id = ?', [paymentId]);
  
  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment not found' });
  }
  
  const refundPercentage = (refundAmount / payment.amount) * 100;
  
  const refundId = generateId();
  await db.query(
    'INSERT INTO refunds (id, payment_id, ticket_id, original_amount, refund_amount, refund_percentage, reason, reason_details, status, requested_by, requested_by_id, refund_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, "requested", "admin", ?, ?)',
    [refundId, paymentId, ticketId, payment.amount, refundAmount, refundPercentage, reason, reasonDetails, req.user.id, refundMethod]
  );
  
  const refund = await db.query('SELECT * FROM refunds WHERE id = ?', [refundId]);
  
  await logAdminAction(req.user.id, 'refund-create', 'refund', refundId, { refundAmount, reason });
  
  res.json({ success: true, data: refund });
});

// POST /api/admin/refunds/:id/approve
app.post('/api/admin/refunds/:id/approve', authenticate, authorizeAdmin, async (req, res) => {
  const { approvedBy } = req.body;
  
  await db.query(
    'UPDATE refunds SET status = "approved", approved_by = ?, approved_at = NOW(), updated_at = NOW() WHERE id = ?',
    [approvedBy, req.params.id]
  );
  
  const refund = await db.query('SELECT * FROM refunds WHERE id = ?', [req.params.id]);
  
  // Notification approbation
  await sendRefundApprovalEmail(refund);
  
  await logAdminAction(req.user.id, 'refund-approve', 'refund', req.params.id, {});
  
  res.json({ success: true, data: refund });
});

// POST /api/admin/refunds/:id/reject
app.post('/api/admin/refunds/:id/reject', authenticate, authorizeAdmin, async (req, res) => {
  const { rejectionReason, approvedBy } = req.body;
  
  await db.query(
    'UPDATE refunds SET status = "rejected", rejection_reason = ?, approved_by = ?, updated_at = NOW() WHERE id = ?',
    [rejectionReason, approvedBy, req.params.id]
  );
  
  const refund = await db.query('SELECT * FROM refunds WHERE id = ?', [req.params.id]);
  
  // Notification rejet
  await sendRefundRejectionEmail(refund, rejectionReason);
  
  await logAdminAction(req.user.id, 'refund-reject', 'refund', req.params.id, { rejectionReason });
  
  res.json({ success: true, data: refund });
});

// POST /api/admin/refunds/:id/process
app.post('/api/admin/refunds/:id/process', authenticate, authorizeAdmin, async (req, res) => {
  const { refundReference } = req.body;
  
  await db.query(
    'UPDATE refunds SET status = "processing", refund_reference = ?, processed_at = NOW(), updated_at = NOW() WHERE id = ?',
    [refundReference, req.params.id]
  );
  
  const refund = await db.query('SELECT * FROM refunds WHERE id = ?', [req.params.id]);
  
  // Initier le remboursement via le processeur de paiement
  await initiateRefundProcess(refund);
  
  await logAdminAction(req.user.id, 'refund-process', 'refund', req.params.id, { refundReference });
  
  res.json({ success: true, data: refund });
});

// POST /api/admin/refunds/:id/complete
app.post('/api/admin/refunds/:id/complete', authenticate, authorizeAdmin, async (req, res) => {
  await db.query(
    'UPDATE refunds SET status = "completed", completed_at = NOW(), updated_at = NOW() WHERE id = ?',
    [req.params.id]
  );
  
  // Mettre à jour le statut du paiement original
  const refund = await db.query('SELECT * FROM refunds WHERE id = ?', [req.params.id]);
  
  const newPaymentStatus = refund.refund_percentage === 100 ? 'refunded' : 'partially-refunded';
  await db.query('UPDATE payments SET status = ? WHERE id = ?', [newPaymentStatus, refund.payment_id]);
  
  // Notification complétion
  await sendRefundCompletionEmail(refund);
  await sendRefundCompletionSMS(refund);
  
  await logAdminAction(req.user.id, 'refund-complete', 'refund', req.params.id, {});
  
  res.json({ success: true, data: refund });
});

// GET /api/admin/payments/stats
app.get('/api/admin/payments/stats', authenticate, authorizeAdmin, async (req, res) => {
  const { dateFrom, dateTo } = req.query;
  
  const stats = await db.query(`
    SELECT 
      COUNT(*) as totalPayments,
      SUM(amount) as totalAmount,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completedPayments,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingPayments,
      SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failedPayments,
      AVG(amount) as averageTransactionAmount
    FROM payments
    WHERE 1=1
    ${dateFrom ? 'AND initiated_at >= ?' : ''}
    ${dateTo ? 'AND initiated_at <= ?' : ''}
  `, [dateFrom, dateTo].filter(Boolean));
  
  const refundedAmount = await db.query(`
    SELECT SUM(refund_amount) as total
    FROM refunds
    WHERE status = 'completed'
    ${dateFrom ? 'AND created_at >= ?' : ''}
    ${dateTo ? 'AND created_at <= ?' : ''}
  `, [dateFrom, dateTo].filter(Boolean));
  
  res.json({ 
    success: true, 
    data: {
      ...stats[0],
      refundedAmount: refundedAmount[0].total || 0
    }
  });
});

// GET /api/admin/payments/export
app.get('/api/admin/payments/export', authenticate, authorizeAdmin, async (req, res) => {
  const { status, dateFrom, dateTo } = req.query;
  
  let query = 'SELECT * FROM payments WHERE 1=1';
  const params = [];
  
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  
  if (dateFrom) {
    query += ' AND initiated_at >= ?';
    params.push(dateFrom);
  }
  
  if (dateTo) {
    query += ' AND initiated_at <= ?';
    params.push(dateTo);
  }
  
  const payments = await db.query(query, params);
  
  // Générer CSV
  const csv = generateCSV(payments, [
    'id', 'booking_reference', 'passenger_name', 'passenger_phone', 
    'amount', 'method', 'status', 'initiated_at'
  ]);
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=payments.csv');
  res.send(csv);
});
```

---

### 2. Litiges & Résolutions

#### Structure des tables SQL

```sql
-- Table des litiges
CREATE TABLE disputes (
  id VARCHAR(50) PRIMARY KEY,
  ticket_id VARCHAR(50) NOT NULL,
  payment_id VARCHAR(50),
  booking_reference VARCHAR(50) NOT NULL,
  passenger_name VARCHAR(255) NOT NULL,
  passenger_email VARCHAR(255),
  passenger_phone VARCHAR(50) NOT NULL,
  type ENUM('payment-issue', 'service-quality', 'cancellation-dispute', 'refund-delay', 'overcharge', 'no-show', 'other') NOT NULL,
  priority ENUM('low', 'medium', 'high', 'urgent') NOT NULL,
  status ENUM('open', 'investigating', 'pending-info', 'escalated', 'resolved', 'closed', 'rejected') NOT NULL,
  subject VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  assigned_to VARCHAR(50),
  opened_at TIMESTAMP NOT NULL,
  responded_at TIMESTAMP,
  resolved_at TIMESTAMP,
  closed_at TIMESTAMP,
  last_updated_by VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES tickets(id),
  INDEX idx_status (status),
  INDEX idx_priority (priority),
  INDEX idx_type (type),
  INDEX idx_booking_ref (booking_reference)
);

-- Table des preuves de litige
CREATE TABLE dispute_evidence (
  id VARCHAR(50) PRIMARY KEY,
  dispute_id VARCHAR(50) NOT NULL,
  type ENUM('screenshot', 'receipt', 'email', 'photo', 'document', 'other') NOT NULL,
  url TEXT,
  filename VARCHAR(255),
  description TEXT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (dispute_id) REFERENCES disputes(id) ON DELETE CASCADE
);

-- Table des résolutions de litige
CREATE TABLE dispute_resolutions (
  id VARCHAR(50) PRIMARY KEY,
  dispute_id VARCHAR(50) NOT NULL,
  action ENUM('full-refund', 'partial-refund', 'voucher', 'free-trip', 'apology', 'no-action', 'other') NOT NULL,
  action_details TEXT NOT NULL,
  resolved_by VARCHAR(50) NOT NULL,
  resolved_at TIMESTAMP NOT NULL,
  compensation_amount DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (dispute_id) REFERENCES disputes(id) ON DELETE CASCADE
);
```

#### Endpoints à implémenter

```javascript
// GET /api/admin/disputes
// POST /api/admin/disputes
// GET /api/admin/disputes/:id
// POST /api/admin/disputes/:id/assign
// PUT /api/admin/disputes/:id/status
// PUT /api/admin/disputes/:id/priority
// POST /api/admin/disputes/:id/escalate
// POST /api/admin/disputes/:id/resolve
// POST /api/admin/disputes/:id/close
// POST /api/admin/disputes/:id/reject
// POST /api/admin/disputes/:id/evidence
// POST /api/admin/disputes/:id/notes
// GET /api/admin/disputes/stats
// GET /api/admin/disputes/export
```

*Note : Les implémentations suivent le même pattern que les endpoints de paiements ci-dessus.*

---

### 3. Gestion des Voyageurs

#### Structure des tables SQL

```sql
CREATE TABLE passenger_management (
  id VARCHAR(50) PRIMARY KEY,
  trip_id VARCHAR(50) NOT NULL,
  ticket_id VARCHAR(50) NOT NULL,
  passenger_name VARCHAR(255) NOT NULL,
  passenger_phone VARCHAR(50) NOT NULL,
  passenger_email VARCHAR(255),
  seat_number VARCHAR(10) NOT NULL,
  status ENUM('confirmed', 'checked-in', 'boarded', 'no-show', 'cancelled', 'transferred') NOT NULL,
  action ENUM('add', 'remove', 'modify', 'transfer'),
  modified_by VARCHAR(50),
  modification_reason TEXT,
  transferred_from VARCHAR(50),
  transferred_to VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (trip_id) REFERENCES trips(id),
  FOREIGN KEY (ticket_id) REFERENCES tickets(id),
  INDEX idx_trip (trip_id),
  INDEX idx_status (status),
  INDEX idx_passenger (passenger_name, passenger_phone)
);
```

#### Endpoints à implémenter

```javascript
// GET /api/admin/trips/:tripId/passengers
// POST /api/admin/trips/:tripId/passengers
// GET /api/admin/passengers/:id
// PUT /api/admin/passengers/:id
// POST /api/admin/passengers/:id/remove
// POST /api/admin/passengers/:id/transfer
// POST /api/admin/passengers/:id/check-in
// POST /api/admin/passengers/:id/board
// POST /api/admin/passengers/:id/no-show
// GET /api/admin/passengers/search
// GET /api/admin/passengers/:id/history
// GET /api/admin/trips/:tripId/seats/:seat/availability
// GET /api/admin/trips/:tripId/seats/available
// GET /api/admin/trips/:tripId/passengers/export
```

---

### 4. Contrôle d'Accès

#### Structure des tables SQL

```sql
CREATE TABLE access_control (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  user_role ENUM('agent', 'driver') NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  user_name VARCHAR(255) NOT NULL,
  access_status ENUM('active', 'suspended', 'blocked', 'pending') NOT NULL,
  suspension_reason TEXT,
  suspended_by VARCHAR(50),
  suspended_at TIMESTAMP,
  suspension_expires_at TIMESTAMP,
  blocked_by VARCHAR(50),
  blocked_at TIMESTAMP,
  block_reason TEXT,
  last_login TIMESTAMP,
  login_attempts INT DEFAULT 0,
  last_failed_login TIMESTAMP,
  ip_address VARCHAR(50),
  device_info TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user (user_id),
  INDEX idx_role (user_role),
  INDEX idx_status (access_status)
);

CREATE TABLE access_restrictions (
  id VARCHAR(50) PRIMARY KEY,
  access_control_id VARCHAR(50) NOT NULL,
  type ENUM('time-based', 'location-based', 'feature-based', 'route-based') NOT NULL,
  description TEXT NOT NULL,
  params JSON NOT NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  FOREIGN KEY (access_control_id) REFERENCES access_control(id) ON DELETE CASCADE
);

CREATE TABLE login_history (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ip_address VARCHAR(50),
  device_info TEXT,
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user (user_id),
  INDEX idx_timestamp (timestamp)
);
```

#### Endpoints à implémenter

```javascript
// GET /api/admin/access-control
// GET /api/admin/access-control/user/:userId
// POST /api/admin/access-control/:userId/activate
// POST /api/admin/access-control/:userId/suspend
// POST /api/admin/access-control/:userId/block
// POST /api/admin/access-control/:userId/unblock
// PUT /api/admin/access-control/:userId/permissions
// POST /api/admin/access-control/:userId/permissions/add
// POST /api/admin/access-control/:userId/permissions/remove
// POST /api/admin/access-control/:userId/restrictions/add
// POST /api/admin/access-control/:userId/restrictions/remove
// POST /api/admin/access-control/:userId/reset-login-attempts
// POST /api/admin/access-control/:userId/force-logout
// GET /api/admin/access-control/:userId/can-login
// GET /api/admin/access-control/:userId/login-history
// GET /api/admin/access-control/stats
// GET /api/admin/access-control/active-users
// GET /api/admin/access-control/export
```

---

## 🔐 Authentification & Autorisation

Tous les endpoints requièrent :

```javascript
// Middleware d'authentification
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

// Middleware d'autorisation admin
const authorizeAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied. Admin only.' });
  }
  next();
};
```

---

## 📊 Logging des Actions Admin

Toutes les actions doivent être loggées :

```javascript
async function logAdminAction(adminId, action, targetType, targetId, details) {
  await db.query(
    'INSERT INTO admin_actions (id, admin_id, action, target_type, target_id, details, timestamp) VALUES (?, ?, ?, ?, ?, ?, NOW())',
    [generateId(), adminId, action, targetType, targetId, JSON.stringify(details)]
  );
}
```

---

## 📧 Notifications

Implémenter les fonctions de notification :

```javascript
async function sendPaymentConfirmationEmail(email, payment) {
  // Envoyer email de confirmation de paiement
}

async function sendPaymentConfirmationSMS(phone, payment) {
  // Envoyer SMS de confirmation
}

async function sendPaymentFailureEmail(email, payment, reason) {
  // Envoyer email d'échec de paiement
}

async function sendRefundApprovalEmail(refund) {
  // Envoyer email d'approbation de remboursement
}

async function sendRefundRejectionEmail(refund, reason) {
  // Envoyer email de rejet de remboursement
}

async function sendRefundCompletionEmail(refund) {
  // Envoyer email de remboursement complété
}

async function sendRefundCompletionSMS(refund) {
  // Envoyer SMS de remboursement complété
}
```

---

## 🧪 Tests

Tests unitaires requis pour chaque endpoint :

```javascript
describe('Payment Endpoints', () => {
  it('should get all payments', async () => {
    const res = await request(app)
      .get('/api/admin/payments')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
  
  it('should complete a payment', async () => {
    const res = await request(app)
      .post('/api/admin/payments/payment-123/complete')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ transactionReference: 'TXN-789' });
    
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('completed');
  });
});
```

---

## ✅ Checklist de Déploiement

- [ ] Créer toutes les tables SQL
- [ ] Implémenter tous les endpoints
- [ ] Ajouter authentification JWT
- [ ] Implémenter autorisation admin
- [ ] Logger toutes les actions admin
- [ ] Implémenter notifications email/SMS
- [ ] Tester tous les endpoints
- [ ] Documenter l'API (Swagger/OpenAPI)
- [ ] Configurer CORS
- [ ] Configurer rate limiting
- [ ] Déployer en staging
- [ ] Tests end-to-end
- [ ] Déployer en production

---

**Date :** 10 octobre 2025  
**Version :** 1.0.0
