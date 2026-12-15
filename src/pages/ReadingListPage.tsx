import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Edit3,
  Heart,
  Plus,
  Quote,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { generateId, readAndCompressImage } from '../utils/storage';
import type { BookItem, BookStatus } from '../types/planner';

type BookTab = 'All' | BookStatus | 'Favourites';

export const ReadingListPage: React.FC = () => {
  const { data, updateData, celebrate } = usePlanner();
  const [tab, setTab] = useState<BookTab>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookItem | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('Personal Growth');
  const [status, setStatus] = useState<BookStatus>('Currently Reading');
  const [progress, setProgress] = useState(0);
  const [rating, setRating] = useState(0);
  const [coverUrl, setCoverUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [quoteDraft, setQuoteDraft] = useState('');
  const [quotes, setQuotes] = useState<string[]>([]);
  const [error, setError] = useState('');

  const filteredBooks = useMemo(() => {
    return data.books.filter((b) => {
      if (tab === 'All') return true;
      if (tab === 'Favourites') return b.isFavorite;
      return b.status === tab;
    });
  }, [data.books, tab]);

  const openCreate = () => {
    setEditingBook(null);
    setTitle('');
    setAuthor('');
    setCategory('Personal Growth');
    setStatus('Currently Reading');
    setProgress(0);
    setRating(0);
    setCoverUrl('');
    setNotes('');
    setQuotes([]);
    setQuoteDraft('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (b: BookItem) => {
    setEditingBook(b);
    setTitle(b.title);
    setAuthor(b.author);
    setCategory(b.category);
    setStatus(b.status);
    setProgress(b.progress);
    setRating(b.rating);
    setCoverUrl(b.coverUrl ?? '');
    setNotes(b.notes);
    setQuotes(b.quotes);
    setQuoteDraft('');
    setError('');
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 520, 0.82);
      setCoverUrl(compressed);
    } catch {
      // ignore
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter the book title.');
      return;
    }
    const finalStatus: BookStatus = progress >= 100 ? 'Completed' : status;
    const finalProgress = finalStatus === 'Completed' ? 100 : progress;
    const wasCompleted = editingBook?.status === 'Completed';

    const payload: BookItem = {
      id: editingBook?.id ?? generateId('book'),
      title: title.trim(),
      author: author.trim() || 'Unknown Author',
      category: category.trim() || 'General',
      status: finalStatus,
      progress: finalProgress,
      rating,
      isFavorite: editingBook?.isFavorite ?? false,
      coverUrl: coverUrl || undefined,
      notes: notes.trim(),
      quotes,
    };

    updateData((prev) => ({
      ...prev,
      books: editingBook
        ? prev.books.map((x) => (x.id === editingBook.id ? payload : x))
        : [payload, ...prev.books],
    }));

    if (!wasCompleted && finalStatus === 'Completed') {
      celebrate(`Finished reading "${payload.title}"!`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Reading List
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Your digital bookshelf of stories, favourite passages, and reflections
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap shrink-0"
          style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
        >
          <Plus className="w-4 h-4" />
          Add Book
        </button>
      </div>

      {/* Tabs */}
      <div
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
        role="tablist"
        aria-label="Bookshelf filters"
      >
        {(['All', 'Currently Reading', 'Want to Read', 'Completed', 'Favourites'] as BookTab[]).map(
          (t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  active ? 'text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  active
                    ? { background: 'linear-gradient(135deg, #A51D65, #D52B88)' }
                    : undefined
                }
              >
                {t}
              </button>
            );
          }
        )}
      </div>

      {filteredBooks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={data.books.length === 0 ? 'Curate your 2027 bookshelf' : 'No books in this shelf'}
          description="Track books you are currently reading, save favourite quotes, and rate every chapter of your reading year."
          actionLabel="Add Your First Book"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              className="planner-card planner-card-interactive rounded-2xl p-5 flex gap-4"
            >
              {/* Book cover */}
              <div className="w-24 h-36 rounded-xl overflow-hidden shrink-0 border border-[var(--border-subtle)] shadow-sm">
                {book.coverUrl ? (
                  <img
                    src={book.coverUrl}
                    alt={`Cover of ${book.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full p-2.5 flex flex-col justify-between text-white"
                    style={{
                      background:
                        'linear-gradient(155deg, #4B1038 0%, #A51D65 65%, #D52B88 100%)',
                    }}
                  >
                    <span className="text-[9px] uppercase tracking-widest text-[#FCE3F1]/80 truncate">
                      {book.category}
                    </span>
                    <p className="font-editorial text-xs font-semibold leading-snug line-clamp-3">
                      {book.title}
                    </p>
                    <span className="text-[10px] text-[#FCE3F1]/85 truncate">
                      {book.author}
                    </span>
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)] leading-snug truncate">
                        {book.title}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {book.author} · {book.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          books: prev.books.map((b) =>
                            b.id === book.id ? { ...b, isFavorite: !b.isFavorite } : b
                          ),
                        }))
                      }
                      aria-label={
                        book.isFavorite
                          ? `Remove ${book.title} from favourites`
                          : `Favourite ${book.title}`
                      }
                      className="p-1 text-[var(--accent-bright)] shrink-0"
                    >
                      <Heart
                        className={`w-4 h-4 ${book.isFavorite ? 'fill-current' : 'opacity-45'}`}
                      />
                    </button>
                  </div>

                  {/* Rating stars */}
                  <div className="mt-2 flex items-center gap-0.5" aria-label={`Rating ${book.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            books: prev.books.map((b) =>
                              b.id === book.id ? { ...b, rating: star } : b
                            ),
                          }))
                        }
                        aria-label={`Rate ${book.title} ${star} stars`}
                        className="p-0.5 text-[var(--accent-bright)]"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            star <= book.rating ? 'fill-current' : 'opacity-25'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  {book.quotes.length > 0 && (
                    <p className="mt-2 text-xs italic font-editorial text-[var(--text-secondary)] line-clamp-2 flex items-start gap-1">
                      <Quote className="w-3 h-3 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
                      <span>{book.quotes[0]}</span>
                    </p>
                  )}
                </div>

                {/* Progress & actions */}
                <div className="mt-3 pt-2 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                    <span className="text-[var(--text-muted)]">Progress</span>
                    <span className="font-semibold text-[var(--accent-primary)]">
                      {book.progress}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={book.progress}
                    aria-label={`Reading progress for ${book.title}`}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateData((prev) => ({
                        ...prev,
                        books: prev.books.map((b) =>
                          b.id === book.id
                            ? {
                                ...b,
                                progress: val,
                                status: val === 100 ? 'Completed' : b.status === 'Want to Read' && val > 0 ? 'Currently Reading' : b.status,
                              }
                            : b
                        ),
                      }));
                    }}
                    className="w-full accent-[#D52B88]"
                  />
                  <div className="mt-1.5 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(book)}
                      aria-label={`Edit ${book.title}`}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          books: prev.books.filter((b) => b.id !== book.id),
                        }))
                      }
                      aria-label={`Delete ${book.title}`}
                      className="p-1 text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Book Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBook ? 'Edit Book' : 'Add Book to Shelf'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="bk-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Book title
              </label>
              <input
                id="bk-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Atomic Habits"
                className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-author" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Author
              </label>
              <input
                id="bk-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., James Clear"
                className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="bk-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Genre / Category
              </label>
              <input
                id="bk-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="planner-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-status" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Shelf
              </label>
              <select
                id="bk-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as BookStatus)}
                className="planner-input w-full px-3 py-2 rounded-xl text-sm"
              >
                <option value="Currently Reading">Currently Reading</option>
                <option value="Want to Read">Want to Read</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label htmlFor="bk-prog" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Progress ({progress}%)
              </label>
              <input
                id="bk-prog"
                type="range"
                min={0}
                max={100}
                step={5}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full mt-2 accent-[#D52B88]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bk-notes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Notes &amp; takeaways
            </label>
            <textarea
              id="bk-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Favourite quotes
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={quoteDraft}
                onChange={(e) => setQuoteDraft(e.target.value)}
                placeholder="Save a memorable line..."
                aria-label="Add favourite quote"
                className="planner-input flex-1 px-3 py-2 rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!quoteDraft.trim()) return;
                  setQuotes((prev) => [...prev, quoteDraft.trim()]);
                  setQuoteDraft('');
                }}
                className="px-3 py-2 rounded-xl text-xs font-medium bg-[var(--bg-muted)] text-[var(--accent-primary)]"
              >
                Add Quote
              </button>
            </div>
            {quotes.length > 0 && (
              <ul className="mt-2 space-y-1">
                {quotes.map((q, idx) => (
                  <li
                    key={`${q}-${idx}`}
                    className="flex items-center justify-between text-xs italic px-3 py-1.5 rounded-lg bg-[var(--bg-surface-soft)]"
                  >
                    <span>&ldquo;{q}&rdquo;</span>
                    <button
                      type="button"
                      onClick={() => setQuotes((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove quote"
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--border-strong)] hover:bg-[var(--bg-muted)]">
              <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Upload cover image
              <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
            </label>
            {coverUrl && (
              <button
                type="button"
                onClick={() => setCoverUrl('')}
                className="text-xs text-[var(--text-muted)] hover:text-[#C1125B]"
              >
                Remove cover
              </button>
            )}
          </div>

          {error && (
            <p className="text-xs text-[#C1125B]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
            >
              Save Book
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
