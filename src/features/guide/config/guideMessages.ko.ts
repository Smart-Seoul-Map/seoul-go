import type { GuideMessageKey } from "./guideTopics";

// 다른 feature 설정에 이미 있는 문구를 쓰는 키(요구 8). 문구는 app에서 넣는다. 여기에 두 벌로 두지 않는다.
export const GUIDE_EXTERNAL_MESSAGE_KEYS = [
  "theme.1777251935025.answer",
  "asset.hanok.answer",
  "asset.store.answer",
] as const satisfies readonly GuideMessageKey[];

export type GuideExternalMessageKey = (typeof GUIDE_EXTERNAL_MESSAGE_KEYS)[number];
export type GuideMessages = Readonly<Record<GuideMessageKey, string>>;

// 평평한 키 → 문장. 함수·중첩·줄바꿈 없이 문자열만 둔다(i18next 리소스로 옮기기 위해).
export const GUIDE_OWN_MESSAGES_KO = {
  "usage.getNumbers.question": "번호는 어떻게 받나요?",
  "usage.getNumbers.answer":
    "첫 화면에서 지도를 눌러 해치를 서울에디션 장소 가까이 데려가 보세요. 장소 정보가 열리고, 그 정보를 닫으면 장소가 있는 칸의 가로·세로 번호 2개를 얻어요. 한 장소에서는 한 번만 받을 수 있고, 한옥체험 같은 안내 장소에서는 번호가 나오지 않아요. 모은 번호는 화면의 '번호'를 눌러 볼 수 있어요.",
  "usage.numberPurpose.question": "번호는 어디에 쓰나요?",
  "usage.numberPurpose.answer":
    "번호는 탐방을 시작할 자치구를 정하는 단서예요. 첫 화면의 서울 지도판에서 모은 번호와 같은 번호가 붙은 가로줄·세로줄 칸에만 다트를 던지거나 시작 지점을 뽑을 수 있어요. 장소를 더 방문할수록 쓸 수 있는 줄이 늘어나요.",
  "usage.dartBlocked.question": "다트가 안 돼요",
  "usage.dartBlocked.answer":
    "번호가 없으면 다트를 던질 수 없어요. 서울에디션 장소에 가서 장소 정보를 닫으면 번호가 생겨요. 다트 화면은 활과 과녁이 있는 서울 지도판 앞으로 해치를 데려가야 열려요. 다트는 분홍색으로 표시된 내 번호 줄 칸에만 꽂히고, 다른 칸은 눌러도 날아가지 않아요. 한 번 던진 뒤에는 '다시 추첨하기'를 눌러야 다시 던질 수 있어요.",
  "usage.throwDart.question": "다트는 어떻게 던지나요?",
  "usage.throwDart.answer":
    "첫 화면에서 활과 과녁이 있는 서울 지도판 앞으로 해치를 데려가면 다트 화면이 열려요. 번호를 받은 뒤 뜨는 알림에서 '다트게임하기'를 눌러도 돼요. 화살을 누르면 분홍색 번호 줄 칸 중 한 곳에 꽂히고, 분홍 칸을 직접 눌러 노릴 수도 있어요. 꽂힌 칸의 자치구가 나오면 '탐방 시작'을 눌러 그 구의 탐방 지도로 가요.",
  "usage.startPointDraw.question": "시작 지점 뽑기는 어떻게 하나요?",
  "usage.startPointDraw.answer":
    "첫 화면 오른쪽 아래의 '시작 지점 뽑기'를 누르면 해치가 뽑기 지도판 앞으로 가요. START를 누르면 내 번호 줄 칸들이 번갈아 깜빡이다가 한 칸이 뽑혀요. 뽑힌 칸의 자치구에서 탐방을 시작하거나 '다시 추첨하기'로 다시 뽑을 수 있어요. 번호가 하나도 없으면 뽑을 수 없어요.",
  "usage.stamps.question": "스탬프는 어떻게 모으나요?",
  "usage.stamps.answer":
    "탐방 지도에서 해치를 장소로 데려가면 장소 정보가 열려요. '스탬프 코스 추가'를 누르면 스탬프를 얻고 그 장소가 코스에 담겨요. 스탬프는 최대 6개까지 모을 수 있고, 코스에서 장소를 빼면 그 장소의 스탬프도 빠져요.",
  "usage.course.question": "코스 담기·길찾기·공유는 어떻게 하나요?",
  "usage.course.answer":
    "장소 정보에서 '스탬프 코스 추가'를 누르면 코스에 담겨요(최대 6곳). 지도 아래 '코스 보기'를 누르면 담은 장소가 보이고, '편집'에서 순서를 바꾸거나 지울 수 있어요. 2곳 이상 담으면 카카오 도보길찾기로 담은 순서대로 길을 찾을 수 있고, '이미지 저장'으로 코스 그림을 내려받을 수 있어요. 네이버 길찾기와 링크 공유는 아직 쓸 수 없어요.",
  "usage.nearby.question": "근처 추천은 뭔가요?",
  "usage.nearby.answer":
    "코스에 서울에디션25 장소를 담으면, 그 장소에서 반경 1km 안의 서울 미래유산·서울 야경명소·서울물빛나루·소울스팟·오래가게 장소를 가까운 순으로 추천해요. 추천 장소는 지도에도 표시되고, '근처 추천' 버튼으로 목록을 다시 열 수 있어요. 코스에 담은 서울에디션25 장소가 여러 곳이면 목록 위쪽에서 기준 장소를 고를 수 있어요.",
  "usage.mapColors.question": "지도의 색깔 칸과 숫자는 뭔가요?",
  "usage.mapColors.answer":
    "다트 화면의 분홍 칸은 내 번호 줄 위의 칸으로, 다트가 꽂힐 수 있는 곳이에요. 시작 지점 뽑기 지도에서는 파란 칸이 내 번호 줄 칸이고, 노란 칸은 그중 내가 번호를 받은 서울에디션 장소가 있는 칸이에요. 다트가 꽂히거나 뽑힌 칸에는 파란 십자 표시가 생겨요. 탐방 지도의 장소 사진에 붙은 2025(파랑)·2026(분홍)은 선정 연도이고, 왼쪽 위 '서울에디션25 2/5'는 그 구에서 다녀온 장소 수/전체 장소 수예요.",
  "concept.service.question": "서울탐방GO는 어떤 서비스인가요?",
  "concept.service.answer":
    "서울탐방GO는 해치와 함께 서울에디션25 장소를 둘러보며 번호를 모으고, 그 번호로 정한 자치구에서 탐방을 이어 가는 서울 탐방 서비스예요. 탐방 지도에서는 장소를 방문해 스탬프 코스를 만들고, 근처의 다른 테마 장소도 추천받을 수 있어요.",
  "concept.seoulEdition25.question": "서울에디션25가 뭔가요?",
  "concept.seoulEdition25.answer":
    "서울에디션25는 시민과 자치구가 추천한 후보를 대상으로 전문가 심사와 시민 온라인 투표를 거쳐 자치구별 대표 명소 한 곳씩을 선정하는 서울시 사업이에요. 장소에 붙은 2025·2026은 선정 연도예요.",
  "concept.smartSeoulMap.question": "스마트서울맵이 뭔가요?",
  "concept.smartSeoulMap.answer":
    "스마트서울맵은 서울시민의 다양한 생활정보와 정책, 통계, 서울시의 변천사 등을 가장 잘 확인할 수 있는 서울시 통합지도포털이에요(map.seoul.go.kr). 서울탐방GO의 장소 정보는 스마트서울맵에서 가져와요.",
  "concept.gridNumber.question": "격자번호가 뭔가요?",
  "concept.gridNumber.answer":
    "격자번호는 서울을 1km 크기의 칸으로 나누고 칸마다 붙인 번호예요. 글자 2개와 숫자 4자리로 쓰고, 숫자 앞 두 자리와 뒤 두 자리가 각각 동서·남북 위치를 나타내요. 장소에서 받는 번호 2개가 바로 이 두 자리 숫자예요. 국토를 격자로 나눠 위치를 나타내는 국가지점번호를 바탕으로 했어요.",
  "concept.theme.question": "테마가 뭔가요?",
  "concept.theme.answer":
    "테마는 스마트서울맵이 같은 주제의 장소를 모아 둔 묶음이에요. 서울탐방GO는 서울에디션25 테마로 탐방 장소를 보여 주고, 서울 미래유산·서울 야경명소·서울물빛나루·소울스팟·오래가게 5개 테마로 근처 장소를 추천해요.",
  "theme.100032.question": "서울 미래유산이 뭔가요?",
  "theme.100032.answer":
    "서울 미래유산은 다수 시민이 함께 만들어 온 공통의 기억과 감성을 지닌 근·현대 서울의 유산이에요.",
  "theme.1741228380725.question": "서울 야경명소가 뭔가요?",
  "theme.1741228380725.answer":
    "서울 야경명소는 서울시가 밤 풍경을 즐기기 좋은 곳으로 소개하는 장소예요.",
  "theme.1777251935025.question": "서울물빛나루가 뭔가요?",
  "theme.1725252918740.question": "소울스팟이 뭔가요?",
  "theme.1725252918740.answer":
    "소울스팟은 드라마, 영화, 노래 등 K-콘텐츠와 관련된 장소를 직접 방문해 경험할 수 있는 곳이에요. 많은 사랑을 받은 작품의 주요 배경 장소들을 골랐어요.",
  "theme.100575.question": "오래가게가 뭔가요?",
  "theme.100575.answer":
    "오래가게는 '오래된, 그리고 더 오래가길 바라는 가게'라는 뜻이에요. 서울시가 시민 추천을 받아 현장 검증과 전문가 심사를 거쳐 오래 사랑받아 온 가게를 골라 소개해요.",
  "asset.hanok.question": "한옥체험은 뭔가요?",
  "asset.store.question": "서울마음편의점은 뭔가요?",
} as const satisfies Record<Exclude<GuideMessageKey, GuideExternalMessageKey>, string>;

export function createGuideMessagesKo(
  externalMessages: Readonly<Record<GuideExternalMessageKey, string>>
): GuideMessages {
  return { ...GUIDE_OWN_MESSAGES_KO, ...externalMessages };
}
