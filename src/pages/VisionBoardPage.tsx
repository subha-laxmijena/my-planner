import React, { useMemo, useRef, useState } from 'react';
import {
  FolderPlus,
  Grid,
  Image as ImageIcon,
  LayoutGrid,
  Move,
  Plus,
  Quote,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { SafeImage } from '../components/ui/SafeImage';
import { CURATED_ASSETS, generateId, readAndCompressImage } from '../utils/storage';
import type { VisionCard, VisionCategory } from '../types/planner';

const VISION_CATEGORIES: VisionCategory[] = [
  'Dream Lifestyle',
  'Career',
  'Education',
  'Travel',
  'Personal Growth',
  'Health and Fitness',
  'Financial Freedom',
  'Relationships',
];

const CURATED_GALLERY = [
  { label: 'Paris Balcony', url: CURATED_ASSETS.parisSunset, cat: 'Travel' as VisionCategory },
  { label: 'Minimal Studio Desk', url: CURATED_ASSETS.minimalDesk, cat: 'Career' as VisionCategory },
  { label: 'Wellness Ritual', url: CURATED_ASSETS.wellnessRitual, cat: 'Health and Fitness' as VisionCategory },
  { label: 'Coastal Sunset', url: CURATED_ASSETS.coastalEscape, cat: 'Dream Lifestyle' as VisionCategory },
  { label: 'Burgundy Peonies', url: CURATED_ASSETS.heroVelvet, cat: 'Personal Growth' as VisionCategory },
];

export const VisionBoardPage: React.FC = () => {
  const { data, updateData } = usePlanner();

  const [activeBoardId, setActiveBoardId] = useState(
    data.visionBoards[0]?.id ?? 'board-main'
  );
  const [categoryFilter, setCategoryFilter] = useState<VisionCategory | 'All'>('All');
  const [layoutMode, setLayoutMode] = useState<'collage' | 'masonry'>('collage');

  // Modals
  const [addCardModal, setAddCardModal] = useState(false);
  const [addBoardModal, setAddBoardModal] = useState(false);

  // Add card form
  const [cardType, setCardType] = useState<'image' | 'quote'>('image');
  const [cardCaption, setCardCaption] = useState('');
  const [cardQuote, setCardQuote] = useState('');
  const [cardCategory, setCardCategory] = useState<VisionCategory>('Dream Lifestyle');
  const [cardImage, setCardImage] = useState<string>(CURATED_ASSETS.parisSunset);
  const [cardError, setCardError] = useState('');

  // New board form
  const [boardName, setBoardName] = useState('');
  const [boardSub, setBoardSub] = useState('');

  // Drag & resize interaction state
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{
    cardId: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const activeBoard =
    data.visionBoards.find((b) => b.id === activeBoardId) ?? data.visionBoards[0];

  const visibleCards = useMemo(() => {
    return data.visionCards
      .filter((c) => c.boardId === activeBoard?.id)
      .filter((c) => (categoryFilter === 'All' ? true : c.category === categoryFilter))
      .sort((a, b) => a.zIndex - b.zIndex);
  }, [data.visionCards, activeBoard?.id, categoryFilter]);

  const bringToFront = (cardId: string) => {
    updateData((prev) => {
      const maxZ = prev.visionCards.reduce((m, c) => Math.max(m, c.zIndex), 1);
      return {
        ...prev,
        visionCards: prev.visionCards.map((c) =>
          c.id === cardId ? { ...c, zIndex: maxZ + 1 } : c
        ),
      };
    });
  };

  const startPointerAction = (
    e: React.PointerEvent,
    card: VisionCard,
    mode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    bringToFront(card.id);
    dragState.current = {
      cardId: card.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: card.x,
      origY: card.y,
      origW: card.width,
      origH: card.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const st = dragState.current;
    if (!st) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    const maxCanvasW = canvasRef.current ? canvasRef.current.clientWidth : 960;

    updateData((prev) => ({
      ...prev,
      visionCards: prev.visionCards.map((c) => {
        if (c.id !== st.cardId) return c;
        if (st.mode === 'move') {
          return {
            ...c,
            x: Math.max(8, Math.min(maxCanvasW - 140, Math.round(st.origX + dx))),
            y: Math.max(8, Math.round(st.origY + dy)),
          };
        }
        return {
          ...c,
          width: Math.max(170, Math.min(520, Math.round(st.origW + dx))),
          height: Math.max(130, Math.min(520, Math.round(st.origH + dy))),
        };
      }),
    }));
  };

  const handlePointerUp = () => {
    dragState.current = null;
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 840, 0.82);
      setCardImage(compressed);
    } catch {
      // ignore
    }
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (cardType === 'quote' && !cardQuote.trim()) {
      setCardError('Please write your motivational quote.');
      return;
    }
    if (cardType === 'image' && !cardImage) {
      setCardError('Please upload or choose an image.');
      return;
    }
    const maxZ = data.visionCards.reduce((m, c) => Math.max(m, c.zIndex), 0);
    const offset = (visibleCards.length % 5) * 34;
    const created: VisionCard = {
      id: generateId('vis'),
      boardId: activeBoard?.id ?? 'board-main',
      type: cardType,
      imageUrl: cardType === 'image' ? cardImage : undefined,
      caption: cardCaption.trim() || (cardType === 'quote' ? '2027 Affirmation' : 'Dream Vision'),
      quote: cardType === 'quote' ? cardQuote.trim() : undefined,
      category: cardCategory,
      x: 24 + offset,
      y: 24 + offset,
      width: cardType === 'quote' ? 260 : 240,
      height: cardType === 'quote' ? 175 : 290,
      zIndex: maxZ + 1,
    };

    updateData((prev) => ({ ...prev, visionCards: [...prev.visionCards, created] }));
    setCardCaption('');
    setCardQuote('');
    setCardError('');
    setAddCardModal(false);
  };

  const handleCreateBoard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardName.trim()) return;
    const created = {
      id: generateId('board'),
      name: boardName.trim(),
      subtitle: boardSub.trim() || 'Curated dream collage',
    };
    updateData((prev) => ({
      ...prev,
      visionBoards: [...prev.visionBoards, created],
    }));
    setActiveBoardId(created.id);
    setBoardName('');
    setBoardSub('');
    setAddBoardModal(false);
  };

  const canvasMinHeight = useMemo(() => {
    const lowest = visibleCards.reduce((max, c) => Math.max(max, c.y + c.height + 40), 560);
    return Math.max(560, lowest);
  }, [visibleCards]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Vision Board
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {activeBoard?.subtitle || 'Drag, resize, and curate the visual story of your 2027'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAddBoardModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)] whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            New Board
          </button>
          <button
            type="button"
            onClick={() => {
              setCardError('');
              setAddCardModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
          >
            <Plus className="w-4 h-4" />
            Add Photo or Quote
          </button>
        </div>
      </div>

      {/* Board selector + Layout toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {data.visionBoards.map((board) => {
            const active = board.id === activeBoard?.id;
            return (
              <button
                key={board.id}
                type="button"
                onClick={() => setActiveBoardId(board.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'text-white shadow-xs'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  active
                    ? { background: 'linear-gradient(135deg, #67143F, #D52B88)' }
                    : undefined
                }
              >
                {board.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter vision board category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as VisionCategory | 'All')}
            className="planner-input px-3 py-1.5 rounded-xl text-xs"
          >
            <option value="All">All Categories</option>
            {VISION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="hidden md:inline-flex items-center p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setLayoutMode('collage')}
              aria-label="Freeform collage mode"
              className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                layoutMode === 'collage' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Collage
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('masonry')}
              aria-label="Grid gallery mode"
              className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                layoutMode === 'masonry' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Grid
            </button>
          </div>
        </div>
      </div>

      {/* Board Surface */}
      {visibleCards.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="Begin curating your dream collage"
          description="Upload personal photos, pick from editorial inspirations, or pin italic-serif quotes. In Collage mode you can drag and resize every card."
          actionLabel="Pin First Vision Card"
          onAction={() => setAddCardModal(true)}
        />
      ) : (
        <>
          {/* Desktop Interactive Movable/Resizable Collage */}
          {layoutMode === 'collage' && (
            <div className="hidden md:block space-y-2">
              <p className="text-xs text-[var(--text-muted)] text-right">
                Drag any card to reposition · Drag the bottom-right corner to resize
              </p>
              <div
                ref={canvasRef}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="relative w-full rounded-3xl border border-[var(--border-subtle)] overflow-hidden select-none"
                style={{
                  minHeight: canvasMinHeight,
                  backgroundColor: 'var(--bg-surface-soft)',
                  backgroundImage:
                    'radial-gradient(rgba(165, 29, 101, 0.12) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                }}
              >

              {visibleCards.map((card) => (
                <div
                  key={card.id}
                  style={{
                    left: card.x,
                    top: card.y,
                    width: card.width,
                    height: card.height,
                    zIndex: card.zIndex,
                  }}
                  onPointerDown={(e) => startPointerAction(e, card, 'move')}
                  className="absolute rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg cursor-grab active:cursor-grabbing flex flex-col group"
                >
                  {card.type === 'image' ? (
                    <div className="relative flex-1 overflow-hidden">
                      <SafeImage
                        src={card.imageUrl}
                        alt={card.caption}
                        fallbackTitle={card.caption}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    </div>
                  ) : (
                    <div
                      className="flex-1 p-5 flex flex-col justify-center items-center text-center"
                      style={{
                        background:
                          'linear-gradient(145deg, #4B1038 0%, #67143F 55%, #A51D65 100%)',
                      }}
                    >
                      <Quote className="w-4 h-4 text-[#F28CCB] mb-2 opacity-80" />
                      <p className="font-editorial italic text-base text-[#FFF0F7] leading-relaxed">
                        &ldquo;{card.quote}&rdquo;
                      </p>
                    </div>
                  )}

                  {/* Caption bar */}
                  <div className="px-3 py-2 bg-[var(--bg-surface)] flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {card.caption}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">
                        {card.category}
                      </p>
                    </div>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          visionCards: prev.visionCards.filter((x) => x.id !== card.id),
                        }))
                      }
                      aria-label={`Delete vision card ${card.caption}`}
                      className="p-1 text-[var(--text-muted)] hover:text-[#C1125B] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Resize handle */}
                  <button
                    type="button"
                    aria-label={`Resize ${card.caption}`}
                    onPointerDown={(e) => startPointerAction(e, card, 'resize')}
                    className="absolute bottom-1 right-1 w-5 h-5 rounded-md flex items-center justify-center bg-[var(--bg-surface)]/90 text-[var(--accent-primary)] opacity-0 group-hover:opacity-100 cursor-nwse-resize transition-opacity"
                  >
                    <Move className="w-3 h-3" />
                  </button>
                </div>
              ))}
              </div>
            </div>
          )}

          {/* Responsive Masonry / Grid Fallback (always shown on mobile, or when Grid selected on desktop) */}
          <div
            className={`${
              layoutMode === 'collage' ? 'md:hidden' : ''
            } columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4`}
          >
            {visibleCards.map((card) => (
              <article
                key={card.id}
                className="break-inside-avoid planner-card rounded-2xl overflow-hidden"
              >
                {card.type === 'image' ? (
                  <SafeImage
                    src={card.imageUrl}
                    alt={card.caption}
                    fallbackTitle={card.caption}
                    className="w-full h-auto object-cover"
                  />
                ) : (
                  <div
                    className="p-6 text-center"
                    style={{
                      background:
                        'linear-gradient(145deg, #4B1038 0%, #67143F 55%, #A51D65 100%)',
                    }}
                  >
                    <Quote className="w-4 h-4 text-[#F28CCB] mx-auto mb-2" />
                    <p className="font-editorial italic text-base text-[#FFF0F7] leading-relaxed">
                      &ldquo;{card.quote}&rdquo;
                    </p>
                  </div>
                )}
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {card.caption}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">{card.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        visionCards: prev.visionCards.filter((x) => x.id !== card.id),
                      }))
                    }
                    aria-label={`Delete vision card ${card.caption}`}
                    className="p-1 text-[var(--text-muted)] hover:text-[#C1125B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Add Card Modal */}
      <Modal
        open={addCardModal}
        onClose={() => setAddCardModal(false)}
        title="Pin to Vision Board"
      >
        <form onSubmit={handleCreateCard} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setCardType('image')}
              className={`py-2 rounded-lg text-xs font-medium ${
                cardType === 'image' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Photograph / Visual
            </button>
            <button
              type="button"
              onClick={() => setCardType('quote')}
              className={`py-2 rounded-lg text-xs font-medium ${
                cardType === 'quote' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Motivational Quote
            </button>
          </div>

          {cardType === 'image' ? (
            <div className="space-y-3">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Choose from curated inspiration or upload your photo
              </span>
              <div className="grid grid-cols-5 gap-2">
                {CURATED_GALLERY.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => {
                      setCardImage(g.url);
                      setCardCategory(g.cat);
                    }}
                    className={`rounded-xl overflow-hidden border-2 aspect-square ${
                      cardImage === g.url
                        ? 'border-[var(--accent-bright)]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={g.url}
                      alt={g.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
              <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--border-strong)] hover:bg-[var(--bg-muted)]">
                <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Upload photo from device
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
              </label>
            </div>
          ) : (
            <div>
              <label htmlFor="vis-quote" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Quote text
              </label>
              <textarea
                id="vis-quote"
                rows={3}
                value={cardQuote}
                onChange={(e) => setCardQuote(e.target.value)}
                placeholder="Write a sentence that lights you up..."
                className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="vis-caption" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Caption
              </label>
              <input
                id="vis-caption"
                type="text"
                value={cardCaption}
                onChange={(e) => setCardCaption(e.target.value)}
                placeholder="e.g., Autumn in Kyoto"
                className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
              />
            </div>
            <div>
              <label htmlFor="vis-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                id="vis-cat"
                value={cardCategory}
                onChange={(e) => setCardCategory(e.target.value as VisionCategory)}
                className="planner-input w-full px-3 py-2 rounded-xl text-sm"
              >
                {VISION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {cardError && (
            <p className="text-xs text-[#C1125B]" role="alert">
              {cardError}
            </p>
          )}

          <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddCardModal(false)}
              className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
            >
              Pin Card
            </button>
          </div>
        </form>
      </Modal>

      {/* New Board Modal */}
      <Modal
        open={addBoardModal}
        onClose={() => setAddBoardModal(false)}
        title="Create New Vision Board"
      >
        <form onSubmit={handleCreateBoard} className="space-y-4">
          <div>
            <label htmlFor="vb-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Board title
            </label>
            <input
              id="vb-name"
              type="text"
              value={boardName}
              onChange={(e) => setBoardName(e.target.value)}
              placeholder="e.g., Dream Career & Studio"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>
          <div>
            <label htmlFor="vb-sub" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Short subtitle (optional)
            </label>
            <input
              id="vb-sub"
              type="text"
              value={boardSub}
              onChange={(e) => setBoardSub(e.target.value)}
              placeholder="Spaces, milestones, and creative inspirations"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>
          <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddBoardModal(false)}
              className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
            >
              Create Board
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
