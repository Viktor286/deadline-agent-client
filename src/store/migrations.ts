// Schema migrations for task management store
// Used when upgrading from older versions of the persisted state

export const migrations = {
  // Version 1: Initial schema (current)
  1: (state: unknown) => {
    return state;
  },

  // Future migrations can be added here
  // Example:
  // 2: (state: unknown) => {
  //   // Add new field to tasks
  //   return {
  //     ...state,
  //     tasks: state.tasks.map((task: unknown) => ({
  //       ...task,
  //       newField: 'default value',
  //     })),
  //   };
  // },
};

// Helper to run migrations
export function runMigrations(
  persistedState: unknown,
  currentVersion: number,
): unknown {
  let state = persistedState;
  const persistedVersion =
    (persistedState as { version?: number } | null)?.version ?? 0;

  // Run all migrations between persisted and current version
  for (let v = persistedVersion + 1; v <= currentVersion; v++) {
    if (migrations[v as keyof typeof migrations]) {
      state = migrations[v as keyof typeof migrations](state);
    }
  }

  return state;
}
