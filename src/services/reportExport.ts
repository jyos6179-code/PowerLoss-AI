import jsPDF from 'jspdf';
import Papa from 'papaparse';
import {
  AlertItem,
  AnomalyDetectionResult,
  ElectricalReading,
  ReportType,
} from '../types/powerloss';
import { EnergyAnalyticsSummary } from './energyAnalytics';

export function exportReadingsCsv(
  readings: ElectricalReading[],
  detections?: Map<string, AnomalyDetectionResult>,
  fileName = 'powerloss_ai_export.csv'
): void {
  const rows = readings.map((r) => {
    const det = detections?.get(r.id);
    return {
      timestamp: r.timestamp,
      voltage_v: r.voltage,
      current_a: r.current,
      power_kw: r.power,
      energy_kwh: r.energy,
      power_factor: r.powerFactor,
      temperature_c: r.temperature,
      expected_baseline_kwh: r.expectedBaselineEnergy ?? '',
      anomaly_label: det ? det.anomalyLabel : 'N/A',
      anomaly_score: det ? det.anomalyScore : 'N/A',
      operating_condition: det ? det.operatingCondition : 'N/A',
      severity: det ? det.severity : 'N/A',
    };
  });

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTextFile(content: string, fileName: string, mime = 'text/csv;charset=utf-8;'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportPdf(params: {
  reportType: ReportType;
  tariffInrPerKwh: number;
  analytics: EnergyAnalyticsSummary;
  readings: ElectricalReading[];
  alerts: AlertItem[];
  latestDetection: AnomalyDetectionResult | null;
}): void {
  const { reportType, tariffInrPerKwh, analytics, readings, alerts, latestDetection } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  // Header band
  doc.setFillColor(7, 20, 38);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(25, 185, 232);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('PowerLoss AI', 40, 36);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(reportType, 40, 56);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString()} | DEMO DATA - NOT CONNECTED TO PHYSICAL SENSORS`, 40, 74);

  y = 116;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Executive Energy & Cost Summary', 40, y);
  y += 18;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const summaryLines = [
    `Electricity Tariff Configured: INR ${tariffInrPerKwh.toFixed(2)} / kWh`,
    `Observed Energy Consumption: ${analytics.totalObservedKwh !== null ? `${analytics.totalObservedKwh.toFixed(2)} kWh` : 'Insufficient baseline data'}`,
    `Expected Baseline Energy: ${analytics.expectedBaselineKwh !== null ? `${analytics.expectedBaselineKwh.toFixed(2)} kWh` : 'Insufficient baseline data'}`,
    `Estimated Excess Energy: ${analytics.excessEnergyKwh !== null ? `${analytics.excessEnergyKwh.toFixed(2)} kWh` : 'Insufficient baseline data'}`,
    `Estimated Excess Cost Wastage: ${analytics.estimatedExcessCostInr !== null ? `INR ${analytics.estimatedExcessCostInr.toFixed(2)}` : 'Insufficient baseline data'}`,
    `Estimated Potential Savings (Indicative): ${analytics.potentialSavingsInr !== null ? `INR ${analytics.potentialSavingsInr.toFixed(2)}` : 'Insufficient baseline data'}`,
  ];

  summaryLines.forEach((line) => {
    doc.text(line, 44, y);
    y += 16;
  });

  y += 10;
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Machine Learning Detection Snapshot', 40, y);
  y += 18;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  if (latestDetection) {
    doc.text(`Detection Result: ${latestDetection.anomalyLabel} (Score: ${latestDetection.anomalyScore.toFixed(3)})`, 44, y);
    y += 15;
    doc.text(`Operating Condition (Random Forest): ${latestDetection.operatingCondition} (${Math.round(latestDetection.conditionConfidence * 100)}% confidence)`, 44, y);
    y += 15;
    doc.text(`Model Engine: ${latestDetection.modelOrigin}`, 44, y);
    y += 15;
    latestDetection.plainLanguageSummary.slice(0, 3).forEach((s) => {
      const wrapped = doc.splitTextToSize(`- ${s}`, pageWidth - 88);
      doc.text(wrapped, 44, y);
      y += wrapped.length * 13;
    });
  } else {
    doc.text('No telemetry evaluated yet.', 44, y);
    y += 16;
  }

  y += 12;
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`3. Recent Alerts (${alerts.length} recorded)`, 40, y);
  y += 18;

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  alerts.slice(0, 6).forEach((a) => {
    if (y > 740) {
      doc.addPage();
      y = 48;
    }
    const headerLine = `[${a.severity.toUpperCase()}] ${a.id} | ${a.parameter} = ${a.observedValue} | Condition: ${a.operatingCondition} | Status: ${a.status}`;
    doc.setFont('helvetica', 'bold');
    doc.text(headerLine, 44, y);
    y += 13;
    doc.setFont('helvetica', 'normal');
    const expWrapped = doc.splitTextToSize(a.explanation, pageWidth - 92);
    doc.text(expWrapped, 50, y);
    y += expWrapped.length * 12 + 6;
  });

  y += 10;
  if (y > 740) {
    doc.addPage();
    y = 48;
  }
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`4. Sampled Readings (${readings.length} total points)`, 40, y);
  y += 16;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  readings.slice(-8).forEach((r) => {
    if (y > 760) {
      doc.addPage();
      y = 48;
    }
    doc.text(
      `${new Date(r.timestamp).toLocaleTimeString()} | ${r.voltage}V | ${r.current}A | ${r.power}kW | ${r.energy}kWh | PF ${r.powerFactor} | ${r.temperature}C`,
      44,
      y
    );
    y += 13;
  });

  // Disclaimer footer
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Disclaimer: PowerLoss AI is a decision-support and monitoring system. It does not replace certified electrical protection equipment or professional fault diagnosis.',
    40,
    805,
    { maxWidth: pageWidth - 80 }
  );

  const slug = reportType.toLowerCase().replace(/\s+/g, '_');
  doc.save(`powerloss_ai_${slug}.pdf`);
}
