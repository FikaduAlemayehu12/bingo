// apps/web/src/api.ts — HTTP client for the Bingo API backend
const BASE = '/api';

interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}


async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    };

    const res = await fetch(`${BASE}${path}`, {
        ...options,
        credentials: 'include',
        headers: {
            ...headers,
            ...options?.headers,
        },
    });

    if (res.status === 401 && !path.includes('/auth/login')) {
        // Try refresh
        try {
            const refreshRes = await fetch(`${BASE}/auth/refresh`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });

            if (refreshRes.ok) {
                // Retry original request
                return request(path, options);
            }
        } catch (e) {
            console.error('Refresh token failed', e);
            window.location.href = '/login';
        }
    }

    if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error || 'Request failed');
    }

    return res.json();
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface UserProfile {
    id: string;
    username: string;
    email: string;
    role: string;
    isSuperAdmin: boolean;
}

export async function authLogin(username: string, password: string): Promise<{ user: UserProfile }> {
    const data = await request<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
    });

    return {
        user: data.user,
    };
}

export async function authGetCurrentUser(): Promise<UserProfile | null> {
    try {
        return await request('/auth/me');
    } catch {
        return null;
    }
}

export async function logout(): Promise<void> {
    await request('/auth/logout', { method: 'POST' }).catch(() => {});
    window.location.href = '/login';
}

// ─── Games ───────────────────────────────────────────────────────────────────

export interface Game {
    id: string;
    name: string;
    status: 'pending' | 'active' | 'paused' | 'closed';
    config: {
        pattern?: string;
        selectedCards?: number[];
        cardCost?: number;
        hostPercentage?: number;
    };
    created_at: string;
}

export async function getGames(): Promise<Game[]> {
    const data = await request<{ games: Game[] }>('/games');
    return data.games;
}

export async function getActiveGame(): Promise<Game | null> {
    // In our new API, we filter games by status=active
    const games = await getGames();
    return games.find(g => g.status === 'active') || null;
}

export async function createGame(config: {
    name: string;
    pattern: string;
    selectedCards: number[];
    cardCost: number;
    hostPercentage: number;
}): Promise<Game> {
    return request('/games', {
        method: 'POST',
        body: JSON.stringify({
            name: config.name,
            config: {
                pattern: config.pattern,
                selectedCards: config.selectedCards,
                cardCost: config.cardCost,
                hostPercentage: config.hostPercentage
            }
        }),
    });
}

export async function startGame(gameId: string): Promise<Game> {
    return request(`/games/${gameId}/start`, { method: 'POST' });
}

export async function pauseGame(gameId: string): Promise<Game> {
    return request(`/games/${gameId}/pause`, { method: 'POST' });
}

export async function closeGame(gameId: string): Promise<Game> {
    return request(`/games/${gameId}/close`, { method: 'POST' });
}

export async function callNextNumber(gameId: string): Promise<{ number: number; letter: string; roundId: string } | null> {
    try {
        return await request(`/games/${gameId}/draw`, { method: 'POST' });
    } catch {
        return null;
    }
}

// ─── Codes / Payouts ─────────────────────────────────────────────────────────

export async function generateCodes(gameId: string, count: number, amount: number): Promise<{ code: string; amount: number }[]> {
    const data = await request<{ codes: any[] }>('/codes/generate', {
        method: 'POST',
        body: JSON.stringify({ gameId, count, amount }),
    });
    return data.codes;
}

export async function redeemCode(code: string): Promise<{ success: boolean; amount: number }> {
    return request('/codes/redeem', {
        method: 'POST',
        body: JSON.stringify({ code }),
    });
}

// ─── Audit ───────────────────────────────────────────────────────────────────

export interface AuditLog {
    id: string;
    action: string;
    resource_type: string;
    created_at: string;
    username: string;
    details: any;
}

export async function getAuditLogs(params: { action?: string; resourceType?: string; from?: string; to?: string; page?: number }): Promise<{ logs: AuditLog[]; pagination: any }> {
    const query = new URLSearchParams(params as any).toString();
    return request(`/audit?${query}`);
}

export async function getLastGameConfig(): Promise<any> {
    try {
        return await request('/games/last-config');
    } catch {
        return null;
    }
}

export async function claimWin(gameId: string, cardIndex: number, pattern: string): Promise<any> {
    return request(`/games/${gameId}/claim`, {
        method: 'POST',
        body: JSON.stringify({ cardIndex, pattern }),
    });
}

export async function getUserStats(userId: string): Promise<{ balance: number; totalSpent: number; totalWon: number; }> {
    try {
        return await request(`/users/${userId}/stats`);
    } catch {
        return { balance: 0, totalSpent: 0, totalWon: 0 };
    }
}

export async function getGameStatsByDate(fromDate: string, toDate: string): Promise<any> {
    try {
        return await request(`/games/stats?from=${fromDate}&to=${toDate}`);
    } catch {
        return { totalGames: 0, totalRevenue: 0, totalPayout: 0, hostProfit: 0, totalSpent: 0, totalRefills: 0 };
    }
}

export async function getDetailedGameStats(fromDate: string, toDate: string): Promise<any[]> {
    try {
        return await request(`/games/stats-detailed?from=${fromDate}&to=${toDate}`);
    } catch {
        return [];
    }
}

export async function applyRefillCode(userId: string, code: string): Promise<any> {
    return request(`/users/${userId}/refill`, {
        method: 'POST',
        body: JSON.stringify({ code }),
    });
}

export async function authRegister(username: string, password: string): Promise<any> {
    return request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
    });
}

// ─── Users Management ────────────────────────────────────────────────────────

export interface User {
    id: string;
    username: string;
    email: string;
    phone: string | null;
    is_active: number | boolean;
    is_super_admin: number | boolean;
    balance: number;
    last_login_at: string | null;
    created_at: string;
    role: string | null;
}

export async function getAllUsers(): Promise<User[]> {
    const data = await request<{ users: User[] }>('/users');
    return data.users;
}

export async function updateUser(userId: string, data: Partial<User>): Promise<User> {
    return request(`/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
}

export async function deleteUser(userId: string): Promise<void> {
    return request(`/users/${userId}`, {
        method: 'DELETE',
    });
}

export async function addBalance(userId: string, amount: number): Promise<{ success: boolean; newBalance: number }> {
    return request(`/users/${userId}/add-balance`, {
        method: 'POST',
        body: JSON.stringify({ amount }),
    });
}

export async function createUser(data: any): Promise<User> {
    return request('/users', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export interface Role {
    id: string;
    name: string;
    description: string;
}

export async function getRoles(): Promise<Role[]> {
    const data = await request<{ roles: Role[] }>('/users/roles');
    return data.roles;
}

export async function resetUserPassword(userId: string, data: any): Promise<any> {
    return request(`/users/${userId}/reset-password`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
}

export interface AuditStats {
    totalGames: number;
    totalRevenue: number;
    totalPayout: number;
    hostProfit: number;
    totalSpent: number;
    totalRefills: number;
}