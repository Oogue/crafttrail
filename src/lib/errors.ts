/** Plain-language message for a failed request. */
export const loadErrorDetail = (error: unknown) =>
  /fetch|network|timed out|abort/i.test(
    String((error as Error)?.message ?? error),
  )
    ? "Check your connection and try again."
    : "Please try again in a moment."
