import runApp from "./app";

// In Railway deployment, the server only serves the API.
// The frontend is deployed separately on Netlify.
(async () => {
  await runApp(async () => { });
})();
