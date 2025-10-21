/**
 * AccessControlManagement - Interface de contrôle d'accès agents/chauffeurs
 * Karis Continental Back-Office - Admin Dashboard
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck,
  Lock,
  Unlock,
  UserX,
  UserCheck,
  Search,
  Filter,
  Download,
  Eye,
  Activity,
  AlertTriangle,
  Loader2,
  Clock,
  Users,
  TrendingUp,
  UserPlus,
  Copy,
  Link,
  CheckCircle,
  XCircle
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
import { Switch } from '../../../components/ui/switch';
import { toast } from 'sonner';
import AccessControlService from '../../services/AccessControlService';
import { AccessControl, AccessControlStats } from '../../types';

// Instancier le service
const accessControlService = AccessControlService;

export const AccessControlManagement: React.FC = () => {
  const [accessControls, setAccessControls] = useState<AccessControl[]>([]);
  const [stats, setStats] = useState<AccessControlStats | null>(null);
  const [activeUsers, setActiveUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<AccessControl | null>(null);
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showCreateEmployeeDialog, setShowCreateEmployeeDialog] = useState(false);
  const [showCredentialsDialog, setShowCredentialsDialog] = useState(false);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [generatedCredentials, setGeneratedCredentials] = useState<{
    username: string;
    password: string;
    role: 'agent' | 'driver';
    loginUrl: string;
  } | null>(null);

  // État pour suspension
  const [suspendData, setSuspendData] = useState({
    reason: '',
    expiresAt: '',
    notes: ''
  });

  // État pour blocage
  const [blockData, setBlockData] = useState({
    reason: '',
    notes: ''
  });

  // État pour création d'employé
  const [newEmployeeData, setNewEmployeeData] = useState({
    role: 'agent' as 'agent' | 'driver',
    fullName: '',
    email: '',
    phone: ''
  });

  useEffect(() => {
    loadAccessControls();
    loadStats();
    loadActiveUsers();
  }, [roleFilter, statusFilter]);

  const loadAccessControls = async () => {
    try {
      setLoading(true);
      const response = await accessControlService.getAccessControls({
        userRole: roleFilter !== 'all' ? roleFilter as 'agent' | 'driver' : undefined,
        accessStatus: statusFilter !== 'all' ? statusFilter as AccessControl['accessStatus'] : undefined,
        search: searchTerm || undefined
      });

      if (response.success && response.data) {
        // S'assurer que data est bien un tableau
        setAccessControls(Array.isArray(response.data) ? response.data : []);
      } else {
        setAccessControls([]);
      }
    } catch (error) {
      console.error('Erreur chargement contrôles', error);
      toast.error('Erreur lors du chargement des contrôles d\'accès');
      setAccessControls([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await accessControlService.getAccessControlStats();
      if (response.success && response.data) {
        setStats(response.data);
      } else {
        // Stats par défaut en cas d'erreur
        setStats({
          totalUsers: 0,
          activeUsers: 0,
          suspendedUsers: 0,
          blockedUsers: 0,
          agentCount: 0,
          driverCount: 0,
          recentLoginCount: 0
        });
      }
    } catch (error) {
      console.error('Erreur chargement statistiques', error);
    }
  };

  const loadActiveUsers = async () => {
    try {
      const response = await accessControlService.getActiveUsers();
      if (response.success && response.data) {
        // S'assurer que data est bien un tableau
        setActiveUsers(Array.isArray(response.data) ? response.data : []);
      } else {
        setActiveUsers([]);
      }
    } catch (error) {
      console.error('Erreur chargement utilisateurs actifs', error);
      setActiveUsers([]);
    }
  };

  const loadLoginHistory = async (userId: string) => {
    try {
      const response = await accessControlService.getLoginHistory(userId);
      if (response.success && response.data) {
        setLoginHistory(response.data);
      }
    } catch (error) {
      toast.error('Erreur lors du chargement de l\'historique');
    }
  };

  const handleActivate = async (userId: string) => {
    try {
      const response = await accessControlService.activateUserAccess(userId, 'admin-1');
      if (response.success) {
        toast.success('Accès activé avec succès');
        loadAccessControls();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors de l\'activation');
    }
  };

  const handleSuspend = async () => {
    if (!selectedUser) return;

    try {
      const response = await accessControlService.suspendUserAccess(selectedUser.userId, {
        adminId: 'admin-1',
        reason: suspendData.reason,
        expiresAt: suspendData.expiresAt ? new Date(suspendData.expiresAt) : undefined,
        notes: suspendData.notes
      });

      if (response.success) {
        toast.success('Accès suspendu avec succès');
        setShowSuspendDialog(false);
        loadAccessControls();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors de la suspension');
    }
  };

  const handleBlock = async () => {
    if (!selectedUser) return;

    try {
      const response = await accessControlService.blockUserAccess(selectedUser.userId, {
        adminId: 'admin-1',
        reason: blockData.reason,
        notes: blockData.notes
      });

      if (response.success) {
        toast.success('Accès bloqué avec succès');
        setShowBlockDialog(false);
        loadAccessControls();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors du blocage');
    }
  };

  const handleUnblock = async (userId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir débloquer cet utilisateur ?')) return;

    try {
      const response = await accessControlService.unblockUserAccess(userId, 'admin-1');
      if (response.success) {
        toast.success('Accès débloqué avec succès');
        loadAccessControls();
        loadStats();
      }
    } catch (error) {
      toast.error('Erreur lors du déblocage');
    }
  };

  const handleForceLogout = async (userId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir déconnecter cet utilisateur ?')) return;

    try {
      const response = await accessControlService.forceLogout(userId, 'admin-1', 'Déconnexion forcée par admin');
      if (response.success) {
        toast.success('Utilisateur déconnecté avec succès');
        loadActiveUsers();
      }
    } catch (error) {
      toast.error('Erreur lors de la déconnexion');
    }
  };

  const handleResetLoginAttempts = async (userId: string) => {
    try {
      const response = await accessControlService.resetLoginAttempts(userId, 'admin-1');
      if (response.success) {
        toast.success('Tentatives de connexion réinitialisées');
        loadAccessControls();
      }
    } catch (error) {
      toast.error('Erreur lors de la réinitialisation');
    }
  };

  const generateUsername = (fullName: string, role: 'agent' | 'driver'): string => {
    const prefix = role === 'agent' ? 'AG' : 'DR';
    const namePart = fullName
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0))
      .join('');
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}${namePart}${randomNumber}`;
  };

  const generatePassword = (): string => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$%';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  const getLoginUrl = (role: 'agent' | 'driver'): string => {
    const baseUrl = window.location.origin;
    return role === 'agent' 
      ? `${baseUrl}/?login=agent`
      : `${baseUrl}/?login=driver`;
  };

  const handleCreateEmployee = async () => {
    if (!newEmployeeData.fullName || !newEmployeeData.phone) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      // Générer les identifiants
      const username = generateUsername(newEmployeeData.fullName, newEmployeeData.role);
      const password = generatePassword();
      const loginUrl = getLoginUrl(newEmployeeData.role);

      // Créer l'employé via l'API (simulation)
      const response = await accessControlService.create({
        userName: newEmployeeData.fullName,
        userEmail: newEmployeeData.email || `${username}@kariscontinental.ga`,
        userPhone: newEmployeeData.phone,
        userRole: newEmployeeData.role,
        accessStatus: 'active',
        username: username,
        password: password,
        permissions: [],
        restrictions: [],
        loginAttempts: 0,
        createdBy: 'admin-1',
        createdAt: new Date()
      } as any);

      if (response.success) {
        // Stocker les identifiants pour affichage
        setGeneratedCredentials({
          username,
          password,
          role: newEmployeeData.role,
          loginUrl
        });

        toast.success(`${newEmployeeData.role === 'agent' ? 'Agent' : 'Chauffeur'} créé avec succès`);
        setShowCreateEmployeeDialog(false);
        setShowCredentialsDialog(true);
        loadAccessControls();
        loadStats();

        // Réinitialiser le formulaire
        setNewEmployeeData({
          role: 'agent',
          fullName: '',
          email: '',
          phone: ''
        });
      }
    } catch (error) {
      console.error('Erreur création employé', error);
      toast.error('Erreur lors de la création de l\'employé');
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copié dans le presse-papier`);
  };

  const getStatusBadge = (status: AccessControl['accessStatus']) => {
    const variants: Record<AccessControl['accessStatus'], { variant: any; label: string; icon: any }> = {
      'active': { variant: 'default', label: 'Actif', icon: UserCheck },
      'suspended': { variant: 'secondary', label: 'Suspendu', icon: Clock },
      'blocked': { variant: 'destructive', label: 'Bloqué', icon: UserX },
      'pending': { variant: 'secondary', label: 'En attente', icon: AlertTriangle }
    };
    const { variant, label, icon: Icon } = variants[status];
    return (
      <Badge variant={variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {label}
      </Badge>
    );
  };

  const getRoleBadge = (role: 'agent' | 'driver') => {
    const colors: Record<'agent' | 'driver', string> = {
      'agent': 'bg-blue-100 text-blue-800',
      'driver': 'bg-green-100 text-green-800'
    };
    const labels: Record<'agent' | 'driver', string> = {
      'agent': 'Agent',
      'driver': 'Chauffeur'
    };
    return <Badge className={colors[role]}>{labels[role]}</Badge>;
  };

  const filteredAccessControls = accessControls.filter(ac =>
    searchTerm === '' ||
    ac.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ac.userEmail.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6">
      {/* Statistiques */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                Total Utilisateurs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.totalUsers}</p>
              <p className="text-sm text-gray-500">
                {stats.agentsCount} agents, {stats.driversCount} chauffeurs
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-green-600" />
                Actifs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.activeUsers}</p>
              <p className="text-sm text-gray-500">accès autorisé</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-600" />
                Suspendus
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.suspendedUsers}</p>
              <p className="text-sm text-gray-500">temporairement</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <UserX className="h-4 w-4 text-red-600" />
                Bloqués
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl">{stats.blockedUsers}</p>
              <p className="text-sm text-gray-500">définitivement</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Utilisateurs actifs en temps réel */}
      {activeUsers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-600" />
              Utilisateurs Connectés ({activeUsers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeUsers.slice(0, 6).map((user) => (
                <div key={user.userId} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p>{user.userName}</p>
                    <p className="text-sm text-gray-500">{user.userRole}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleForceLogout(user.userId)}
                  >
                    <UserX className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gestion des accès */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" />
                Contrôle d'Accès
              </CardTitle>
              <CardDescription>
                Gérez les permissions de connexion des agents et chauffeurs
              </CardDescription>
            </div>
            <Button
              onClick={() => setShowCreateEmployeeDialog(true)}
              style={{ backgroundColor: '#C03618' }}
              className="text-white hover:opacity-90"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Créer un employé
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher par nom ou email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les rôles</SelectItem>
                <SelectItem value="agent">Agents</SelectItem>
                <SelectItem value="driver">Chauffeurs</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="active">Actifs</SelectItem>
                <SelectItem value="suspended">Suspendus</SelectItem>
                <SelectItem value="blocked">Bloqués</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table des contrôles d'accès */}
          <div className="border rounded-lg">
            {loading ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Dernière connexion</TableHead>
                    <TableHead>Tentatives</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAccessControls.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        Aucun utilisateur trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAccessControls.map((ac) => (
                      <TableRow key={ac.id}>
                        <TableCell>
                          <div>
                            <p>{ac.userName}</p>
                            <p className="text-sm text-gray-500">{ac.userEmail}</p>
                          </div>
                        </TableCell>
                        <TableCell>{getRoleBadge(ac.userRole)}</TableCell>
                        <TableCell>{getStatusBadge(ac.accessStatus)}</TableCell>
                        <TableCell>
                          {ac.lastLogin ? (
                            <span className="text-sm">
                              {new Date(ac.lastLogin).toLocaleDateString()}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">Jamais</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {ac.loginAttempts > 0 ? (
                            <Badge variant="destructive">{ac.loginAttempts}</Badge>
                          ) : (
                            <span className="text-sm text-gray-400">0</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedUser(ac);
                                loadLoginHistory(ac.userId);
                                setShowHistoryDialog(true);
                              }}
                              title="Voir l'historique"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            
                            {ac.accessStatus === 'active' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setSelectedUser(ac);
                                    setShowSuspendDialog(true);
                                  }}
                                  title="Suspendre"
                                >
                                  <Clock className="h-4 w-4 text-orange-600" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setSelectedUser(ac);
                                    setShowBlockDialog(true);
                                  }}
                                  title="Bloquer"
                                >
                                  <Lock className="h-4 w-4 text-red-600" />
                                </Button>
                              </>
                            )}
                            
                            {ac.accessStatus === 'suspended' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleActivate(ac.userId)}
                                title="Activer"
                              >
                                <Unlock className="h-4 w-4 text-green-600" />
                              </Button>
                            )}
                            
                            {ac.accessStatus === 'blocked' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleUnblock(ac.userId)}
                                title="Débloquer"
                              >
                                <Unlock className="h-4 w-4 text-green-600" />
                              </Button>
                            )}

                            {ac.loginAttempts > 0 && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleResetLoginAttempts(ac.userId)}
                                title="Réinitialiser tentatives"
                              >
                                <Activity className="h-4 w-4 text-blue-600" />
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

      {/* Dialog Suspendre */}
      <Dialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspendre l'accès</DialogTitle>
            <DialogDescription>
              {selectedUser?.userName} - {selectedUser?.userEmail}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Raison de la suspension *</Label>
              <Textarea
                value={suspendData.reason}
                onChange={(e) => setSuspendData({ ...suspendData, reason: e.target.value })}
                placeholder="Expliquez pourquoi vous suspendez cet utilisateur..."
                rows={3}
              />
            </div>
            <div>
              <Label>Date d'expiration (optionnel)</Label>
              <Input
                type="datetime-local"
                value={suspendData.expiresAt}
                onChange={(e) => setSuspendData({ ...suspendData, expiresAt: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Laissez vide pour une suspension indéfinie
              </p>
            </div>
            <div>
              <Label>Notes internes (optionnel)</Label>
              <Textarea
                value={suspendData.notes}
                onChange={(e) => setSuspendData({ ...suspendData, notes: e.target.value })}
                placeholder="Notes pour l'équipe..."
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSuspendDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleSuspend} variant="destructive">
                Suspendre
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Bloquer */}
      <Dialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bloquer définitivement l'accès</DialogTitle>
            <DialogDescription>
              {selectedUser?.userName} - {selectedUser?.userEmail}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">
                ⚠️ Cette action bloquera définitivement l'accès de cet utilisateur. Il ne pourra plus se connecter.
              </p>
            </div>
            <div>
              <Label>Raison du blocage *</Label>
              <Textarea
                value={blockData.reason}
                onChange={(e) => setBlockData({ ...blockData, reason: e.target.value })}
                placeholder="Expliquez pourquoi vous bloquez cet utilisateur..."
                rows={3}
              />
            </div>
            <div>
              <Label>Notes internes (optionnel)</Label>
              <Textarea
                value={blockData.notes}
                onChange={(e) => setBlockData({ ...blockData, notes: e.target.value })}
                placeholder="Notes pour l'équipe..."
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowBlockDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleBlock} variant="destructive">
                Bloquer définitivement
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Historique */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Historique de connexion</DialogTitle>
            <DialogDescription>
              {selectedUser?.userName} - {selectedUser?.userEmail}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {loginHistory.length === 0 ? (
              <p className="text-center py-8 text-gray-500">Aucun historique disponible</p>
            ) : (
              loginHistory.map((entry, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="text-sm">
                      {new Date(entry.timestamp).toLocaleString()}
                    </p>
                    {entry.ipAddress && (
                      <p className="text-xs text-gray-500">IP: {entry.ipAddress}</p>
                    )}
                  </div>
                  <div>
                    {entry.success ? (
                      <Badge variant="default">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Succès
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <XCircle className="h-3 w-3 mr-1" />
                        Échec
                      </Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Créer un employé */}
      <Dialog open={showCreateEmployeeDialog} onOpenChange={setShowCreateEmployeeDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" style={{ color: '#C03618' }} />
              Créer un Employé
            </DialogTitle>
            <DialogDescription>
              Créez un compte agent ou chauffeur avec génération automatique des identifiants
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Type d'employé *</Label>
              <Select 
                value={newEmployeeData.role} 
                onValueChange={(value: 'agent' | 'driver') => 
                  setNewEmployeeData({ ...newEmployeeData, role: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="agent">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Agent / Contrôleur
                    </div>
                  </SelectItem>
                  <SelectItem value="driver">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4" />
                      Chauffeur
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Nom complet *</Label>
              <Input
                value={newEmployeeData.fullName}
                onChange={(e) => setNewEmployeeData({ ...newEmployeeData, fullName: e.target.value })}
                placeholder="Ex: Jean Dupont"
              />
            </div>

            <div>
              <Label>Téléphone *</Label>
              <Input
                value={newEmployeeData.phone}
                onChange={(e) => setNewEmployeeData({ ...newEmployeeData, phone: e.target.value })}
                placeholder="+241 06 12 34 56"
              />
            </div>

            <div>
              <Label>Email *</Label>
              <Input
                type="email"
                value={newEmployeeData.email}
                onChange={(e) => setNewEmployeeData({ ...newEmployeeData, email: e.target.value })}
                placeholder="employé@kariscontinental.ga"
              />
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                ℹ️ Les identifiants de connexion (nom d'utilisateur et mot de passe) seront générés automatiquement et affichés après la création.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowCreateEmployeeDialog(false)}
              >
                Annuler
              </Button>
              <Button 
                onClick={handleCreateEmployee}
                style={{ backgroundColor: '#C03618' }}
                className="text-white hover:opacity-90"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Créer l'employé
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Identifiants générés */}
      <Dialog open={showCredentialsDialog} onOpenChange={setShowCredentialsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Employé créé avec succès
            </DialogTitle>
            <DialogDescription>
              Identifiants de connexion et lien d'accès
            </DialogDescription>
          </DialogHeader>
          
          {generatedCredentials && (
            <div className="space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  ✅ Le compte {generatedCredentials.role === 'agent' ? 'agent' : 'chauffeur'} a été créé. 
                  Fournissez ces informations à l'employé pour qu'il puisse se connecter.
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-4 border rounded-lg bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm">Nom d'utilisateur</Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(generatedCredentials.username, 'Nom d\'utilisateur')}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="font-mono bg-white p-2 rounded border">
                    {generatedCredentials.username}
                  </p>
                </div>

                <div className="p-4 border rounded-lg bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm">Mot de passe</Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(generatedCredentials.password, 'Mot de passe')}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="font-mono bg-white p-2 rounded border">
                    {generatedCredentials.password}
                  </p>
                </div>

                <div className="p-4 border rounded-lg bg-blue-50 border-blue-200">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm flex items-center gap-2">
                      <Link className="h-4 w-4" />
                      Lien de connexion {generatedCredentials.role === 'agent' ? 'Agent' : 'Chauffeur'}
                    </Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(generatedCredentials.loginUrl, 'Lien de connexion')}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="font-mono text-sm bg-white p-2 rounded border break-all">
                    {generatedCredentials.loginUrl}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <p className="text-sm text-orange-800">
                  ⚠️ <strong>Important :</strong> Conservez ces identifiants en lieu sûr. 
                  Le mot de passe ne sera plus affiché après la fermeture de cette fenêtre.
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button 
                  onClick={() => {
                    const text = `
Identifiants de connexion Karis Continental
==========================================

Rôle: ${generatedCredentials.role === 'agent' ? 'Agent / Contrôleur' : 'Chauffeur'}
Nom d'utilisateur: ${generatedCredentials.username}
Mot de passe: ${generatedCredentials.password}

Lien de connexion:
${generatedCredentials.loginUrl}

Conservez ces informations en lieu sûr.
                    `.trim();
                    copyToClipboard(text, 'Toutes les informations');
                  }}
                  variant="outline"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Tout copier
                </Button>
                <Button 
                  onClick={() => setShowCredentialsDialog(false)}
                  style={{ backgroundColor: '#C03618' }}
                  className="text-white hover:opacity-90"
                >
                  Fermer
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
