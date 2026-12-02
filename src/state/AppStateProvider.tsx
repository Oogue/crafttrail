import { useCallback, useState, type ReactNode } from "react"
import { initialEvents, products as initialProducts } from "@/data/mock"
import type { EventData, ProductData, VerificationStatus } from "@/types"
import { AppStateContext } from "@/state/appState"

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ProductData[]>(initialProducts)
  const [events, setEvents] = useState<EventData[]>(initialEvents)
  const [points, setPoints] = useState(1250)
  const [stamps, setStamps] = useState(5)
  const [hasScanned, setHasScanned] = useState(false)
  const [verification, setVerification] =
    useState<VerificationStatus>("Not submitted")
  const [toastMessage, setToastMessage] = useState("")

  const toast = useCallback((message: string) => {
    setToastMessage(message)
    window.setTimeout(() => setToastMessage(""), 2600)
  }, [])
  const claimStamp = () => {
    setPoints(points + 140)
    setStamps(stamps + 1)
    setHasScanned(true)
  }

  return (
    <AppStateContext.Provider
      value={{
        points,
        setPoints,
        stamps,
        hasScanned,
        claimStamp,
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
