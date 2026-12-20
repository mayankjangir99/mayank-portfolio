/**
 * Detects low-end hardware so PostFX and heavy GPU passes can be disabled.
 */
import { useState, useEffect } from 'react';

export function useLowEndDevice() {
  const [lowEnd, setLowEnd] = useState(false);

  useEffect(() => {
    const concurrency = navigator.hardwareConcurrency || 8;
    const memory = navigator.deviceMemory || 8;
    setLowEnd(concurrency <= 4 || memory <= 4);
  }, []);

  return lowEnd;
}
