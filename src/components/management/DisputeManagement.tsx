/**
 * DisputeManagement - Interface de gestion des litiges et résolutions
 * Karis Continental Back-Office - Admin Dashboard
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  AlertCircle,
  MessageSquare,
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  User,
  Clock,
  TrendingUp,
  Edit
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
import DisputeService from '../../services/DisputeService';
import { Dispute, DisputeStats } from '../../types';

export const DisputeManagement: React.FC = () => {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [stats, setStats] = useState<DisputeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);
  const [showResolveDialog, setShowResolveDialog] = useState(false);

  // État pour la résolution
  const [resolutionData, setResolutionData] = useState({
    action: 'full-refund' as any,
    actionDetails: '',
    compensationAmount: 0,
    notes: ''
  });

  useEffect(() => {
    loadDisputes();
    loadStats();
  }, [statusFilter, priorityFilter, typeFilter]);

  const loadDisputes = async () => {
    try {
      setLoading(true);
      const response = await DisputeService.getDisputes({
        status: statusFilter !== 'all' ? statusFilter as Dispute['status'] : undefined,
        priority: priorityFilter !== 'all' ? priorityFilter as Dispute['priority'] : undefined,
        type: typeFilter !== 'all' ? typeFilter as Dispute['type'] : undefined,
        search: searchTerm || undefined
      });

      if (response.success && response.data) {
        setDisputes(response.data);
      }
    } catch (error) {
      toast.error('Erreur lors du chargement des litiges');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await DisputeService.getDisputeStats();
      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Erreur chargement statistiques', error);
    }
  };

  const handleEscalate = async (disputeId: string) => {
    try {
      const response = await DisputeService.escalateDispute(disputeId, 'admin-1', 'Escalade manuelle');
      if (response.success) {
        toast.success('Litige escaladé avec succès');
        loadDisputes();
      }
    } catch (error) {
      toast.error('Erreur lors de l\'escalade');
    }
  };

  const handleUpdateStatus = async (disputeId: string, status: Dispute['status']) => {
    try {
      const response = await DisputeService.updateDisputeStatus(disputeId, status, 'admin-1');
      if (response.success) {
        toast.success('Statut mis à jour avec succès');
        loadDisputes();
      }
    } catch (error) {
      toast.error('Erreur lors de la mise à jour du statut');
    }
  };

  const handleResolve = async () => {
    if (!selectedDispute) return;

    try {
      const response = await DisputeService.resolveDispute(selectedDispute.id, {
        ...resolutionData,
        resolvedBy: 'admin-1'
      });
      
      if (response.success) {
        toast.success('Litige résolu avec succès');
        setShowResolveDialog(false);
        loadDisputes();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors de la résolution');
    }
  };

  const handleClose = async (disputeId: string) => {
    try {
      const response = await DisputeService.closeDispute(disputeId, 'admin-1');
      if (response.success) {
        toast.success('Litige fermé avec succès');
        loadDisputes();
      }
    } catch (error) {
      toast.error('Erreur lors de la fermeture');
    }
  };

  const getStatusBadge = (status: Dispute['status']) => {
    const variants: Record<Dispute['status'], { variant: any; label: string }> = {
      'open': { variant: 'secondary', label: 'Ouvert' },
      'investigating': { variant: 'default', label: 'En investigation' },
      'pending-info': { variant: 'secondary', label: 'En attente d\'infos' },
      'escalated': { variant: 'destructive', label: 'Escaladé' },
      'resolved': { variant: 'default', label: 'Résolu' },
      'closed': { variant: 'secondary', label: 'Fermé' },
      'rejected': { variant: 'secondary', label: 'Rejeté' }
    };
    return <Badge variant={variants[status].variant}>{variants[status].label}</Badge>;
  };

  const getPriorityBadge = (priority: Dispute['priority']) => {
    const colors: Record<Dispute['priority'], string> = {
      'low': 'bg-gray-100 text-gray-800',
      'medium': 'bg-blue-100 text-blue-800',
      'high': 'bg-orange-100 text-orange-800',
      'urgent': 'bg-red-100 text-red-800'
    };
    
    const labels: Record<Dispute['priority'], string> = {
      'low': 'Faible',
      'medium': 'Moyenne',
      'high': 'Haute',
      'urgent': 'Urgente'
    };
    
    return <Badge className={colors[priority]}>{labels[priority]}</Badge>;
  };

  const getTypeLabel = (type: Dispute['type']) => {
    const labels: Record<Dispute['type'], string> = {
      'payment-issue': 'Problème de paiement',
      'service-quality': 'Qualité de service',
      'cancellation-dispute': 'Litige d\'annulation',
      'refund-delay': 'Retard de remboursement',
      'overcharge': 'Surfacturation',
      'no-show': 'Non-présentation',
      'other': 'Autre'
    };
    return labels[type];
  };

  const filteredDisputes = disputes.filter(dispute =>
    searchTerm === '' ||
    dispute.passengerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dispute.bookingReference.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dispute.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6">
      {/* Statistiques */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                Total Litiges
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.totalDisputes}</p>
              <p className="text-sm text-gray-500">depuis le début</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                Ouverts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.openDisputes}</p>
              <p className="text-sm text-gray-500">à traiter</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Résolus
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.resolvedDisputes}</p>
              <p className="text-sm text-gray-500">fermés avec succès</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-purple-600" />
                Temps Moyen
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{Math.round(stats.averageResolutionTime)}h</p>
              <p className="text-sm text-gray-500">résolution</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtres et actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Gestion des Litiges
          </CardTitle>
          <CardDescription>
            Résolvez les litiges et problèmes des voyageurs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher par nom, référence..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="open">Ouverts</SelectItem>
                <SelectItem value="investigating">En investigation</SelectItem>
                <SelectItem value="escalated">Escaladés</SelectItem>
                <SelectItem value="resolved">Résolus</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Priorité" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes priorités</SelectItem>
                <SelectItem value="urgent">Urgente</SelectItem>
                <SelectItem value="high">Haute</SelectItem>
                <SelectItem value="medium">Moyenne</SelectItem>
                <SelectItem value="low">Faible</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                <SelectItem value="payment-issue">Paiement</SelectItem>
                <SelectItem value="service-quality">Service</SelectItem>
                <SelectItem value="cancellation-dispute">Annulation</SelectItem>
                <SelectItem value="refund-delay">Remboursement</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table des litiges */}
          <div className="border rounded-lg">
            {loading ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Référence</TableHead>
                    <TableHead>Passager</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Priorité</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDisputes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                        Aucun litige trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDisputes.map((dispute) => (
                      <TableRow key={dispute.id}>
                        <TableCell className="font-mono text-sm">
                          {dispute.bookingReference}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p>{dispute.passengerName}</p>
                            <p className="text-sm text-gray-500">{dispute.passengerPhone}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">{getTypeLabel(dispute.type)}</p>
                        </TableCell>
                        <TableCell>{getPriorityBadge(dispute.priority)}</TableCell>
                        <TableCell>{getStatusBadge(dispute.status)}</TableCell>
                        <TableCell>{new Date(dispute.openedAt).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {dispute.status === 'open' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleUpdateStatus(dispute.id, 'investigating')}
                                  title="Commencer l'investigation"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleEscalate(dispute.id)}
                                  title="Escalader"
                                >
                                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                                </Button>
                              </>
                            )}
                            {(dispute.status === 'investigating' || dispute.status === 'escalated') && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedDispute(dispute);
                                  setShowResolveDialog(true);
                                }}
                                title="Résoudre"
                              >
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              </Button>
                            )}
                            {dispute.status === 'resolved' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleClose(dispute.id)}
                                title="Fermer"
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            )}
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

      {/* Dialog de résolution */}
      <Dialog open={showResolveDialog} onOpenChange={setShowResolveDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Résoudre le litige</DialogTitle>
            <DialogDescription>
              Référence: {selectedDispute?.bookingReference} - {selectedDispute?.passengerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedDispute && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p><strong>Sujet:</strong> {selectedDispute.subject}</p>
                <p className="mt-2"><strong>Description:</strong></p>
                <p className="text-sm text-gray-700">{selectedDispute.description}</p>
              </div>
            )}

            <div>
              <Label>Action de résolution</Label>
              <Select
                value={resolutionData.action}
                onValueChange={(value) => setResolutionData({ ...resolutionData, action: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full-refund">Remboursement complet</SelectItem>
                  <SelectItem value="partial-refund">Remboursement partiel</SelectItem>
                  <SelectItem value="voucher">Bon d'achat</SelectItem>
                  <SelectItem value="free-trip">Trajet gratuit</SelectItem>
                  <SelectItem value="apology">Excuses</SelectItem>
                  <SelectItem value="no-action">Aucune action</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(resolutionData.action === 'partial-refund' || resolutionData.action === 'voucher') && (
              <div>
                <Label>Montant de compensation (XAF)</Label>
                <Input
                  type="number"
                  value={resolutionData.compensationAmount}
                  onChange={(e) => setResolutionData({ 
                    ...resolutionData, 
                    compensationAmount: parseFloat(e.target.value) 
                  })}
                />
              </div>
            )}

            <div>
              <Label>Détails de l'action</Label>
              <Textarea
                value={resolutionData.actionDetails}
                onChange={(e) => setResolutionData({ ...resolutionData, actionDetails: e.target.value })}
                placeholder="Décrivez l'action prise..."
                rows={4}
              />
            </div>

            <div>
              <Label>Notes internes (optionnel)</Label>
              <Textarea
                value={resolutionData.notes}
                onChange={(e) => setResolutionData({ ...resolutionData, notes: e.target.value })}
                placeholder="Notes pour l'équipe..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowResolveDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleResolve}>
                Résoudre le litige
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
