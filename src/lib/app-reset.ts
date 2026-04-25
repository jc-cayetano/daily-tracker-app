type ResetHandler = () => void

const resetHandlers: ResetHandler[] = []

export function onAppReset(handler: ResetHandler): void {
  if (!resetHandlers.includes(handler)) {
    resetHandlers.push(handler)
  }
}

export function resetAppState(): void {
  for (const handler of resetHandlers) {
    handler()
  }
}
