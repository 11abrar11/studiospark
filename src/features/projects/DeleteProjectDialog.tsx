import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

interface DeleteProjectDialogProps {
  open: boolean;
  projectName: string;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}

export function DeleteProjectDialog({
  open,
  projectName,
  onCancel,
  onConfirm,
}: DeleteProjectDialogProps) {
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Delete local project?"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm} loading={deleting}>
            Delete Project
          </Button>
        </>
      }
    >
      <p style={{ margin: 0, lineHeight: 1.6 }}>
        This will permanently remove <strong style={{ color: 'var(--text-primary)' }}>{projectName}</strong> and
        any thumbnail artwork stored for it in this browser. This action cannot be undone.
      </p>
    </Modal>
  );
}
