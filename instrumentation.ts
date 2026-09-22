export async function register() {
  // Fail loudly at boot on invalid env (missing salts) rather than as
  // sporadic 500s inside AI routes. Only runs on the Node runtime.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnvAtStartup } = await import("./lib/env");
    validateEnvAtStartup();
  }
}
