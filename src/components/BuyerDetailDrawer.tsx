import React, { useEffect, useState } from 'react';
import { Calendar, Mail, Radar, Trash2, X } from 'lucide-react';
import {
  BuyerRecord,
  ExportTechnique,
  IndustrySector,
  PipelineStage,
  Region,
} from '../types/buyer';
import { PIPELINE_STAGES, REGIONS, SECTORS } from '../data/seedBuyers';
import { useGlobalReach } from '../context/GlobalReachContext';

interface BuyerDetailDrawerProps {
  buyer: BuyerRecord | null;
  isNew: boolean;
  onClose: () => void;
  onSave: (record: BuyerRecord, isNew: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const EMPTY_FORM: Omit<BuyerRecord, 'id' | 'createdAt' | 'updatedAt'> = {
  companyName: '',
  country: '',
  city: '',
  region: 'Middle East',
  sector: 'Healthcare & Nursing',
  contactName: '',
  contactRole: '',
  email: '',
  phone: '',
  website: '',
  licenseNumber: '',
  annualDemand: 50,
  stage: 'New',
  technique: 'Manual Export',
  followUpDate: '',
  notes: '',
};

export const BuyerDetailDrawer: React.FC<BuyerDetailDrawerProps> = ({
  buyer,
  isNew,
  onClose,
  onSave,
  onDelete,
}) => {
  const {
    opportunities,
    relationships,
    setActiveView,
    setPreselectedBuyerId,
  } = useGlobalReach();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (buyer) {
      setForm({
        companyName: buyer.companyName,
        country: buyer.country,
        city: buyer.city,
        region: buyer.region,
        sector: buyer.sector,
        contactName: buyer.contactName,
        contactRole: buyer.contactRole,
        email: buyer.email,
        phone: buyer.phone,
        website: buyer.website,
        licenseNumber: buyer.licenseNumber,
        annualDemand: buyer.annualDemand,
        stage: buyer.stage,
        technique: buyer.technique,
        followUpDate: buyer.followUpDate || '',
        notes: buyer.notes,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError('');
    setConfirmDelete(false);
  }, [buyer, isNew]);

  if (!buyer && !isNew) return null;

  const linkedOpps = buyer
    ? opportunities.filter((o) => o.relatedBuyerId === buyer.id)
    : [];
  const linkedRels = buyer
    ? relationships.filter(
        (r) => r.sourceBuyerId === buyer.id || r.targetBuyerId === buyer.id,
      )
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.companyName.trim() || !form.country.trim() || !form.email.trim()) {
      setError('Company name, country, and contact email are required.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const saved: BuyerRecord = {
      id: buyer?.id ?? `buy_${Date.now()}`,
      ...form,
      companyName: form.companyName.trim(),
      country: form.country.trim(),
      city: form.city.trim() || '—',
      contactName: form.contactName.trim() || 'Recruitment Desk',
      contactRole: form.contactRole.trim() || 'Talent Acquisition',
      email: form.email.trim(),
      phone: form.phone.trim() || '—',
      website: form.website.trim(),
      licenseNumber: form.licenseNumber.trim() || 'PENDING',
      annualDemand: Math.max(1, Number(form.annualDemand) || 1),
      followUpDate: form.followUpDate?.trim() || '',
      createdAt: buyer?.createdAt ?? today,
      updatedAt: today,
    };

    setSaving(true);
    try {
      await onSave(saved, isNew);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save buyer record.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!buyer) return;
    setSaving(true);
    try {
      await onDelete(buyer.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete buyer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141236]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Add Recruitment Buyer' : 'Edit Recruitment Buyer'}
    >
      <div className="w-full max-w-xl bg-white h-full border-l border-indigo-200 flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#252447]">
              {isNew ? 'New International Buyer' : buyer?.companyName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isNew
                ? 'Create a structured buyer record in your persistent database'
                : `Updated ${buyer?.updatedAt} · ${linkedOpps.length} opportunities · ${linkedRels.length} connections`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 text-slate-500 hover:text-[#252447] rounded-xl hover:bg-[#F3F1FF]"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
        >
          {!isNew && buyer && (
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[#F3F1FF] border border-indigo-100">
              <button
                type="button"
                onClick={() => {
                  setPreselectedBuyerId(buyer.id);
                  onClose();
                  setActiveView('communication-studio');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#635BFF] bg-white border border-indigo-200 rounded-lg hover:bg-indigo-50"
              >
                <Mail size={13} />
                Draft Outreach Email
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreselectedBuyerId(buyer.id);
                  onClose();
                  setActiveView('opportunity-radar');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-white border border-emerald-200 rounded-lg hover:bg-emerald-50"
              >
                <Radar size={13} />
                Track Opportunity
              </button>
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) =>
                  setForm({ ...form, companyName: e.target.value })
                }
                placeholder="e.g. Al Noor Medical Staffing LLC"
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
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                placeholder="e.g. Germany"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="e.g. Munich"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Region
              </label>
              <select
                value={form.region}
                onChange={(e) =>
                  setForm({ ...form, region: e.target.value as Region })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-[#635BFF]"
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
                value={form.sector}
                onChange={(e) =>
                  setForm({ ...form, sector: e.target.value as IndustrySector })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-[#635BFF]"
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
                value={form.contactName}
                onChange={(e) =>
                  setForm({ ...form, contactName: e.target.value })
                }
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
                value={form.contactRole}
                onChange={(e) =>
                  setForm({ ...form, contactRole: e.target.value })
                }
                placeholder="e.g. VP Global Talent"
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
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@company.com"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+49 89 ..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sponsor / Trade License ID
              </label>
              <input
                type="text"
                value={form.licenseNumber}
                onChange={(e) =>
                  setForm({ ...form, licenseNumber: e.target.value })
                }
                placeholder="e.g. MOHRE-98412"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Hiring Demand
              </label>
              <input
                type="number"
                min={1}
                value={form.annualDemand}
                onChange={(e) =>
                  setForm({ ...form, annualDemand: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lead / Pipeline Stage
              </label>
              <select
                value={form.stage}
                onChange={(e) =>
                  setForm({ ...form, stage: e.target.value as PipelineStage })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-[#635BFF]"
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
                Acquisition Technique
              </label>
              <select
                value={form.technique}
                onChange={(e) =>
                  setForm({
                    ...form,
                    technique: e.target.value as ExportTechnique,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-[#635BFF]"
              >
                <option value="API Export">API Export</option>
                <option value="Manual Export">Manual Export</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} className="text-[#635BFF]" />
                  Follow-Up Date
                </span>
              </label>
              <input
                type="date"
                value={form.followUpDate}
                onChange={(e) =>
                  setForm({ ...form, followUpDate: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Website
              </label>
              <input
                type="text"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://company.com"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Compliance &amp; Sourcing Notes
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Visa categories, fee structure, or quarterly demand remarks..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-3">
            {!isNew && buyer ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleConfirmDelete}
                    className="px-3 py-2 text-xs font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-xl"
                >
                  <Trash2 size={14} />
                  Delete Buyer
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F0] disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : isNew
                    ? 'Create Buyer'
                    : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
