import { useCallback, useState, type ReactNode } from "react"
import { initialEvents, products as initialProducts } from "@/data/mock"
import type { EventData, ProductData, VerificationStatus } from "@/types"
import { AppStateContext } from "@/state/appState"

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ProductData[]>(initialProducts)
  const [events, setEvents] = useState<EventData[]>(initialEvents)
  const [verification, setVerification] =
    useState<VerificationStatus>("Not submitted")
  const [toastMessage, setToastMessage] = useState("")

  const toast = useCallback((message: string) => {
    setToastMessage(message)
    window.setTimeout(() => setToastMessage(""), 2600)
  }, [])

  return (
    <AppStateContext.Provider
      value={{
        products,
        setProducts,
        events,
        setEvents,
        verification,
        setVerification,
        toastMessage,
        toast,
      }}
    >
      {children}
    </AppStateContext.Provider>
  )
}
