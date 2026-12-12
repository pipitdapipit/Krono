"use client";

/** Opens the Quick Capture dialog from anywhere. */
export const OPEN_CAPTURE = "krono:open-capture";
/** Notes or to-dos changed; lists should reload. */
export const NOTES_CHANGED = "krono:notes-changed";
/** The user's categories changed; pickers and filters should reload. */
export const CATEGORIES_CHANGED = "krono:categories-changed";

export function emit(name: string) {
  window.dispatchEvent(new Event(name));
}
