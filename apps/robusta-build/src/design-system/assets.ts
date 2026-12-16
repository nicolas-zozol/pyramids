/**
 * Package design-system — the site's one seam onto the design system's asset URLs.
 *
 * Design: features/__done/pyramid-v2-epic/__done/bootstrap-robusta-build/bootstrap-robusta-build.design.md
 * Requirements: R-BOOTSTRAP-28
 * Design: features/__done/pyramid-v2-epic/__done/tanstack-start-migration/tanstack-start-migration.design.md
 * Requirements: R-TANSTACK-50
 * Design: features/__done/pyramid-v2-epic/__done/robusta-landing-page/robusta-landing-page.design.md
 * Requirements: R-LANDING-82
 * Design: features/performance-epic/image-loading/image-loading.design.md
 * Requirements: R-IMAGELOADING-42
 */
import logoMark from '@robusta/pyramids-design-system/assets/logo-robusta.webp';
import gangster from '@robusta/pyramids-design-system/assets/niktux-gangster.webp';
import gangster560 from '@robusta/pyramids-design-system/assets/niktux-gangster-560.webp';
import presentationMascot from '@robusta/pyramids-design-system/assets/niktux-presentation.webp';
import stonks from '@robusta/pyramids-design-system/assets/niktux-stonks.webp';
import thinksCentered from '@robusta/pyramids-design-system/assets/niktux-thinks-centered.webp';
import ctaMascot from '@robusta/pyramids-design-system/assets/niktux-thinks.webp';
import workingHard from '@robusta/pyramids-design-system/assets/niktux-working-hard.webp';
import wordmark from '@robusta/pyramids-design-system/assets/robusta-build-wordmark.svg';
import rooftopBatches from '@robusta/pyramids-design-system/assets/rooftop-batches.webp';
import rooftopStories from '@robusta/pyramids-design-system/assets/rooftop-stories.webp';

/**
 * The design system's wordmark, at the URL the bundler published it under.
 * `BrandLogo`'s own default is a hardcoded `/_next/static/media/…` path, so
 * every consumer passes this export explicitly.
 */
export const wordmarkSrc: string = wordmark;

/** `logo-robusta.webp`, the flexed arm and the crane drawn, the mark before the wordmark in the header, 148 × 84 px, at the URL the bundler published it under. */
export const logoMarkSrc: string = logoMark;

/** `niktux-presentation.webp`, Nicolas as Niktux with his handwritten notes, at the URL the bundler published it under. */
export const presentationMascotSrc: string = presentationMascot;

/** `niktux-stonks.webp`, Niktux before a board of figures and a climbing arrow, the billboard on the roof of the home's hero, at the URL the bundler published it under. */
export const stonksBillboardSrc: string = stonks;

/** `niktux-thinks-centered.webp`, Niktux thinking, centred in his square, the mascot under the testimonial of the home's hero, at the URL the bundler published it under. */
export const testimonialMascotSrc: string = thinksCentered;

/** `niktux-thinks.webp`, the closing block's mascot, at the URL the bundler published it under. */
export const ctaMascotSrc: string = ctaMascot;

/** `niktux-working-hard.webp`, Niktux at his laptop, the mascot that takes the disk of tddman in the row of the agents, at the URL the bundler published it under. */
export const workingHardMascotSrc: string = workingHard;

/** `niktux-gangster.webp`, Niktux in a black suit, his revolver drawn, the mascot of the pmf band, at the URL the bundler published it under. */
export const pmfMascotSrc: string = gangster;

/** The pmf mascot as a `srcset`: the 560 px file then the 720 px one. */
export const pmfMascotSrcSet: string = `${gangster560} 560w, ${gangster} 720w`;

/** The two screenshots of Rooftop, the batches of a module then the stories of its first batch, at the URLs the bundler published them under. */
export const rooftopShotSrcs: [string, string] = [
  rooftopBatches,
  rooftopStories,
];
