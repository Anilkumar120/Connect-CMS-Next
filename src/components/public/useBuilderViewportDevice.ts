"use client";

import { useCallback, useSyncExternalStore } from "react";

const DEVICE_QUERIES = {
  desktop: "(min-width: 1025px)",
  tablet: "(min-width: 768px) and (max-width: 1024px)",
  mobile: "(max-width: 767px)",
} as const;

function subscribeToDevice(
  device: keyof typeof DEVICE_QUERIES,
  onChange: () => void,
) {
  const mediaQuery = window.matchMedia(DEVICE_QUERIES[device]);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getDeviceSnapshot(device: keyof typeof DEVICE_QUERIES) {
  return window.matchMedia(DEVICE_QUERIES[device]).matches;
}

export function useBuilderViewportDevice(
  device: keyof typeof DEVICE_QUERIES,
) {
  const subscribe = useCallback(
    (onChange: () => void) => subscribeToDevice(device, onChange),
    [device],
  );
  const getSnapshot = useCallback(() => getDeviceSnapshot(device), [device]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
