import type { AppPreferences, Project } from '../../types/project';

export const STORAGE_KEYS = {
  projects: 'studiospark:projects',
  preferences: 'studiospark:preferences',
  storageVersion: 'studiospark:storage-version',
} as const;

export const CURRENT_STORAGE_VERSION = 1;

export type StorageErrorCode = 'STORAGE_UNAVAILABLE' | 'STORAGE_QUOTA_EXCEEDED' | 'CORRUPT_DATA';

export class StorageOperationError extends Error {
  readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string) {
    super(message);
    this.name = 'StorageOperationError';
    this.code = code;
  }
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  reducedMotionOverride: 'system',
  defaultProjectType: 'music_video',
  defaultLanguage: 'English',
};

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name: unknown }).name) : '';
  const code = 'code' in err ? Number((err as { code: unknown }).code) : 0;
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1014
  );
}

export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = 'studiospark:__probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function isValidProjectRecord(value: unknown): value is Project {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Project>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    (candidate.projectType === 'song' ||
      candidate.projectType === 'music_video' ||
      candidate.projectType === 'short_film') &&
    typeof candidate.brief === 'object' &&
    candidate.brief !== null &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.updatedAt === 'string'
  );
}

export function loadProjects(): { projects: Project[]; warning?: string } {
  if (!isLocalStorageAvailable()) {
    return {
      projects: [],
      warning: 'Browser local storage is unavailable. Changes in this session will not persist.',
    };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.projects);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEYS.storageVersion, String(CURRENT_STORAGE_VERSION));
      return { projects: [] };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        projects: [],
        warning: 'Saved project list had an unexpected format and could not be read cleanly.',
      };
    }

    const valid = parsed.filter(isValidProjectRecord);
    valid.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return {
      projects: valid,
      warning:
        valid.length < parsed.length
          ? 'Some corrupted project records were skipped during load.'
          : undefined,
    };
  } catch {
    return {
      projects: [],
      warning: 'Could not parse locally stored projects. Export work regularly as a backup.',
    };
  }
}

export function saveProjectsList(projects: Project[]): void {
  if (!isLocalStorageAvailable()) {
    throw new StorageOperationError(
      'STORAGE_UNAVAILABLE',
      'Browser local storage is unavailable. Export your release package to save a copy.'
    );
  }

  try {
    const serialized = JSON.stringify(projects);
    window.localStorage.setItem(STORAGE_KEYS.projects, serialized);
    window.localStorage.setItem(STORAGE_KEYS.storageVersion, String(CURRENT_STORAGE_VERSION));
  } catch (err) {
    if (isQuotaError(err)) {
      throw new StorageOperationError(
        'STORAGE_QUOTA_EXCEEDED',
        'Browser storage is full. Export your project or remove older projects to free space.'
      );
    }
    throw new StorageOperationError(
      'STORAGE_UNAVAILABLE',
      'Unable to write to browser storage. Please export your release package.'
    );
  }
}

export function getProjectById(projectId: string): Project | null {
  const { projects } = loadProjects();
  return projects.find((project) => project.id === projectId) ?? null;
}

export function upsertProject(project: Project): Project[] {
  const { projects } = loadProjects();
  const updated: Project = {
    ...project,
    name: project.brief.projectName || project.name,
    projectType: project.brief.projectType || project.projectType,
    updatedAt: new Date().toISOString(),
    schemaVersion: CURRENT_STORAGE_VERSION,
  };

  const index = projects.findIndex((p) => p.id === updated.id);
  const next =
    index >= 0
      ? projects.map((p) => (p.id === updated.id ? updated : p))
      : [updated, ...projects];

  next.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  saveProjectsList(next);
  window.dispatchEvent(new CustomEvent('studiospark:projects-changed'));
  return next;
}

export function deleteProjectRecord(projectId: string): Project[] {
  const { projects } = loadProjects();
  const next = projects.filter((p) => p.id !== projectId);
  saveProjectsList(next);
  window.dispatchEvent(new CustomEvent('studiospark:projects-changed'));
  return next;
}

export function renameProjectRecord(projectId: string, newName: string): Project | null {
  const trimmed = newName.trim();
  if (!trimmed) return null;

  const { projects } = loadProjects();
  const target = projects.find((p) => p.id === projectId);
  if (!target) return null;

  const updated: Project = {
    ...target,
    name: trimmed,
    brief: {
      ...target.brief,
      projectName: trimmed,
    },
    updatedAt: new Date().toISOString(),
  };

  upsertProject(updated);
  return updated;
}

export function loadPreferences(): AppPreferences {
  if (!isLocalStorageAvailable()) return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.preferences);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      reducedMotionOverride:
        parsed.reducedMotionOverride === 'reduce' ||
        parsed.reducedMotionOverride === 'motion' ||
        parsed.reducedMotionOverride === 'system'
          ? parsed.reducedMotionOverride
          : DEFAULT_PREFERENCES.reducedMotionOverride,
      defaultProjectType:
        parsed.defaultProjectType === 'song' ||
        parsed.defaultProjectType === 'music_video' ||
        parsed.defaultProjectType === 'short_film'
          ? parsed.defaultProjectType
          : DEFAULT_PREFERENCES.defaultProjectType,
      defaultLanguage:
        typeof parsed.defaultLanguage === 'string' && parsed.defaultLanguage.trim()
          ? parsed.defaultLanguage.trim()
          : DEFAULT_PREFERENCES.defaultLanguage,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: AppPreferences): void {
  if (!isLocalStorageAvailable()) {
    throw new StorageOperationError(
      'STORAGE_UNAVAILABLE',
      'Browser local storage is unavailable.'
    );
  }
  try {
    window.localStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent('studiospark:preferences-changed'));
  } catch (err) {
    if (isQuotaError(err)) {
      throw new StorageOperationError(
        'STORAGE_QUOTA_EXCEEDED',
        'Browser storage quota exceeded while saving preferences.'
      );
    }
    throw new StorageOperationError('STORAGE_UNAVAILABLE', 'Failed to save preferences.');
  }
}

export function clearAllLocalProjects(): void {
  if (!isLocalStorageAvailable()) return;
  window.localStorage.removeItem(STORAGE_KEYS.projects);
  window.dispatchEvent(new CustomEvent('studiospark:projects-changed'));
}
