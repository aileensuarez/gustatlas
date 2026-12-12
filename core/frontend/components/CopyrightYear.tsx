import { useEffect, useState } from 'react';

// Refresh the server fallback after hydration, including cached HTML across New Year.
export default function CopyrightYear({ initialYear }: { initialYear: number }) {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      setYear(new Date().getFullYear());
      timer = setTimeout(update, 60 * 60 * 1000);
    };
    update();
    window.addEventListener('focus', update);
    return () => { clearTimeout(timer); window.removeEventListener('focus', update); };
  }, []);
  return <time key={year === null ? 'server' : 'current'} suppressHydrationWarning dateTime={String(year ?? initialYear)}>{year ?? initialYear}</time>;
}
