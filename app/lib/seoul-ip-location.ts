const SEOUL_REGION = '11';
const SEOUL_CITY_NAMES = new Set(['seoul', 'seoulspecialcity', 'seoulteugbyeolsi', '서울', '서울특별시']);

type Location = {
  country: string | null;
  city: string | null;
  region?: string | null;
};

/** 서울의 IP 위치는 도시 단위로 통일한다. */
export function normalizeVisitCity({ country, city, region }: Location): string | null {
  if (country !== 'KR') return city;

  const cityName = city?.toLowerCase().replace(/[\s-]/g, '') ?? '';
  return region === SEOUL_REGION || SEOUL_CITY_NAMES.has(cityName) ? 'Seoul' : city;
}
