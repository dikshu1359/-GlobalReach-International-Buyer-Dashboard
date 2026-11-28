import React, { useMemo, useState } from 'react';
import {
  FileText,
  FolderPlus,
  Library,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { SECTORS } from '../data/seedBuyers';
import { ResearchCategory } from '../types/platform';
import { useGlobalReach } from '../context/GlobalReachContext';

const CATEGORIES: ResearchCategory[] = [
  'Market Research',
  'Country Comparison',
  'Strategy Note',
  'Company Dossier',
  'Saved Report',
];

const COLLECTION_COLORS = ['#635BFF', '#53B9F5', '#70DCC0', '#8B5CF6', '#EC4899'];

export const KnowledgeWorkspaceView: React.FC = () => {
  const {
    researchCollections,
    researchNotes,
    createResearchCollection,
    deleteResearchCollection,
    saveResearchNote,
    deleteResearchNote,
  } = useGlobalReach();

  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');

  // Collection form
  const [colName, setColName] = useState('');
  const [colColor, setColColor] = useState(COLLECTION_COLORS[0]);
  const [creatingCol, setCreatingCol] = useState(false);

  // Note form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCategory, setNoteCategory] =
    useState<ResearchCategory>('Strategy Note');
  const [noteCountry, setNoteCountry] = useState('');
  const [noteIndustry, setNoteIndustry] = useState<string>(SECTORS[0]);
  const [noteCollectionId, setNoteCollectionId] = useState('');
  const [noteTagsInput, setNoteTagsInput] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentSummary, setAttachmentSummary] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const n of researchNotes) {
      for (const t of n.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [researchNotes]);

  const filteredNotes = useMemo(() => {
    return researchNotes.filter((n) => {
      if (
        selectedCollectionId !== 'all' &&
        n.collectionId !== selectedCollectionId
      ) {
        return false;
      }
      if (tagFilter && !n.tags.includes(tagFilter)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${n.title} ${n.content} ${n.country} ${n.industry} ${n.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [researchNotes, selectedCollectionId, tagFilter, searchQuery]);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colName.trim()) return;
    setCreatingCol(true);
    try {
      const id = await createResearchCollection({
        name: colName.trim(),
        description: '',
        color: colColor,
      });
      setColName('');
      if (id) setSelectedCollectionId(id);
    } finally {
      setCreatingCol(false);
    }
  };

  const handleFileExtract = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachmentName(file.name);
    try {
      const text = await file.text();
      setAttachmentSummary(text.slice(0, 1800));
    } catch {
      setAttachmentSummary('Binary or unreadable file selected.');
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      const tags = noteTagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10);

      await saveResearchNote({
        collectionId:
          noteCollectionId ||
          (selectedCollectionId !== 'all' ? selectedCollectionId : ''),
        title: noteTitle.trim(),
        category: noteCategory,
        country: noteCountry.trim(),
        industry: noteIndustry,
        content: noteContent.trim(),
        tags,
        attachmentName,
        attachmentSummary,
      });
      setNoteTitle('');
      setNoteContent('');
      setNoteTagsInput('');
      setAttachmentName('');
      setAttachmentSummary('');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Collections Sidebar */}
      <aside className="space-y-4">
        <div className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#252447]">
            <Library size={16} className="text-[#635BFF]" />
            Collections
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedCollectionId('all')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between ${
                selectedCollectionId === 'all'
                  ? 'bg-[#635BFF] text-white'
                  : 'text-[#252447] hover:bg-[#F3F1FF]'
              }`}
            >
              <span>All Research Notes</span>
              <span className="font-mono">{researchNotes.length}</span>
            </button>
            {researchCollections.map((col) => {
              const count = researchNotes.filter(
                (n) => n.collectionId === col.id,
              ).length;
              return (
                <div
                  key={col.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    selectedCollectionId === col.id
                      ? 'bg-[#635BFF] text-white'
                      : 'text-[#252447] hover:bg-[#F3F1FF]'
                  }`}
                  onClick={() => setSelectedCollectionId(col.id)}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: col.color }}
                    />
                    <span className="truncate">{col.name}</span>
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[11px]">{count}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteResearchCollection(col.id);
                        if (selectedCollectionId === col.id) {
                          setSelectedCollectionId('all');
                        }
                      }}
                      title="Delete collection"
                      className="opacity-70 hover:opacity-100"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateCollection}
            className="pt-3 border-t border-indigo-100 space-y-2"
          >
            <input
              type="text"
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              placeholder="New collection name..."
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {COLLECTION_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColColor(c)}
                    className={`w-4 h-4 rounded-full ${
                      colColor === c ? 'ring-2 ring-offset-1 ring-[#252447]' : ''
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={creatingCol || !colName.trim()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold disabled:opacity-40"
              >
                <FolderPlus size={12} />
                Add
              </button>
            </div>
          </form>
        </div>

        {/* Tags Filter */}
        {allTags.length > 0 && (
          <div className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-xs space-y-2">
            <div className="text-xs font-bold text-[#252447] flex items-center gap-1.5">
              <Tag size={13} className="text-[#635BFF]" />
              Filter by Tag
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tagFilter && (
                <button
                  type="button"
                  onClick={() => setTagFilter('')}
                  className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700"
                >
                  Clear
                </button>
              )}
              {allTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTagFilter(t === tagFilter ? '' : t)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                    tagFilter === t
                      ? 'bg-[#635BFF] text-white'
                      : 'bg-[#F3F1FF] text-[#252447]'
                  }`}
                >
                  #{t}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Main Research Workspace */}
      <div className="lg:col-span-3 space-y-6">
        <form
          onSubmit={handleSaveNote}
          className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3.5"
        >
          <h2 className="text-sm font-bold text-[#252447]">
            New Research Document / Strategy Note
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Document Title *"
              className="sm:col-span-2 px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
            <select
              value={noteCategory}
              onChange={(e) =>
                setNoteCategory(e.target.value as ResearchCategory)
              }
              className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={noteCountry}
              onChange={(e) => setNoteCountry(e.target.value)}
              placeholder="Country (optional)"
              className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
            <select
              value={noteIndustry}
              onChange={(e) => setNoteIndustry(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={noteCollectionId}
              onChange={(e) => setNoteCollectionId(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              <option value="">Collection (optional)</option>
              {researchCollections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            rows={4}
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Write market findings, employer licensing details, or competitive notes..."
            className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <input
                type="text"
                value={noteTagsInput}
                onChange={(e) => setNoteTagsInput(e.target.value)}
                placeholder="Tags (comma separated, e.g. uae, nursing)"
                className="flex-1 px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F3F1FF] text-xs font-semibold text-[#252447] cursor-pointer hover:bg-[#E9E4FF]">
                <Upload size={13} className="text-[#635BFF]" />
                {attachmentName ? attachmentName : 'Attach TXT/MD/CSV'}
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleFileExtract}
                  className="hidden"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={savingNote || !noteTitle.trim() || !noteContent.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-40"
            >
              <Plus size={14} />
              {savingNote ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </form>

        {/* Search & Notes List */}
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#252447]">
              Saved Knowledge Documents ({filteredNotes.length})
            </h3>
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes & reports..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-100 rounded-xl"
              />
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No research documents match your current view.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNotes.map((note) => (
                <article
                  key={note.id}
                  className="p-4 rounded-xl border border-indigo-100 bg-[#F5F4FF]/40 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E9E4FF] text-[#635BFF]">
                        {note.category}
                      </span>
                      <h4 className="text-sm font-bold text-[#252447] mt-1">
                        {note.title}
                      </h4>
                      {(note.country || note.industry) && (
                        <div className="text-[11px] text-slate-500">
                          {[note.country, note.industry].filter(Boolean).join(' · ')}
                          {typeof note.opportunityScore === 'number'
                            ? ` · Score ${note.opportunityScore}/100`
                            : ''}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteResearchNote(note.id)}
                      title="Delete document"
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                    {note.content}
                  </p>

                  {note.attachmentName && (
                    <div className="p-2.5 rounded-lg bg-white border border-indigo-100 text-[11px] text-slate-600">
                      <div className="font-semibold text-[#252447] flex items-center gap-1">
                        <FileText size={12} className="text-[#635BFF]" />
                        {note.attachmentName}
                      </div>
                      {note.attachmentSummary && (
                        <div className="mt-1 line-clamp-3 font-mono text-[10px] text-slate-500">
                          {note.attachmentSummary}
                        </div>
                      )}
                    </div>
                  )}

                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {note.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-white border border-indigo-100 text-[10px] font-medium text-slate-600"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
