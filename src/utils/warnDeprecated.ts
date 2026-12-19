const warned = new Set<string>();

function nodeEnv() {
  if (!("process" in globalThis)) {
    return undefined;
  }

  const runtime = globalThis as { process?: { env?: { NODE_ENV?: string } } };
  return runtime.process?.env?.NODE_ENV;
}

export function warnDeprecated(component: string, replacement: string) {
  if (nodeEnv() !== "development") {
    return;
  }

  if (warned.has(component)) {
    return;
  }

  warned.add(component);
  console.warn(
    `[lumen] ${component} is deprecated and will be removed in a future major release. Migrate to ${replacement}.`,
  );
}
