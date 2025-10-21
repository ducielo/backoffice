// Service spécialisé pour la génération de rapports

import { BaseService } from './BaseService';
import { Report, ApiResponse } from '../types';

export class ReportService extends BaseService<Report> {
  constructor() {
    super('/reports');
  }

  // ===========================================
  // GÉNÉRATION DE RAPPORTS
  // ===========================================

  async generate(type: string, parameters: Record<string, any>): Promise<ApiResponse<Report>> {
    const errors = this.validateRequired({ type }, ['type']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    const validTypes = [
      'daily', 'weekly', 'monthly', 'yearly', 'custom',
      'financial', 'operational', 'customer', 'vehicle_performance',
      'driver_performance', 'route_analysis', 'occupancy', 'revenue'
    ];

    if (!validTypes.includes(type)) {
      return { success: false, errors: ['Type de rapport invalide'] };
    }

    return this.request<Report>('POST', `${this.endpoint}/generate`, { type, parameters });
  }

  // ===========================================
  // RAPPORTS FINANCIERS
  // ===========================================

  async generateFinancialReport(params: {
    startDate: Date;
    endDate: Date;
    includeProjections?: boolean;
    currency?: string;
    groupBy?: 'day' | 'week' | 'month';
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      includeProjections: params.includeProjections || false,
      currency: params.currency || 'XAF',
      groupBy: params.groupBy || 'day'
    };

    return this.generate('financial', parameters);
  }

  async generateRevenueReport(params: {
    startDate: Date;
    endDate: Date;
    routeId?: string;
    vehicleId?: string;
    breakdown?: 'route' | 'vehicle' | 'driver' | 'payment_method';
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      routeId: params.routeId,
      vehicleId: params.vehicleId,
      breakdown: params.breakdown
    };

    return this.generate('revenue', parameters);
  }

  async generateProfitabilityReport(params: {
    period: 'month' | 'quarter' | 'year';
    includeForecasts?: boolean;
    routeComparison?: boolean;
  }): Promise<ApiResponse<Report>> {
    return this.generate('profitability', params);
  }

  // ===========================================
  // RAPPORTS OPÉRATIONNELS
  // ===========================================

  async generateOperationalReport(params: {
    startDate: Date;
    endDate: Date;
    includeKPIs?: boolean;
    includeIssues?: boolean;
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      includeKPIs: params.includeKPIs !== false,
      includeIssues: params.includeIssues !== false
    };

    return this.generate('operational', parameters);
  }

  async generateOccupancyReport(params: {
    startDate: Date;
    endDate: Date;
    routeId?: string;
    vehicleId?: string;
    analysisLevel?: 'trip' | 'route' | 'vehicle' | 'overall';
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      routeId: params.routeId,
      vehicleId: params.vehicleId,
      analysisLevel: params.analysisLevel || 'overall'
    };

    return this.generate('occupancy', parameters);
  }

  async generatePerformanceReport(params: {
    period: string;
    entity: 'drivers' | 'vehicles' | 'routes';
    metrics: string[];
    topN?: number;
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      period: params.period,
      entity: params.entity,
      metrics: params.metrics,
      topN: params.topN || 10
    };

    return this.generate(`${params.entity}_performance`, parameters);
  }

  // ===========================================
  // RAPPORTS CLIENTS ET MARKETING
  // ===========================================

  async generateCustomerReport(params: {
    startDate: Date;
    endDate: Date;
    analysisType: 'behavior' | 'satisfaction' | 'segmentation' | 'retention';
    includePersonalData?: boolean;
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      analysisType: params.analysisType,
      includePersonalData: params.includePersonalData || false
    };

    return this.generate('customer', parameters);
  }

  async generateSatisfactionReport(params: {
    period: string;
    includeComments?: boolean;
    routeBreakdown?: boolean;
  }): Promise<ApiResponse<Report>> {
    return this.generate('satisfaction', params);
  }

  async generateMarketingReport(params: {
    campaigns?: string[];
    period: string;
    includeROI?: boolean;
  }): Promise<ApiResponse<Report>> {
    return this.generate('marketing', params);
  }

  // ===========================================
  // RAPPORTS SPÉCIALISÉS
  // ===========================================

  async generateRouteAnalysisReport(routeId: string, params: {
    startDate: Date;
    endDate: Date;
    includeCompetitorAnalysis?: boolean;
    includeOptimizationSuggestions?: boolean;
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      routeId,
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      includeCompetitorAnalysis: params.includeCompetitorAnalysis || false,
      includeOptimizationSuggestions: params.includeOptimizationSuggestions || false
    };

    return this.generate('route_analysis', parameters);
  }

  async generateMaintenanceReport(params: {
    startDate: Date;
    endDate: Date;
    vehicleId?: string;
    includeScheduled?: boolean;
    includeCosts?: boolean;
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      vehicleId: params.vehicleId,
      includeScheduled: params.includeScheduled !== false,
      includeCosts: params.includeCosts !== false
    };

    return this.generate('maintenance', parameters);
  }

  async generateSafetyReport(params: {
    startDate: Date;
    endDate: Date;
    includeIncidents?: boolean;
    includeTraining?: boolean;
    includeInspections?: boolean;
  }): Promise<ApiResponse<Report>> {
    const parameters = {
      startDate: this.formatDate(params.startDate),
      endDate: this.formatDate(params.endDate),
      includeIncidents: params.includeIncidents !== false,
      includeTraining: params.includeTraining !== false,
      includeInspections: params.includeInspections !== false
    };

    return this.generate('safety', parameters);
  }

  // ===========================================
  // RAPPORTS AUTOMATIQUES ET PROGRAMMÉS
  // ===========================================

  async scheduleReport(reportConfig: {
    type: string;
    parameters: Record<string, any>;
    schedule: {
      frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
      time: string; // HH:MM
      dayOfWeek?: number; // 0-6 pour weekly
      dayOfMonth?: number; // 1-31 pour monthly
    };
    recipients: string[];
    format: 'pdf' | 'excel' | 'csv';
    enabled: boolean;
  }): Promise<ApiResponse<any>> {
    const errors = this.validateRequired(reportConfig, [
      'type', 'parameters', 'schedule', 'recipients', 'format'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation des destinataires
    for (const email of reportConfig.recipients) {
      if (!this.validateEmail(email)) {
        return { success: false, errors: [`Email invalide: ${email}`] };
      }
    }

    return this.request<any>('POST', `${this.endpoint}/schedule`, reportConfig);
  }

  async getScheduledReports(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/scheduled`);
  }

  async updateScheduledReport(scheduleId: string, config: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', `${this.endpoint}/scheduled/${scheduleId}`, config);
  }

  async deleteScheduledReport(scheduleId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/scheduled/${scheduleId}`);
  }

  async pauseScheduledReport(scheduleId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `${this.endpoint}/scheduled/${scheduleId}/pause`);
  }

  async resumeScheduledReport(scheduleId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `${this.endpoint}/scheduled/${scheduleId}/resume`);
  }

  // ===========================================
  // EXPORT ET PARTAGE
  // ===========================================

  async export(reportId: string, format: 'pdf' | 'excel' | 'csv' = 'pdf'): Promise<ApiResponse<Blob>> {
    try {
      const response = await fetch(`${this.baseUrl}${this.endpoint}/${reportId}/export?format=${format}`, {
        method: 'GET',
        headers: {
          'Authorization': this.getAuthToken(),
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      return { success: true, data: blob };
    } catch (error) {
      return this.handleError(error, 'export du rapport');
    }
  }

  private getAuthToken(): string {
    return localStorage.getItem('karis_auth_token') || '';
  }

  async share(reportId: string, shareConfig: {
    recipients: string[];
    subject?: string;
    message?: string;
    format: 'pdf' | 'excel' | 'csv';
    expiryDays?: number;
  }): Promise<ApiResponse<void>> {
    const errors = this.validateRequired(shareConfig, ['recipients', 'format']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation des destinataires
    for (const email of shareConfig.recipients) {
      if (!this.validateEmail(email)) {
        return { success: false, errors: [`Email invalide: ${email}`] };
      }
    }

    return this.request<void>('POST', `${this.endpoint}/${reportId}/share`, shareConfig);
  }

  async generateShareLink(reportId: string, expiryDays: number = 7): Promise<ApiResponse<{
    shareUrl: string;
    expiresAt: Date;
  }>> {
    return this.request<{
      shareUrl: string;
      expiresAt: Date;
    }>('POST', `${this.endpoint}/${reportId}/share-link`, { expiryDays });
  }

  async revokeShareLink(reportId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/${reportId}/share-link`);
  }

  // ===========================================
  // TEMPLATES ET PERSONNALISATION
  // ===========================================

  async createTemplate(template: {
    name: string;
    description?: string;
    type: string;
    parameters: Record<string, any>;
    layout?: any;
    isPublic?: boolean;
  }): Promise<ApiResponse<any>> {
    const errors = this.validateRequired(template, ['name', 'type', 'parameters']);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.request<any>('POST', `${this.endpoint}/templates`, template);
  }

  async getTemplates(type?: string): Promise<ApiResponse<any[]>> {
    const params = type ? `?type=${type}` : '';
    return this.request<any[]>('GET', `${this.endpoint}/templates${params}`);
  }

  async updateTemplate(templateId: string, updates: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', `${this.endpoint}/templates/${templateId}`, updates);
  }

  async deleteTemplate(templateId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/templates/${templateId}`);
  }

  async generateFromTemplate(templateId: string, parameters: Record<string, any>): Promise<ApiResponse<Report>> {
    return this.request<Report>('POST', `${this.endpoint}/templates/${templateId}/generate`, { parameters });
  }

  // ===========================================
  // ANALYSE ET INSIGHTS
  // ===========================================

  async getReportInsights(reportId: string): Promise<ApiResponse<{
    keyMetrics: any[];
    trends: any[];
    recommendations: string[];
    comparisons: any[];
  }>> {
    return this.request<{
      keyMetrics: any[];
      trends: any[];
      recommendations: string[];
      comparisons: any[];
    }>('GET', `${this.endpoint}/${reportId}/insights`);
  }

  async compareReports(reportIds: string[]): Promise<ApiResponse<any>> {
    if (reportIds.length < 2) {
      return { success: false, errors: ['Au moins 2 rapports sont nécessaires pour la comparaison'] };
    }

    return this.request<any>('POST', `${this.endpoint}/compare`, { reportIds });
  }

  async generateTrendAnalysis(params: {
    metric: string;
    period: string;
    granularity: 'daily' | 'weekly' | 'monthly';
    includeForecasts?: boolean;
  }): Promise<ApiResponse<any>> {
    return this.request<any>('POST', `${this.endpoint}/trend-analysis`, params);
  }

  // ===========================================
  // HISTORIQUE ET ARCHIVAGE
  // ===========================================

  async getReportHistory(params?: {
    type?: string;
    generatedBy?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<ApiResponse<Report[]>> {
    const queryParams = {
      type: params?.type,
      generatedBy: params?.generatedBy,
      startDate: params?.startDate ? this.formatDate(params.startDate) : undefined,
      endDate: params?.endDate ? this.formatDate(params.endDate) : undefined,
      limit: params?.limit || 50
    };
    const queryString = this.buildQueryString(queryParams);
    return this.request<Report[]>('GET', `${this.endpoint}/history${queryString}`);
  }

  async archiveReport(reportId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `${this.endpoint}/${reportId}/archive`);
  }

  async unarchiveReport(reportId: string): Promise<ApiResponse<void>> {
    return this.request<void>('PUT', `${this.endpoint}/${reportId}/unarchive`);
  }

  async getArchivedReports(params?: any): Promise<ApiResponse<Report[]>> {
    const queryString = this.buildQueryString(params || {});
    return this.request<Report[]>('GET', `${this.endpoint}/archived${queryString}`);
  }

  async deleteArchivedReport(reportId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/archived/${reportId}`);
  }

  // ===========================================
  // NOTIFICATIONS ET ALERTES
  // ===========================================

  async createReportAlert(alert: {
    name: string;
    metric: string;
    condition: 'above' | 'below' | 'equals' | 'percentage_change';
    threshold: number;
    frequency: 'realtime' | 'hourly' | 'daily';
    recipients: string[];
    enabled: boolean;
  }): Promise<ApiResponse<any>> {
    const errors = this.validateRequired(alert, [
      'name', 'metric', 'condition', 'threshold', 'frequency', 'recipients'
    ]);

    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Validation des destinataires
    for (const email of alert.recipients) {
      if (!this.validateEmail(email)) {
        return { success: false, errors: [`Email invalide: ${email}`] };
      }
    }

    return this.request<any>('POST', `${this.endpoint}/alerts`, alert);
  }

  async getReportAlerts(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('GET', `${this.endpoint}/alerts`);
  }

  async updateReportAlert(alertId: string, updates: any): Promise<ApiResponse<any>> {
    return this.request<any>('PUT', `${this.endpoint}/alerts/${alertId}`, updates);
  }

  async deleteReportAlert(alertId: string): Promise<ApiResponse<void>> {
    return this.request<void>('DELETE', `${this.endpoint}/alerts/${alertId}`);
  }

  async testReportAlert(alertId: string): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `${this.endpoint}/alerts/${alertId}/test`);
  }
}