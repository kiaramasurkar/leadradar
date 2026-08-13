const APP_TOKEN = process.env.SOCRATA_APP_TOKEN;

export async function socrataFetch<T = Record<string, string>>(
  url: string,
  revalidateSeconds = 43200
): Promise<T[]> {
  const res = await fetch(url, {
    headers: APP_TOKEN ? { "X-App-Token": APP_TOKEN } : undefined,
    next: { revalidate: revalidateSeconds },
  });
  if (!res.ok) {
    throw new Error(`Socrata request failed (${res.status}): ${url}`);
  }
  return res.json();
}
