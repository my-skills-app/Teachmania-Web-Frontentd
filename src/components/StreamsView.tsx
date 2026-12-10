import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Compass,
  Layers,
  Loader2,
  Search,
} from 'lucide-react';
import { ActiveStreamInfo, StreamItem, SuperStreamGroup } from '../types/portal';
import { CourseImage } from './CourseImage';

interface StreamsViewProps {
  superStreams: SuperStreamGroup[];
  selectedStreamId: string;
  activeStream?: ActiveStreamInfo | null;
  selectedMedium: 'Hindi' | 'English';
  savingStreamId?: string | null;
  isLoading?: boolean;
  onMediumChange: (medium: 'Hindi' | 'English') => void;
  onSelectStream: (group: SuperStreamGroup, stream: StreamItem) => void;
}

export function StreamsView({
  superStreams,
  selectedStreamId,
  activeStream,
  selectedMedium,
  savingStreamId = null,
  isLoading = false,
  onMediumChange,
  onSelectStream,
}: StreamsViewProps) {
  const [activeGroupId, setActiveGroupId] = useState<string>('all');
  const [query, setQuery] = useState('');

  const activeSelection = useMemo(() => {
    for (const group of superStreams) {
      const found = group.streams.find((s) => s.id === selectedStreamId);
      if (found) {
        return { group, stream: found };
      }
    }
    return null;
  }, [superStreams, selectedStreamId]);

  const totalStreamsCount = useMemo(
    () => superStreams.reduce((sum, g) => sum + g.streams.length, 0),
    [superStreams]
  );

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();

    return superStreams
      .filter((group) => activeGroupId === 'all' || group.id === activeGroupId)
      .map((group) => {
        if (!q) return group;
        const groupMatches = group.superStreamName.toLowerCase().includes(q);
        const matchedStreams = groupMatches
          ? group.streams
          : group.streams.filter(
              (s) =>
                s.streamName.toLowerCase().includes(q) ||
                s.description.toLowerCase().includes(q)
            );
        return {
          ...group,
          streams: matchedStreams,
        };
      })
      .filter((group) => group.streams.length > 0);
  }, [superStreams, activeGroupId, query]);

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      {/* 1. Header Card + Search */}
      <section
        aria-label="Streams header"
        className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-headline text-[22px] sm:text-[24px] font-semibold text-on-surface tracking-tight">
              Streams &amp; Boards
            </h2>
            {(activeStream || activeSelection) && (
              <span className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-primary-tint text-on-primary-tint font-label text-[12px] font-semibold">
                {(activeStream?.imageUrl || activeSelection?.stream.imageUrl) ? (
                  <span className="w-5 h-5 rounded-full bg-white border border-surface-container-highest overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                    <CourseImage
                      key={
                        activeStream?.imageUrl ||
                        activeSelection?.stream.imageUrl ||
                        'active-stream'
                      }
                      src={
                        activeStream?.imageUrl ||
                        activeSelection?.stream.imageUrl ||
                        ''
                      }
                      alt={
                        activeStream?.streamName ||
                        activeSelection?.stream.streamName ||
                        'Active stream'
                      }
                      compact
                      eager
                      className="w-full h-full object-contain rounded-full"
                    />
                  </span>
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate max-w-[240px] sm:max-w-xs">
                  {activeStream?.superStreamName ||
                    activeSelection?.group.superStreamName}
                  {(activeStream?.superStreamName ||
                    activeSelection?.group.superStreamName) &&
                  (activeStream?.streamName || activeSelection?.stream.streamName)
                    ? ' · '
                    : ''}
                  {activeStream?.streamName || activeSelection?.stream.streamName}
                </span>
              </span>
            )}
          </div>
          <p className="font-body text-[13.5px] sm:text-[14px] text-on-surface-variant">
            Select your class, state board, or entrance stream to personalize courses and batches.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto shrink-0">
          {/* Medium Selector (Hindi / English) */}
          <div
            role="group"
            aria-label="Study medium"
            className="inline-flex items-center p-1 rounded-lg bg-surface-container border border-surface-container-highest shrink-0 self-start sm:self-auto"
          >
            {(['Hindi', 'English'] as const).map((med) => {
              const active = selectedMedium === med;
              return (
                <button
                  key={med}
                  type="button"
                  onClick={() => onMediumChange(med)}
                  aria-pressed={active}
                  disabled={Boolean(savingStreamId)}
                  className={`px-3 py-1.5 rounded-md font-label text-[12.5px] font-semibold transition-colors duration-100 cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {med}
                </button>
              );
            })}
          </div>

          <form
            role="search"
            className="relative flex items-center w-full sm:w-64 lg:w-72 shrink-0"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search streams or boards"
              placeholder="Search board, class, or exam..."
              className="w-full h-10 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none transition-colors duration-100"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-2 inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-variant hover:text-primary"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>

      {/* 2. Super-Stream Filter Tabs */}
      {superStreams.length > 0 && (
        <section
          aria-label="Filter by class or category"
          className="flex items-center overflow-x-auto pb-1 -mb-1"
        >
          <div
            role="tablist"
            aria-label="Super stream categories"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-surface-container border border-surface-container-highest"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeGroupId === 'all'}
              onClick={() => setActiveGroupId('all')}
              className={`px-3 py-1.5 rounded-md font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
                activeGroupId === 'all'
                  ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All ({totalStreamsCount})
            </button>

            {superStreams.map((group) => {
              const isTabActive = activeGroupId === group.id;
              const containsSelected = group.streams.some(
                (s) => s.id === selectedStreamId
              );
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isTabActive}
                  onClick={() => setActiveGroupId(group.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
                    isTabActive
                      ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span>{group.superStreamName}</span>
                  {containsSelected && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Super-Stream Sections & Stream Cards */}
      {isLoading && superStreams.length === 0 ? (
        <section
          aria-label="Loading streams"
          className="flex flex-col gap-5"
        >
          {[1, 2].map((sectionIdx) => (
            <div
              key={sectionIdx}
              className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 flex flex-col gap-4 animate-pulse"
            >
              <div className="h-5 w-32 rounded bg-surface-container" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((cardIdx) => (
                  <div
                    key={cardIdx}
                    className="h-20 rounded-xl bg-surface-container-low border border-surface-container"
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : visibleGroups.length === 0 ? (
        <div className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-10 text-center flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-tint text-on-primary-tint flex items-center justify-center">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="font-headline text-[16px] font-semibold text-on-surface">
            No streams match your search
          </p>
          <p className="font-body text-[13px] text-on-surface-variant max-w-md">
            Try searching another state board, class, or entrance exam name.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveGroupId('all');
            }}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
          >
            Show All Streams
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {visibleGroups.map((group) => {
            const hasSelectedInGroup = group.streams.some(
              (s) => s.id === selectedStreamId
            );
            return (
              <section
                key={group.id}
                aria-label={`${group.superStreamName} streams`}
                className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 sm:p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-surface-container">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-headline text-[16px] sm:text-[17px] font-semibold text-on-surface leading-tight truncate">
                        {group.superStreamName}
                      </h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {hasSelectedInGroup && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-[11px] font-semibold">
                        Active Category
                      </span>
                    )}
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {group.streams.length}{' '}
                      {group.streams.length === 1 ? 'stream' : 'streams'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {group.streams.map((stream) => {
                    const isSelected = stream.id === selectedStreamId;
                    const isSaving = savingStreamId === stream.id;
                    return (
                      <button
                        key={stream.id}
                        type="button"
                        onClick={() => onSelectStream(group, stream)}
                        disabled={Boolean(savingStreamId)}
                        aria-pressed={isSelected}
                        className={`group text-left p-3.5 rounded-xl border flex items-center gap-3.5 transition-all duration-150 cursor-pointer disabled:cursor-wait ${
                          isSelected
                            ? 'bg-primary-tint/55 border-primary ring-1 ring-primary/20'
                            : 'bg-surface-container-low border-surface-container-highest hover:border-primary/60 hover:bg-surface-container-lowest'
                        }`}
                      >
                        <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-xl bg-white dark:bg-surface-container-lowest border border-surface-container-highest overflow-hidden flex items-center justify-center shrink-0 p-1">
                          <CourseImage
                            src={stream.imageUrl}
                            alt={stream.streamName}
                            className="w-full h-full object-contain rounded-lg"
                          />
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                          <span
                            title={stream.streamName}
                            className={`font-title text-[14px] font-semibold leading-snug line-clamp-1 transition-colors ${
                              isSelected
                                ? 'text-primary'
                                : 'text-on-surface group-hover:text-primary'
                            }`}
                          >
                            {stream.streamName}
                          </span>
                          <span
                            title={stream.description}
                            className="font-body text-[12px] text-on-surface-variant line-clamp-1"
                          >
                            {isSaving ? 'Saving stream...' : stream.description}
                          </span>
                        </div>

                        {isSaving ? (
                          <span
                            aria-label="Saving stream"
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-tint text-primary shrink-0"
                          >
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          </span>
                        ) : isSelected ? (
                          <span
                            aria-label="Selected stream"
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary text-on-primary shrink-0"
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          </span>
                        ) : (
                          <ChevronRight
                            className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
