let accessToken: string | null = null;

let sessionVersion = 0;
let tokenVersion = 0;

const listeners = new Set<() => void>();

function clearAccessToken(): void {
  accessToken = null;

  sessionVersion += 1;
  tokenVersion += 1;

  for (const listener of listeners) {
    listener();
  }
}

export const tokenService = {
  getAccessToken(): string | null {
    return accessToken;
  },

  getSnapshot() {
    return {
      accessToken,
      sessionVersion,
      tokenVersion,
    };
  },

  startSession(token: string): void {
    sessionVersion += 1;

    accessToken = token;

    tokenVersion += 1;
  },

  setAccessToken(token: string | null): void {
    if (token === null) {
      clearAccessToken();
      return;
    }

    accessToken = token;

    tokenVersion += 1;
  },

  clearAccessToken,

  subscribeToSessionEnd(listener: () => void) {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },
};
