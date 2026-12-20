import type { ReactNode, Ref } from 'react';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';

type Props = {
  platform: RetailPlatform;
  backdropRef: Ref<HTMLDivElement>;
  dialogRef: Ref<HTMLElement>;
  basket: ReactNode;
  content: ReactNode;
  close: () => void;
  covered: boolean;
};

/**
 * Detail surface composition boundary.
 * The feature controller owns the selected product, quantity, Working State and
 * focus lifecycle. This component owns only platform-specific surface geometry.
 * Content remains a shared slot so visual/business semantics cannot drift.
 */
export function DisplayHamperDetailPresentation({
  platform,
  backdropRef,
  dialogRef,
  basket,
  content,
  close,
  covered,
}: Props) {
  const hasBasket = Boolean(basket);
  // A Basket becomes part of this Detail composition only after the current
  // Working Session has at least one accepted line. A never-started session
  // must retain the standalone Product Detail surface.
  const basketState = hasBasket ? 'active' : 'none';
  const composition = platform === 'desktop'
    ? 'display-hamper__detail-layout display-hamper__detail-layout--desktop' + (hasBasket ? ' has-basket' : ' is-basket-empty')
    : platform === 'mobile'
      ? 'display-hamper__detail-layout display-hamper__detail-layout--mobile' + (hasBasket ? ' has-basket' : ' is-basket-empty')
      : 'display-hamper__detail-layout display-hamper__detail-layout--diagnostic' + (hasBasket ? ' has-basket' : ' is-basket-empty');

  return (
    <div
      ref={backdropRef}
      className="display-hamper__sheet-backdrop display-hamper__detail-backdrop"
      role="presentation"
      data-detail-platform={platform}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        ref={dialogRef}
        className="display-hamper__detail-dialog"
        data-detail-platform={platform}
        data-detail-has-basket={hasBasket ? 'true' : 'false'}
        data-detail-basket-state={basketState}
        role="dialog"
        aria-modal={!covered}
        aria-hidden={covered || undefined}
        aria-labelledby="display-detail-title"
        tabIndex={-1}
      >
        <div className={composition}>
          {platform === 'mobile' && basket && <aside className="display-hamper__detail-basket-rail" aria-label="Giỏ Hamper đang làm">{basket}</aside>}
          <div className="display-hamper__detail-content">{content}</div>
          {platform !== 'mobile' && basket && <aside className="display-hamper__detail-basket-rail" aria-label="Giỏ Hamper đang làm">{basket}</aside>}
        </div>
      </section>
    </div>
  );
}
