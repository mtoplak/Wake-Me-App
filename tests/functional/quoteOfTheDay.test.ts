/**
 * TC-WMA-003: Prikaz motivacijskega citata dneva po bujenju
 * Specification: docs/testni-primeri.md
 */
import { getTodaysQuote } from '@/services/database/quotes';
import type { CachedQuote } from '@/services/database/types';

// In-memory stand-in for the app's local SQLite `cached_quotes` table
// (jest.mock is hoisted above the imports by babel-jest).
let mockQuotesTable: CachedQuote[] = [];

jest.mock('@/services/database/db', () => ({
  getDb: async () => ({
    getFirstAsync: async (sql: string, params: unknown[] = []) => {
      if (sql.includes('WHERE date = ?')) {
        return mockQuotesTable.find(q => q.date === params[0]) ?? null;
      }
      const sorted = [...mockQuotesTable].sort((a, b) => (a.date < b.date ? 1 : -1));
      return sorted[0] ?? null;
    },
    runAsync: async (_sql: string, [text, author, date]: [string, string, string]) => {
      const existing = mockQuotesTable.find(q => q.date === date);
      if (existing) Object.assign(existing, { text, author });
      else mockQuotesTable.push({ id: mockQuotesTable.length + 1, text, author, date });
    },
  }),
}));

const TODAY_URL = 'https://zenquotes.io/api/today';
const RANDOM_URL = 'https://zenquotes.io/api/random';
const today = () => new Date().toISOString().slice(0, 10);

function jsonResponse(body: unknown): Response {
  return { ok: true, json: async () => body } as Response;
}

describe('TC-WMA-003: Prikaz motivacijskega citata dneva po bujenju', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    mockQuotesTable = [];
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("shows today's quote from ZenQuotes and stores it under today's date", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([{ q: 'Act as if what you do makes a difference.', a: 'William James' }]),
    );

    const quote = await getTodaysQuote();

    expect(fetchMock).toHaveBeenCalledWith(TODAY_URL);
    expect(quote).toMatchObject({
      text: 'Act as if what you do makes a difference.',
      author: 'William James',
      date: today(),
    });
    expect(mockQuotesTable).toHaveLength(1);
  });

  it('shows the stored quote again later the same day without calling the API (offline)', async () => {
    mockQuotesTable.push({ id: 1, text: 'Stored quote', author: 'Someone', date: today() });
    fetchMock.mockRejectedValue(new Error('Network request failed'));

    const quote = await getTodaysQuote();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(quote?.text).toBe('Stored quote');
  });

  it("falls back to a random quote when 'today' returns nothing", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([{ q: 'Random wisdom.', a: 'Anon' }]));

    const quote = await getTodaysQuote();

    expect(fetchMock).toHaveBeenNthCalledWith(1, TODAY_URL);
    expect(fetchMock).toHaveBeenNthCalledWith(2, RANDOM_URL);
    expect(quote?.text).toBe('Random wisdom.');
  });

  it('still shows a built-in quote when offline with nothing cached', async () => {
    fetchMock.mockRejectedValue(new Error('Network request failed'));

    const quote = await getTodaysQuote();

    expect(quote).not.toBeNull();
    expect(quote?.text.length).toBeGreaterThan(0);
    expect(quote?.author.length).toBeGreaterThan(0);
  });
});
