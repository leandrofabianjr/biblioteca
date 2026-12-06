import Rollbar from "rollbar";

const baseConfig: Rollbar.Configuration = {
  captureUncaught: true,
  captureUnhandledRejections: true,
  environment: process.env.NODE_ENV,
  codeVersion: process.env.VERCEL_GIT_COMMIT_SHA,
};

const clientToken = process.env.NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN;
const serverToken = process.env.ROLLBAR_SERVER_TOKEN;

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
