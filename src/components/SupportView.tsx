import { ChangeEvent, FormEvent, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  PlayCircle,
  Plus,
  Ticket,
  Upload,
  X,
} from 'lucide-react';
import { SupportTicket } from '../types/portal';

interface SupportViewProps {
  tickets: SupportTicket[];
  onCreateTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => void;
  onResolveTicket: (ticketId: string) => void;
  onNotify: (msg: string) => void;
}

export function SupportView({
  tickets,
  onCreateTicket,
  onResolveTicket,
  onNotify,
}: SupportViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachmentName(file.name);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!category || category === 'Select a category') {
      onNotify('Please select a ticket category.');
      return;
    }
    if (!description.trim()) {
      onNotify('Please describe your problem in detail.');
      return;
    }
    onCreateTicket({
      category,
      description: description.trim(),
      attachmentName: attachmentName || undefined,
    });
    setCategory('');
    setDescription('');
    setAttachmentName('');
    setModalOpen(false);
    onNotify('Support ticket submitted. Our team will reply within 24 hours.');
  };

  return (
    <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      {/* 1. Page Header + Single Primary Action */}
      <section
        aria-label="Support header"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <h2 className="font-headline text-[22px] sm:text-[24px] font-semibold text-on-surface tracking-tight">
            Support Tickets
          </h2>
          <p className="font-body text-[13.5px] sm:text-[14px] text-on-surface-variant">
            Check common fixes below or create a support ticket for direct help.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 shrink-0 whitespace-nowrap w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Ticket</span>
        </button>
      </section>

      {/* 2. Quick Self-Help Topics */}
      <section
        aria-label="Common help topics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
      >
        <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 flex flex-col gap-2 h-full">
          <div className="w-9 h-9 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center">
            <CreditCard className="w-4 h-4" aria-hidden="true" />
          </div>
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Payment &amp; Batch Unlock
          </h3>
          <p className="font-body text-[12px] text-on-surface-variant text-pretty">
            Enrolled batches unlock within 5 minutes. Attach your UPI transaction ID if delayed.
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 flex flex-col gap-2 h-full">
          <div className="w-9 h-9 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center">
            <PlayCircle className="w-4 h-4" aria-hidden="true" />
          </div>
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Video &amp; Live Playback
          </h3>
          <p className="font-body text-[12px] text-on-surface-variant text-pretty">
            Lower video quality to 360p on slow mobile data or switch network if buffering occurs.
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 flex flex-col gap-2 h-full">
          <div className="w-9 h-9 rounded-lg bg-success-container text-on-success-container flex items-center justify-center">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Panel PDFs &amp; Notes
          </h3>
          <p className="font-body text-[12px] text-on-surface-variant text-pretty">
            All class notes are available inside My Courses → View Playlist → Notes tab.
          </p>
        </article>
      </section>

      {/* 3. Tickets List or Empty State */}
      {tickets.length === 0 ? (
        <section
          aria-label="Your support tickets"
          className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-6 py-12 flex flex-col items-center justify-center text-center gap-3"
        >
          <div className="w-12 h-12 rounded-xl bg-surface-container-low text-on-surface-variant flex items-center justify-center">
            <Ticket className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="font-headline text-[16px] font-semibold text-on-surface">
              No active support tickets
            </h3>
            <p className="font-body text-[14px] text-on-surface-variant text-pretty">
              Need help with a batch, payment, or lecture? Click New Ticket above and our team will reply within 24 hours.
            </p>
          </div>
        </section>
      ) : (
        <section
          aria-label="Your support tickets"
          className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden"
        >
          <div className="px-5 py-3 border-b border-surface-container flex items-center justify-between">
            <h3 className="font-headline text-[16px] font-semibold text-on-surface">
              Your Support Tickets ({tickets.length})
            </h3>
          </div>
          <div className="divide-y divide-surface-container">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-primary tabular-nums">
                      #{ticket.id}
                    </span>
                    <span className="font-title text-[14px] font-semibold text-on-surface">
                      {ticket.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-sm font-label text-[11px] font-semibold ${
                        ticket.status === 'Resolved'
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {ticket.status}
                    </span>
                  </div>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {ticket.description}
                  </p>
                  <div className="flex items-center gap-3 font-body text-[12px] text-on-surface-variant">
                    <span>Created {ticket.createdAt}</span>
                    {ticket.attachmentName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Attachment: {ticket.attachmentName}</span>
                      </>
                    )}
                  </div>
                </div>

                {ticket.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => onResolveTicket(ticket.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-label text-[12px] font-semibold hover:bg-surface-container shrink-0 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                    <span>Mark Resolved</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create New Ticket Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-modal-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-surface-container flex items-center justify-between gap-3">
              <div>
                <h2 id="ticket-modal-title" className="font-headline text-[20px] font-semibold text-on-surface">
                  Create New Ticket
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Describe your issue and attach a screenshot if needed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="ticket-category" className="font-label text-[13px] font-semibold text-on-surface">
                  Category *
                </label>
                <select
                  id="ticket-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                >
                  <option value="">Select a category</option>
                  <option value="Payment & Batch Enrollment">Payment &amp; Batch Enrollment</option>
                  <option value="Video / Live Class Issue">Video / Live Class Issue</option>
                  <option value="PDF Notes & Test Series">PDF Notes &amp; Test Series</option>
                  <option value="Account & Profile">Account &amp; Profile</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="ticket-desc" className="font-label text-[13px] font-semibold text-on-surface">
                  Problem Description *
                </label>
                <textarea
                  id="ticket-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your problem in detail..."
                  className="p-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-label text-[13px] font-semibold text-on-surface">
                  Attach Screenshot (Optional)
                </span>
                <label
                  htmlFor="ticket-file"
                  className="flex items-center justify-center gap-2 p-4 rounded-lg border border-dashed border-outline-variant bg-surface-container-low hover:bg-surface-container cursor-pointer transition-colors duration-100"
                >
                  <Upload className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <span className="font-body text-[12px] text-on-surface-variant truncate">
                    {attachmentName
                      ? `Selected: ${attachmentName}`
                      : 'Click to upload PNG or JPG (max 5 MB)'}
                  </span>
                  <input
                    id="ticket-file"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity duration-100"
              >
                <Ticket className="w-4 h-4" aria-hidden="true" />
                <span>Submit Ticket</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
