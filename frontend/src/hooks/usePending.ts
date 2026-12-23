import { useRef, useState } from 'react';

export function usePending() {
  const [pending, setPending] = useState<string | null>(null);
  const locked = useRef(false);
  const run = async (key: string, task: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true;
    setPending(key);
    try {
      await task();
    } finally {
      locked.current = false;
      setPending(null);
    }
  };
  return [pending, run] as const;
}
