export type AleanImportLogLevel = 'info' | 'success' | 'warning' | 'error';

export interface AleanImportLogItem {
  id: string;
  timestamp: string;
  level: AleanImportLogLevel;
  message: string;
  href?: string;
  linkLabel?: string;
}

export type AleanImportPhase = 'idle' | 'updating-existing' | 'importing-new' | 'completed';

export interface AleanImportResultItem {
  id: string;
  catalogId: number | null;
  cid: string;
  title: string;
  cityName: string;
  href: string;
}

export interface AleanImportSummary {
  runId: string | null;
  isRunning: boolean;
  phase: AleanImportPhase;
  startedAt: string | null;
  finishedAt: string | null;
  total: number;
  processed: number;
  totalExisting: number;
  updatedExisting: number;
  missingInAlean: number;
  totalNew: number;
  created: number;
  skipped: number;
  failed: number;
  error: string | null;
}

export interface AleanImportSnapshot extends AleanImportSummary {
  logs: AleanImportLogItem[];
  missingListings: AleanImportResultItem[];
  createdListings: AleanImportResultItem[];
}

export type AleanImportEvent =
  | {
      type: 'snapshot';
      payload: AleanImportSnapshot;
    }
  | {
      type: 'summary';
      payload: AleanImportSummary;
    }
  | {
      type: 'log';
      payload: AleanImportLogItem;
    }
  | {
      type: 'heartbeat';
      payload: {
        timestamp: string;
      };
    };
