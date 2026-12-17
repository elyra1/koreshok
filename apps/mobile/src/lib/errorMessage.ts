export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Проверьте соединение и попробуйте ещё раз.';
}
