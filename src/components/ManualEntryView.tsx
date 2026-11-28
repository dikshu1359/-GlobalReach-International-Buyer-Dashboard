import React, { useState } from 'react';
import { Download, FileSpreadsheet, Plus, Upload } from 'lucide-react';
import {
  BuyerRecord,
  IndustrySector,
  PipelineStage,
  Region,
} from '../types/buyer';
import { PIPELINE_STAGES, REGIONS, SECTORS } from '../data/seedBuyers';
import {
  downloadManualImportTemplate,
  parseCsvOrTsvText,
  parseSpreadsheetFile,
} from '../utils/excelExport';

interface ManualEntryViewProps {
  existingBuyers: BuyerRecord[];
  onAddBuyer: (buyer: BuyerRecord) => Promise<void>;
  onImportBuyers: (buyers: BuyerRecord[]) => Promise<number>;
}

const SAMPLE_CSV = `Company Name,Country,City,Region,Industry Sector,Contact Person,Role / Title,Email,Phone,License Number,Annual Demand,Pipeline Stage
Helvetia MedStaff AG,Switzerland,Zurich,Europe,Healthcare & Nursing,Lukas Meier,Director of Nursing Recruitment,l.meier@helvetiamed.ch,+41 44 580 1200,SEM-CH-9012,85,Interested
RedSea Port Logistics,Saudi Arabia,Jeddah,Middle East,Logistics & Supply Chain,Nadia Al-Qahtani,Talent Operations Lead,nadia@redseaport.sa,+966 12 640 8821,QIWA-SA-40812,150,New`;

export const ManualEntryView: React.FC<ManualEntryViewProps> = ({
  existingBuyers,
  onAddBuyer,
  onImportBuyers,
}) => {
  const [companyName, setCompanyName] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState<Region>('Europe');
  const [sector, setSector] = useState<IndustrySector>('Healthcare & Nursing');
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [annualDemand, setAnnualDemand] = useState<number>(40);
  const [stage, setStage] = useState<PipelineStage>('New');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [singleMessage, setSingleMessage] = useState('');
  const [singleError, setSingleError] = useState('');
  const [submittingSingle, setSubmittingSingle] = useState(false);

  const [pasteText, setPasteText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<BuyerRecord[]>([]);
  const [bulkMessage, setBulkMessage] = useState('');
  const [bulkError, setBulkError] = useState('');
  const [mergingBulk, setMergingBulk] = useState(false);

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSingleError('');
    setSingleMessage('');
    if (!companyName.trim() || !country.trim() || !email.trim()) {
      setSingleError('Company Name, Country, and Email are required.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const record: BuyerRecord = {
      id: `man_${Date.now()}`,
      companyName: companyName.trim(),
      country: country.trim(),
      city: city.trim() || '—',
      region,
      sector,
      contactName: contactName.trim() || 'Recruitment Desk',
      contactRole: contactRole.trim() || 'Talent Acquisition',
      email: email.trim(),
      phone: phone.trim() || '—',
      website: website.trim(),
      licenseNumber: licenseNumber.trim() || 'PENDING',
      annualDemand: Math.max(1, Number(annualDemand) || 1),
      stage,
      technique: 'Manual Export',
      followUpDate: followUpDate.trim(),
      notes: notes.trim(),
      isSample: false,
      createdAt: today,
      updatedAt: today,
    };

    setSubmittingSingle(true);
    try {
      await onAddBuyer(record);
      setSingleMessage(`Added ${record.companyName} to the persistent database.`);
      setCompanyName('');
      setCountry('');
      setCity('');
      setContactName('');
      setContactRole('');
      setEmail('');
      setPhone('');
      setWebsite('');
      setLicenseNumber('');
      setAnnualDemand(40);
      setFollowUpDate('');
      setNotes('');
    } catch (err) {
      setSingleError(
        err instanceof Error ? err.message : 'Unable to save buyer record.',
      );
    } finally {
      setSubmittingSingle(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBulkError('');
    setBulkMessage('');
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const records = await parseSpreadsheetFile(file);
      if (records.length === 0) {
        setBulkError(
          'No valid buyer rows found. Ensure a "Company Name" column header exists.',
        );
      } else {
        setParsedPreview(records);
        setBulkMessage(
          `Parsed ${records.length} buyer row${records.length === 1 ? '' : 's'} from ${file.name}. Review and merge below.`,
        );
      }
    } catch {
      setBulkError('Could not read spreadsheet file. Use .xlsx or .csv format.');
    }
    e.target.value = '';
  };

  const handleParseText = () => {
    setBulkError('');
    setBulkMessage('');
    const records = parseCsvOrTsvText(pasteText);
    if (records.length === 0) {
      setBulkError(
        'Could not parse any buyer rows. Include headers such as Company Name, Country, Email.',
      );
      setParsedPreview([]);
      return;
    }
    setParsedPreview(records);
    setBulkMessage(
      `Parsed ${records.length} row${records.length === 1 ? '' : 's'} ready for import.`,
    );
  };

  const handleMergePreview = async () => {
    setMergingBulk(true);
    setBulkError('');
    try {
      const added = await onImportBuyers(parsedPreview);
      setBulkMessage(
        added > 0
          ? `Merged ${added} new buyer${added === 1 ? '' : 's'} into the database.`
          : 'All parsed records already exist in the database.',
      );
      setParsedPreview([]);
      setPasteText('');
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Unable to merge records.');
    } finally {
      setMergingBulk(false);
    }
  };

  const isDuplicate = (record: BuyerRecord) =>
    existingBuyers.some(
      (b) =>
        b.companyName.toLowerCase() === record.companyName.toLowerCase() &&
        b.email.toLowerCase() === record.email.toLowerCase(),
    );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Single Manual Buyer Entry */}
      <div className="xl:col-span-6 bg-white border border-indigo-100 rounded-2xl p-5 shadow-xs">
        <div className="pb-4 border-b border-indigo-100">
          <h2 className="text-base font-bold text-[#252447]">
            Manual Buyer Registration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Register international buyers manually. Setting a Follow-Up Date automatically runs enabled reminder workflows.
          </p>
        </div>

        {singleError && (
          <div className="mt-4 px-3.5 py-2.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {singleError}
          </div>
        )}

        {singleMessage && (
          <div className="mt-4 px-3.5 py-2.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
            {singleMessage}
          </div>
        )}

        <form onSubmit={handleSingleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Alpine Health Staffing GmbH"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Country *
              </label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Switzerland"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Zurich"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Region
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value as Region)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Industry Sector
              </label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value as IndustrySector)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Person
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Role / Title
              </label>
              <input
                type="text"
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value)}
                placeholder="e.g. Recruitment Director"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@employer.com"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+41 44 ..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sponsor / License ID
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g. SEM-CH-9012"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Demand
              </label>
              <input
                type="number"
                min={1}
                value={annualDemand}
                onChange={(e) => setAnnualDemand(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lead Stage
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as PipelineStage)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              >
                {PIPELINE_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Follow-Up Date (Optional)
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Website
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Visa quota, trade categories, or contract timeline..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={submittingSingle}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F0] disabled:opacity-50"
            >
              <Plus size={14} />
              {submittingSingle ? 'Saving...' : 'Save Buyer to Database'}
            </button>
          </div>
        </form>
      </div>

      {/* Right: Bulk Spreadsheet / CSV Manual Import */}
      <div className="xl:col-span-6 bg-white border border-indigo-100 rounded-2xl p-5 space-y-4 shadow-xs">
        <div className="pb-4 border-b border-indigo-100 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#252447]">
              Bulk Manual Spreadsheet Import
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload an Excel (.xlsx) or CSV sheet, or paste spreadsheet rows directly to merge into your buyer database.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadManualImportTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#252447] border border-indigo-200 rounded-xl hover:bg-[#F3F1FF] whitespace-nowrap shrink-0"
          >
            <Download size={13} />
            Template (.xlsx)
          </button>
        </div>

        <label className="flex flex-col items-center justify-center px-4 py-6 border border-dashed border-indigo-200 rounded-xl bg-[#F3F1FF]/50 hover:bg-[#F3F1FF] cursor-pointer transition-colors">
          <FileSpreadsheet size={20} className="text-[#635BFF] mb-2" />
          <span className="text-xs font-semibold text-[#252447]">
            Choose an Excel (.xlsx, .xls) or CSV file
          </span>
          <span className="text-xs text-slate-500 mt-0.5">
            First worksheet is parsed automatically with duplicate checks
          </span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700">
              Or paste CSV / Excel tab-separated rows
            </label>
            <button
              type="button"
              onClick={() => setPasteText(SAMPLE_CSV)}
              className="text-xs font-semibold text-[#635BFF] hover:text-[#4B44D6]"
            >
              Load sample CSV
            </button>
          </div>
          <textarea
            rows={5}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Company Name,Country,City,Region,Industry Sector,Contact Person,Email,Annual Demand"
            className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
          />
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={handleParseText}
              disabled={!pasteText.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#252447] border border-indigo-200 rounded-xl hover:bg-[#F3F1FF] disabled:opacity-40"
            >
              <Upload size={13} />
              Parse Pasted Rows
            </button>
          </div>
        </div>

        {bulkError && (
          <div className="px-3.5 py-2.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {bulkError}
          </div>
        )}

        {bulkMessage && (
          <div className="px-3.5 py-2.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
            {bulkMessage}
          </div>
        )}

        {parsedPreview.length > 0 && (
          <div className="border border-indigo-100 rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#F3F1FF] border-b border-indigo-100 flex items-center justify-between">
              <span className="text-xs font-bold text-[#252447] tabular-nums">
                Preview ({parsedPreview.length} rows)
              </span>
              <button
                type="button"
                disabled={mergingBulk}
                onClick={handleMergePreview}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#635BFF] rounded-lg hover:bg-[#5249F0] disabled:opacity-50"
              >
                {mergingBulk ? 'Merging...' : 'Merge into Database'}
              </button>
            </div>
            <div className="overflow-x-auto max-h-56">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-indigo-100 text-slate-500">
                    <th className="px-3 py-2">Company</th>
                    <th className="px-3 py-2">Country</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2 text-right">Demand</th>
                    <th className="px-3 py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedPreview.map((row) => {
                    const dup = isDuplicate(row);
                    return (
                      <tr key={row.id}>
                        <td className="px-3 py-2 font-semibold text-[#252447]">
                          {row.companyName}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{row.country}</td>
                        <td className="px-3 py-2 text-slate-600">{row.email}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {row.annualDemand}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {dup ? (
                            <span className="text-amber-700 font-semibold">
                              Duplicate skipped
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-semibold">
                              Ready
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
