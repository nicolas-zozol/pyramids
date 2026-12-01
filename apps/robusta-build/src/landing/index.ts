/**
 * Package landing — the landing page of each Locale: the canvas boards of the home, reproduced and fed with the site's page copy, and its declaration to search engines.
 *
 * Design: features/__done/pyramid-v2-epic/__done/migrate-learn-content/migrate-learn-content.design.md
 * Requirements: R-MIGRATELEARN-44
 * Design: features/__done/pyramid-v2-epic/__done/tanstack-start-migration/tanstack-start-migration.design.md
 * Requirements: R-TANSTACK-65
 * Design: features/__done/pyramid-v2-epic/__done/robusta-landing-page/robusta-landing-page.design.md
 * Requirements: R-LANDING-81, R-LANDING-83, R-LANDING-84, R-LANDING-85, R-LANDING-101, R-LANDING-102
 * Design: features/__done/pyramid-v2-epic/__done/multilingual-site/multilingual-site.design.md
 * Requirements: R-MULTILINGUAL-42, R-MULTILINGUAL-43, R-MULTILINGUAL-45, R-MULTILINGUAL-47, R-MULTILINGUAL-50
 * Design: features/__done/pyramid-v2-epic/__done/drop-section-default-copy/drop-section-default-copy.design.md
 * Requirements: R-SECTIONCOPY-41, R-SECTIONCOPY-42
 * Design: features/__done/pyramid-v2-epic/__done/seo-excellence/seo-excellence.design.md
 * Requirements: R-SEOEXCELLENCE-01, R-SEOEXCELLENCE-02, R-SEOEXCELLENCE-04, R-SEOEXCELLENCE-64
 * Design: features/performance-epic/image-loading/image-loading.design.md
 * Requirements: R-IMAGELOADING-02, R-IMAGELOADING-03, R-IMAGELOADING-04, R-IMAGELOADING-06, R-IMAGELOADING-21, R-IMAGELOADING-22
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-63, R-JOINLIST-64, R-JOINLIST-65, R-JOINLIST-67, R-JOINLIST-69
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-27
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-61, R-HELLOVISITS-62, R-HELLOVISITS-63, R-HELLOVISITS-64
 */
export { LandingPage, type LandingPageProps } from './LandingPage.tsx';
export { landingHead } from './landing-head.ts';
export { NotesSection, type NotesSectionProps } from './NotesSection.tsx';
export { landingVersionMarker, useLandingVersion } from './landing-version.ts';
