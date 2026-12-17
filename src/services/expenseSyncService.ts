import { fetchAuthSession } from 'aws-amplify/auth';
import type { Expense } from '../types/expense';

export const STORAGE_KEY = '@user_expenses_list';
export const CUSTOM_NAME_KEY = '@custom_user_name';
export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  'https://dm6tsclgz5.execute-api.eu-north-1.amazonaws.com';

async function getAuthHeaders(): Promise<Record<string, string> | null> {
  try {
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken?.toString();
    if (!idToken) return null;
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    };
  } catch (err) {
    console.warn('No active Cognito session for API sync:', err);
    return null;
  }
}

function readLocalExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed parsing localStorage expenses:', err);
    return [];
  }
}

function writeLocalExpenses(expenses: Expense[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch (err) {
    console.error('Failed writing localStorage expenses:', err);
  }
}

/**
 * Pulls user's expenses from AWS API Gateway + Lambda + DynamoDB,
 * merges them with any unsynced localStorage expenses, and persists the union locally.
 * Matches the mobile app's services/expenseSyncService.ts exactly.
 */
export async function syncAndLoadExpenses(userId?: string): Promise<Expense[]> {
  const localExpenses = readLocalExpenses();

  try {
    const headers = await getAuthHeaders();
    if (!headers || !userId) {
      return localExpenses;
    }

    const res = await fetch(`${API_BASE_URL}/expenses`, {
      method: 'GET',
      headers,
    });

    if (!res.ok) {
      throw new Error(`API GET /expenses failed with status ${res.status}`);
    }

    const data = await res.json();
    const remoteExpenses: Expense[] = (data.items || []).map((item: any) => ({
      id: item.id,
      title: item.title,
      date: item.date,
      amount: String(item.amount || '').replace('$', '₹'),
      category: item.category,
      iconBgColor: item.iconBgColor || '#26262B',
    }));

    // Upload local-only expenses missing from DynamoDB
    const remoteIds = new Set(remoteExpenses.map((e) => e.id));
    const localOnly = localExpenses.filter((e) => !remoteIds.has(e.id));

    for (const item of localOnly) {
      try {
        await fetch(`${API_BASE_URL}/expenses`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            id: item.id,
            title: item.title,
            date: item.date,
            amount: item.amount,
            category: item.category,
            iconBgColor: item.iconBgColor,
            createdAt: new Date().toISOString(),
          }),
        });
      } catch (uploadErr) {
        console.warn('Backfill upload skipped for local item:', item.id, uploadErr);
      }
    }

    const merged = [...localOnly, ...remoteExpenses].sort(
      (a, b) => Number(b.id) - Number(a.id)
    );

    writeLocalExpenses(merged);
    return merged;
  } catch (err) {
    console.warn('Cloud sync failed (offline mode active), using localStorage:', err);
    return localExpenses;
  }
}

/**
 * Persists a new expense immediately to localStorage (0ms offline-first)
 * and dispatches POST /expenses to AWS API Gateway -> Lambda -> DynamoDB.
 */
export async function persistNewExpense(
  newExpense: Expense,
  userId?: string,
  existingList?: Expense[]
): Promise<{ expenses: Expense[]; syncedToCloud: boolean }> {
  const current = existingList ?? readLocalExpenses();
  const updated = [newExpense, ...current];
  writeLocalExpenses(updated);

  try {
    const headers = await getAuthHeaders();
    if (headers && userId) {
      const res = await fetch(`${API_BASE_URL}/expenses`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: newExpense.id,
          title: newExpense.title,
          date: newExpense.date,
          amount: newExpense.amount,
          category: newExpense.category,
          iconBgColor: newExpense.iconBgColor,
          createdAt: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        console.warn('API POST /expenses status:', res.status);
        return { expenses: updated, syncedToCloud: false };
      }
      return { expenses: updated, syncedToCloud: true };
    }
  } catch (err) {
    console.warn('Failed to push expense to AWS API, saved locally:', err);
  }

  return { expenses: updated, syncedToCloud: false };
}

/**
 * Removes an expense locally and issues DELETE /expenses/{id} to DynamoDB via API Gateway.
 */
export async function removeExpense(
  expenseId: string,
  existingList?: Expense[]
): Promise<{ expenses: Expense[]; syncedToCloud: boolean }> {
  const current = existingList ?? readLocalExpenses();
  const updated = current.filter((item) => item.id !== expenseId);
  writeLocalExpenses(updated);

  try {
    const headers = await getAuthHeaders();
    if (headers) {
      const res = await fetch(
        `${API_BASE_URL}/expenses/${encodeURIComponent(expenseId)}`,
        {
          method: 'DELETE',
          headers,
        }
      );
      if (!res.ok) {
        console.warn('API DELETE /expenses status:', res.status);
        return { expenses: updated, syncedToCloud: false };
      }
      return { expenses: updated, syncedToCloud: true };
    }
  } catch (err) {
    console.warn('Failed to delete expense from AWS API:', err);
  }

  return { expenses: updated, syncedToCloud: false };
}

export function clearLocalExpenseCache(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(CUSTOM_NAME_KEY);
}
