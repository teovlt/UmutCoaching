/** What went wrong, as text: anything can be thrown, not only an Error */
export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));
