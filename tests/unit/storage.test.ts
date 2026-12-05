import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteProjectRecord,
  getProjectById,
  loadProjects,
  renameProjectRecord,
  STORAGE_KEYS,
  StorageOperationError,
  upsertProject,
} from '../../src/lib/storage/localStorageRepo';
import {
  clearAllIndexedDbData,
  deleteProjectAssets,
  getAsset,
  saveAsset,
} from '../../src/lib/storage/indexedDbRepo';
import type { Project } from '../../src/types/project';

function makeProject(id: string, name = 'Test Project'): Project {
  const now = new Date().toISOString();
  return {
    id,
    name,
    projectType: 'song',
    brief: {
      projectName: name,
      projectType: 'song',
    },
    createdAt: now,
    updatedAt: now,
    schemaVersion: 1,
  };
}

describe('Phase 3: localStorage and IndexedDB persistence', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await clearAllIndexedDbData();
  });

  it('saves, reads, renames, updates, and deletes projects', () => {
    const p1 = makeProject('proj_1', 'After the Rain');
    upsertProject(p1);

    const loaded = loadProjects();
    expect(loaded.projects).toHaveLength(1);
    expect(getProjectById('proj_1')?.name).toBe('After the Rain');

    const renamed = renameProjectRecord('proj_1', 'After the Storm');
    expect(renamed?.name).toBe('After the Storm');
    expect(getProjectById('proj_1')?.brief.projectName).toBe('After the Storm');

    deleteProjectRecord('proj_1');
    expect(getProjectById('proj_1')).toBeNull();
  });

  it('handles malformed localStorage data gracefully without throwing', () => {
    window.localStorage.setItem(STORAGE_KEYS.projects, '{not valid json');
    const result = loadProjects();
    expect(result.projects).toEqual([]);
    expect(result.warning).toBeTruthy();
  });

  it('throws StorageOperationError on QuotaExceededError', () => {
    const spy = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    });

    try {
      expect(() => upsertProject(makeProject('proj_q'))).toThrowError(StorageOperationError);
    } finally {
      spy.mockRestore();
    }
  });

  it('stores and cleans up IndexedDB assets while preserving shared references', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });

    await saveAsset({
      id: 'asset_shared',
      projectId: 'proj_a',
      blob,
      mimeType: 'image/jpeg',
      width: 1280,
      height: 720,
      sizeBytes: 4,
      createdAt: new Date().toISOString(),
    });

    await saveAsset({
      id: 'asset_exclusive',
      projectId: 'proj_a',
      blob,
      mimeType: 'image/jpeg',
      width: 1280,
      height: 720,
      sizeBytes: 4,
      createdAt: new Date().toISOString(),
    });

    expect((await getAsset('asset_shared'))?.sizeBytes).toBe(4);

    // proj_b still references asset_shared
    const projB: Project = {
      ...makeProject('proj_b', 'Copy'),
      thumbnail: {
        selectedConceptId: 'concept_1',
        originalAssetId: 'asset_shared',
        updatedAt: new Date().toISOString(),
        editorSettings: { width: 1280, height: 720, textElements: [] },
      },
    };

    await deleteProjectAssets('proj_a', [projB]);

    expect(await getAsset('asset_exclusive')).toBeNull();
    expect(await getAsset('asset_shared')).not.toBeNull();
  });
});
