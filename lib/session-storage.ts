"use client";

import { useSyncExternalStore } from "react";

const eventName = "econsulat:session-storage";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(eventName, onChange);
  return () => window.removeEventListener(eventName, onChange);
}

function readValue(key: string): string {
  return window.sessionStorage.getItem(key) ?? "";
}

export function useSessionStorageValue(key: string): string {
  return useSyncExternalStore(subscribe, () => readValue(key), () => "");
}

export function setSessionStorageValue(key: string, value: string): void {
  window.sessionStorage.setItem(key, value);
  window.dispatchEvent(new Event(eventName));
}

export function removeSessionStorageValue(key: string): void {
  window.sessionStorage.removeItem(key);
  window.dispatchEvent(new Event(eventName));
}
