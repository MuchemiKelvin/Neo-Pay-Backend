export const jsonFetch = async (
  url: string,
  init?: RequestInit
): Promise<{ status: number; data: any }> => {
  const response = await fetch(url, init);
  const text = await response.text();
  let data: any = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status} from ${url}: ${JSON.stringify(data)}`
    );
  }

  return { status: response.status, data };
};

