import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  BuyerRecord,
  ExcelColumnKey,
  IndustrySector,
  PipelineStage,
  Region,
} from '../types/buyer';
import { PIPELINE_STAGES, REGIONS, SECTORS } from '../data/seedBuyers';

export const EXCEL_COLUMN_META: Record<
  ExcelColumnKey,
  { label: string; width: number }
> = {
  companyName: { label: 'Company Name', width: 30 },
  country: { label: 'Country', width: 20 },
  city: { label: 'City', width: 16 },
  region: { label: 'Region', width: 16 },
  sector: { label: 'Industry Sector', width: 24 },
  contactName: { label: 'Contact Person', width: 22 },
  contactRole: { label: 'Role / Title', width: 24 },
  email: { label: 'Email', width: 28 },
  phone: { label: 'Phone', width: 18 },
  website: { label: 'Website', width: 26 },
  licenseNumber: { label: 'License Number', width: 18 },
  annualDemand: { label: 'Annual Demand', width: 14 },
  stage: { label: 'Pipeline Stage', width: 16 },
  technique: { label: 'Source Technique', width: 16 },
  followUpDate: { label: 'Follow-Up Date', width: 14 },
  notes: { label: 'Notes', width: 36 },
  createdAt: { label: 'Date Added', width: 14 },
};

export const ALL_EXCEL_COLUMNS: ExcelColumnKey[] = Object.keys(
  EXCEL_COLUMN_META,
) as ExcelColumnKey[];

export function exportBuyersToWorkbook(
  buyers: BuyerRecord[],
  selectedColumns: ExcelColumnKey[],
  format: 'xlsx' | 'csv' | 'json',
  includeSummarySheet: boolean,
  baseFilename = 'globalreach-international-buyers',
): string {
  const safeCols =
    selectedColumns.length > 0 ? selectedColumns : ALL_EXCEL_COLUMNS;

  const rows = buyers.map((buyer) => {
    const row: Record<string, string | number> = {};
    for (const key of safeCols) {
      row[EXCEL_COLUMN_META[key].label] = buyer[key] ?? '';
    }
    return row;
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${baseFilename}-${stamp}.${format}`;

  if (format === 'json') {
    const blob = new Blob([JSON.stringify(rows, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    triggerDownload(blob, filename);
    return filename;
  }

  if (format === 'csv') {
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename);
    return filename;
  }

  const workbook = XLSX.utils.book_new();
  const mainSheet = XLSX.utils.json_to_sheet(rows);
  mainSheet['!cols'] = safeCols.map((key) => ({
    wch: EXCEL_COLUMN_META[key].width,
  }));
  XLSX.utils.book_append_sheet(workbook, mainSheet, 'Buyer Records');

  if (includeSummarySheet) {
    const byRegion = new Map<string, { buyers: number; demand: number }>();
    for (const buyer of buyers) {
      const current = byRegion.get(buyer.region) ?? { buyers: 0, demand: 0 };
      current.buyers += 1;
      current.demand += buyer.annualDemand;
      byRegion.set(buyer.region, current);
    }

    const summaryRows = Array.from(byRegion.entries()).map(
      ([region, stats]) => ({
        Region: region,
        'Total Buyers': stats.buyers,
        'Total Annual Demand': stats.demand,
      }),
    );

    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    summarySheet['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Regional Summary');
  }

  XLSX.writeFile(workbook, filename);
  return filename;
}

export function exportPerformanceReportPdf(params: {
  title: string;
  subtitle: string;
  sections: { heading: string; lines: string[] }[];
  baseFilename?: string;
}): string {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${params.baseFilename ?? 'globalreach-intelligence-report'}-${stamp}.pdf`;

  let y = 52;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(37, 36, 71);
  doc.text('GLOBALREACH Intelligence Report', 44, y);

  y += 22;
  doc.setFontSize(13);
  doc.setTextColor(99, 91, 255);
  doc.text(params.title, 44, y);

  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 96, 120);
  doc.text(`${params.subtitle} · Generated ${stamp}`, 44, y);
  y += 18;
  doc.setDrawColor(210, 214, 240);
  doc.line(44, y, 550, y);
  y += 22;

  for (const section of params.sections) {
    if (y > 740) {
      doc.addPage();
      y = 52;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(37, 36, 71);
    doc.text(section.heading, 44, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);
    for (const line of section.lines) {
      const wrapped = doc.splitTextToSize(line, 500) as string[];
      for (const wLine of wrapped) {
        if (y > 760) {
          doc.addPage();
          y = 52;
        }
        doc.text(wLine, 48, y);
        y += 14;
      }
    }
    y += 10;
  }

  doc.save(filename);
  return filename;
}

export function downloadManualImportTemplate(): void {
  const templateRow = [
    {
      'Company Name': 'Nordic Care Partners AB',
      Country: 'Sweden',
      City: 'Stockholm',
      Region: 'Europe',
      'Industry Sector': 'Healthcare & Nursing',
      'Contact Person': 'Astrid Lindqvist',
      'Role / Title': 'Head of Recruitment',
      Email: 'a.lindqvist@nordiccare.se',
      Phone: '+46 8 555 0190',
      Website: 'https://nordiccare.se',
      'License Number': 'MV-SE-12044',
      'Annual Demand': 65,
      'Pipeline Stage': 'New',
      'Source Technique': 'Manual Export',
      'Follow-Up Date': '2026-12-10',
      Notes: 'Registered nurse intake for Stockholm clinics',
    },
  ];
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(templateRow);
  sheet['!cols'] = ALL_EXCEL_COLUMNS.filter((c) => c !== 'createdAt').map(
    (c) => ({
      wch: EXCEL_COLUMN_META[c].width,
    }),
  );
  XLSX.utils.book_append_sheet(workbook, sheet, 'Buyer Template');
  XLSX.writeFile(workbook, 'globalreach-buyer-import-template.xlsx');
}

function normalizeRegion(val: unknown): Region {
  const str = String(val ?? '').trim();
  const match = REGIONS.find((r) => r.toLowerCase() === str.toLowerCase());
  return match ?? 'Europe';
}

function normalizeSector(val: unknown): IndustrySector {
  const str = String(val ?? '').trim().toLowerCase();
  const exact = SECTORS.find((s) => s.toLowerCase() === str);
  if (exact) return exact;
  if (str.includes('health') || str.includes('nurs') || str.includes('med')) {
    return 'Healthcare & Nursing';
  }
  if (str.includes('const') || str.includes('mep') || str.includes('build')) {
    return 'Construction & MEP';
  }
  if (str.includes('hosp') || str.includes('tour') || str.includes('hotel')) {
    return 'Hospitality & Tourism';
  }
  if (str.includes('it') || str.includes('eng') || str.includes('tech')) {
    return 'IT & Engineering';
  }
  if (str.includes('log') || str.includes('supply') || str.includes('freight')) {
    return 'Logistics & Supply Chain';
  }
  return 'Manufacturing';
}

export function normalizeStage(val: unknown): PipelineStage {
  const str = String(val ?? '').trim().toLowerCase();
  const exact = PIPELINE_STAGES.find((s) => s.toLowerCase() === str);
  if (exact) return exact;
  if (str === 'lead') return 'New';
  if (str === 'qualified') return 'Interested';
  if (str === 'active contract' || str === 'won') return 'Converted';
  return 'New';
}

export function mapRawRowsToBuyers(
  rawRows: Record<string, unknown>[],
  defaultTechnique: 'API Export' | 'Manual Export',
): BuyerRecord[] {
  const today = new Date().toISOString().slice(0, 10);

  return rawRows
    .map((row, idx): BuyerRecord | null => {
      const getField = (...keys: string[]) => {
        for (const k of keys) {
          const foundKey = Object.keys(row).find(
            (rk) => rk.trim().toLowerCase() === k.toLowerCase(),
          );
          if (foundKey && row[foundKey] !== undefined && row[foundKey] !== '') {
            return String(row[foundKey]).trim();
          }
        }
        return '';
      };

      const companyName = getField(
        'Company Name',
        'companyName',
        'company',
        'name',
        'employer',
      );
      if (!companyName) return null;

      const demandNum = Number(
        getField('Annual Demand', 'annualDemand', 'demand', 'positions', 'openings'),
      );

      const techRaw = getField('Source Technique', 'technique', 'source');
      const technique =
        techRaw === 'API Export' || techRaw === 'Manual Export'
          ? techRaw
          : defaultTechnique;

      return {
        id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        companyName,
        country: getField('Country', 'country') || 'International',
        city: getField('City', 'city') || '—',
        region: normalizeRegion(getField('Region', 'region')),
        sector: normalizeSector(
          getField('Industry Sector', 'sector', 'industry'),
        ),
        contactName:
          getField('Contact Person', 'contactName', 'contact') || 'Recruitment Desk',
        contactRole:
          getField('Role / Title', 'contactRole', 'role', 'title') ||
          'Talent Acquisition',
        email: getField('Email', 'email') || 'pending@example.com',
        phone: getField('Phone', 'phone') || '—',
        website: getField('Website', 'website', 'url') || '',
        licenseNumber:
          getField('License Number', 'licenseNumber', 'license') || 'PENDING',
        annualDemand: Number.isFinite(demandNum) && demandNum > 0 ? demandNum : 25,
        stage: normalizeStage(getField('Pipeline Stage', 'stage', 'status')),
        technique,
        followUpDate: getField('Follow-Up Date', 'followUpDate', 'follow_up') || '',
        notes: getField('Notes', 'notes') || '',
        isSample: false,
        createdAt: today,
        updatedAt: today,
      };
    })
    .filter((item): item is BuyerRecord => item !== null);
}

export async function parseSpreadsheetFile(
  file: File,
): Promise<BuyerRecord[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
  return mapRawRowsToBuyers(rawRows, 'Manual Export');
}

export function parseCsvOrTsvText(text: string): BuyerRecord[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const workbook = XLSX.read(trimmed, { type: 'string' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
  return mapRawRowsToBuyers(rawRows, 'Manual Export');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
