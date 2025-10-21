// Types centralisés pour le back-office Karis Continental

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'agent' | 'driver';
  firstName: string;
  lastName: string;
  phone?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  permissions: Permission[];
}

export interface Permission {
  id: string;
  name: string;
  description: string;
  module: 'trips' | 'users' | 'tickets' | 'routes' | 'vehicles' | 'reports' | 'system';
  action: 'create' | 'read' | 'update' | 'delete' | 'manage';
}

export interface Trip {
  id: string;
  routeId: string;
  vehicleId: string;
  driverId: string;
  departure: string;
  arrival: string;
  departureTime: Date;
  arrivalTime: Date;
  price: number;
  availableSeats: number;
  totalSeats: number;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled' | 'delayed';
  createdAt: Date;
  updatedAt: Date;
}

export interface Route {
  id: string;
  name: string;
  departure: string;
  arrival: string;
  duration: number; // en minutes
  distance: number; // en km
  stops: RouteStop[];
  isActive: boolean;
  basePrice: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RouteStop {
  id: string;
  name: string;
  order: number;
  arrivalTime?: string; // format HH:mm
  departureTime?: string; // format HH:mm
}

export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  brand: string;
  capacity: number;
  status: 'active' | 'maintenance' | 'inactive';
  lastMaintenance?: Date;
  nextMaintenance?: Date;
  assignedDriverId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Driver {
  id: string;
  userId: string;
  licenseNumber: string;
  licenseExpiry: Date;
  experience: number; // années
  rating: number;
  totalTrips: number;
  status: 'available' | 'on-trip' | 'off-duty' | 'suspended';
  assignedVehicleId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Ticket {
  id: string;
  tripId: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail?: string;
  seatNumber: string;
  price: number;
  status: 'booked' | 'paid' | 'checked-in' | 'completed' | 'cancelled' | 'refunded';
  bookingReference: string;
  paymentMethod: 'cash' | 'mobile-money' | 'card';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  checkedInAt?: Date;
  checkedInBy?: string; // Agent ID
  createdAt: Date;
  updatedAt: Date;
}

export interface Alert {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  module: string;
  userId?: string;
  isRead: boolean;
  createdAt: Date;
  expiresAt?: Date;
}

export interface SystemStatus {
  isOnline: boolean;
  lastUpdate: Date;
  activeBuses: number;
  activeTrips: number;
  systemHealth: 'good' | 'warning' | 'critical';
  issues: SystemIssue[];
}

export interface SystemIssue {
  id: string;
  type: 'bus_breakdown' | 'route_blocked' | 'driver_unavailable' | 'system_error';
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved';
  reportedAt: Date;
  resolvedAt?: Date;
}

export interface Report {
  id: string;
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  title: string;
  data: any;
  generatedBy: string;
  generatedAt: Date;
  parameters: Record<string, any>;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'trip_update' | 'ticket_status' | 'system_alert' | 'reminder';
  isRead: boolean;
  createdAt: Date;
  data?: Record<string, any>;
}

// Enums
export enum Province {
  ESTUAIRE = 'Estuaire',
  HAUT_OGOOUE = 'Haut-Ogooué',
  MOYEN_OGOOUE = 'Moyen-Ogooué',
  NGOUNIE = 'Ngounié',
  NYANGA = 'Nyanga',
  OGOOUE_IVINDO = 'Ogooué-Ivindo',
  OGOOUE_LOLO = 'Ogooué-Lolo',
  OGOOUE_MARITIME = 'Ogooué-Maritime',
  WOLEU_NTEM = 'Woleu-Ntem'
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

export interface FilterParams {
  status?: string;
  province?: Province;
  dateFrom?: Date;
  dateTo?: Date;
  driverId?: string;
  vehicleId?: string;
  routeId?: string;
}

// Gestion des voyageurs
export interface PassengerManagement {
  id: string;
  tripId: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail?: string;
  seatNumber: string;
  price: number;
  paymentMethod: 'cash' | 'mobile-money' | 'card';
  status: 'confirmed' | 'checked-in' | 'boarded' | 'no-show' | 'cancelled' | 'transferred';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  checkedInAt?: Date;
  checkedInBy?: string;
}