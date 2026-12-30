declare global {
  interface Window {
    kim?: {
      chooseDirectory: () => Promise<string | null>
      startSessionEvents: () => Promise<boolean>
      newRunId: () => Promise<string>
      createSession: (
        body: CreateSessionRequest,
      ) => Promise<CreateSessionResponse>
      openWindow: () => Promise<OpenWindowResponse>
      startPrompt: (body: StartPromptRequest) => Promise<StartPromptResponse>
    }
  }
}

export {}
