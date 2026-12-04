import { useCallback, useState, type ReactNode } from "react"
import { AppStateContext } from "@/state/appState"

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [toastMessage, setToastMessage] = useState("")

  const toast = useCallback((message: string) => {
    setToastMessage(message)
    window.setTimeout(() => setToastMessage(""), 2600)
  }, [])

  return (
    <AppStateContext.Provider value={{ toastMessage, toast }}>
      {children}
    </AppStateContext.Provider>
  )
}
