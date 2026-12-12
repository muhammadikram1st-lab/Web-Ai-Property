"""
Scraper Properti Residensial DKI Jakarta (Rumah123 & Lamudi)
============================================================
Mengambil data listing rumah dijual di 5 Kota Administrasi DKI Jakarta:
- Jakarta Selatan, Jakarta Pusat, Jakarta Barat, Jakarta Timur, Jakarta Utara.

Catatan Kepatuhan:
- Hanya mengakses halaman publik standar tanpa bypass WAF / CAPTCHA / anti-bot.
- Jika portal mengembalikan 401/403 (misal WAF Lamudi), scraper mencatat status
  secara transparan dan mendukung impor file CSV/JSON lokal bila tersedia.
"""

import json
import os
import re
import time
from typing import Any, Optional
import requests

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
OUTPUT_JSON = os.path.join(DATA_DIR, "jakarta_scraped_properties.json")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
}

JAKARTA_CITY_SLUGS = [
    ("jakarta-selatan", 5),
    ("jakarta-timur", 4),
    ("jakarta-barat", 4),
    ("jakarta-utara", 4),
    ("jakarta-pusat", 3),
]

# Fallback district centroids in DKI Jakarta if a listing omits exact GPS pin
DISTRICT_CENTROIDS = {
    "Tebet": (-6.2297, 106.8582),
    "Kebayoran Baru": (-6.2443, 106.7979),
    "Kebayoran Lama": (-6.2452, 106.7775),
    "Cilandak": (-6.2895, 106.7975),
    "Mampang Prapatan": (-6.2506, 106.8213),
    "Pasar Minggu": (-6.2896, 106.8399),
    "Setiabudi": (-6.2165, 106.8304),
    "Pancoran": (-6.2525, 106.8473),
    "Jagakarsa": (-6.3325, 106.8231),
    "Pesanggrahan": (-6.2571, 106.7580),
    "Menteng": (-6.1950, 106.8322),
    "Tanah Abang": (-6.1972, 106.8115),
    "Gambir": (-6.1711, 106.8200),
    "Senen": (-6.1835, 106.8465),
    "Cempaka Putih": (-6.1818, 106.8687),
    "Kemayoran": (-6.1597, 106.8529),
    "Sawah Besar": (-6.1558, 106.8336),
    "Johar Baru": (-6.1838, 106.8573),
    "Kebon Jeruk": (-6.1930, 106.7689),
    "Kembangan": (-6.1912, 106.7376),
    "Palmerah": (-6.1918, 106.7945),
    "Grogol Petamburan": (-6.1670, 106.7875),
    "Tambora": (-6.1460, 106.8035),
    "Taman Sari": (-6.1456, 106.8190),
    "Cengkareng": (-6.1489, 106.7279),
    "Kalideres": (-6.1422, 106.6997),
    "Matraman": (-6.2036, 106.8648),
    "Jatinegara": (-6.2280, 106.8767),
    "Duren Sawit": (-6.2319, 106.9189),
    "Kramat Jati": (-6.2736, 106.8675),
    "Makasar": (-6.2695, 106.8890),
    "Pasar Rebo": (-6.3227, 106.8579),
    "Ciracas": (-6.3292, 106.8768),
    "Cipayung": (-6.3239, 106.9059),
    "Cakung": (-6.1913, 106.9447),
    "Pulo Gadung": (-6.1914, 106.8935),
    "Kelapa Gading": (-6.1581, 106.9061),
    "Tanjung Priok": (-6.1286, 106.8780),
    "Koja": (-6.1180, 106.9060),
    "Pademangan": (-6.1332, 106.8390),
    "Penjaringan": (-6.1225, 106.7820),
    "Cilincing": (-6.1135, 106.9420),
}


def safe_int(val: Any, default: int = 0) -> int:
    if val is None:
        return default
    if isinstance(val, dict):
        val = val.get("value")
    if val is None:
        return default
    try:
        cleaned = re.sub(r"[^\d.]", "", str(val))
        return int(float(cleaned)) if cleaned else default
    except Exception:
        return default


def safe_float(val: Any, default: float = 0.0) -> float:
    if val is None:
        return default
    if isinstance(val, dict):
        val = val.get("value")
    if val is None:
        return default
    try:
        cleaned = re.sub(r"[^\d.-]", "", str(val))
        return float(cleaned) if cleaned else default
    except Exception:
        return default


def infer_road_width(title: str, desc: str, overview: list, land_area: float) -> int:
    """Infer road width code: 0=Gang motor, 1=1 mobil, 2=2+ mobil."""
    blob = f"{title} {desc} {' '.join(overview or [])}".lower()
    if any(k in blob for k in ["gang", "masuk motor", "jalan motor", "tidak masuk mobil"]):
        return 0
    if any(k in blob for k in ["2 mobil", "3 mobil", "dua mobil", "tiga mobil", "papasan", "row lebar", "cluster", "komplek", "perumahan", "one gate", "boulevard"]):
        return 2
    if "1 mobil" in blob or "satu mobil" in blob:
        return 1
    return 2 if land_area >= 90 else 1


def extract_properties_array_from_rsc(html: str) -> list[dict]:
    """Extracts `"properties":[...]` JSON objects embedded in Rumah123 Next.js RSC stream."""
    chunks = []
    for m in re.finditer(r'self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)', html):
        try:
            chunks.append(json.loads(m.group(1)))
        except Exception:
            continue

    full_rsc = "".join(chunks)
    results = []
    decoder = json.JSONDecoder()

    for m in re.finditer(r'"properties"\s*:\s*\[', full_rsc):
        arr_start = full_rsc.find("[", m.start())
        if arr_start == -1:
            continue
        try:
            arr, _ = decoder.raw_decode(full_rsc, arr_start)
            if isinstance(arr, list) and arr and isinstance(arr[0], dict):
                results.extend(arr)
        except Exception:
            continue
    return results


def normalize_r123_item(item: dict) -> Optional[dict]:
    attrs = item.get("attributes") or {}
    price_obj = item.get("price") or {}
    price = safe_int(price_obj.get("offer") or price_obj.get("minValue"))
    if price < 150_000_000 or price > 150_000_000_000:
        return None

    land_area = safe_float(attrs.get("landSize"))
    building_area = safe_float(attrs.get("buildingSize"))
    if land_area < 15 or building_area < 12 or land_area > 4000 or building_area > 4000:
        return None

    bedrooms = max(1, min(20, safe_int(attrs.get("bedrooms"), 3)))
    bathrooms = max(1, min(15, safe_int(attrs.get("bathrooms"), 2)))
    carports = safe_int(attrs.get("carports"), 0) + safe_int(attrs.get("garages"), 0)
    garage_code = 2 if carports >= 2 else (1 if carports == 1 else 0)

    floors = max(1, min(5, safe_int(attrs.get("floors"), 2 if building_area > land_area * 0.95 else 1)))

    elec = safe_int(attrs.get("electricity"), 0)
    if elec < 450 or elec > 66000:
        # Realistic PLN VA inference based on building area
        if building_area < 60:
            elec = 1300
        elif building_area < 150:
            elec = 2200
        elif building_area < 280:
            elec = 3500
        elif building_area < 450:
            elec = 5500
        else:
            elec = 7700

    cert_obj = attrs.get("certification") or {}
    cert_str = str(cert_obj.get("formattedValue") or "").upper()
    title = str(item.get("title") or "Rumah Residensial Jakarta").strip()
    short_desc = str(item.get("shortDescription") or "").strip()
    shm_status = 1 if ("SHM" in cert_str or "SHM" in title.upper() or "SHM" in short_desc.upper()) else (0 if cert_str else 1)

    loc = item.get("location") or {}
    city_name = (loc.get("city") or {}).get("name") or "Jakarta Selatan"
    district_name = (loc.get("district") or {}).get("name") or "Tebet"

    pin = item.get("locationPin") or {}
    lat = safe_float(pin.get("latitude"), 0.0)
    lon = safe_float(pin.get("longitude"), 0.0)

    # Validate within DKI Jakarta bounding box (-6.40..-6.08, 106.67..107.02)
    if not (-6.40 <= lat <= -6.08 and 106.67 <= lon <= 107.02):
        c_lat, c_lon = DISTRICT_CENTROIDS.get(district_name, (-6.2297, 106.8582))
        lat, lon = c_lat, c_lon

    road_width = infer_road_width(title, short_desc, item.get("overview") or [], land_area)

    # Extract cover image
    image_url = None
    medias = item.get("medias") or []
    for med in medias:
        infos = med.get("mediaInfo") or []
        for inf in infos:
            if inf.get("mediaUrl"):
                image_url = inf["mediaUrl"]
                break
        if image_url:
            break

    origin_id = (item.get("originId") or {}).get("formattedValue") or item.get("uuid") or ""
    slug = item.get("slug") or item.get("url") or ""
    source_url = f"https://www.rumah123.com{slug}" if slug.startswith("/") else slug

    return {
        "external_id": f"r123-{origin_id}",
        "source": "Rumah123",
        "title": title,
        "price": price,
        "price_display": price_obj.get("display") or f"Rp {price / 1e9:.2f} Miliar",
        "district_name": district_name,
        "city_name": city_name,
        "latitude": round(lat, 6),
        "longitude": round(lon, 6),
        "luas_tanah": round(land_area, 1),
        "luas_bangunan": round(building_area, 1),
        "kamar_tidur": bedrooms,
        "kamar_mandi": bathrooms,
        "daya_listrik_va": elec,
        "garasi_mobil": garage_code,
        "shm_status": shm_status,
        "lebar_akses_jalan_mobil": road_width,
        "jumlah_lantai": floors,
        "certificate_label": cert_str or ("SHM" if shm_status == 1 else "HGB"),
        "image_url": image_url,
        "source_url": source_url,
    }


def check_and_scrape_lamudi() -> tuple[list[dict], str]:
    """
    Checks public Lamudi Jakarta endpoint cleanly without any WAF/CAPTCHA bypass.
    Also checks if user placed a manual export `lamudi_manual_export.json` in `ai-service/data/`.
    """
    manual_path = os.path.join(DATA_DIR, "lamudi_manual_export.json")
    if os.path.exists(manual_path):
        with open(manual_path, "r", encoding="utf-8") as f:
            items = json.load(f)
        return items, f"Loaded {len(items)} items from lamudi_manual_export.json"

    url = "https://www.lamudi.co.id/jual/dki-jakarta/rumah/"
    try:
        resp = requests.get(url, headers=HEADERS, timeout=12)
        if resp.status_code in (401, 403, 429, 503):
            return [], f"Lamudi gated by WAF/Access Control (HTTP {resp.status_code}: {resp.text[:40].strip()}) - skipped without bypass."
        if resp.status_code != 200:
            return [], f"Lamudi returned HTTP {resp.status_code}"
        # Parse JSON-LD if publicly accessible
        from bs4 import BeautifulSoup
        soup = BeautifulSoup(resp.text, "html.parser")
        parsed = []
        for sc in soup.find_all("script", type="application/ld+json"):
            try:
                ld = json.loads(sc.string or "{}")
                if isinstance(ld, dict) and ld.get("@type") == "SingleFamilyResidence":
                    parsed.append(ld)
            except Exception:
                pass
        return parsed, f"Lamudi HTTP 200 ({len(parsed)} items)"
    except Exception as e:
        return [], f"Lamudi connection error: {e}"


def run_scraper() -> dict:
    os.makedirs(DATA_DIR, exist_ok=True)
    seen_ids = set()
    listings = []

    print("=== Starting DKI Jakarta Property Scraper ===")
    for city_slug, max_pages in JAKARTA_CITY_SLUGS:
        for page in range(1, max_pages + 1):
            url = f"https://www.rumah123.com/jual/{city_slug}/rumah/"
            if page > 1:
                url += f"?page={page}"
            try:
                resp = requests.get(url, headers=HEADERS, timeout=18)
                if resp.status_code != 200:
                    print(f"  [Rumah123] {city_slug} p{page} -> HTTP {resp.status_code} (stopping city)")
                    break
                raw_items = extract_properties_array_from_rsc(resp.text)
                added = 0
                for raw in raw_items:
                    norm = normalize_r123_item(raw)
                    if norm and norm["external_id"] not in seen_ids:
                        seen_ids.add(norm["external_id"])
                        listings.append(norm)
                        added += 1
                print(f"  [Rumah123] {city_slug} page {page}: extracted {len(raw_items)} raw -> {added} valid unique (total={len(listings)})")
                time.sleep(0.45)
            except Exception as e:
                print(f"  [Rumah123] {city_slug} p{page} error: {e}")
                break

    lamudi_items, lamudi_status = check_and_scrape_lamudi()
    print(f"  [Lamudi] {lamudi_status}")
    for item in lamudi_items:
        ext_id = item.get("external_id")
        if ext_id and ext_id not in seen_ids:
            seen_ids.add(ext_id)
            listings.append(item)

    payload = {
        "scraped_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "total_listings": len(listings),
        "sources": {
            "rumah123_count": sum(1 for x in listings if x["source"] == "Rumah123"),
            "lamudi_count": sum(1 for x in listings if x["source"] == "Lamudi"),
            "lamudi_status": lamudi_status,
        },
        "listings": listings,
    }

    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    print(f"=== Saved {len(listings)} DKI Jakarta listings to {OUTPUT_JSON} ===")
    return payload


if __name__ == "__main__":
    run_scraper()
