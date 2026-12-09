/**
 * Package privacy — what the site says and lets a visitor do about the data it keeps: the privacy page and the leave page of the waiting list, in each Locale, with their declaration to search engines.
 *
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-24, R-LEAVELIST-25, R-LEAVELIST-26, R-LEAVELIST-27, R-LEAVELIST-28, R-LEAVELIST-29, R-LEAVELIST-30
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-101
 */
export { LeavePage, type LeavePageProps } from './LeavePage.tsx';
export { LeaveView, type LeaveViewProps } from './LeaveView.tsx';
export { PrivacyPage, type PrivacyPageProps } from './PrivacyPage.tsx';
export { leaveHead, privacyHead } from './privacy-head.ts';
export { leaveUrl, privacyUrl } from './privacy-urls.ts';
export { stateAfterLeave, type LeaveState } from './leave-state.ts';
