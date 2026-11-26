export function formatDateId(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeId(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function getLoanTimeInfo(dueAtIso: string): {
  isOverdue: boolean;
  daysOverdue: number;
  daysRemaining: number;
  hoursRemaining: number;
  label: string;
  severity: 'overdue' | 'soon' | 'normal';
} {
  const diffMs = new Date(dueAtIso).getTime() - Date.now();
  if (diffMs < 0) {
    const daysOverdue = Math.max(1, Math.ceil(Math.abs(diffMs) / (24 * 3600 * 1000)));
    return {
      isOverdue: true,
      daysOverdue,
      daysRemaining: 0,
      hoursRemaining: 0,
      label: `Terlambat ${daysOverdue} hari`,
      severity: 'overdue',
    };
  }

  const hoursRemaining = Math.max(1, Math.ceil(diffMs / (3600 * 1000)));
  const daysRemaining = Math.ceil(diffMs / (24 * 3600 * 1000));

  if (hoursRemaining <= 24) {
    return {
      isOverdue: false,
      daysOverdue: 0,
      daysRemaining,
      hoursRemaining,
      label: `Jatuh tempo ${hoursRemaining} jam lagi`,
      severity: 'soon',
    };
  }

  return {
    isOverdue: false,
    daysOverdue: 0,
    daysRemaining,
    hoursRemaining,
    label: `${daysRemaining} hari tersisa`,
    severity: 'normal',
  };
}
