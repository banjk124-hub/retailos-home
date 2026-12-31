import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Gift, Layers3, PackageCheck, Sparkles } from 'lucide-react';
import { useMotionState } from '../../../shared/motion';
import { useShellNavigationOverlay } from '../../../platform/shell/shellNavigationContext';
import './HamperKitWorkspace.css';
import { DisplayHamperWorkspace } from './DisplayHamperWorkspace';
import { HamperPickedList } from './HamperPickedList';
import { getHamperContext, deleteHamperGiftSet, HamperCommitError } from './hamperCommitGateway';
import {
  deleteHamperCustomer,
  detachHamperCustomer,
  getHamperCustomer,
  getHamperCustomerDeletePreview,
} from './hamperCustomerGateway';
import type { HamperCustomerDeletePreview } from './hamperCustomerGateway';
import { getDisplayWorkingScopeId, readDisplayPendingCommitIntent, saveDisplayPendingCommitIntent, clearDisplayPendingCommitIntent } from './displayHamperData';
import type { HamperContextInvalidation } from './hamperRealtime';

type Props = {
  onWorkspaceChange: (open: boolean) => void;
};

const CAPABILITIES = [
  {
    id: 'ready-made',
    eyebrow: '01 · SUPPLIED COLLECTION',
    title: 'Hamper Kit có sẵn',
    description: 'Khám phá các bộ Hamper được cung cấp cho cửa hàng.',
    status: 'Nguồn bộ kit chưa kết nối',
    icon: PackageCheck,
    tone: 'ready',
  },
  {
    id: 'self-selected',
    eyebrow: '02 · SELF-SELECTED HAMPER',
    title: 'Hamper tự chọn',
    description: 'Chủ động chọn sản phẩm Seasonal và xây dựng cấu hình Hamper theo nhu cầu.',
    status: 'Mở không gian tự chọn',
    icon: Layers3,
    tone: 'display',
  },
] as const;

export function HamperKitWorkspace({ onWorkspaceChange }: Props) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(1);
  const [closing, setClosing] = useState(false);
  const [displayPhase, setDisplayPhase] = useState<'closed' | 'opening' | 'open' | 'closing'>('closed');
  const [pickedListRefreshToken, setPickedListRefreshToken] = useState(0);
  const [pendingEditContextId, setPendingEditContextId] = useState<string | null>(null);
  const [pendingSupplementContextId, setPendingSupplementContextId] = useState<string | null>(null);
  const [contextInvalidations, setContextInvalidations] = useState<Record<string, HamperContextInvalidation>>({});
  const [focusPickedContextId, setFocusPickedContextId] = useState<string | null>(null);
  const displayCardRef = useRef<HTMLElement | null>(null);
  const displayOverlayRef = useRef<HTMLDivElement | null>(null);
  const displayOriginRef = useRef<DOMRect | null>(null);
  const displayAnimationRef = useRef<Animation | null>(null);
  const entryRef = useRef<HTMLButtonElement>(null);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const exitAnimationsRef = useRef<Animation[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const closingRef = useRef(false);
  const { prefersReducedMotion } = useMotionState();
  useShellNavigationOverlay(displayPhase !== 'closed');

  const openWorkspace = useCallback(() => {
    if (open || closingRef.current || !entryRef.current) return;
    animationRef.current?.cancel();
    setOpen(true);
    onWorkspaceChange(true);
  }, [open, onWorkspaceChange]);

  useLayoutEffect(() => {
    if (!open || !entryRef.current) return;
    const card = entryRef.current;
    const rail = scrollRef.current;
    const mobileRoot = card.closest('.authenticated-shell-root--mobile');
    if (rail && mobileRoot) {
      // Symmetric padding and equal peer widths place the middle card at the scroll midpoint.
      // Use untransformed layout dimensions; transformed rectangles cause unstable snap settling.
      rail.scrollLeft = Math.max(0, (rail.scrollWidth - rail.clientWidth) / 2);
    }
    setActiveIndex(1);
    const target = card.getBoundingClientRect();
    const source = placeholderRef.current?.getBoundingClientRect() ?? target;
    if (prefersReducedMotion) {
      headingRef.current?.focus({ preventScroll: true });
      return;
    }
    const dx = source.left - target.left;
    const dy = source.top - target.top;
    const sx = source.width / Math.max(1, target.width);
    const sy = source.height / Math.max(1, target.height);
    const animation = card.animate([
      { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: '24px' },
      { transformOrigin: 'top left', transform: 'translate(0, 0) scale(1, 1)', borderRadius: '0px' },
    ], { duration: 520, easing: 'cubic-bezier(.18,.78,.16,1)', fill: 'both' });
    animationRef.current = animation;
    void animation.finished.then(() => {
      headingRef.current?.focus({ preventScroll: true });
    }).catch(() => undefined);

    const reveals = Array.from(workspaceRef.current?.querySelectorAll<HTMLElement>('[data-hamper-reveal]') ?? []);
    const recipes: Record<string, Keyframe[]> = {
      header: [{ opacity: 0, transform: 'translate3d(-18px, 4px, 0)', clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, transform: 'translate3d(0, 0, 0)', clipPath: 'inset(0 0 0 0)' }],
      title: [{ opacity: 0, transform: 'translate3d(0, 16px, 0) scale(.96)', filter: 'blur(4px)' }, { opacity: 1, transform: 'translate3d(0, -2px, 0) scale(1.01)', filter: 'blur(0)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
      section: [{ opacity: 0, transform: 'translate3d(18px, 0, 0) scale(.98)' }, { opacity: 1, transform: 'translate3d(-2px, 0, 0) scale(1.01)' }, { opacity: 1, transform: 'none' }],
      cards: [{ opacity: 0, clipPath: 'inset(0 0 8% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }],
      picked: [{ opacity: 0, transform: 'translate3d(24px, 0, 0) scale(.98)', clipPath: 'inset(0 0 0 100%)' }, { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', clipPath: 'inset(0 0 0 0)' }],
      ornament: [{ opacity: 0, transform: 'scale(.72) rotate(-18deg)' }, { opacity: .7, transform: 'scale(1.04) rotate(2deg)' }, { opacity: .7, transform: 'scale(1) rotate(0deg)' }],
      footer: [{ opacity: 0, transform: 'translate3d(0, 9px, 0)' }, { opacity: .75, transform: 'none' }],
    };
    const revealDelay: Record<string, number> = { header: 0, title: 65, ornament: 95, section: 125, cards: 145, picked: 235, footer: 285 };
    reveals.forEach((element) => {
      const key = element.dataset.hamperReveal ?? 'title';
      const duration = key === 'ornament' ? 620 : key === 'cards' ? 500 : key === 'footer' ? 360 : 460;
      element.animate(recipes[key] ?? recipes.title, {
        duration,
        delay: Number(element.dataset.revealDelay ?? revealDelay[key] ?? 0),
        easing: key === 'title' || key === 'section' || key === 'ornament' ? 'cubic-bezier(.22,1.18,.36,1)' : 'cubic-bezier(.22,.72,.2,1)',
        fill: 'both',
      });
    });
    const capabilityCards = Array.from(workspaceRef.current?.querySelectorAll<HTMLElement>('[data-capability-card]') ?? []);
    const capabilityAnimations: Animation[] = [];
    capabilityCards.forEach((element, index) => {
      const animation = element.animate([
        { opacity: 0 },
        { opacity: 1 },
      ], { duration: 360, delay: 145 + index * 32, easing: 'ease-out', fill: 'none' });
      capabilityAnimations.push(animation);
    });
    return () => {
      animation.cancel();
      animationRef.current?.cancel();
      animationRef.current = null;
      exitAnimationsRef.current.forEach((item) => item.cancel());
      exitAnimationsRef.current = [];
      reveals.forEach((element) => element.getAnimations().forEach((item) => item.cancel()));
      capabilityAnimations.forEach((item) => item.cancel());
    };
  }, [open, prefersReducedMotion]);

  const closeWorkspace = useCallback(async () => {
    if (!open || closingRef.current || !entryRef.current || !placeholderRef.current) return;
    closingRef.current = true;
    setClosing(true);
    const card = entryRef.current;
    animationRef.current?.cancel();
    animationRef.current = null;
    const from = card.getBoundingClientRect();
    const to = placeholderRef.current.getBoundingClientRect();
    exitAnimationsRef.current = [];
    if (!prefersReducedMotion) {
      const exitRecipes: Record<string, Keyframe[]> = {
        header: [{ opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }, { opacity: 0, transform: 'translate3d(-12px, 0, 0)', clipPath: 'inset(0 100% 0 0)' }],
        title: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0, 10px, 0) scale(.98)' }],
        section: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(12px, 0, 0)' }],
        cards: [{ opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }, { opacity: 0, transform: 'translate3d(0, 10px, 0) scale(.98)', clipPath: 'inset(0 0 8% 0)' }],
        picked: [{ opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }, { opacity: 0, transform: 'translate3d(18px, 0, 0)', clipPath: 'inset(0 0 0 100%)' }],
        ornament: [{ opacity: .7, transform: 'scale(1) rotate(0deg)' }, { opacity: 0, transform: 'scale(.82) rotate(12deg)' }],
        footer: [{ opacity: .75, transform: 'none' }, { opacity: 0, transform: 'translate3d(0, 7px, 0)' }],
        'ready-made': [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(-16px, 6px, 0) scale(.97)' }],
        'self-selected': [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0, 16px, 0) scale(.97)' }],

      };
      const exitElements = Array.from(workspaceRef.current?.querySelectorAll<HTMLElement>('[data-hamper-reveal], [data-capability-card]') ?? []);
      exitElements.forEach((element) => {
        element.getAnimations().forEach((item) => item.cancel());
        const key = element.dataset.hamperReveal ?? element.dataset.capabilityCard ?? 'title';
        const delay = key === 'picked' ? 0 : key === 'cards' ? 35 : key === 'section' ? 55 : key === 'title' ? 75 : key === 'header' ? 95 : key === 'ornament' ? 110 : 30;
        const exitAnimation = element.animate(exitRecipes[key] ?? exitRecipes.title, {
          duration: key === 'ornament' ? 210 : 245,
          delay,
          easing: 'cubic-bezier(.45,.05,.72,.32)',
          fill: 'both',
        });
        exitAnimationsRef.current.push(exitAnimation);
      });
      const dx = to.left - from.left;
      const dy = to.top - from.top;
      const sx = to.width / Math.max(1, from.width);
      const sy = to.height / Math.max(1, from.height);
      const animation = card.animate([
        { transformOrigin: 'top left', transform: 'translate(0, 0) scale(1, 1)', borderRadius: '0px' },
        { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: '24px' },
      ], { duration: 390, easing: 'cubic-bezier(.55,.08,.72,.32)', fill: 'both' });
      animationRef.current = animation;
      try { await animation.finished; } catch { /* Interrupted by unmount/navigation. */ }
    }
    setOpen(false);
    setClosing(false);
    closingRef.current = false;
    onWorkspaceChange(false);
    requestAnimationFrame(() => entryRef.current?.focus({ preventScroll: true }));
  }, [open, onWorkspaceChange, prefersReducedMotion]);

  const deleteCommittedGiftSet = useCallback(async (contextId: string, giftSetId: string) => {
    const userId = await getDisplayWorkingScopeId();
    if (!userId) throw new Error('Phiên nhân viên chưa sẵn sàng để xóa Gift Set.');
    const sessionId = 'delete-gift-set:' + contextId + ':' + giftSetId;
    type DeletePayload = {
      operation: 'delete_gift_set';
      contextId: string;
      giftSetId: string;
      expectedRevision: number;
    };

    let pending = await readDisplayPendingCommitIntent<DeletePayload>(userId, sessionId);
    if (!pending) {
      const current = await getHamperContext(contextId);
      if (!current) {
        setPickedListRefreshToken((value) => value + 1);
        return;
      }
      if (!current.giftSets.some((giftSet) => giftSet.id === giftSetId)) {
        setPickedListRefreshToken((value) => value + 1);
        throw new Error('Gift Set đã được thay đổi trên thiết bị khác. Danh sách đã được yêu cầu làm mới.');
      }
      if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
        throw new Error('Thiết bị chưa hỗ trợ khóa giao dịch an toàn để xóa.');
      }
      const payload: DeletePayload = {
        operation: 'delete_gift_set',
        contextId,
        giftSetId,
        expectedRevision: current.revision,
      };
      pending = {
        requestId: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        payload,
      };
      await saveDisplayPendingCommitIntent(userId, sessionId, pending);
    }

    try {
      await deleteHamperGiftSet(
        pending.requestId,
        pending.payload.contextId,
        pending.payload.giftSetId,
        pending.payload.expectedRevision,
      );
      // Keep the immutable intent until the authoritative read-back succeeds.
      await clearDisplayPendingCommitIntent(userId, sessionId, pending.requestId);
      setPickedListRefreshToken((value) => value + 1);
    } catch (error) {
      if (error instanceof HamperCommitError && error.outcome === 'rejected') {
        await clearDisplayPendingCommitIntent(userId, sessionId, pending.requestId);
        setPickedListRefreshToken((value) => value + 1);
      }
      // Unknown result deliberately retains the request ID/payload. A repeated
      // confirmation replays the same operation instead of deleting twice.
      throw error;
    }
  }, []);

  const previewCustomerDelete = useCallback((customerId: string) => getHamperCustomerDeletePreview(customerId), []);

  const isRejectedLifecycleError = (error: unknown) => {
    if (error instanceof HamperCommitError) return error.outcome === 'rejected';
    if (!error || typeof error !== 'object') return false;
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' && ['22023','22P02','40001','42501','P0002','23505','23514'].includes(code);
  };

  const detachPickedCustomer = useCallback(async (contextId: string, expectedRevision: number) => {
    const userId = await getDisplayWorkingScopeId();
    if (!userId) throw new Error('Phiên nhân viên chưa sẵn sàng để gỡ khách hàng.');
    const sessionId = 'detach-customer:' + contextId;
    type DetachPayload = { operation: 'detach_customer'; contextId: string; expectedRevision: number };
    let pending = await readDisplayPendingCommitIntent<DetachPayload>(userId, sessionId);
    if (!pending) {
      const current = await getHamperContext(contextId);
      if (!current || !current.customerId) {
        setPickedListRefreshToken((value) => value + 1);
        return;
      }
      if (current.revision !== expectedRevision) {
        setPickedListRefreshToken((value) => value + 1);
        throw new Error('Đơn vừa thay đổi. Danh sách đã được yêu cầu làm mới; hãy kiểm tra lại trước khi gỡ.');
      }
      if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
        throw new Error('Thiết bị chưa hỗ trợ khóa giao dịch an toàn.');
      }
      pending = {
        requestId: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        payload: { operation: 'detach_customer', contextId, expectedRevision },
      };
      await saveDisplayPendingCommitIntent(userId, sessionId, pending);
    } else if (pending.payload.contextId !== contextId || pending.payload.expectedRevision !== expectedRevision) {
      throw new Error('Lần gỡ trước đang chờ xác minh với revision cũ. Không tạo yêu cầu gỡ mới.');
    }

    try {
      const receipt = await detachHamperCustomer(
        pending.requestId,
        pending.payload.contextId,
        pending.payload.expectedRevision,
      );
      const latest = await getHamperContext(contextId);
      if (!latest || latest.customerId !== null || latest.revision < receipt.revision) {
        throw new HamperCommitError('Chưa thể xác minh kết quả gỡ Customer bằng dữ liệu mới nhất.', 'unknown', 'DETACH_READ_BACK_UNVERIFIED');
      }
      await clearDisplayPendingCommitIntent(userId, sessionId, pending.requestId);
      setPickedListRefreshToken((value) => value + 1);
    } catch (error) {
      if (isRejectedLifecycleError(error)) {
        await clearDisplayPendingCommitIntent(userId, sessionId, pending.requestId);
        setPickedListRefreshToken((value) => value + 1);
      }
      throw error;
    }
  }, []);

  const deletePickedCustomer = useCallback(async (preview: HamperCustomerDeletePreview) => {
    const userId = await getDisplayWorkingScopeId();
    if (!userId) throw new Error('Phiên nhân viên chưa sẵn sàng để xóa khách hàng.');
    const sessionId = 'delete-customer:' + preview.customerId;
    type DeleteCustomerPayload = {
      operation: 'delete_customer';
      customerId: string;
      contextCount: number;
      giftSetCount: number;
      productLineCount: number;
    };
    let pending = await readDisplayPendingCommitIntent<DeleteCustomerPayload>(userId, sessionId);
    if (!pending) {
      const latestPreview = await getHamperCustomerDeletePreview(preview.customerId);
      if (latestPreview.contextCount !== preview.contextCount
        || latestPreview.giftSetCount !== preview.giftSetCount
        || latestPreview.productLineCount !== preview.productLineCount) {
        setPickedListRefreshToken((value) => value + 1);
        throw new Error('Phạm vi đơn đã thay đổi từ lúc mở xác nhận. Hãy kiểm tra lại danh sách trước khi xóa.');
      }
      if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
        throw new Error('Thiết bị chưa hỗ trợ khóa giao dịch an toàn.');
      }
      pending = {
        requestId: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        payload: {
          operation: 'delete_customer',
          customerId: preview.customerId,
          contextCount: preview.contextCount,
          giftSetCount: preview.giftSetCount,
          productLineCount: preview.productLineCount,
        },
      };
      await saveDisplayPendingCommitIntent(userId, sessionId, pending);
    } else if (pending.payload.customerId !== preview.customerId
      || pending.payload.contextCount !== preview.contextCount
      || pending.payload.giftSetCount !== preview.giftSetCount
      || pending.payload.productLineCount !== preview.productLineCount) {
      throw new Error('Lần xóa trước đang chờ xác minh với phạm vi cũ. Không tạo yêu cầu xóa mới.');
    }

    try {
      const frozenPreview: HamperCustomerDeletePreview = {
        customerId: pending.payload.customerId,
        customerName: preview.customerName,
        customerPhone: preview.customerPhone,
        contextCount: pending.payload.contextCount,
        giftSetCount: pending.payload.giftSetCount,
        productLineCount: pending.payload.productLineCount,
      };
      await deleteHamperCustomer(pending.requestId, frozenPreview);
      const stillExists = await getHamperCustomer(preview.customerId);
      if (stillExists) {
        throw new HamperCommitError('Máy chủ đã phản hồi nhưng Customer vẫn còn sau khi xóa. Giữ khóa yêu cầu để xác minh lại.', 'unknown', 'CUSTOMER_DELETE_READ_BACK_UNVERIFIED');
      }
      await clearDisplayPendingCommitIntent(userId, sessionId, pending.requestId);
      setPickedListRefreshToken((value) => value + 1);
    } catch (error) {
      if (isRejectedLifecycleError(error)) {
        await clearDisplayPendingCommitIntent(userId, sessionId, pending.requestId);
        setPickedListRefreshToken((value) => value + 1);
      }
      throw error;
    }
  }, []);

  const handlePickedFocusHandled = useCallback(() => setFocusPickedContextId(null), []);

  const handleHamperInvalidation = useCallback((event: HamperContextInvalidation | null) => {
    if (!event) return;
    setContextInvalidations((current) => {
      const existing = current[event.contextId];
      if (existing && existing.revision >= event.revision) return current;
      const next = { ...current, [event.contextId]: event };
      const keys = Object.keys(next);
      if (keys.length > 128) {
        for (const staleKey of keys.slice(0, keys.length - 128)) delete next[staleKey];
      }
      return next;
    });
  }, []);

  const openDisplay = useCallback((editContextId?: string, supplementContextId?: string) => {
    if (displayPhase !== 'closed' || !displayCardRef.current) return;
    setPendingEditContextId(editContextId ?? null);
    setPendingSupplementContextId(supplementContextId ?? null);
    displayOriginRef.current = displayOriginRef.current ?? displayCardRef.current.getBoundingClientRect();
    setDisplayPhase('opening');
  }, [displayPhase]);

  useLayoutEffect(() => {
    if (displayPhase !== 'opening') return;
    const overlay = displayOverlayRef.current;
    const origin = displayOriginRef.current;
    if (!overlay || !origin || prefersReducedMotion) {
      setDisplayPhase('open');
      window.requestAnimationFrame(() => overlay?.querySelector<HTMLButtonElement>('.display-hamper__back')?.focus({ preventScroll: true }));
      return;
    }
    const sx = origin.width / Math.max(1, window.innerWidth);
    const sy = origin.height / Math.max(1, window.innerHeight);
    const animation = overlay.animate([
      { transformOrigin: 'top left', transform: 'translate(' + origin.left + 'px,' + origin.top + 'px) scale(' + sx + ',' + sy + ')', borderRadius: '21px' },
      { transformOrigin: 'top left', transform: 'translate(0,0) scale(1,1)', borderRadius: '0px' },
    ], { duration: 430, easing: 'cubic-bezier(.16,.82,.18,1)', fill: 'both' });
    displayAnimationRef.current = animation;
    void animation.finished.then(() => {
      setDisplayPhase('open');
      window.requestAnimationFrame(() => {
        overlay.querySelector<HTMLButtonElement>('.display-hamper__back')?.focus({ preventScroll: true });
        const elements = Array.from(overlay.querySelectorAll<HTMLElement>('[data-display-reveal]'));
        const recipes: Record<string, Keyframe[]> = {
          header: [{ opacity: 0, transform: 'translate3d(-16px,-5px,0)', clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }],
          title: [{ opacity: 0, transform: 'translate3d(0,24px,0) scale(.97)' }, { opacity: 1, transform: 'translate3d(0,-2px,0) scale(1.015)' }, { opacity: 1, transform: 'none' }],
          ornament: [{ opacity: 0, transform: 'scale(.72) rotate(-16deg)' }, { opacity: .82, transform: 'scale(1.07) rotate(3deg)' }, { opacity: .82, transform: 'none' }],
          toolbar: [{ opacity: 0, transform: 'translate3d(0,18px,0) scale(.985)' }, { opacity: 1, transform: 'translate3d(0,-2px,0)' }, { opacity: 1, transform: 'none' }],
          section: [{ opacity: 0, transform: 'translate3d(-15px,9px,0)' }, { opacity: 1, transform: 'none' }],
          product: [{ opacity: 0, transform: 'translate3d(0,22px,0) scale(.96)' }, { opacity: 1, transform: 'translate3d(0,-2px,0) scale(1.01)' }, { opacity: 1, transform: 'none' }],
          basket: [{ opacity: 0, transform: 'translate3d(24px,8px,0) scale(.98)' }, { opacity: 1, transform: 'translate3d(-2px,0,0) scale(1.005)' }, { opacity: 1, transform: 'none' }],
          content: [{ opacity: 0, transform: 'translate3d(0,13px,0)' }, { opacity: 1, transform: 'none' }],
        };
        const offsets: Record<string, number> = { header: 0, title: 55, ornament: 120, toolbar: 105, section: 145, product: 185, basket: 225 };
        elements.forEach((element) => {
          const rect = element.getBoundingClientRect();
          const kind = element.dataset.displayReveal ?? 'content';
          const vertical = Math.max(0, rect.top) / Math.max(1, window.innerHeight);
          const horizontal = Math.max(0, rect.left) / Math.max(1, window.innerWidth);
          const index = Number(element.dataset.productIndex ?? 0);
          const stagger = kind === 'product' ? Math.min(420, index * 48) : 0;
          const delay = Math.min(760, (offsets[kind] ?? 130) + vertical * 190 + horizontal * 34 + stagger);
          const duration = kind === 'ornament' ? 620 : kind === 'title' ? 480 : kind === 'product' ? 440 : kind === 'basket' ? 460 : 370;
          const easing = kind === 'title' || kind === 'ornament' || kind === 'product'
            ? 'cubic-bezier(.2,1.1,.3,1)'
            : 'cubic-bezier(.22,.72,.2,1)';
          element.animate(recipes[kind] ?? recipes.content, { duration, delay, easing, fill: 'both' });
        });
      });
    }).catch(() => undefined);
    return () => animation.cancel();
  }, [displayPhase, prefersReducedMotion]);

  const closeDisplay = useCallback(async () => {
    if (displayPhase !== 'open' || !displayCardRef.current) return;
    const overlay = displayOverlayRef.current;
    const origin = displayOriginRef.current;
    setDisplayPhase('closing');
    if (!overlay || !origin || prefersReducedMotion) {
      displayAnimationRef.current?.cancel();
      displayAnimationRef.current = null;
      setDisplayPhase('closed');
      displayOriginRef.current = null;
      setPendingEditContextId(null);
      setPendingSupplementContextId(null);

      setPickedListRefreshToken((current) => current + 1);
      requestAnimationFrame(() => displayCardRef.current?.focus({ preventScroll: true }));
      return;
    }
    const elements = Array.from(overlay.querySelectorAll<HTMLElement>('[data-display-reveal]'));
    const exits = elements.map((element) => {
      // The reveal timeline may still own a filled WAAPI effect. Cancel it before
      // handing opacity/transform ownership to the exit choreography.
      element.getAnimations().forEach((animation) => animation.cancel());
      return element.animate([
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translate3d(0,10px,0)' },
      ], { duration: 180, delay: element.dataset.displayReveal === 'product' ? 0 : 35, easing: 'ease-in', fill: 'both' }).finished.catch(() => undefined);
    });
    const sx = origin.width / Math.max(1, window.innerWidth);
    const sy = origin.height / Math.max(1, window.innerHeight);
    const collapse = overlay.animate([
      { transformOrigin: 'top left', transform: 'translate(0,0) scale(1,1)', borderRadius: '0px' },
      { transformOrigin: 'top left', transform: 'translate(' + origin.left + 'px,' + origin.top + 'px) scale(' + sx + ',' + sy + ')', borderRadius: '21px' },
    ], { duration: 390, easing: 'cubic-bezier(.58,.06,.72,.32)', fill: 'both' });
    displayAnimationRef.current = collapse;
    await Promise.all([collapse.finished.catch(() => undefined), ...exits]);
    // Keep the finished fill effect until React removes the portal. cancel() here resets
    // the overlay to full viewport for a frame, which produces a white flash on return.
    displayAnimationRef.current = null;
    setDisplayPhase('closed');
    displayOriginRef.current = null;
    setPendingEditContextId(null);
    setPendingSupplementContextId(null);

    setPickedListRefreshToken((current) => current + 1);
    requestAnimationFrame(() => displayCardRef.current?.focus({ preventScroll: true }));
  }, [displayPhase, prefersReducedMotion]);

  const focusCapability = useCallback((index: number) => {
    setActiveIndex(index);
    const rail = scrollRef.current;
    const mobileRoot = entryRef.current?.closest('.authenticated-shell-root--mobile');
    const card = rail?.querySelector<HTMLElement>(`[data-capability-card="${CAPABILITIES[index].id}"]`);
    if (!rail || !card || !mobileRoot) return;
    const railBounds = rail.getBoundingClientRect();
    const cardBounds = card.getBoundingClientRect();
    const left = rail.scrollLeft + cardBounds.left - railBounds.left - (rail.clientWidth - cardBounds.width) / 2;
    rail.scrollTo({ left, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [prefersReducedMotion]);

  const updateActiveCard = useCallback(() => {
    const rail = scrollRef.current;
    if (!rail) return;
    const railBounds = rail.getBoundingClientRect();
    const center = railBounds.left + rail.clientWidth / 2;
    const cards = Array.from(rail.querySelectorAll<HTMLElement>('[data-capability-card]'));
    let nearest = 0;
    let distance = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const cardBounds = card.getBoundingClientRect();
      const cardCenter = cardBounds.left + cardBounds.width / 2;
      const nextDistance = Math.abs(center - cardCenter);
      if (nextDistance < distance) { distance = nextDistance; nearest = index; }
    });
    setActiveIndex(nearest);
  }, []);

  return (
    <div className={`hamper-kit-experience${open ? ' is-open' : ''}`}>
      <div className="hamper-kit-experience__origin" ref={placeholderRef} aria-hidden="true">
        <span />
      </div>
      <button
        ref={entryRef}
        type="button"
        className="hamper-kit-entry"
        onClick={openWorkspace}
        aria-label="Mở không gian Hamper Kit"
        aria-hidden={open || undefined}
        tabIndex={open ? -1 : 0}
      >
        <span className="hamper-kit-entry__orbit" aria-hidden="true" />
        <span className="hamper-kit-entry__seal" aria-hidden="true"><Gift size={29} strokeWidth={1.35} /></span>
        <span className="hamper-kit-entry__copy">
          <span className="hamper-kit-entry__eyebrow">TẾT ATELIER · HAMPER COLLECTION</span>
          <strong>Hamper Kit</strong>
          <span>Không gian chuẩn bị và tuyển chọn Hamper.</span>
        </span>
        <span className="hamper-kit-entry__arrow" aria-hidden="true"><ArrowRight size={20} /></span>
      </button>

      {open && (
        <section ref={workspaceRef} className={`hamper-workspace${closing ? ' is-closing' : ''}`} aria-labelledby="hamper-workspace-title">
          <div className="hamper-workspace__grain" aria-hidden="true" />
          <div className="hamper-workspace__ornament hamper-workspace__ornament--one" data-hamper-reveal="ornament" aria-hidden="true" />
          <div className="hamper-workspace__ornament hamper-workspace__ornament--two" data-hamper-reveal="ornament" data-reveal-delay="90" aria-hidden="true" />
          <div className="hamper-workspace__content">
            <header className="hamper-workspace__header" data-hamper-reveal="header">
              <button type="button" className="hamper-workspace__back" onClick={() => void closeWorkspace()}>
                <ArrowLeft size={17} /> Về không gian Tết
              </button>
              <span className="hamper-workspace__context">TẾT COLLECTION <i /> HAMPER ATELIER</span>
            </header>
            <div className="hamper-workspace__intro">
              <div className="hamper-workspace__title-block" data-hamper-reveal="title" data-reveal-delay="55">
                <span className="hamper-workspace__eyebrow"><Sparkles size={13} /> THE ART OF GIFTING</span>
                <h1 id="hamper-workspace-title" ref={headingRef} tabIndex={-1}>Hamper Kit</h1>
                <p>Chọn cách chuẩn bị Hamper hoặc xem lại những bộ đã được xác nhận.</p>
              </div>
              <div className="hamper-workspace__stamp" data-hamper-reveal="ornament" data-reveal-delay="130" aria-hidden="true">
                <span>GIFT</span><strong>贈</strong><small>WITH CARE</small>
              </div>
            </div>

            <section className="hamper-capabilities" aria-labelledby="hamper-capabilities-title">
              <div className="hamper-capabilities__heading" data-hamper-reveal="section" data-reveal-delay="100">
                <div><span>CHOOSE YOUR JOURNEY</span><h2 id="hamper-capabilities-title">Chọn nghiệp vụ</h2></div>
                <span className="hamper-capabilities__index">01 — 03</span>
              </div>
              <div className="hamper-capabilities__rail" ref={scrollRef} onScroll={updateActiveCard} data-hamper-reveal="cards" data-reveal-delay="45">
                {CAPABILITIES.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.id}
                      ref={item.id === 'self-selected' ? displayCardRef : undefined}
                      className={`hamper-capability hamper-capability--${item.tone}${activeIndex === index ? ' is-centered' : ''}${item.id === 'self-selected' && displayPhase !== 'closed' ? ' is-display-source' : ''}`}
                      data-capability-card={item.id}
                      role={item.id === 'self-selected' ? 'button' : undefined}
                      aria-label={item.id === 'self-selected' ? 'Mở Hamper tự chọn' : undefined}
                      aria-hidden={item.id === 'self-selected' && displayPhase !== 'closed' ? true : undefined}
                      tabIndex={item.id === 'self-selected' && displayPhase !== 'closed' ? -1 : 0}
                      onFocus={() => { if (displayPhase === 'closed') { if (item.id === 'self-selected') setActiveIndex(index); else focusCapability(index); } }}
                      onPointerDown={() => { if (item.id === 'self-selected' && displayPhase === 'closed') displayOriginRef.current = displayCardRef.current?.getBoundingClientRect() ?? null; }}
                      onKeyDown={item.id === 'self-selected' && displayPhase === 'closed' ? (event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); displayOriginRef.current = displayCardRef.current?.getBoundingClientRect() ?? null; openDisplay(); } } : undefined}
                      onClick={() => { if (item.id === 'self-selected') openDisplay(); else focusCapability(index); }}
                    >
                      <span className="hamper-capability__number">0{index + 1}</span>
                      <span className="hamper-capability__icon"><Icon size={24} strokeWidth={1.55} /></span>
                      <span className="hamper-capability__eyebrow">{item.eyebrow}</span>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                      <span className="hamper-capability__status">{item.status}</span>

                    </article>
                  );
                })}
              </div>
              <div className="hamper-capabilities__pagination" aria-hidden="true">
                {CAPABILITIES.map((item, index) => <span key={item.id} className={activeIndex === index ? 'is-active' : ''} />)}
              </div>
            </section>

            <section className="hamper-picked" aria-labelledby="hamper-picked-title" data-hamper-reveal="picked" data-reveal-delay="175">
              <div className="hamper-picked__heading">
                <div><span>YOUR CONFIRMED COLLECTION</span><h2 id="hamper-picked-title">Danh sách Hamper đã pick</h2></div>
                <span className="hamper-picked__mark"><PackageCheck size={19} /></span>
              </div>
              <HamperPickedList
                refreshToken={pickedListRefreshToken}
                onEdit={(contextId) => openDisplay(contextId)}
                onSupplement={(contextId) => openDisplay(undefined, contextId)}
                onDeleteGiftSet={deleteCommittedGiftSet}
                onGetCustomerDeletePreview={previewCustomerDelete}
                onDetachCustomer={detachPickedCustomer}
                onDeleteCustomer={deletePickedCustomer}
                onInvalidation={handleHamperInvalidation}
                focusContextId={displayPhase === 'closed' ? focusPickedContextId : null}
                onFocusHandled={handlePickedFocusHandled}
              />
            </section>
            <footer className="hamper-workspace__footer" data-hamper-reveal="footer" data-reveal-delay="210">
              <span>RETAILOS <i /> SEASONAL</span><span>MADE FOR MEANINGFUL GIFTING</span>
            </footer>
          </div>
        </section>
      )}
      {displayPhase !== 'closed' && typeof document !== 'undefined' && createPortal(
        <div
          ref={displayOverlayRef}
          className={`hamper-display-overlay hamper-display-overlay--${displayPhase}`}
          role="dialog"
          aria-modal="true"
          aria-label="Không gian Hamper tự chọn"
          tabIndex={-1}
        >
          <DisplayHamperWorkspace
            onBack={(committedContextId) => {
              if (committedContextId) setFocusPickedContextId(committedContextId);
              void closeDisplay();
            }}
            initialEditContextId={pendingEditContextId}
            initialSupplementContextId={pendingSupplementContextId}
            contextInvalidations={contextInvalidations}
          />
        </div>,
        document.body,
      )}
    </div>
  );
}
