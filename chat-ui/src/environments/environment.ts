const appOrigin = window.location.origin;
const webSocketProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

export const environment = {
  production: true,
  apiUrl: appOrigin,
  wsUrl: `${webSocketProtocol}//${window.location.host}/ws`,
  keycloak: {
    url: `${appOrigin}/auth`,
    realm: 'whatsapp-clone',
    clientId: 'whats-app-clone-app',
  },
};
