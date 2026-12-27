/** Isolate independent optional startup work from application launch.
 * Rejected native/storage operations must never escape to a global handler
 * or print exception content. These operations do not gate navigation.
 */
export async function settleStartupTasks(
  tasks: readonly (() => unknown | Promise<unknown>)[],
): Promise<void> {
  // Attach rejection handling before any operation runs; .then also catches
  // synchronous native-module failures. All operations start independently.
  await Promise.allSettled(tasks.map((task) => Promise.resolve().then(task)));
}
