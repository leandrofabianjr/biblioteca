import Rollbar from "rollbar";

const baseConfig: Rollbar.Configuration = {
  captureUncaught: true,
  captureUnhandledRejections: true,
  environment: process.env.NODE_ENV,
  codeVersion: process.env.VERCEL_GIT_COMMIT_SHA,
  replay: {
    enabled: true,
    triggers: [
      {
        type: 'occurrence',
        level: ['warning', 'error', 'critical', 'info'],
        samplingRatio: 1.0,
      },
    ],
  },
};

const clientToken = process.env.NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN;
const serverToken = process.env.ROLLBAR_SERVER_TOKEN;

console.log("[rollbar] Rollbar client enabled:", Boolean(clientToken));
console.log("[rollbar] Rollbar server enabled:", Boolean(serverToken));

export const clientConfig: Rollbar.Configuration = {
  ...baseConfig,
  accessToken: clientToken,
  enabled: Boolean(clientToken),
};

export const serverInstance = new Rollbar({
  ...baseConfig,
  accessToken: serverToken,
  enabled: Boolean(serverToken),
});
