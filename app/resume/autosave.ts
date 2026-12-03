import { parseDraft, serializeDraft } from './draft-file';
import type { Draft } from './model';

export const AUTOSAVE_KEY = 'pondroot.guest-resume.v2';
const LEGACY_AUTOSAVE_KEY = 'pondroot.guest-resume.v1';
export const AUTOSAVE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export type GuestAutosave = {
  draft: Draft;
  pendingAnswer: string;
  confirmedSkills: { name: string; category: 'power' | 'work'; explanation: string }[];
};

export function hasGuestWork(value: GuestAutosave) {
  const d = value.draft;
  return Boolean(
    value.pendingAnswer.trim() ||
      d.sourceFacts.length ||
      d.introduction ||
      d.skills.length ||
      d.experiences.length ||
      d.education.length ||
      d.training.length ||
      d.additionalSections.length ||
      Object.values(d.contact).some(Boolean)
  );
}
export function autosaveSignature(value: GuestAutosave) {
  return JSON.stringify(value);
}
export function readGuestAutosave(
  storage: Pick<Storage, 'getItem' | 'removeItem'>
): GuestAutosave | null {
  try {
    if (storage.getItem(LEGACY_AUTOSAVE_KEY) !== null) storage.removeItem(LEGACY_AUTOSAVE_KEY);
    const raw = storage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    if (raw.length > 1100000) {
      storage.removeItem(AUTOSAVE_KEY);
      return null;
    }
    const saved = JSON.parse(raw);
    const savedAt = typeof saved?.savedAt === 'string' ? new Date(saved.savedAt) : null;
    if (
      saved?.version !== 2 ||
      !savedAt ||
      !Number.isFinite(savedAt.getTime()) ||
      savedAt.toISOString() !== saved.savedAt ||
      savedAt.getTime() > Date.now() ||
      Date.now() - savedAt.getTime() > AUTOSAVE_MAX_AGE_MS ||
      typeof saved.draftFile !== 'string' ||
      typeof saved.pendingAnswer !== 'string' ||
      saved.pendingAnswer.length > 2000 ||
      !Array.isArray(saved.confirmedSkills) ||
      saved.confirmedSkills.length > 60
    ) {
      storage.removeItem(AUTOSAVE_KEY);
      return null;
    }
    const confirmedSkills = saved.confirmedSkills.map((skill: unknown) => {
      if (!skill || typeof skill !== 'object') throw new Error('Invalid skill');
      const s = skill as Record<string, unknown>;
      if (
        typeof s.name !== 'string' ||
        s.name.length > 200 ||
        !['power', 'work'].includes(String(s.category)) ||
        typeof s.explanation !== 'string' ||
        s.explanation.length > 2000
      )
        throw new Error('Invalid skill');
      return { name: s.name, category: s.category as 'power' | 'work', explanation: s.explanation };
    });
    const value = {
      draft: parseDraft(saved.draftFile),
      pendingAnswer: saved.pendingAnswer,
      confirmedSkills,
    };
    return hasGuestWork(value) ? value : null;
  } catch {
    try {
      storage.removeItem(AUTOSAVE_KEY);
    } catch {}
    return null;
  }
}
export function writeGuestAutosave(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  value: GuestAutosave
) {
  try {
    if (!hasGuestWork(value)) {
      storage.removeItem(AUTOSAVE_KEY);
      return true;
    }
    storage.setItem(
      AUTOSAVE_KEY,
      JSON.stringify({
        version: 2,
        savedAt: new Date().toISOString(),
        draftFile: serializeDraft(value.draft),
        pendingAnswer: value.pendingAnswer,
        confirmedSkills: value.confirmedSkills,
      })
    );
    return true;
  } catch {
    return false;
  }
}
export function clearGuestAutosave(storage: Pick<Storage, 'removeItem'>) {
  try {
    storage.removeItem(AUTOSAVE_KEY);
    storage.removeItem(LEGACY_AUTOSAVE_KEY);
    return true;
  } catch {
    return false;
  }
}
