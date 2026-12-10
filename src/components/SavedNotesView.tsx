import { useMemo, useState } from 'react';
import {
  Bookmark,
  Download,
  Eye,
  FileText,
  Search,
} from 'lucide-react';
import { SavedNote } from '../types/portal';

interface SavedNotesViewProps {
  notes: SavedNote[];
  onOpenNote: (note: SavedNote) => void;
  onDownloadNote: (note: SavedNote) => void;
  onToggleBookmark: (noteId: string) => void;
}

export function SavedNotesView({
  notes,
  onOpenNote,
  onDownloadNote,
  onToggleBookmark,
}: SavedNotesViewProps) {
  const [query, setQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const matchesBm = !onlyBookmarked || n.bookmarked;
      const matchesQ =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.courseTitle.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q);
      return matchesBm && matchesQ;
    });
  }, [notes, query, onlyBookmarked]);

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      <section className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <h2 className="font-headline text-[22px] sm:text-[24px] font-semibold text-on-surface tracking-tight">
            Saved Panel Notes &amp; PDFs
          </h2>
          <p className="font-body text-[13.5px] sm:text-[14px] text-on-surface-variant">
            Review board PDFs, formula tables, and bilingual study summaries from your enrolled batches.
          </p>
        </div>

        <form
          role="search"
          className="relative flex items-center w-full md:w-80"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search saved notes"
            placeholder="Search notes or formulas..."
            className="w-full h-10 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
          />
          <Search className="w-4 h-4 text-on-surface-variant absolute right-3" aria-hidden="true" />
        </form>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container border border-surface-container-highest">
          <button
            type="button"
            onClick={() => setOnlyBookmarked(false)}
            className={`px-3 py-1.5 rounded-md font-label text-[13px] font-semibold whitespace-nowrap ${
              !onlyBookmarked
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All Panel Notes ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyBookmarked(true)}
            className={`px-3 py-1.5 rounded-md font-label text-[13px] font-semibold whitespace-nowrap ${
              onlyBookmarked
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Bookmarked ({notes.filter((n) => n.bookmarked).length})
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-stretch">
        {filtered.map((note) => (
          <article
            key={note.id}
            className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 flex flex-col justify-between gap-4 h-full"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(note.id)}
                  aria-label={note.bookmarked ? 'Remove bookmark' : 'Bookmark note'}
                  className={`p-1.5 rounded-md border transition-colors ${
                    note.bookmarked
                      ? 'bg-primary-tint border-primary/30 text-primary'
                      : 'border-surface-container-highest text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${note.bookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-semibold text-primary uppercase tracking-wider">
                  {note.subject} · {note.pages} Pages
                </span>
                <h3 className="font-headline text-[16px] font-semibold text-on-surface">
                  {note.title}
                </h3>
                <p className="font-body text-[12px] text-on-surface-variant">
                  {note.courseTitle} · Updated {note.updatedAt}
                </p>
              </div>

              <p className="font-body text-[13px] text-on-surface-variant line-clamp-2">
                {note.highlights[0]}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-surface-container">
              <button
                type="button"
                onClick={() => onOpenNote(note)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-on-surface font-label text-[13px] font-semibold hover:bg-surface-container whitespace-nowrap"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Read PDF</span>
              </button>
              <button
                type="button"
                onClick={() => onDownloadNote(note)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 whitespace-nowrap"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
