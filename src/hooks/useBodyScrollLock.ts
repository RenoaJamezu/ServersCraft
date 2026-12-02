import { useEffect } from "react";

let lockCount = 0;
let savedScrollY = 0;

let originalStyles: {
  body: {
    overflow: string;
    position: string;
    top: string;
    left: string;
    right: string;
    width: string;
    paddingRight: string;
  };
  htmlOverflow: string;
} | null = null;

function acquireScrollLock() {
  lockCount += 1;

  if (lockCount > 1) return;

  const body = document.body;
  const html = document.documentElement;

  savedScrollY = window.scrollY;

  originalStyles = {
    body: {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      paddingRight: body.style.paddingRight,
    },
    htmlOverflow: html.style.overflow,
  };

  const scrollbarWidth = window.innerWidth - html.clientWidth;
  const currentPaddingRight =
    Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

  html.style.overflow = "hidden";

  body.style.overflow = "hidden";
  body.style.position = "fixed";
  body.style.top = `-${savedScrollY}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";

  if (scrollbarWidth > 0) {
    body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
  }
}

function releaseScrollLock() {
  if (lockCount === 0) return;

  lockCount -= 1;

  if (lockCount > 0 || !originalStyles) return;

  const body = document.body;
  const html = document.documentElement;

  body.style.overflow = originalStyles.body.overflow;
  body.style.position = originalStyles.body.position;
  body.style.top = originalStyles.body.top;
  body.style.left = originalStyles.body.left;
  body.style.right = originalStyles.body.right;
  body.style.width = originalStyles.body.width;
  body.style.paddingRight = originalStyles.body.paddingRight;

  html.style.overflow = originalStyles.htmlOverflow;

  originalStyles = null;

  window.scrollTo(0, savedScrollY);
}

export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;

    acquireScrollLock();

    return releaseScrollLock;
  }, [locked]);
}
