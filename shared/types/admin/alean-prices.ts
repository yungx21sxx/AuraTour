export type AleanPricesLogLevel = 'info' | 'success' | 'warning' | 'error';

export interface AleanPricesLogItem {
  id: string;
  timestamp: string;
  level: AleanPricesLogLevel;
  message: string;
}

export interface AleanPricesSummary {
  runId: string | null;
  isRunning: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  startDate: string | null;
  endDate: string | null;
  tomorrowDate: string | null;
  totalListings: number;
  processedListings: number;
  updatedListings: number;
  skippedListings: number;
  failedListings: number;
  createdPeriods: number;
  error: string | null;
}

export interface AleanPricesSnapshot extends AleanPricesSummary {
  logs: AleanPricesLogItem[];
}

export type AleanPricesEvent =
  | {
      type: 'snapshot';
      payload: AleanPricesSnapshot;
    }
  | {
      type: 'summary';
      payload: AleanPricesSummary;
    }
  | {
      type: 'log';
      payload: AleanPricesLogItem;
    }
  | {
      type: 'heartbeat';
      payload: {
        timestamp: string;
      };
    };
