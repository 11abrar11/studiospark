import { useEffect, useState } from 'react';
import { HardDrive, ShieldCheck, Trash2 } from 'lucide-react';
import type { AppPreferences, ProjectType } from '../../types/project';
import {
  clearAllLocalProjects,
  loadPreferences,
  loadProjects,
  savePreferences,
} from '../../lib/storage/localStorageRepo';
import {
  clearAllIndexedDbData,
  estimateStorageUsage,
  requestPersistentStorage,
} from '../../lib/storage/indexedDbRepo';
import { useNotifications } from '../../components/feedback/NotificationContext';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

function formatBytes(bytes?: number): string {
  if (bytes === undefined) return 'Unavailable';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsPage() {
  const { notify } = useNotifications();
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [storageInfo, setStorageInfo] = useState<{ usageBytes?: number; quotaBytes?: number }>({});
  const [projectCount, setProjectCount] = useState(() => loadProjects().projects.length);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    estimateStorageUsage().then(setStorageInfo);
  }, []);

  const updatePrefs = (patch: Partial<AppPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      savePreferences(next);
      notify({ type: 'success', title: 'Preferences saved' });
    } catch {
      notify({ type: 'error', title: 'Could not save preferences locally' });
    }
  };

  const handleRequestPersist = async () => {
    const granted = await requestPersistentStorage();
    notify({
      type: granted ? 'success' : 'info',
      title: granted
        ? 'Persistent browser storage enabled'
        : 'Browser kept standard storage policy',
    });
  };

  const handleClearAll = async () => {
    clearAllLocalProjects();
    await clearAllIndexedDbData();
    setProjectCount(0);
    setConfirmClearOpen(false);
    estimateStorageUsage().then(setStorageInfo);
    notify({ type: 'info', title: 'All local projects and artwork cleared' });
  };

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }} className="animate-fade-up">
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', margin: '0 0 6px' }}>
          Studio Settings
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
          Configure workspace defaults, accessibility motion preferences, and browser storage.
        </p>
      </div>

      <section className="release-card" aria-labelledby="prefs-heading">
        <h2 id="prefs-heading" className="release-card__title">
          Workspace Preferences
        </h2>

        <div className="brief-grid-2">
          <div className="ui-field">
            <label htmlFor="pref-default-type" className="ui-field__label">
              Default project type
            </label>
            <select
              id="pref-default-type"
              className="ui-select"
              value={prefs.defaultProjectType}
              onChange={(e) => updatePrefs({ defaultProjectType: e.target.value as ProjectType })}
            >
              <option value="song">Song / Music Release</option>
              <option value="music_video">Music Video</option>
              <option value="short_film">Short Film</option>
            </select>
          </div>

          <div className="ui-field">
            <label htmlFor="pref-motion" className="ui-field__label">
              Motion &amp; animation mode
            </label>
            <select
              id="pref-motion"
              className="ui-select"
              value={prefs.reducedMotionOverride}
              onChange={(e) =>
                updatePrefs({
                  reducedMotionOverride: e.target.value as AppPreferences['reducedMotionOverride'],
                })
              }
            >
              <option value="system">Follow system preference</option>
              <option value="reduce">Always reduce motion</option>
              <option value="motion">Full studio animations</option>
            </select>
          </div>
        </div>
      </section>

      <section className="release-card" aria-labelledby="storage-heading">
        <h2 id="storage-heading" className="release-card__title">
          <HardDrive size={18} color="#B7F36B" aria-hidden="true" />
          Local Browser Storage
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.55 }}>
          StudioSpark saves project briefs and copy in <code style={{ fontFamily: 'var(--font-mono)' }}>localStorage</code> and
          thumbnail artwork blobs in <code style={{ fontFamily: 'var(--font-mono)' }}>IndexedDB</code>. Projects are local to this
          browser profile and are not cloud-synced.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
          }}
        >
          <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card-secondary)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Saved projects</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.125rem', marginTop: '4px' }}>{projectCount}</div>
          </div>
          <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card-secondary)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Estimated storage used</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.125rem', marginTop: '4px' }}>
              {formatBytes(storageInfo.usageBytes)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <Button variant="secondary" size="sm" onClick={handleRequestPersist}>
            Request Persistent Storage
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 size={14} aria-hidden="true" />}
            onClick={() => setConfirmClearOpen(true)}
          >
            Clear All Local Data
          </Button>
        </div>
      </section>

      <section className="release-card" aria-labelledby="security-heading">
        <h2 id="security-heading" className="release-card__title">
          <ShieldCheck size={18} color="#B7F36B" aria-hidden="true" />
          Privacy &amp; Credentials
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.55 }}>
          AI credentials remain strictly server-side inside Netlify Functions. When you generate a
          release package or artwork, only the relevant creative brief or selected concept is sent
          to the configured AI provider. Sample mode works completely offline.
        </p>
      </section>

      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear all local StudioSpark data?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleClearAll}>
              Clear Local Storage
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.6 }}>
          This removes all saved projects from localStorage and deletes all cached thumbnail artwork
          from IndexedDB in this browser.
        </p>
      </Modal>
    </div>
  );
}
