/** The fetch given, reloading the page on a 401 of /api: the server then answers with its login page. */
export function reloadOnUnauthorized(
  fetchFn: typeof fetch,
  reload: () => void = () => location.reload(),
): typeof fetch {
  return async (input, init) => {
    const response = await fetchFn(input, init);
    if (response.status === 401 && new URL(requestUrl(input), 'http://ninja.invalid').pathname.startsWith('/api/')) {
      reload();
    }
    return response;
  };
}

function requestUrl(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}
