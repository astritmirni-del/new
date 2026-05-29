// Accessibility utilities and ARIA helpers

export function announceToScreenReader(message: string) {
  const announcement = document.createElement("div");
  announcement.setAttribute("role", "status");
  announcement.setAttribute("aria-live", "polite");
  announcement.setAttribute("aria-atomic", "true");
  announcement.className = "sr-only";
  announcement.textContent = message;
  document.body.appendChild(announcement);
  setTimeout(() => document.body.removeChild(announcement), 1000);
}

export function getA11yLabel(type: string, action: string): string {
  const labels: Record<string, Record<string, string>> = {
    booking: {
      create: "Krijo rezervim të ri",
      cancel: "Anulo rezervimin",
      view: "Shiko detajet e rezervimit",
    },
    coupon: {
      create: "Krijo kupon të ri",
      redeem: "Apliko kuponin",
      scan: "Skanoni kodin e kuponit",
    },
    business: {
      edit: "Përditëso informacionin e biznesit",
      view: "Shko te faqja e biznesit",
    },
    notification: {
      mark_read: "Shëno njoftimin si të lexuar",
      mark_all_read: "Shëno të gjitha njoftimet si të lexuara",
    },
  };
  return labels[type]?.[action] || action;
}

export function focusFirstInteractiveElement(container: HTMLElement) {
  const focusable = container.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  const first = focusable[0] as HTMLElement;
  if (first) first.focus();
}

export function trapFocus(element: HTMLElement) {
  const focusableElements = element.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  ) as NodeListOf<HTMLElement>;
  const firstFocusable = focusableElements[0];
  const lastFocusable = focusableElements[focusableElements.length - 1];

  element.addEventListener('keydown', (e) => {
    const isTabPressed = e.key === 'Tab' || e.keyCode === 9;

    if (!isTabPressed) return;

    if (e.shiftKey) {
      if (document.activeElement === firstFocusable) {
        lastFocusable.focus();
        e.preventDefault();
      }
    } else {
      if (document.activeElement === lastFocusable) {
        firstFocusable.focus();
        e.preventDefault();
      }
    }
  });
}
