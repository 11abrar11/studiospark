import type { Project, StoredAsset, ThumbnailEditorSettings } from '../../types/project';
import { StorageOperationError } from './localStorageRepo';

const DB_NAME = 'StudioSparkDB';
const DB_VERSION = 1;
const ASSETS_STORE = 'assets';
const EDITOR_CACHE_STORE = 'editorCache';

export interface EditorCacheRecord {
  projectId: string;
  editorSettings: ThumbnailEditorSettings;
  updatedAt: string;
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name: unknown }).name) : '';
  return name === 'QuotaExceededError';
}

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(
        new StorageOperationError(
          'STORAGE_UNAVAILABLE',
          'IndexedDB is not available in this browser.'
        )
      );
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ASSETS_STORE)) {
        const assetStore = db.createObjectStore(ASSETS_STORE, { keyPath: 'id' });
        assetStore.createIndex('projectId', 'projectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(EDITOR_CACHE_STORE)) {
        db.createObjectStore(EDITOR_CACHE_STORE, { keyPath: 'projectId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        new StorageOperationError(
          'STORAGE_UNAVAILABLE',
          'Failed to open IndexedDB for thumbnail asset storage.'
        )
      );
  });
}

export async function saveAsset(asset: StoredAsset): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(ASSETS_STORE, 'readwrite');
      const store = tx.objectStore(ASSETS_STORE);
      store.put(asset);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        const err = tx.error;
        db.close();
        if (isQuotaError(err)) {
          reject(
            new StorageOperationError(
              'STORAGE_QUOTA_EXCEEDED',
              'IndexedDB storage quota exceeded. Download your thumbnail PNG directly.'
            )
          );
          return;
        }
        reject(
          new StorageOperationError(
            'STORAGE_UNAVAILABLE',
            'Could not save thumbnail asset in IndexedDB.'
          )
        );
      };
    } catch (err) {
      db.close();
      reject(err);
    }
  });
}

export async function getAsset(assetId: string): Promise<StoredAsset | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(ASSETS_STORE, 'readonly');
      const store = tx.objectStore(ASSETS_STORE);
      const req = store.get(assetId);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredAsset | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

export async function getAssetObjectUrl(assetId: string): Promise<string | null> {
  const asset = await getAsset(assetId);
  if (!asset?.blob) return null;
  return URL.createObjectURL(asset.blob);
}

export async function deleteAsset(assetId: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readwrite');
    tx.objectStore(ASSETS_STORE).delete(assetId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(new StorageOperationError('STORAGE_UNAVAILABLE', 'Failed to delete asset.'));
    };
  });
}

function collectReferencedAssetIds(projects: Project[]): Set<string> {
  const referenced = new Set<string>();
  for (const project of projects) {
    if (project.thumbnail?.originalAssetId) {
      referenced.add(project.thumbnail.originalAssetId);
    }
    if (project.thumbnail?.finalAssetId) {
      referenced.add(project.thumbnail.finalAssetId);
    }
  }
  return referenced;
}

export async function deleteProjectAssets(
  projectId: string,
  remainingProjects: Project[]
): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const referencedElsewhere = collectReferencedAssetIds(remainingProjects);
  const db = await openDatabase();

  return new Promise((resolve) => {
    const tx = db.transaction([ASSETS_STORE, EDITOR_CACHE_STORE], 'readwrite');
    const assetStore = tx.objectStore(ASSETS_STORE);
    const index = assetStore.index('projectId');
    const cursorReq = index.openCursor(IDBKeyRange.only(projectId));

    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (cursor) {
        const record = cursor.value as StoredAsset;
        if (!referencedElsewhere.has(record.id)) {
          cursor.delete();
        }
        cursor.continue();
      }
    };

    tx.objectStore(EDITOR_CACHE_STORE).delete(projectId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export async function saveEditorCache(record: EditorCacheRecord): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(EDITOR_CACHE_STORE, 'readwrite');
      tx.objectStore(EDITOR_CACHE_STORE).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Non-critical cache failure
  }
}

export async function clearAllIndexedDbData(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openDatabase();
  return new Promise((resolve) => {
    const tx = db.transaction([ASSETS_STORE, EDITOR_CACHE_STORE], 'readwrite');
    tx.objectStore(ASSETS_STORE).clear();
    tx.objectStore(EDITOR_CACHE_STORE).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export async function estimateStorageUsage(): Promise<{
  usageBytes?: number;
  quotaBytes?: number;
}> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      return {
        usageBytes: estimate.usage,
        quotaBytes: estimate.quota,
      };
    }
  } catch {
    // Unsupported
  }
  return {};
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // Unsupported
  }
  return false;
}
