import { lazy, type ComponentType } from "react"

const RELOAD_KEY = "craft-trail:chunk-reload"

/**
 * React.lazy for a named screen export. After a new deploy, an open tab may
 * ask for a chunk file that no longer exists; in that case reload once so the
 * tab picks up the new version instead of showing a broken screen.
 */
export function lazyScreen<M, K extends keyof M>(
  load: () => Promise<M>,
  name: K,
) {
  return lazy(async () => {
    try {
      const module = await load()
      sessionStorage.removeItem(RELOAD_KEY)
      return { default: module[name] as ComponentType<ScreenProps<M[K]>> }
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, "1")
        window.location.reload()
        return new Promise<never>(() => {})
      }
      throw error
    }
  })
}

type ScreenProps<C> = C extends ComponentType<infer P> ? P : never
