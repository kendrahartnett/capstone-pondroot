'use client';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { emptyDraft, type Draft } from './model';
import { approveDraft } from './ai-draft';
import {
  autosaveSignature,
  clearGuestAutosave,
  hasGuestWork,
  readGuestAutosave,
  writeGuestAutosave,
  type GuestAutosave,
} from './autosave';
import { usePathname } from 'next/navigation';
import { useText } from '../language';
export type ConfirmedSkill = { name: string; category: 'power' | 'work'; explanation: string };
type Session = {
  draft: Draft;
  generation: number;
  replace: (draft: Draft) => void;
  clear: () => void;
  markLocalDraftSaved: () => void;
  isCurrent: (draft: Draft, generation: number) => boolean;
  update: (change: (draft: Draft) => Draft) => void;
  reviewed: number | null;
  review: () => void;
  adopt: (value: Draft, approved: boolean) => void;
  undo: () => void;
  canUndo: boolean;
  error: string;
  assistantRequested: boolean;
  requestAssistant: () => void;
  consumeAssistantRequest: () => void;
  pendingAnswer: string;
  setPendingAnswer: Dispatch<SetStateAction<string>>;
  confirmedSkills: ConfirmedSkill[];
  rememberConfirmedSkills: (skills: ConfirmedSkill[]) => void;
  cloudResumeId: string | null;
  setCloudResumeId: (id: string | null) => void;
  cloudSavedContentRevision: number | null;
  setCloudSavedContentRevision: (revision: number | null) => void;
  cloudResumeRevision: number | null;
  setCloudResumeRevision: (revision: number | null) => void;
};
const Context = createContext<Session | null>(null);
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
export function ResumeProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [reviewed, setReviewed] = useState<number | null>(null);
  const [history, setHistory] = useState<Draft[]>([]);
  const [error, setError] = useState('');
  const [assistantRequested, setAssistantRequested] = useState(false);
  const [pendingAnswer, setPendingAnswer] = useState('');
  const [confirmedSkills, setConfirmedSkills] = useState<ConfirmedSkill[]>([]);
  const [cloudResumeId, setCloudResumeId] = useState<string | null>(null);
  const [cloudSavedContentRevision, setCloudSavedContentRevision] = useState<number | null>(null);
  const [cloudResumeRevision, setCloudResumeRevision] = useState<number | null>(null);
  const [generation, setGeneration] = useState(0);
  const live = useRef<{ draft: Draft | null; generation: number }>({ draft: null, generation: 0 });
  const [restoreCandidate, setRestoreCandidate] = useState<GuestAutosave | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const savedSignature = useRef<string | null>(null);
  const localFileSignature = useRef<string | null>(null);
  const currentValue = useRef<GuestAutosave>({ draft, pendingAnswer, confirmedSkills });
  useEffect(() => {
    live.current = { draft, generation };
  }, [draft, generation]);
  useEffect(() => {
    currentValue.current = { draft, pendingAnswer, confirmedSkills };
  }, [draft, pendingAnswer, confirmedSkills]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storage = browserStorage();
      const saved = storage ? readGuestAutosave(storage) : null;
      if (saved) setRestoreCandidate(saved);
      setStorageReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!storageReady || restoreCandidate) return;
    const value = currentValue.current;
    const signature = autosaveSignature(value);
    const storage = browserStorage();
    if (!hasGuestWork(value)) {
      if (storage) clearGuestAutosave(storage);
      savedSignature.current = signature;
      return;
    }
    const timer = window.setTimeout(() => {
      if (storage && writeGuestAutosave(storage, value)) savedSignature.current = signature;
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft, pendingAnswer, confirmedSkills, storageReady, restoreCandidate]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      const value = currentValue.current;
      if (!hasGuestWork(value)) return;
      const signature = autosaveSignature(value);
      if (signature === savedSignature.current || signature === localFileSignature.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);
  function replace(value: Draft) {
    const next = { ...value, contentRevision: draft.contentRevision + 1 };
    live.current = { draft: next, generation: generation + 1 };
    setGeneration(generation + 1);
    setDraft(next);
    setHistory([]);
    setReviewed(null);
    setError('');
    setAssistantRequested(false);
    setPendingAnswer('');
    setConfirmedSkills([]);
    setCloudResumeId(null);
    setCloudResumeRevision(null);
    setCloudSavedContentRevision(null);
  }
  function clear() {
    const storage = browserStorage();
    if (storage) clearGuestAutosave(storage);
    setRestoreCandidate(null);
    replace(emptyDraft());
  }
  function restore() {
    if (!restoreCandidate) return;
    const value = restoreCandidate;
    replace(value.draft);
    setPendingAnswer(value.pendingAnswer);
    setConfirmedSkills(value.confirmedSkills);
    setRestoreCandidate(null);
    savedSignature.current = null;
  }
  return (
    <Context.Provider
      value={{
        draft,
        generation,
        replace,
        clear,
        markLocalDraftSaved: () => {
          localFileSignature.current = autosaveSignature(currentValue.current);
        },
        isCurrent: (value, gen) => live.current.draft === value && live.current.generation === gen,
        reviewed,
        error,
        canUndo: history.length > 0,
        undo: () => {
          const previous = history.at(-1);
          if (previous) {
            const value = { ...previous, contentRevision: draft.contentRevision + 1 };
            live.current = { draft: value, generation };
            setDraft(value);
            setHistory(history.slice(0, -1));
            setReviewed(null);
            setError('');
          }
        },
        adopt: (value, approved) => {
          const next = { ...value, contentRevision: draft.contentRevision + 1 };
          const final = approved ? approveDraft(next) : next;
          live.current = { draft: final, generation };
          setHistory([...history.slice(-19), draft]);
          setDraft(final);
          setReviewed(approved ? final.contentRevision : null);
          setError('');
        },
        review: () => {
          const next = approveDraft(draft);
          live.current = { draft: next, generation };
          setDraft(next);
          setReviewed(next.contentRevision);
        },
        update: (change) => {
          const next = change(draft);
          const count =
            (next.introduction ? 1 : 0) +
            next.skills.length +
            next.experiences.reduce((n, x) => n + x.bullets.length, 0) +
            next.education.reduce((n, x) => n + (x.credential ? 1 : 0) + x.details.length, 0) +
            next.training.reduce((n, x) => n + (x.name ? 1 : 0) + x.details.length, 0) +
            next.additionalSections.reduce((n, x) => n + x.entries.length, 0);
          if (count > 200) {
            setError(
              'This draft has reached its 200-item limit. Remove an unused item before adding another. Your existing work is unchanged.'
            );
            return;
          }
          setHistory([...history.slice(-19), draft]);
          const value = { ...next, contentRevision: draft.contentRevision + 1 };
          live.current = { draft: value, generation };
          setDraft(value);
          setReviewed(null);
          setError('');
        },
        assistantRequested,
        requestAssistant: () => setAssistantRequested(true),
        consumeAssistantRequest: () => setAssistantRequested(false),
        pendingAnswer,
        setPendingAnswer,
        confirmedSkills,
        rememberConfirmedSkills: (skills) => setConfirmedSkills(skills),
        cloudResumeId,
        setCloudResumeId,
        cloudSavedContentRevision,
        setCloudSavedContentRevision,
        cloudResumeRevision,
        setCloudResumeRevision,
      }}
    >
      <RecoveryPrompt candidate={restoreCandidate} onRestore={restore} onStartOver={clear} />
      {children}
    </Context.Provider>
  );
}
export function useResume() {
  const session = useContext(Context);
  if (!session) throw new Error('Missing résumé provider');
  return session;
}
function RecoveryPrompt({
  candidate,
  onRestore,
  onStartOver,
}: {
  candidate: GuestAutosave | null;
  onRestore: () => void;
  onStartOver: () => void;
}) {
  const path = usePathname();
  const t = useText();
  if (!candidate || !(path.startsWith('/resume') || path.startsWith('/my-space'))) return null;
  return (
    <section
      className="resume-recovery"
      aria-label={t('Unfinished résumé', 'Currículum sin terminar')}
    >
      <p>
        {t(
          'We found an unfinished résumé from earlier. Restore it or start over?',
          'Encontramos un currículum sin terminar. ¿Quieres recuperarlo o empezar de nuevo?'
        )}
      </p>
      <div>
        <button type="button" onClick={onRestore}>
          {t('Restore my work', 'Recuperar mi trabajo')}
        </button>
        <button type="button" onClick={onStartOver}>
          {t('Start over', 'Empezar de nuevo')}
        </button>
        <button type="button" onClick={onStartOver}>
          {t("This isn't my work", 'Este trabajo no es mío')}
        </button>
      </div>
      <small>
        {t(
          "This copy is stored only in this browser for up to 24 hours. On a shared computer, clear your work before leaving. Choose ‘This isn't my work’ if you see someone else's résumé.",
          'Esta copia se guarda solo en este navegador hasta por 24 horas. Si usas una computadora compartida, borra tu trabajo antes de irte. Elige «Este trabajo no es mío» si ves el currículum de otra persona.'
        )}
      </small>
    </section>
  );
}
