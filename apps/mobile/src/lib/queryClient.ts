import { QueryClient } from '@tanstack/react-query';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: WEEK_MS,
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});
