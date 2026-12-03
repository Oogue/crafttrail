/**
 * Share a link with the Web Share API; if the browser has none (or the user
 * cancels), copy the link instead. Returns what happened, for a toast.
 */
export async function shareLink(
  data: ShareInput,
): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data)
      return "shared"
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return "cancelled"
      // Fall through to copying.
    }
  }
  try {
    await navigator.clipboard.writeText(data.url)
    return "copied"
  } catch {
    return "failed"
  }
}

type ShareInput = {
  title: string
  text: string
  url: string
}
