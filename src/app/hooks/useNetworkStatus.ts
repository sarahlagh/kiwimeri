import { networkService } from '@/core/infra/network.service';
import { useSyncExternalStore } from 'react';

export function useNetworkStatus() {
  return useSyncExternalStore(
    networkService.onStatusChange,
    networkService.getStatus,
    networkService.getStatus
  );
}
