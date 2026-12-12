import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Icon from '../../../../core/frontend/components/Icon';

const Feedback = createContext<(text: string, error?: boolean) => void>(() => {});
export const useWindowSaveFeedback = () => useContext(Feedback);

export default function WindowSaveFeedback({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const notify = (text: string, error = false) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice({ text, error });
    timer.current = setTimeout(() => setNotice(null), 5000);
  };
  return <Feedback.Provider value={notify}>
    {children}
    <div className="window-save-toast" role="status" aria-live="polite" aria-atomic="true">
      {notice && <p className={`notice ${notice.error ? '' : 'ok'}`}><Icon name={notice.error ? 'alert' : 'checkCircle'} />{notice.text}</p>}
    </div>
  </Feedback.Provider>;
}
