import { ConnectionStatus, Network } from '@capacitor/network';

type NetworkStatus = Pick<ConnectionStatus, 'connected'>;
type NetworkStatusChangeListener = (status: NetworkStatus) => void;

class NetworkService {
  private enabled = true; // for tests
  private listeners: Set<NetworkStatusChangeListener> = new Set();
  private networkStatus: NetworkStatus = {
    connected: false
  };

  public async init() {
    const initialStatus = await Network.getStatus();
    console.debug('[network] got initial network status', initialStatus);
    this.networkStatus = { connected: initialStatus.connected };
    this.notify(initialStatus);

    Network.addListener('networkStatusChange', status => {
      if (this.networkStatus?.connected !== status.connected) {
        console.log('[network] network status changed', status);
        this.networkStatus = { connected: status.connected };
        this.notify(this.networkStatus);
      }
    });
  }

  private notify(status: NetworkStatus) {
    console.debug(`[network] ${this.listeners.size} listeners to notify`);
    this.listeners.forEach(listener => listener(status));
  }

  public onStatusChange = (callback: NetworkStatusChangeListener) => {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  };

  public getStatus = () => {
    return this.networkStatus;
  };
}

export const networkService = new NetworkService();
