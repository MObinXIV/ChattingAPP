const apiBase = 'https://conservation-minna-mobinxiv-03031516.apps.mistral.run';

export const environment = {
  production: true,
  apiUrl: apiBase,
  wsUrl: `wss://conservation-minna-mobinxiv-03031516.apps.mistral.run/ws`,
  keycloak: {
    url: `${apiBase}/auth`,
    realm: 'whatsapp-clone',
    clientId: 'whats-app-clone-app',
  },
};
