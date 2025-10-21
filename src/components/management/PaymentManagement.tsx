/**
 * PaymentManagement - Interface de gestion des paiements
 * Karis Continental Back-Office - Admin Dashboard
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  CreditCard, 
  DollarSign, 
  Search, 
  Filter, 
  Download,
  Eye,
  Edit,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Calendar,
  TrendingUp,
  Clock
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { toast } from 'sonner';
import PaymentService from '../../services/PaymentService';
import { Payment, PaymentStats } from '../../types';

export const PaymentManagement: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);

  // État pour la mise à jour
  const [updateData, setUpdateData] = useState({
    status: '',
    amount: 0,
    transactionReference: '',
    failureReason: ''
  });

  useEffect(() => {
    loadPayments();
    loadStats();
  }, [statusFilter, methodFilter]);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const response = await PaymentService.getPayments({
        status: statusFilter !== 'all' ? statusFilter as Payment['status'] : undefined,
        method: methodFilter !== 'all' ? methodFilter as Payment['method'] : undefined,
        search: searchTerm || undefined
      });

      if (response.success && response.data) {
        setPayments(response.data);
      }
    } catch (error) {
      toast.error('Erreur lors du chargement des paiements');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await PaymentService.getPaymentStats();
      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Erreur chargement statistiques', error);
    }
  };

  const handleCompletePayment = async (paymentId: string) => {
    try {
      const response = await PaymentService.completePayment(paymentId);
      if (response.success) {
        toast.success('Paiement marqué comme complété');
        loadPayments();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors de la complétion du paiement');
    }
  };

  const handleFailPayment = async (paymentId: string, reason: string) => {
    try {
      const response = await PaymentService.failPayment(paymentId, reason);
      if (response.success) {
        toast.success('Paiement marqué comme échoué');
        loadPayments();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors du marquage du paiement');
    }
  };

  const handleUpdatePayment = async () => {
    if (!selectedPayment) return;

    try {
      const response = await PaymentService.updatePayment(selectedPayment.id, updateData);
      if (response.success) {
        toast.success('Paiement mis à jour avec succès');
        setShowUpdateDialog(false);
        loadPayments();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleExport = async () => {
    try {
      const blob = await PaymentService.exportPayments({
        status: statusFilter !== 'all' ? statusFilter as Payment['status'] : undefined
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `paiements_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      
      toast.success('Export terminé avec succès');
    } catch (error) {
      toast.error('Erreur lors de l\'export');
    }
  };

  const getStatusBadge = (status: Payment['status']) => {
    const variants: Record<Payment['status'], { variant: any; label: string }> = {
      'pending': { variant: 'secondary', label: 'En attente' },
      'processing': { variant: 'default', label: 'En cours' },
      'completed': { variant: 'default', label: 'Complété' },
      'failed': { variant: 'destructive', label: 'Échoué' },
      'cancelled': { variant: 'secondary', label: 'Annulé' },
      'refunded': { variant: 'secondary', label: 'Remboursé' },
      'partially-refunded': { variant: 'secondary', label: 'Partiellement remboursé' }
    };
    return <Badge variant={variants[status].variant}>{variants[status].label}</Badge>;
  };

  const getMethodLabel = (method: Payment['method']) => {
    const labels: Record<Payment['method'], string> = {
      'cash': 'Espèces',
      'mobile-money': 'Mobile Money',
      'card': 'Carte',
      'bank-transfer': 'Virement'
    };
    return labels[method];
  };

  const filteredPayments = payments.filter(payment =>
    searchTerm === '' ||
    payment.passengerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    payment.bookingReference.toLowerCase().includes(searchTerm.toLowerCase()) ||
    payment.transactionReference?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6">
      {/* Statistiques */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-600" />
                Montant Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.totalAmount.toLocaleString()} XAF</p>
              <p className="text-sm text-gray-500">{stats.totalPayments} paiements</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Complétés
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.completedPayments}</p>
              <p className="text-sm text-gray-500">paiements réussis</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-600" />
                En attente
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.pendingPayments}</p>
              <p className="text-sm text-gray-500">à traiter</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                Moyenne
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{Math.round(stats.averageTransactionAmount).toLocaleString()} XAF</p>
              <p className="text-sm text-gray-500">par transaction</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtres et actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Gestion des Paiements
          </CardTitle>
          <CardDescription>
            Gérez tous les paiements des voyageurs - modifications, complétion et remboursements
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
                <SelectItem value="pending">En attente</SelectItem>
                <SelectItem value="processing">En cours</SelectItem>
                <SelectItem value="completed">Complétés</SelectItem>
                <SelectItem value="failed">Échoués</SelectItem>
                <SelectItem value="refunded">Remboursés</SelectItem>
              </SelectContent>
            </Select>

            <Select value={methodFilter} onValueChange={setMethodFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Méthode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes méthodes</SelectItem>
                <SelectItem value="cash">Espèces</SelectItem>
                <SelectItem value="mobile-money">Mobile Money</SelectItem>
                <SelectItem value="card">Carte</SelectItem>
                <SelectItem value="bank-transfer">Virement</SelectItem>
              </SelectContent>
            </Select>

            <Button onClick={handleExport} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Exporter
            </Button>
          </div>

          {/* Table des paiements */}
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
                    <TableHead>Montant</TableHead>
                    <TableHead>Méthode</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                        Aucun paiement trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredPayments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-mono text-sm">
                          {payment.bookingReference}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p>{payment.passengerName}</p>
                            <p className="text-sm text-gray-500">{payment.passengerPhone}</p>
                          </div>
                        </TableCell>
                        <TableCell>{payment.amount.toLocaleString()} XAF</TableCell>
                        <TableCell>{getMethodLabel(payment.method)}</TableCell>
                        <TableCell>{getStatusBadge(payment.status)}</TableCell>
                        <TableCell>{new Date(payment.initiatedAt).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedPayment(payment);
                                setUpdateData({
                                  status: payment.status,
                                  amount: payment.amount,
                                  transactionReference: payment.transactionReference || '',
                                  failureReason: payment.failureReason || ''
                                });
                                setShowUpdateDialog(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {payment.status === 'pending' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleCompletePayment(payment.id)}
                              >
                                <CheckCircle className="h-4 w-4 text-green-600" />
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

      {/* Dialog de mise à jour */}
      <Dialog open={showUpdateDialog} onOpenChange={setShowUpdateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le paiement</DialogTitle>
            <DialogDescription>
              Référence: {selectedPayment?.bookingReference}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Statut</Label>
              <Select
                value={updateData.status}
                onValueChange={(value) => setUpdateData({ ...updateData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="processing">En cours</SelectItem>
                  <SelectItem value="completed">Complété</SelectItem>
                  <SelectItem value="failed">Échoué</SelectItem>
                  <SelectItem value="cancelled">Annulé</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Montant (XAF)</Label>
              <Input
                type="number"
                value={updateData.amount}
                onChange={(e) => setUpdateData({ ...updateData, amount: parseFloat(e.target.value) })}
              />
            </div>

            <div>
              <Label>Référence de transaction</Label>
              <Input
                value={updateData.transactionReference}
                onChange={(e) => setUpdateData({ ...updateData, transactionReference: e.target.value })}
                placeholder="Entrez la référence..."
              />
            </div>

            {updateData.status === 'failed' && (
              <div>
                <Label>Raison de l'échec</Label>
                <Textarea
                  value={updateData.failureReason}
                  onChange={(e) => setUpdateData({ ...updateData, failureReason: e.target.value })}
                  placeholder="Décrivez la raison..."
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowUpdateDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleUpdatePayment}>
                Enregistrer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
