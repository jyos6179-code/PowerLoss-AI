import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  Upload,
} from 'lucide-react';
import Papa from 'papaparse';
import {
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { generateSampleCsvContent } from '../data/mockBaselineData';
import { usePowerLoss } from '../hooks/usePowerLoss';
import { mlEngine } from '../services/mlEngine';
import { exportReadingsCsv, exportTextFile } from '../services/reportExport';
import {
  AnomalyDetectionResult,
  ElectricalReading,
  UploadedDatasetSummary,
} from '../types/powerloss';
import { formatDateTime, getStatusClasses } from '../utils/formatters';

const EXPECTED_COLUMNS = [
  'timestamp',
  'voltage',
  'current',
  'power',
  'energy',
  'power_factor',
  'temperature',
];

export const DatasetUploadPage: React.FC = () => {
  const { settings, addDataset, datasets, activeDatasetId, setActiveDatasetId, notify } =
    usePowerLoss();

  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [colMap, setColMap] = useState<Record<string, string>>({
    timestamp: 'timestamp',
    voltage: 'voltage',
    current: 'current',
    power: 'power',
    energy: 'energy',
    powerFactor: 'power_factor',
    temperature: 'temperature',
  });

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? datasets[0] ?? null,
    [datasets, activeDatasetId]
  );

  const handleFileChange = (file: File | null) => {
    setParseError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setParseError('Invalid file format. Please upload a valid .csv dataset file.');
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors && results.errors.length > 0 && results.data.length === 0) {
          setParseError(`CSV parse error: ${results.errors[0].message}`);
          return;
        }
        const headers = results.meta.fields ?? [];
        if (headers.length === 0 || results.data.length === 0) {
          setParseError('The uploaded CSV file contains no readable header or data rows.');
          return;
        }

        setFileName(file.name);
        setColumns(headers);
        setRawRows(results.data);

        // Auto-match column names flexibly
        const findMatch = (candidates: string[]) =>
          headers.find((h) => candidates.includes(h.trim().toLowerCase())) || '';

        setColMap({
          timestamp: findMatch(['timestamp', 'time', 'date', 'datetime']) || headers[0],
          voltage: findMatch(['voltage', 'voltage_v', 'v']),
          current: findMatch(['current', 'current_a', 'i', 'amps']),
          power: findMatch(['power', 'power_kw', 'kw']),
          energy: findMatch(['energy', 'energy_kwh', 'kwh']),
          powerFactor: findMatch(['power_factor', 'powerfactor', 'pf']),
          temperature: findMatch(['temperature', 'temp', 'temperature_c']),
        });
        notify(`Loaded "${file.name}" (${results.data.length} rows). Review mapping and run ML detection.`, 'info');
      },
      error: (err) => {
        setParseError(`Failed to read CSV file: ${err.message}`);
      },
    });
  };

  const missingColumns = useMemo(() => {
    if (columns.length === 0) return [];
    const lowerCols = columns.map((c) => c.trim().toLowerCase());
    return EXPECTED_COLUMNS.filter(
      (exp) => !lowerCols.some((c) => c.includes(exp.replace('_', '')) || c === exp)
    );
  }, [columns]);

  const missingValueStats = useMemo(() => {
    if (rawRows.length === 0) return 0;
    let missing = 0;
    rawRows.forEach((row) => {
      Object.values(colMap).forEach((mappedCol) => {
        if (mappedCol && (row[mappedCol] === undefined || String(row[mappedCol]).trim() === '')) {
          missing++;
        }
      });
    });
    return missing;
  }, [rawRows, colMap]);

  const handleRunCsvDetection = () => {
    if (rawRows.length === 0) {
      setParseError('Upload a CSV dataset before running anomaly detection.');
      return;
    }

    const toNum = (val: string | undefined): number | undefined => {
      if (val === undefined || val.trim() === '') return undefined;
      const n = Number(val);
      return Number.isFinite(n) ? n : undefined;
    };

    const parsedReadings: Partial<ElectricalReading>[] = rawRows.map((row, idx) => {
      const rawTs = colMap.timestamp ? row[colMap.timestamp] : undefined;
      const fallbackTs = new Date(Date.now() - (rawRows.length - idx) * 60000).toISOString();
      const validTs = rawTs && !Number.isNaN(Date.parse(rawTs)) ? rawTs : fallbackTs;

      return {
        id: `csv-${Date.now()}-${idx + 1}`,
        timestamp: validTs,
        voltage: toNum(colMap.voltage ? row[colMap.voltage] : undefined),
        current: toNum(colMap.current ? row[colMap.current] : undefined),
        power: toNum(colMap.power ? row[colMap.power] : undefined),
        energy: toNum(colMap.energy ? row[colMap.energy] : undefined),
        powerFactor: toNum(colMap.powerFactor ? row[colMap.powerFactor] : undefined),
        temperature: toNum(colMap.temperature ? row[colMap.temperature] : undefined),
        source: 'uploaded',
      };
    });

    const { preprocessing, results } = mlEngine.analyzeDataset(parsedReadings, settings);

    if (results.length === 0) {
      setParseError('All rows were filtered out as invalid during preprocessing. Verify column mapping.');
      return;
    }

    const summary: UploadedDatasetSummary = {
      id: `ds-${Date.now()}`,
      fileName: fileName || 'uploaded_dataset.csv',
      uploadedAt: new Date().toISOString(),
      rowCount: results.length,
      anomalyCount: results.filter((r) => r.detection.isAnomaly).length,
      columns,
      missingParameters: missingColumns,
      preprocessing,
      records: results,
    };

    addDataset(summary);
  };

  const handleDownloadSample = () => {
    const csv = generateSampleCsvContent();
    exportTextFile(csv, 'powerloss_ai_sample_dataset.csv');
    notify('Sample electrical CSV dataset downloaded.', 'success');
  };

  const handleDownloadProcessed = () => {
    if (!activeDataset) return;
    const detMap = new Map<string, AnomalyDetectionResult>();
    const list = activeDataset.records.map((r) => {
      detMap.set(r.reading.id, r.detection);
      return r.reading;
    });
    const outName = activeDataset.fileName.replace(/\.csv$/i, '') + '_analyzed.csv';
    exportReadingsCsv(list, detMap, outName);
    notify(`Exported "${outName}" with Isolation Forest labels and scores.`, 'success');
  };

  const scatterData = useMemo(() => {
    if (!activeDataset) return [];
    return activeDataset.records.map((r, i) => ({
      index: i + 1,
      power: r.reading.power,
      score: r.detection.anomalyScore,
      isAnomaly: r.detection.isAnomaly,
      condition: r.detection.operatingCondition,
    }));
  }, [activeDataset]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Upload Electrical Dataset
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Upload CSV logs, map columns, preprocess missing readings, run Isolation Forest + Random Forest, and download labeled results.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadSample}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#19B9E8]/40 bg-[#19B9E8]/10 text-xs sm:text-sm font-semibold text-[#0284C7] dark:text-[#19B9E8] hover:bg-[#19B9E8]/20 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Download Sample CSV
        </button>
      </div>

      {/* Upload Dropzone */}
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10233F] p-6 sm:p-8 text-center">
        <FileSpreadsheet className="w-10 h-10 text-[#0284C7] dark:text-[#19B9E8] mx-auto mb-3" />
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Select a CSV Electrical Sensor Log
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-lg mx-auto">
          Expected columns: <span className="font-mono">timestamp, voltage, current, power, energy, power_factor, temperature</span>. Subsets of parameters are supported with missing-field imputation.
        </p>

        <label className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] dark:bg-[#19B9E8] text-white dark:text-[#071426] text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-90 transition-opacity">
          <Upload className="w-4 h-4" />
          Choose CSV File
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </label>

        {fileName && (
          <div className="mt-3 text-xs font-mono text-emerald-600 dark:text-emerald-400">
            Loaded file: {fileName} ({rawRows.length} rows, {columns.length} columns)
          </div>
        )}

        {parseError && (
          <div className="mt-4 p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-300 text-xs flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}
      </div>

      {/* Column Mapping, Validation & Preview */}
      {rawRows.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Column Mapping & Validation Summary
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {missingColumns.length > 0
                  ? `Missing expected columns (${missingColumns.join(', ')}) will be imputed during preprocessing.`
                  : 'All 7 standard electrical parameters matched.'}{' '}
                · Empty cells detected: <span className="font-mono">{missingValueStats}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunCsvDetection}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0284C7] dark:bg-[#19B9E8] text-white dark:text-[#071426] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Run Anomaly Detection on CSV
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {(
              [
                ['timestamp', 'Timestamp'],
                ['voltage', 'Voltage (V)'],
                ['current', 'Current (A)'],
                ['power', 'Power (kW)'],
                ['energy', 'Energy (kWh)'],
                ['powerFactor', 'Power Factor'],
                ['temperature', 'Temp (°C)'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {label}
                </label>
                <select
                  value={colMap[key]}
                  onChange={(e) =>
                    setColMap((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value="">-- Impute --</option>
                  {columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* Preview first 5 rows */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0B1B33] border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  {columns.map((col) => (
                    <th key={col} className="py-2 px-3 font-mono font-semibold whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {rawRows.slice(0, 5).map((row, idx) => (
                  <tr key={idx}>
                    {columns.map((col) => (
                      <td
                        key={col}
                        className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap"
                      >
                        {row[col] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Analyzed Dataset Output */}
      {activeDataset && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Analyzed Dataset · Uploaded {formatDateTime(activeDataset.uploadedAt)}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeDataset.fileName}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {datasets.length > 1 && (
                  <select
                    value={activeDataset.id}
                    onChange={(e) => setActiveDatasetId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs"
                  >
                    {datasets.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fileName} ({d.rowCount} rows)
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={handleDownloadProcessed}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Download Processed CSV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">Processed Rows</div>
                <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
                  {activeDataset.rowCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-red-500/8 border border-red-500/25">
                <div className="text-xs text-red-600 dark:text-red-400">Flagged Anomalies</div>
                <div className="font-mono tabular-nums text-xl font-bold text-red-600 dark:text-red-400 mt-1">
                  {activeDataset.anomalyCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-emerald-500/8 border border-emerald-500/25">
                <div className="text-xs text-emerald-600 dark:text-emerald-400">Normal Records</div>
                <div className="font-mono tabular-nums text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  {activeDataset.rowCount - activeDataset.anomalyCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">Imputed Fields</div>
                <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
                  {activeDataset.preprocessing.missingValuesImputed}
                </div>
              </div>
            </div>

            {/* Chart of Power vs Anomaly Score */}
            <div className="h-[250px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                  <XAxis
                    type="number"
                    dataKey="index"
                    name="Record #"
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="power"
                    name="Power"
                    unit=" kW"
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071426',
                      borderColor: 'rgba(25,185,232,0.35)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#F8FAFC',
                    }}
                  />
                  <Scatter
                    name="Normal Records"
                    data={scatterData.filter((d) => !d.isAnomaly)}
                    fill="#19B9E8"
                  />
                  <Scatter
                    name="Flagged Anomalies"
                    data={scatterData.filter((d) => d.isAnomaly)}
                    fill="#EF4444"
                  />
                  {scatterData
                    .filter((d) => d.isAnomaly)
                    .map((d) => (
                      <ReferenceDot
                        key={d.index}
                        x={d.index}
                        y={d.power}
                        r={5}
                        fill="#EF4444"
                        stroke="#FFFFFF"
                      />
                    ))}
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Processed Records Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Processed CSV Records & ML Labels
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Showing up to 50 records
              </span>
            </div>
            <div className="overflow-x-auto max-h-[340px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-50 dark:bg-[#0B1B33]">
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4">Timestamp</th>
                    <th className="py-2.5 px-4 text-right">Voltage</th>
                    <th className="py-2.5 px-4 text-right">Current</th>
                    <th className="py-2.5 px-4 text-right">Power</th>
                    <th className="py-2.5 px-4 text-right">PF</th>
                    <th className="py-2.5 px-4 text-right">Temp</th>
                    <th className="py-2.5 px-4 text-right">Score</th>
                    <th className="py-2.5 px-4">Label</th>
                    <th className="py-2.5 px-4">Operating Condition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {activeDataset.records.slice(0, 50).map(({ reading, detection }) => {
                    const sev = getStatusClasses(detection.severity);
                    return (
                      <tr key={reading.id}>
                        <td className="py-2 px-4 font-mono tabular-nums whitespace-nowrap">
                          {formatDateTime(reading.timestamp)}
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums">
                          {reading.voltage.toFixed(1)} V
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums">
                          {reading.current.toFixed(2)} A
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums">
                          {reading.power.toFixed(2)} kW
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums">
                          {reading.powerFactor.toFixed(2)}
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums">
                          {reading.temperature.toFixed(1)} °C
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold">
                          {detection.anomalyScore.toFixed(3)}
                        </td>
                        <td className={`py-2 px-4 font-semibold whitespace-nowrap ${sev.text}`}>
                          <span className="inline-flex items-center gap-1">
                            {detection.isAnomaly ? (
                              <AlertCircle className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            {detection.anomalyLabel}
                          </span>
                        </td>
                        <td className="py-2 px-4 whitespace-nowrap">
                          {detection.operatingCondition}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
