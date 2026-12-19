/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { PowerLossProvider } from './context/PowerLossContext';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { AlertsPage } from './pages/AlertsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AnomalyDetectionPage } from './pages/AnomalyDetectionPage';
import { DashboardPage } from './pages/DashboardPage';
import { DatasetUploadPage } from './pages/DatasetUploadPage';
import { ExplainableAiPage } from './pages/ExplainableAiPage';
import { LandingPage } from './pages/LandingPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function withDashboardLayout(node: React.ReactNode) {
  return <AppLayout>{node}</AppLayout>;
}

export default function App() {
  return (
    <PowerLossProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={withDashboardLayout(<DashboardPage />)} />
          <Route path="/monitoring" element={withDashboardLayout(<LiveMonitoringPage />)} />
          <Route
            path="/anomaly-detection"
            element={withDashboardLayout(<AnomalyDetectionPage />)}
          />
          <Route
            path="/explainable-ai"
            element={withDashboardLayout(<ExplainableAiPage />)}
          />
          <Route path="/analytics" element={withDashboardLayout(<AnalyticsPage />)} />
          <Route path="/upload" element={withDashboardLayout(<DatasetUploadPage />)} />
          <Route path="/alerts" element={withDashboardLayout(<AlertsPage />)} />
          <Route path="/reports" element={withDashboardLayout(<ReportsPage />)} />
          <Route path="/settings" element={withDashboardLayout(<SettingsPage />)} />
          <Route path="/about" element={withDashboardLayout(<AboutProjectPage />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PowerLossProvider>
  );
}
