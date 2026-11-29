import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Info,
  Mail,
  Save,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CommunicationTone,
  CommunicationType,
} from '../types/platform';
import { useGlobalReach } from '../context/GlobalReachContext';

const COMM_TYPES: CommunicationType[] = [
  'Business Email',
  'Partnership Proposal',
  'Meeting Request',
  'Follow-up',
  'Business Introduction',
];
const TONES: CommunicationTone[] = ['Executive', 'Consultative', 'Direct'];

function buildDraftCopy(params: {
  companyName: string;
  contactName: string;
  country: string;
  sector: string;
  annualDemand: number;
  senderName: string;
  senderOrg: string;
  type: CommunicationType;
  tone: CommunicationTone;
}): { subject: string; body: string } {
  const {
    companyName,
    contactName,
    country,
    sector,
    annualDemand,
    senderName,
    senderOrg,
    type,
    tone,
  } = params;

  const opener =
    tone === 'Executive'
      ? `Dear ${contactName},`
      : tone === 'Direct'
        ? `Hello ${contactName},`
        : `Dear ${contactName},`;

  const closing = `${senderName}\n${senderOrg || 'GLOBALREACH Partner Desk'}`;

  switch (type) {
    case 'Partnership Proposal':
      return {
        subject: `International ${sector} Recruitment Partnership — ${companyName}`,
        body: `${opener}\n\nFollowing our market review of ${sector} hiring demand in ${country}, we are reaching out to propose a structured talent supply partnership with ${companyName}.\n\nWith your projected annual intake of ${annualDemand} positions, ${senderOrg || 'our agency'} can provide pre-vetted, compliance-ready candidates aligned with ${country} licensing standards.\n\nWould you be open to reviewing a concise mobilization schedule next week?\n\nBest regards,\n${closing}`,
      };
    case 'Meeting Request':
      return {
        subject: `15-Minute Briefing: ${sector} Workforce Pipeline for ${companyName}`,
        body: `${opener}\n\nI would appreciate a brief 15-minute call to discuss how we can support ${companyName}'s upcoming ${sector} hiring goals (${annualDemand} annual roles) in ${country}.\n\nPlease let me know two times that work for your calendar this week.\n\nWarm regards,\n${closing}`,
      };
    case 'Follow-up':
      return {
        subject: `Follow-up: ${companyName} International Staffing Timeline`,
        body: `${opener}\n\nChecking back on our previous correspondence regarding ${companyName}'s ${sector} recruitment pipeline in ${country}. We have updated candidate availability for your ${annualDemand}-role annual forecast and would be glad to share profiles.\n\nLooking forward to your thoughts.\n\nBest regards,\n${closing}`,
      };
    case 'Business Introduction':
      return {
        subject: `Introduction: ${senderOrg || 'GLOBALREACH'} × ${companyName} (${country})`,
        body: `${opener}\n\nWe specialize in cross-border ${sector} recruitment and employer mobilization for organizations operating in ${country}. We noticed ${companyName}'s active growth and wanted to introduce our verified candidate pipeline.\n\nBest regards,\n${closing}`,
      };
    default:
      return {
        subject: `${companyName} — ${sector} Talent Mobilization Support (${country})`,
        body: `${opener}\n\nWe noticed ${companyName}'s ongoing ${sector} hiring demand (${annualDemand} roles/year) in ${country} and wanted to share how ${senderOrg || 'our recruitment desk'} streamlines candidate screening, credential verification, and onboarding.\n\nLet us know if we can send a tailored capability brief.\n\nKind regards,\n${closing}`,
      };
  }
}

export const CommunicationStudioView: React.FC = () => {
  const {
    buyers,
    profile,
    capabilities,
    communicationDrafts,
    preselectedBuyerId,
    setPreselectedBuyerId,
    saveCommunicationDraft,
    deleteCommunicationDraft,
  } = useGlobalReach();

  const [selectedBuyerId, setSelectedBuyerId] = useState<string>(
    preselectedBuyerId || buyers[0]?.id || '',
  );
  const [editingDraftId, setEditingDraftId] = useState<string>('');
  const [communicationType, setCommunicationType] =
    useState<CommunicationType>('Business Email');
  const [tone, setTone] = useState<CommunicationTone>('Consultative');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<'Draft' | 'Ready' | 'Archived'>('Draft');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedBuyer = useMemo(
    () => buyers.find((b) => b.id === selectedBuyerId) ?? null,
    [buyers, selectedBuyerId],
  );

  useEffect(() => {
    if (preselectedBuyerId) {
      setSelectedBuyerId(preselectedBuyerId);
      setPreselectedBuyerId(null);
    }
  }, [preselectedBuyerId, setPreselectedBuyerId]);

  const handleGenerate = () => {
    const companyName = selectedBuyer?.companyName || 'Prospective Partner';
    const contactName = selectedBuyer?.contactName || 'Hiring Team';
    const country = selectedBuyer?.country || 'International Market';
    const sector = selectedBuyer?.sector || 'Healthcare & Nursing';
    const annualDemand = selectedBuyer?.annualDemand || 50;

    const generated = buildDraftCopy({
      companyName,
      contactName,
      country,
      sector,
      annualDemand,
      senderName: profile?.displayName || 'Business Development Lead',
      senderOrg: profile?.organization || 'GLOBALREACH Desk',
      type: communicationType,
      tone,
    });
    setEditingDraftId('');
    setSubject(generated.subject);
    setBody(generated.body);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    setSaving(true);
    try {
      await saveCommunicationDraft({
        id: editingDraftId || undefined,
        buyerId: selectedBuyer?.id || '',
        companyName: selectedBuyer?.companyName || 'General Outreach',
        recipientEmail: selectedBuyer?.email || '',
        communicationType,
        subject: subject.trim(),
        body: body.trim(),
        tone,
        status,
      });
      setEditingDraftId('');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-indigo-100 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-2.5 text-xs text-slate-600">
          <Info size={16} className="text-[#635BFF] shrink-0 mt-0.5" />
          <span>
            Drafts are grounded in your selected buyer&apos;s saved country, sector, contact, and demand fields and stored in your MongoDB workspace.{' '}
            {!capabilities.emailSendingConfigured && (
              <strong className="text-[#252447]">
                External SMTP / email dispatch is not configured — copy ready drafts to send from your corporate mail client.
              </strong>
            )}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Draft Composer */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#252447] flex items-center gap-2">
              <Mail size={16} className="text-[#635BFF]" />
              Outreach & Proposal Composer
            </h2>
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E9E4FF] text-[#635BFF] text-xs font-bold hover:bg-[#DDD5FF]"
            >
              <Sparkles size={13} />
              Generate Tailored Draft
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Target Saved Buyer
              </label>
              <select
                value={selectedBuyerId}
                onChange={(e) => setSelectedBuyerId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                <option value="">General / No specific buyer</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.companyName} ({b.country})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Communication Type
              </label>
              <select
                value={communicationType}
                onChange={(e) =>
                  setCommunicationType(e.target.value as CommunicationType)
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {COMM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as CommunicationTone)}
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedBuyer && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F4FF] border border-indigo-100 text-xs flex flex-wrap gap-x-5 gap-y-1 text-slate-600">
              <span>
                Recipient: <strong className="text-[#252447]">{selectedBuyer.contactName}</strong> ({selectedBuyer.email})
              </span>
              <span>
                Sector: <strong className="text-[#252447]">{selectedBuyer.sector}</strong>
              </span>
              <span>
                Demand: <strong className="font-mono text-[#635BFF]">{selectedBuyer.annualDemand} roles</strong>
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Click 'Generate Tailored Draft' or write your subject..."
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Message Body
            </label>
            <textarea
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Compose or edit your message..."
              className="w-full px-3 py-2.5 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl leading-relaxed focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'Draft' | 'Ready' | 'Archived')
              }
              aria-label="Draft status"
              className="px-3 py-2 text-xs font-semibold bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              <option value="Draft">Status: Draft</option>
              <option value="Ready">Status: Ready</option>
              <option value="Archived">Status: Archived</option>
            </select>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!subject && !body}
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 text-xs font-semibold text-[#252447] hover:bg-[#F3F1FF] disabled:opacity-40"
              >
                {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>

              <button
                type="button"
                disabled
                title="Direct email dispatch requires external SMTP/ESP configuration"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-400 bg-slate-50 cursor-not-allowed"
              >
                <Send size={13} />
                Send Email (Requires SMTP)
              </button>

              <button
                type="submit"
                disabled={saving || !subject.trim() || !body.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-40"
              >
                <Save size={13} />
                {saving ? 'Saving...' : editingDraftId ? 'Update Draft' : 'Save Draft'}
              </button>
            </div>
          </div>
        </form>

        {/* Saved Drafts Library */}
        <aside className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#252447]">
            Saved Drafts ({communicationDrafts.length})
          </h3>
          {communicationDrafts.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No saved outreach drafts yet. Generate and save a template on the left.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {communicationDrafts.map((d) => (
                <div
                  key={d.id}
                  onClick={() => {
                    setEditingDraftId(d.id);
                    if (d.buyerId) setSelectedBuyerId(d.buyerId);
                    setCommunicationType(d.communicationType);
                    setTone(d.tone);
                    setSubject(d.subject);
                    setBody(d.body);
                    setStatus(d.status);
                  }}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    editingDraftId === d.id
                      ? 'bg-[#F3F1FF] border-[#635BFF]'
                      : 'bg-white border-indigo-100 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#252447] truncate">
                        {d.subject}
                      </div>
                      <div className="text-[11px] text-[#635BFF] font-medium mt-0.5">
                        {d.companyName} · {d.communicationType}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCommunicationDraft(d.id);
                      }}
                      title="Delete draft"
                      className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{d.status} · {d.tone}</span>
                    <span>{d.updatedAt}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
