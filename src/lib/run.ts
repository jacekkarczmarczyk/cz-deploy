/** Runs a command and turns any error into exit code 1. */
export default async function run (command: () => Promise<void>): Promise<void> {
  try {
    await command();
  } catch (error) {
    console.error('[cz-deploy]', error);
    process.exitCode = 1;
  }
}
