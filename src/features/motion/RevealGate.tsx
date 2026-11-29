"use client";

import { useEffect } from "react";

import { whenRevealGateOpen } from "./reveal-gate";

/**
 * Starts the one reveal clock on a direct page load. The route curtain drives
 * the same clock itself; this component only covers the loader hand-off.
 */
export default function RevealGate() {
  useEffect(() => {
    void whenRevealGateOpen();
  }, []);

  return null;
}