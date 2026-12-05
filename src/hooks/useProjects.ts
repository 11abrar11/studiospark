import { useCallback, useEffect, useState } from 'react';
import type { Project } from '../types/project';
import {
  deleteProjectRecord,
  loadProjects,
  renameProjectRecord,
  StorageOperationError,
  upsertProject,
} from '../lib/storage/localStorageRepo';
import { deleteProjectAssets, getAssetObjectUrl } from '../lib/storage/indexedDbRepo';
import { useNotifications } from '../components/feedback/NotificationContext';

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>(() => loadProjects().projects);
  const [storageWarning, setStorageWarning] = useState<string | undefined>(
    () => loadProjects().warning
  );
  const { notify } = useNotifications();

  const refresh = useCallback(() => {
    const result = loadProjects();
    setProjects(result.projects);
    setStorageWarning(result.warning);
  }, []);

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener('studiospark:projects-changed', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('studiospark:projects-changed', handler);
      window.removeEventListener('storage', handler);
    };
  }, [refresh]);

  const saveProject = useCallback(
    (project: Project, options?: { silent?: boolean }) => {
      try {
        const next = upsertProject(project);
        setProjects(next);
        setStorageWarning(undefined);
        if (!options?.silent) {
          notify({ type: 'success', title: 'Project saved' });
        }
        return true;
      } catch (err) {
        const message =
          err instanceof StorageOperationError
            ? err.message
            : 'Unable to save project locally. Export your content to avoid data loss.';
        setStorageWarning(message);
        notify({ type: 'error', title: 'Storage warning', message });
        return false;
      }
    },
    [notify]
  );

  const renameProject = useCallback(
    (projectId: string, newName: string) => {
      try {
        const updated = renameProjectRecord(projectId, newName);
        if (updated) {
          refresh();
          notify({ type: 'success', title: 'Project renamed' });
        }
        return updated;
      } catch (err) {
        const message =
          err instanceof StorageOperationError ? err.message : 'Unable to rename project.';
        notify({ type: 'error', title: 'Rename failed', message });
        return null;
      }
    },
    [notify, refresh]
  );

  const removeProject = useCallback(
    async (projectId: string) => {
      try {
        const remaining = deleteProjectRecord(projectId);
        await deleteProjectAssets(projectId, remaining);
        setProjects(remaining);
        notify({ type: 'info', title: 'Project deleted' });
      } catch (err) {
        const message =
          err instanceof StorageOperationError ? err.message : 'Unable to delete project.';
        notify({ type: 'error', title: 'Delete failed', message });
      }
    },
    [notify]
  );

  const resolveThumbnailUrl = useCallback(async (assetId: string) => {
    return getAssetObjectUrl(assetId);
  }, []);

  return {
    projects,
    storageWarning,
    refresh,
    saveProject,
    renameProject,
    removeProject,
    resolveThumbnailUrl,
  };
}
