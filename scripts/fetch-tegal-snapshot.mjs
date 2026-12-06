import fs from "fs";
import path from "path";

// Bounding box covering all 4 kecamatan of Kota Tegal (Tegal Barat, Tegal Timur, Tegal Selatan, Margadana) + border areas
const BBOX = "-6.915,109.075,-6.835,109.175";

const OVERPASS_ENDPOINTS = [
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const QUERIES = [
  {
    label: "All Named Amenities & Healthcare",
    ql: `[out:json][timeout:35];(
      nwr["amenity"]["name"](${BBOX});
      nwr["healthcare"]["name"](${BBOX});
    );out center;`,
  },
  {
    label: "All Named Shops, Offices & Crafts",
    ql: `[out:json][timeout:35];(
      nwr["shop"]["name"](${BBOX});
      nwr["office"]["name"](${BBOX});
      nwr["craft"]["name"](${BBOX});
    );out center;`,
  },
  {
    label: "All Named Buildings, Leisure, Tourism & Transport",
    ql: `[out:json][timeout:35];(
      nwr["building"~"^(school|university|college|hospital|office|commercial|retail|public|civic|hotel|supermarket|kindergarten)$"]["name"](${BBOX});
      nwr["leisure"]["name"](${BBOX});
      nwr["tourism"]["name"](${BBOX});
      nwr["railway"="station"](${BBOX});
      nwr["public_transport"="station"](${BBOX});
    );out center;`,
  },
];

function detectCompetitorFor(tags) {
  const amenity = (tags.amenity || "").toLowerCase();
  const shop = (tags.shop || "").toLowerCase();
  const name = (tags.name || "").toLowerCase();
  const cuisine = (tags.cuisine || "").toLowerCase();

  const matches = new Set();

  if (
    amenity === "cafe" ||
    shop === "coffee" ||
    cuisine.includes("coffee") ||
    /\b(kopi|coffee|cafe|kafe|kedai kopi|roastery|espresso)\b/.test(name)
  ) {
    matches.add("coffee_shop");
  }

  if (
    shop === "copyshop" ||
    shop === "stationery" ||
    shop === "books" ||
    /\b(fotokopi|fotocopy|copy|atk|print|percetakan|stationery)\b/.test(name)
  ) {
    matches.add("fotokopi");
  }

  if (
    ["restaurant", "fast_food", "food_court"].includes(amenity) ||
    shop === "bakery" ||
    /\b(warung|warteg|makan|kuliner|resto|bakso|mie|soto|sate|ayam|pecel|nasi|geprek|seblak|martabak|bebek)\b/.test(
      name
    )
  ) {
    matches.add("kuliner");
  }

  if (
    shop === "laundry" ||
    shop === "dry_cleaning" ||
    /\b(laundry|binatu|cuci)\b/.test(name)
  ) {
    matches.add("laundry");
  }

  if (
    shop === "hairdresser" ||
    shop === "barber" ||
    /\b(barber|pangkas|cukur|salon)\b/.test(name)
  ) {
    matches.add("barbershop");
  }

  return Array.from(matches);
}

function classifyElement(el) {
  const tags = el.tags || {};
  const name = (tags.name || "").trim();
  const amenity = (tags.amenity || "").toLowerCase();
  const shop = (tags.shop || "").toLowerCase();
  const office = (tags.office || "").toLowerCase();
  const healthcare = (tags.healthcare || "").toLowerCase();
  const railway = (tags.railway || "").toLowerCase();
  const leisure = (tags.leisure || "").toLowerCase();
  const tourism = (tags.tourism || "").toLowerCase();

  // Skip unnamed generic nodes like bare ATMs or unmarked convenience pins unless major
  if (!name && !["school", "hospital", "bank", "marketplace", "cafe", "restaurant"].includes(amenity)) {
    return null;
  }

  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (lat === undefined || lng === undefined) return null;

  const address =
    [tags["addr:street"], tags["addr:suburb"] || tags["addr:village"]]
      .filter(Boolean)
      .join(", ") || undefined;

  // 1. Check business/competitor types first
  const competitorFor = detectCompetitorFor(tags);
  if (competitorFor.length > 0) {
    const subMap = {
      coffee_shop: "Coffee Shop / Kafe",
      fotokopi: "Fotokopi / ATK",
      kuliner: "Kuliner / Warung",
      laundry: "Laundry",
      barbershop: "Barbershop / Salon",
    };
    return {
      id: `osm-snap-${el.type}-${el.id}`,
      name: name || subMap[competitorFor[0]],
      category: "competitor",
      subcategory: subMap[competitorFor[0]],
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      address,
      competitorFor,
    };
  }

  // 2. Education (tags or Indonesian school keywords)
  const nameLower = name.toLowerCase();
  const isEduByName =
    /\b(sdn|sd |sdit|mi |smpn|smp |mts|sman|sma |smkn|smk |man |ma |universitas|politeknik|stie|stik|akademi|kampus|tk |paud|ra |pesantren|bimbel|kursus)\b/.test(
      nameLower
    );

  if (
    ["school", "college", "university", "kindergarten", "library", "language_school"].includes(
      amenity
    ) ||
    ["school", "university", "college", "kindergarten"].includes(tags.building || "") ||
    isEduByName
  ) {
    let subcategory = "Sekolah";
    if (
      amenity === "university" ||
      amenity === "college" ||
      /\b(universitas|politeknik|stie|stik|akademi|kampus)\b/.test(nameLower)
    ) {
      subcategory = "Kampus";
    } else if (
      amenity === "kindergarten" ||
      /\b(tk|paud|ra)\b/.test(nameLower)
    ) {
      subcategory = "TK/PAUD";
    } else if (/\b(smk|smkn|sma|sman|man|ma)\b/.test(nameLower)) {
      subcategory = "SMA/SMK";
    } else if (/\b(smp|smpn|mts)\b/.test(nameLower)) {
      subcategory = "SMP";
    } else if (/\b(sdn|sd|sdit|mi)\b/.test(nameLower)) {
      subcategory = "SD";
    }

    return {
      id: `osm-snap-${el.type}-${el.id}`,
      name: name || subcategory,
      category: "education",
      subcategory,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      address,
    };
  }

  // 3. Office & Public Services
  const isOfficeByName =
    /\b(kantor|dinas|kelurahan|kecamatan|balai kota|polres|polsek|koramil|pengadilan|kejaksaan|bpjs|pdam|pln|telkom|bank |bri|bca|bni|mandiri|bsi|btn|puskesmas|rsud|rsu|rsi|rumah sakit|klinik|apotek)\b/.test(
      nameLower
    );

  if (
    office ||
    healthcare ||
    ["hospital", "office", "public", "civic"].includes(tags.building || "") ||
    [
      "bank",
      "hospital",
      "clinic",
      "doctors",
      "pharmacy",
      "townhall",
      "post_office",
      "police",
      "courthouse",
      "public_building",
      "community_centre",
      "fire_station",
    ].includes(amenity) ||
    isOfficeByName
  ) {
    let subcategory = "Perkantoran";
    if (amenity === "bank" || /\b(bank|bri|bca|bni|mandiri|bsi|btn)\b/.test(nameLower)) {
      subcategory = "Bank";
    } else if (amenity === "hospital" || /\b(rsud|rsu|rsi|rumah sakit)\b/.test(nameLower)) {
      subcategory = "Rumah Sakit";
    } else if (
      amenity === "clinic" ||
      amenity === "doctors" ||
      healthcare ||
      /\b(puskesmas|klinik)\b/.test(nameLower)
    ) {
      subcategory = "Klinik / Puskesmas";
    } else if (amenity === "pharmacy" || nameLower.includes("apotek")) {
      subcategory = "Apotek";
    } else if (
      ["townhall", "post_office", "police", "courthouse", "public_building", "fire_station"].includes(
        amenity
      ) ||
      /\b(dinas|kelurahan|kecamatan|balai kota|polres|polsek|kantor pos)\b/.test(nameLower)
    ) {
      subcategory = "Layanan Publik";
    }

    return {
      id: `osm-snap-${el.type}-${el.id}`,
      name: name || subcategory,
      category: "office_public",
      subcategory,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      address,
    };
  }

  // 4. Crowd Hubs & Commercial Activity
  if (
    ["marketplace", "bus_station", "fuel", "cinema", "theatre", "place_of_worship"].includes(amenity) ||
    shop ||
    railway === "station" ||
    tags.public_transport === "station" ||
    ["park", "stadium", "sports_centre", "playground", "pitch"].includes(leisure) ||
    ["hotel", "attraction", "museum", "guest_house"].includes(tourism) ||
    ["commercial", "retail", "hotel", "supermarket"].includes(tags.building || "")
  ) {
    let subcategory = "Pusat Keramaian";
    if (amenity === "marketplace" || nameLower.includes("pasar")) subcategory = "Pasar";
    else if (railway === "station" || amenity === "bus_station" || tags.public_transport === "station")
      subcategory = "Transportasi";
    else if (["mall", "department_store"].includes(shop) || nameLower.includes("mall"))
      subcategory = "Mall / Pusat Belanja";
    else if (
      shop === "supermarket" ||
      shop === "convenience" ||
      /\b(alfamart|indomaret|alfamidi|superindo|yogya|minimarket)\b/.test(nameLower)
    )
      subcategory = "Minimarket / Swalayan";
    else if (amenity === "place_of_worship") subcategory = "Tempat Ibadah";
    else if (leisure === "park" || nameLower.includes("taman") || nameLower.includes("alun"))
      subcategory = "Taman / Ruang Publik";
    else if (leisure === "stadium" || leisure === "sports_centre") subcategory = "Sarana Olahraga";
    else if (tourism === "hotel" || tourism === "guest_house" || nameLower.includes("hotel"))
      subcategory = "Hotel";
    else if (amenity === "fuel" || nameLower.includes("spbu")) subcategory = "SPBU";
    else if (shop) subcategory = "Pertokoan / UMKM";

    return {
      id: `osm-snap-${el.type}-${el.id}`,
      name: name || subcategory,
      category: "crowd_hub",
      subcategory,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      address,
    };
  }

  return null;
}

async function fetchChunk(chunk) {
  for (const endpoint of OVERPASS_ENDPOINTS) {
    console.log(`[${chunk.label}] Trying ${endpoint}...`);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 35000);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "LokaCuan-SnapshotBuilder/1.0",
        },
        body: `data=${encodeURIComponent(chunk.ql)}`,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        console.log(`  -> HTTP ${res.status}`);
        continue;
      }

      const text = await res.text();
      if (!text.trim().startsWith("{")) {
        console.log(`  -> Non-JSON response`);
        continue;
      }

      const data = JSON.parse(text);
      if (data && Array.isArray(data.elements)) {
        console.log(`  -> Got ${data.elements.length} raw elements!`);
        return data.elements;
      }
    } catch (err) {
      console.log(`  -> Error: ${err.message}`);
    }
  }
  return [];
}

async function main() {
  const allElements = [];
  for (const chunk of QUERIES) {
    const els = await fetchChunk(chunk);
    allElements.push(...els);
  }

  if (allElements.length === 0) {
    console.error("Failed to fetch any elements from Overpass endpoints.");
    process.exit(1);
  }

  const seen = new Set();
  const items = [];

  for (const el of allElements) {
    const item = classifyElement(el);
    if (!item) continue;

    // Deduplicate same-name items at nearly identical coordinates
    const dedupeKey = `${item.category}_${item.name.toLowerCase()}_${item.lat.toFixed(4)}_${item.lng.toFixed(4)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    items.push(item);
  }

  const stats = {
    total: items.length,
    education: items.filter((i) => i.category === "education").length,
    office_public: items.filter((i) => i.category === "office_public").length,
    crowd_hub: items.filter((i) => i.category === "crowd_hub").length,
    competitor: items.filter((i) => i.category === "competitor").length,
  };

  const outPath = path.join(process.cwd(), "src", "data", "tegal-osm-snapshot.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        bbox: BBOX,
        stats,
        items,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log("Saved snapshot to:", outPath);
  console.log("Summary stats:", stats);
}

main();
