const API_BASE = '/api';
const AUTH_TOKEN_KEY = 'vp_auth_token';

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function clearStoredAuthToken() {
  setStoredAuthToken('');
}

export function buildAuthHeaders(extra = {}) {
  const token = getStoredAuthToken();
  const headers = {
    Accept: 'application/json',
    ...extra,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function authRegister(payload) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
    throw new Error(firstError || json.message || 'Gagal mendaftarkan akun.');
  }
  if (json?.data?.token) {
    setStoredAuthToken(json.data.token);
  }
  return json.data;
}

export async function authLogin(payload) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
    throw new Error(firstError || json.message || 'Email atau kata sandi tidak sesuai.');
  }
  if (json?.data?.token) {
    setStoredAuthToken(json.data.token);
  }
  return json.data;
}

export async function authGoogleLogin(credential) {
  const res = await fetch(`${API_BASE}/auth/google`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ credential }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memverifikasi akun Google.');
  }
  if (json?.data?.token) {
    setStoredAuthToken(json.data.token);
  }
  return json.data;
}

export async function authFetchMe() {
  const token = getStoredAuthToken();
  if (!token) return null;

  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: buildAuthHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401) {
      clearStoredAuthToken();
    }
    return null;
  }
  const json = await res.json().catch(() => ({}));
  return json?.data?.user || null;
}

export async function authUpdateProfile(payload) {
  const res = await fetch(`${API_BASE}/auth/profile`, {
    method: 'PATCH',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
    throw new Error(firstError || json.message || 'Gagal memperbarui profil.');
  }
  return json?.data?.user || null;
}

export async function authLogout() {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: buildAuthHeaders(),
    });
  } catch {
    // Ignore network errors on logout
  } finally {
    clearStoredAuthToken();
  }
}

export async function fetchMyValuations() {
  const res = await fetch(`${API_BASE}/me/valuations`, {
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memuat riwayat valuasi.');
  }
  return json.data || [];
}

export async function deleteMyValuation(id) {
  const res = await fetch(`${API_BASE}/me/valuations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal menghapus riwayat valuasi.');
  }
  return true;
}

export async function fetchMySavedListings() {
  const res = await fetch(`${API_BASE}/me/saved-listings`, {
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memuat properti tersimpan.');
  }
  return json.data || { saved_ids: [], listings: [] };
}

export async function toggleSavedListing(listingId) {
  const res = await fetch(`${API_BASE}/me/saved-listings/${encodeURIComponent(listingId)}/toggle`, {
    method: 'POST',
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memperbarui properti tersimpan.');
  }
  return json.data;
}

export async function fetchMyListings() {
  const res = await fetch(`${API_BASE}/me/listings`, {
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memuat daftar iklan rumah Anda.');
  }
  return json.data || { summary: {}, listings: [] };
}

export async function checkListingPriceWithAI(payload) {
  const res = await fetch(`${API_BASE}/me/listings/price-check`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
    throw new Error(firstError || json.message || 'Gagal memeriksa kewajaran harga.');
  }
  return json.data;
}

export async function createMyListing(formData) {
  const res = await fetch(`${API_BASE}/me/listings`, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: formData,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
    throw new Error(firstError || json.message || 'Gagal mengirim pendaftaran rumah.');
  }
  return json;
}

export async function updateMyListing(id, formData) {
  const res = await fetch(`${API_BASE}/me/listings/${encodeURIComponent(id)}/update`, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: formData,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
    throw new Error(firstError || json.message || 'Gagal memperbarui data iklan.');
  }
  return json;
}

export async function markMyListingSold(id, soldPrice = null) {
  const res = await fetch(`${API_BASE}/me/listings/${encodeURIComponent(id)}/sold`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ sold_price: soldPrice || null }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal menandai iklan sebagai terjual.');
  }
  return json;
}

export async function withdrawMyListing(id) {
  const res = await fetch(`${API_BASE}/me/listings/${encodeURIComponent(id)}/withdraw`, {
    method: 'POST',
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal menarik iklan rumah.');
  }
  return json;
}

export async function fetchAdminOverview() {
  const res = await fetch(`${API_BASE}/admin/overview`, {
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memuat ringkasan monitoring Admin.');
  }
  return json.data;
}

export async function fetchAdminListings({ status = 'pending', source = 'user' } = {}) {
  const qs = new URLSearchParams({ status, source });
  const res = await fetch(`${API_BASE}/admin/listings?${qs.toString()}`, {
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memuat daftar iklan untuk verifikasi.');
  }
  return json.data || { counts: {}, listings: [] };
}

export async function verifyAdminListing(id, { action, admin_note = '' }) {
  const res = await fetch(`${API_BASE}/admin/listings/${encodeURIComponent(id)}/verify`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ action, admin_note }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memproses tindakan verifikasi.');
  }
  return json;
}

export async function fetchAdminMlStatus() {
  const res = await fetch(`${API_BASE}/admin/ml/status`, {
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal memuat status model AI.');
  }
  return json.data;
}

export async function runAdminMlEvaluation(scope = 'member') {
  const res = await fetch(`${API_BASE}/admin/ml/evaluate`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ scope }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal menjalankan evaluasi akurasi model.');
  }
  return json.data;
}

export async function runAdminMlRetrain(notes = '') {
  const res = await fetch(`${API_BASE}/admin/ml/retrain`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ notes }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal menjalankan retraining kandidat model.');
  }
  return json;
}

export async function promoteAdminModel(versionTag) {
  const res = await fetch(`${API_BASE}/admin/ml/promote`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ version_tag: versionTag }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal mengaktifkan versi model.');
  }
  return json;
}

export async function deleteAdminModelVersion(versionTag) {
  const res = await fetch(`${API_BASE}/admin/ml/versions/${encodeURIComponent(versionTag)}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal menghapus versi model.');
  }
  return json;
}

export async function createAdminDatasetSnapshot(notes = '') {
  const res = await fetch(`${API_BASE}/admin/datasets/snapshots`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ notes }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Gagal membuat snapshot backup dataset.');
  }
  return json;
}

export async function downloadAdminDataset(type = 'verified_db') {
  const res = await fetch(`${API_BASE}/admin/datasets/export?type=${encodeURIComponent(type)}`, {
    headers: buildAuthHeaders(),
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.message || 'Gagal mengunduh file backup dataset.');
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `valuasiproperti_${type}.${type === 'full_zip' ? 'zip' : 'csv'}`;

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
  return filename;
}

export async function fetchDistricts() {
  try {
    const res = await fetch(`${API_BASE}/districts`);
    if (!res.ok) throw new Error('Failed to fetch districts');
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.error('Error loading districts:', err);
    return [];
  }
}

export async function fetchAmenities(category = '') {
  try {
    const url = category ? `${API_BASE}/amenities?category=${category}` : `${API_BASE}/amenities`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch amenities');
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.error('Error loading amenities:', err);
    return [];
  }
}

export async function fetchListings(params = {}) {
  try {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    const url = qs.toString() ? `${API_BASE}/listings?${qs.toString()}` : `${API_BASE}/listings`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch listings');
    return await res.json();
  } catch (err) {
    console.error('Error loading listings:', err);
    return { status: 'error', meta: { total_listings: 0, cities_summary: [] }, data: [] };
  }
}

export async function fetchMarketAnalytics(params = {}) {
  try {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    const url = qs.toString()
      ? `${API_BASE}/market-analytics?${qs.toString()}`
      : `${API_BASE}/market-analytics`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch market analytics');
    const json = await res.json();
    return json.data || null;
  } catch (err) {
    console.error('Error loading market analytics:', err);
    return null;
  }
}

export async function fetchComparableListings({ latitude, longitude, luas_tanah, luas_bangunan, limit = 6 }) {
  try {
    const qs = new URLSearchParams({
      latitude: String(latitude ?? -6.2297),
      longitude: String(longitude ?? 106.8582),
      luas_tanah: String(luas_tanah ?? 120),
      luas_bangunan: String(luas_bangunan ?? 90),
      limit: String(limit),
    });
    const res = await fetch(`${API_BASE}/listings/comparables?${qs.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch comparables');
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.error('Error loading comparable listings:', err);
    return [];
  }
}

export async function evaluateProperty(payload) {
  const res = await fetch(`${API_BASE}/valuations`, {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || 'Gagal memproses valuasi properti');
  }

  return await res.json();
}

export async function fetchValuationHistory() {
  try {
    const res = await fetch(`${API_BASE}/valuations/history`, {
      headers: buildAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch history');
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.error('Error loading history:', err);
    return [];
  }
}
