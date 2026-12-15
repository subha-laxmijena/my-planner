import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Compass, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { SafeImage } from '../components/ui/SafeImage';
import { CURATED_ASSETS, generateId, readAndCompressImage } from '../utils/storage';
import { getTodayISO } from '../utils/plannerMath';
import type { BucketCategory, BucketItem } from '../types/planner';

const BUCKET_CATEGORIES: BucketCategory[] = [
  'Places I Want to Visit',
  'Things I Want to Experience',
  'Skills I Want to Learn',
  'Things I Want to Buy',
  'Personal Milestones',
  'New Experiences',
];

const CURATED_PRESETS = [
  { label: 'Paris Sunset', url: CURATED_ASSETS.parisSunset },
  { label: 'Coastal Escape', url: CURATED_ASSETS.coastalEscape },
  { label: 'Dream Desk', url: CURATED_ASSETS.minimalDesk },
  { label: 'Spa Ritual', url: CURATED_ASSETS.wellnessRitual },
];

export const BucketListPage: React.FC = () => {
  const { data, updateData, celebrate } = usePlanner();
  const [catFilter, setCatFilter] = useState<BucketCategory | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BucketCategory>('Places I Want to Visit');
  const [imageUrl, setImageUrl] = useState<string>(CURATED_ASSETS.parisSunset);
  const [error, setError] = useState('');

  const filtered = useMemo(
    () =>
      data.bucketList.filter((item) =>
        catFilter === 'All' ? true : item.category === catFilter
      ),
    [data.bucketList, catFilter]
  );

  const completedCount = data.bucketList.filter((i) => i.completed).length;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 720, 0.82);
      setImageUrl(compressed);
    } catch {
      // ignore
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please name your bucket list dream.');
      return;
    }
    const created: BucketItem = {
      id: generateId('bkt'),
      title: title.trim(),
      description: description.trim(),
      category,
      imageUrl: imageUrl || undefined,
      completed: false,
    };
    updateData((prev) => ({ ...prev, bucketList: [created, ...prev.bucketList] }));
    setTitle('');
    setDescription('');
    setError('');
    setModalOpen(false);
  };

  const handleToggleComplete = (item: BucketItem) => {
    const nextCompleted = !item.completed;
    updateData((prev) => ({
      ...prev,
      bucketList: prev.bucketList.map((b) =>
        b.id === item.id
          ? {
              ...b,
              completed: nextCompleted,
              completedDate: nextCompleted ? getTodayISO() : undefined,
            }
          : b
      ),
    }));
    if (nextCompleted) {
      celebrate(`Bucket list dream lived: "${item.title}"!`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Bucket List
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)] tabular-nums">
            {completedCount} of {data.bucketList.length} dreams lived
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap shrink-0"
          style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
        >
          <Plus className="w-4 h-4" />
          Add Dream
        </button>
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-1.5">
        {(['All', ...BUCKET_CATEGORIES] as (BucketCategory | 'All')[]).map((c) => {
          const active = catFilter === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
              style={
                active
                  ? { background: 'linear-gradient(135deg, #A51D65, #D52B88)' }
                  : undefined
              }
            >
              {c}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="Collect places, milestones & experiences"
          description="Turn someday wishes into visual cards—and celebrate every time you check one off."
          actionLabel="Add First Bucket List Dream"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <motion.article
              key={item.id}
              layout
              className="planner-card planner-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div className="relative h-48 overflow-hidden">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  fallbackTitle={item.title}
                  className={`w-full h-full object-cover transition-transform duration-300 ${
                    item.completed ? 'scale-105' : ''
                  }`}
                />
                {item.completed && (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(75,16,56,0.58) 0%, rgba(213,43,136,0.45) 100%)',
                    }}
                  >
                    <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white/95 text-[#67143F] text-xs font-semibold shadow-md">
                      <Sparkles className="w-3.5 h-3.5 text-[#D52B88]" />
                      Dream Achieved
                    </div>
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">{item.category}</p>
                  <h3 className="mt-1 font-editorial text-xl font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(item)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                      item.completed
                        ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)]'
                        : 'border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {item.completed ? 'Completed' : 'Mark Achieved'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        bucketList: prev.bucketList.filter((b) => b.id !== item.id),
                      }))
                    }
                    aria-label={`Delete bucket list dream ${item.title}`}
                    className="p-1.5 text-[var(--text-muted)] hover:text-[#C1125B]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Bucket List Dream"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label htmlFor="bkt-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Dream title
            </label>
            <input
              id="bkt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., See the Northern Lights in winter"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label htmlFor="bkt-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Category
            </label>
            <select
              id="bkt-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as BucketCategory)}
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              {BUCKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bkt-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description
            </label>
            <textarea
              id="bkt-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how this experience will feel..."
              className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Visual image (choose preset or upload your own)
            </span>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {CURATED_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setImageUrl(p.url)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    imageUrl === p.url
                      ? 'border-[var(--accent-bright)] bg-[var(--accent-tint)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--border-strong)] hover:bg-[var(--bg-muted)]">
              <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Upload personal photo
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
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
              Add to Bucket List
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
