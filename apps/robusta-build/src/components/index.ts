/**
 * Package components — the site's own view pieces shared across pages: the router link, the card of an article, the workshop card, the not-found page, the error state of a failed navigation and the contact address revealed after a delay.
 *
 * Design: features/__done/pyramid-v2-epic/__done/tanstack-start-migration/tanstack-start-migration.design.md
 * Requirements: R-TANSTACK-47, R-TANSTACK-81, R-TANSTACK-83, R-TANSTACK-84
 * Design: features/__done/pyramid-v2-epic/__done/multilingual-site/multilingual-site.design.md
 * Requirements: R-MULTILINGUAL-28
 * Design: features/__done/pyramid-v2-epic/__done/default-locale-at-root/default-locale-at-root.design.md
 * Requirements: R-ROOTLOCALE-61
 * Design: features/__done/pyramid-v2-epic/__done/seo-excellence/seo-excellence.design.md
 * Requirements: R-SEOEXCELLENCE-62, R-SEOEXCELLENCE-63, R-SEOEXCELLENCE-66
 * Design: features/article-pages/article-pages.design.md
 * Requirements: R-ARTICLECOVER-41, R-ARTICLECOVER-48, R-ARTICLECOVER-49
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-81
 */
export { NavigationFailure } from './NavigationFailure.tsx';
export { NotFoundPage } from './NotFoundPage.tsx';
export { PostCard, type PostCardProps } from './PostCard.tsx';
export { SiteLink } from './SiteLink.tsx';
export {
  WorkshopSection,
  type WorkshopSectionProps,
} from './WorkshopSection.tsx';
export {
  EMAIL_REVEAL_DELAY_MS,
  revealContactEmail,
  useContactEmail,
} from './use-contact-email.ts';
