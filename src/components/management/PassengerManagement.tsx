/**
 * PassengerManagement - Interface de gestion des voyageurs par trajet
 * Karis Continental Back-Office - Admin Dashboard
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users,
  UserPlus,
  Edit,
  Trash2,
  Search,
  CheckCircle,
  XCircle,
  ArrowRight,
  Loader2,
  MapPin,
  Calendar,
  Phone,
  Mail
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { toast } from 'sonner';
import PassengerService from '../../services/PassengerService';
import { TripService } from '../../services/TripService';
import { PassengerManagement as PassengerManagementType, Trip } from '../../types';

// Instancier le service
const tripService = new TripService();

export const PassengerManagement: React.FC = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [passengers, setPassengers] = useState<PassengerManagementType[]>([]);
  const [availableSeats, setAvailableSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [selectedPassenger, setSelectedPassenger] = useState<PassengerManagementType | null>(null);
  const [agentActions, setAgentActions] = useState<any[]>([]);

  // État pour ajout de voyageur
  const [newPassengerData, setNewPassengerData] = useState({
    passengerName: '',
    passengerPhone: '',
    passengerEmail: '',
    seatNumber: '',
    price: 0,
    paymentMethod: 'cash' as 'cash' | 'mobile-money' | 'card',
    notes: ''
  });

  // État pour modification
  const [editData, setEditData] = useState({
    passengerName: '',
    passengerPhone: '',
    passengerEmail: '',
    seatNumber: '',
    modificationReason: '',
    notes: ''
  });

  // État pour transfert
  const [transferData, setTransferData] = useState({
    toTripId: '',
    newSeatNumber: '',
    modificationReason: '',
    priceDifference: 0,
    notes: ''
  });

  useEffect(() => {
    loadTrips();

    // Écouter les actions de l'Agent
    const handleAgentModification = (event: any) => {
      const action = event.detail;
      setAgentActions(prev => [action, ...prev]);
      toast.info('Action Agent détectée', {
        description: `Passager ${action.type === 'PASSENGER_MODIFIED' ? 'modifié' : 'supprimé'} par ${action.agentId}`
      });
    };

    window.addEventListener('agent:passenger:modified', handleAgentModification);
    window.addEventListener('agent:passenger:deleted', handleAgentModification);

    return () => {
      window.removeEventListener('agent:passenger:modified', handleAgentModification);
      window.removeEventListener('agent:passenger:deleted', handleAgentModification);
    };
  }, []);

  useEffect(() => {
    if (selectedTrip) {
      loadPassengers(selectedTrip.id);
      loadAvailableSeats(selectedTrip.id);
    }
  }, [selectedTrip]);

  const loadTrips = async () => {
    try {
      const response = await tripService.getAll({ status: 'scheduled' });
      if (response.success && response.data) {
        setTrips(response.data);
      }
    } catch (error) {
      console.error('Erreur chargement trajets', error);
    }
  };

  const loadPassengers = async (tripId: string) => {
    try {
      setLoading(true);
      const response = await PassengerService.getPassengersByTrip(tripId);
      if (response.success && response.data) {
        setPassengers(response.data);
      }
    } catch (error) {
      toast.error('Erreur lors du chargement des voyageurs');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableSeats = async (tripId: string) => {
    try {
      const response = await PassengerService.getAvailableSeats(tripId);
      if (response.success && response.data) {
        setAvailableSeats(response.data);
      }
    } catch (error) {
      console.error('Erreur chargement sièges', error);
    }
  };

  const handleAddPassenger = async () => {
    if (!selectedTrip) return;

    try {
      const response = await PassengerService.addPassengerToTrip({
        tripId: selectedTrip.id,
        ...newPassengerData,
        modifiedBy: 'admin-1'
      });

      if (response.success) {
        toast.success('Voyageur ajouté avec succès');
        setShowAddDialog(false);
        loadPassengers(selectedTrip.id);
        loadAvailableSeats(selectedTrip.id);
        resetNewPassengerForm();
      }
    } catch (error) {
      toast.error('Erreur lors de l\'ajout du voyageur');
    }
  };

  const handleUpdatePassenger = async () => {
    if (!selectedPassenger) return;

    try {
      const response = await PassengerService.updatePassenger(selectedPassenger.id, {
        ...editData,
        modifiedBy: 'admin-1'
      });

      if (response.success) {
        toast.success('Voyageur modifié avec succès');
        setShowEditDialog(false);
        if (selectedTrip) loadPassengers(selectedTrip.id);
      }
    } catch (error) {
      toast.error('Erreur lors de la modification');
    }
  };

  const handleRemovePassenger = async (passengerId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce voyageur ?')) return;

    const reason = window.prompt('Raison de la suppression:');
    if (!reason) return;

    try {
      const response = await PassengerService.removePassengerFromTrip(passengerId, {
        modifiedBy: 'admin-1',
        modificationReason: reason,
        refundRequested: true
      });

      if (response.success) {
        toast.success('Voyageur supprimé avec succès');
        if (selectedTrip) {
          loadPassengers(selectedTrip.id);
          loadAvailableSeats(selectedTrip.id);
        }
      }
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleTransferPassenger = async () => {
    if (!selectedPassenger) return;

    try {
      const response = await PassengerService.transferPassenger(selectedPassenger.id, {
        fromTripId: selectedPassenger.tripId,
        ...transferData,
        modifiedBy: 'admin-1'
      });

      if (response.success) {
        toast.success('Voyageur transféré avec succès');
        setShowTransferDialog(false);
        if (selectedTrip) loadPassengers(selectedTrip.id);
      }
    } catch (error) {
      toast.error('Erreur lors du transfert');
    }
  };

  const handleCheckIn = async (passengerId: string) => {
    try {
      const response = await PassengerService.checkInPassenger(passengerId, {
        modifiedBy: 'admin-1'
      });

      if (response.success) {
        toast.success('Check-in effectué avec succès');
        if (selectedTrip) loadPassengers(selectedTrip.id);
      }
    } catch (error) {
      toast.error('Erreur lors du check-in');
    }
  };

  const resetNewPassengerForm = () => {
    setNewPassengerData({
      passengerName: '',
      passengerPhone: '',
      passengerEmail: '',
      seatNumber: '',
      price: 0,
      paymentMethod: 'cash',
      notes: ''
    });
  };

  const getStatusBadge = (status: PassengerManagementType['status']) => {
    const variants: Record<PassengerManagementType['status'], { variant: any; label: string }> = {
      'confirmed': { variant: 'default', label: 'Confirmé' },
      'checked-in': { variant: 'default', label: 'Enregistré' },
      'boarded': { variant: 'default', label: 'Embarqué' },
      'no-show': { variant: 'destructive', label: 'Absent' },
      'cancelled': { variant: 'secondary', label: 'Annulé' },
      'transferred': { variant: 'secondary', label: 'Transféré' }
    };
    const statusData = variants[status];
    if (!statusData) {
      return <Badge variant="secondary">{status}</Badge>;
    }
    return <Badge variant={statusData.variant}>{statusData.label}</Badge>;
  };

  const filteredPassengers = passengers.filter(passenger =>
    searchTerm === '' ||
    (passenger.passengerName && passenger.passengerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (passenger.passengerPhone && passenger.passengerPhone.includes(searchTerm)) ||
    (passenger.seatNumber && passenger.seatNumber.includes(searchTerm))
  );

  return (
    <div className="space-y-6 p-6">
      {/* Sélection du trajet */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Gestion des Voyageurs par Trajet
          </CardTitle>
          <CardDescription>
            Ajoutez, modifiez ou supprimez des voyageurs dans les trajets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <Label>Sélectionner un trajet</Label>
              <Select
                value={selectedTrip?.id || ''}
                onValueChange={(tripId) => {
                  const trip = trips.find(t => t.id === tripId);
                  setSelectedTrip(trip || null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un trajet..." />
                </SelectTrigger>
                <SelectContent>
                  {trips.map((trip, index) => (
                    <SelectItem key={`trip-${trip.id}-${index}`} value={trip.id}>
                      {trip.departure} → {trip.arrival} - {new Date(trip.departureTime).toLocaleDateString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedTrip && (
              <div className="flex gap-2">
                <div className="text-sm">
                  <p><strong>Places disponibles:</strong> {selectedTrip.availableSeats}/{selectedTrip.totalSeats}</p>
                  <p><strong>Prix:</strong> {selectedTrip.price.toLocaleString()} XAF</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedTrip && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Liste des Voyageurs</CardTitle>
                <CardDescription>{filteredPassengers.length} voyageur(s)</CardDescription>
              </div>
              <Button onClick={() => setShowAddDialog(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Ajouter un voyageur
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Recherche */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Rechercher par nom, téléphone ou siège..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Table des voyageurs */}
            <div className="border rounded-lg">
              {loading ? (
                <div className="flex items-center justify-center p-12">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Siège</TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPassengers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          Aucun voyageur trouvé
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPassengers.map((passenger) => (
                        <TableRow key={passenger.id}>
                          <TableCell>
                            <Badge variant="outline">{passenger.seatNumber}</Badge>
                          </TableCell>
                          <TableCell>{passenger.passengerName}</TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <p className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {passenger.passengerPhone}
                              </p>
                              {passenger.passengerEmail && (
                                <p className="flex items-center gap-1 text-gray-500">
                                  <Mail className="h-3 w-3" />
                                  {passenger.passengerEmail}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(passenger.status)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {passenger.status === 'confirmed' && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleCheckIn(passenger.id)}
                                  title="Check-in"
                                >
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedPassenger(passenger);
                                  setEditData({
                                    passengerName: passenger.passengerName,
                                    passengerPhone: passenger.passengerPhone,
                                    passengerEmail: passenger.passengerEmail || '',
                                    seatNumber: passenger.seatNumber,
                                    modificationReason: '',
                                    notes: ''
                                  });
                                  setShowEditDialog(true);
                                }}
                                title="Modifier"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedPassenger(passenger);
                                  setShowTransferDialog(true);
                                }}
                                title="Transférer"
                              >
                                <ArrowRight className="h-4 w-4 text-blue-600" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRemovePassenger(passenger.id)}
                                title="Supprimer"
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog Ajouter voyageur */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un voyageur</DialogTitle>
            <DialogDescription>
              Trajet: {selectedTrip?.departure} → {selectedTrip?.arrival}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nom complet *</Label>
              <Input
                value={newPassengerData.passengerName}
                onChange={(e) => setNewPassengerData({ ...newPassengerData, passengerName: e.target.value })}
                placeholder="Nom du voyageur"
              />
            </div>
            <div>
              <Label>Téléphone *</Label>
              <Input
                value={newPassengerData.passengerPhone}
                onChange={(e) => setNewPassengerData({ ...newPassengerData, passengerPhone: e.target.value })}
                placeholder="+241 XX XX XX XX"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={newPassengerData.passengerEmail}
                onChange={(e) => setNewPassengerData({ ...newPassengerData, passengerEmail: e.target.value })}
                placeholder="email@example.com"
              />
            </div>
            <div>
              <Label>Numéro de siège *</Label>
              <Select
                value={newPassengerData.seatNumber}
                onValueChange={(value) => setNewPassengerData({ ...newPassengerData, seatNumber: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un siège" />
                </SelectTrigger>
                <SelectContent>
                  {availableSeats.map((seat) => (
                    <SelectItem key={seat} value={seat}>
                      Siège {seat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Prix (XAF) *</Label>
              <Input
                type="number"
                value={newPassengerData.price}
                onChange={(e) => setNewPassengerData({ ...newPassengerData, price: parseFloat(e.target.value) })}
              />
            </div>
            <div>
              <Label>Méthode de paiement *</Label>
              <Select
                value={newPassengerData.paymentMethod}
                onValueChange={(value: any) => setNewPassengerData({ ...newPassengerData, paymentMethod: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Espèces</SelectItem>
                  <SelectItem value="mobile-money">Mobile Money</SelectItem>
                  <SelectItem value="card">Carte</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={newPassengerData.notes}
                onChange={(e) => setNewPassengerData({ ...newPassengerData, notes: e.target.value })}
                placeholder="Notes additionnelles..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleAddPassenger}>
                Ajouter
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifier voyageur */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le voyageur</DialogTitle>
            <DialogDescription>
              {selectedPassenger?.passengerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nom complet</Label>
              <Input
                value={editData.passengerName}
                onChange={(e) => setEditData({ ...editData, passengerName: e.target.value })}
              />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input
                value={editData.passengerPhone}
                onChange={(e) => setEditData({ ...editData, passengerPhone: e.target.value })}
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={editData.passengerEmail}
                onChange={(e) => setEditData({ ...editData, passengerEmail: e.target.value })}
              />
            </div>
            <div>
              <Label>Raison de la modification *</Label>
              <Textarea
                value={editData.modificationReason}
                onChange={(e) => setEditData({ ...editData, modificationReason: e.target.value })}
                placeholder="Pourquoi modifiez-vous ce voyageur ?"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleUpdatePassenger}>
                Enregistrer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Transférer voyageur */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transférer le voyageur</DialogTitle>
            <DialogDescription>
              {selectedPassenger?.passengerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Trajet de destination *</Label>
              <Select
                value={transferData.toTripId}
                onValueChange={(value) => setTransferData({ ...transferData, toTripId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir le trajet" />
                </SelectTrigger>
                <SelectContent>
                  {trips.filter(t => t.id !== selectedTrip?.id).map((trip) => (
                    <SelectItem key={trip.id} value={trip.id}>
                      {trip.departure} → {trip.arrival} - {new Date(trip.departureTime).toLocaleDateString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Raison du transfert *</Label>
              <Textarea
                value={transferData.modificationReason}
                onChange={(e) => setTransferData({ ...transferData, modificationReason: e.target.value })}
                placeholder="Pourquoi transférez-vous ce voyageur ?"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowTransferDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleTransferPassenger}>
                Transférer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
