/** Matches landing page content width (.lp-nav-inner / .lp-hero-grid). */
export const CONTENT_CONTAINER_X_CLASS_NAME =
  "mx-auto w-full max-w-[72rem] px-5 sm:px-8";

const PAGE_VERTICAL_CLASS_NAME =
  "space-y-6 py-6 sm:space-y-8 sm:py-8";

export const PAGE_CLASS_NAME = `${CONTENT_CONTAINER_X_CLASS_NAME} ${PAGE_VERTICAL_CLASS_NAME}`;

export const NARROW_PAGE_CLASS_NAME = PAGE_CLASS_NAME;