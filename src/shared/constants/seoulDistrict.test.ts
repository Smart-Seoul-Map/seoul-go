import { describe, expect, test } from "vitest";

import {
  SEOUL_DISTRICTS,
  getSeoulDistrictById,
  getSeoulDistrictByName,
  getSeoulDistrictDisplayName,
} from "./seoulDistrict";

// 국어의 로마자 표기법 행정구역 표기(예: Gangnam-gu, Yeongdeungpo-gu, Jung-gu).
const DISTRICT_NAME_EN_PATTERN = /^[A-Z][a-z]+(?:-[a-z]+)?-gu$/;

describe("서울 자치구 영어 표시 이름", () => {
  test("25개 자치구 모두 행정구역 로마자 표기의 영어 이름이 있다", () => {
    expect(SEOUL_DISTRICTS).toHaveLength(25);
    for (const district of SEOUL_DISTRICTS) {
      expect(district.nameEn, district.name).toMatch(DISTRICT_NAME_EN_PATTERN);
    }
    expect(new Set(SEOUL_DISTRICTS.map((district) => district.nameEn)).size).toBe(25);
  });

  test("영어 화면에서만 영어 이름을 쓰고 한국어 이름(API 필터 키)은 그대로 둔다", () => {
    const gangnam = getSeoulDistrictById(1)!;

    expect(getSeoulDistrictDisplayName(gangnam, "ko")).toBe("강남구");
    expect(getSeoulDistrictDisplayName(gangnam, "en")).toBe("Gangnam-gu");
    expect(gangnam.name).toBe("강남구");
    expect(getSeoulDistrictByName("강남구")).toBe(gangnam);
  });

  test("영어 이름이 없는 자치구는 영어 화면에서도 한국어 이름을 쓴다", () => {
    const district = { id: 99, name: "가상구", officePosition: { lng: 127, lat: 37.5 } };

    expect(getSeoulDistrictDisplayName(district, "en")).toBe("가상구");
  });
});
