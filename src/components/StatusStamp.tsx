import { AlertTriangle, CheckCircle2, GitMerge, XCircle } from 'lucide-react';
import { CompanyStatus } from '../lib/types';

interface StatusStampProps {
  status: CompanyStatus;
  compact?: boolean;
}

const STATUS_META: Record<
  CompanyStatus,
  { colorVar: string; Icon: typeof CheckCircle2; short: string }
> = {
  Active: {
    colorVar: 'var(--stamp-active)',
    Icon: CheckCircle2,
    short: 'Active',
  },
  Amalgamated: {
    colorVar: 'var(--stamp-amalgamated)',
    Icon: GitMerge,
    short: 'Amalgamated',
  },
  'Under Liquidation': {
    colorVar: 'var(--stamp-liquidation)',
    Icon: AlertTriangle,
    short: 'Liquidation',
  },
  'Strike Off': {
    colorVar: 'var(--stamp-strike)',
    Icon: XCircle,
    short: 'Strike Off',
  },
};

export function StatusStamp({ status, compact = false }: StatusStampProps) {
  const { colorVar, Icon, short } = STATUS_META[status];

  return (
    <span
      className="ink-stamp inline-flex shrink-0 items-center gap-1 select-none whitespace-nowrap"
      style={{ color: colorVar, borderColor: colorVar }}
      aria-label={`Status: ${status}`}
      title={status}
    >
      <Icon className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
      <span>{compact ? short : status}</span>
    </span>
  );
}
