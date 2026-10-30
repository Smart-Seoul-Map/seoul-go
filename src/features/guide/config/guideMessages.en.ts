import type { GuideExternalMessageKey, GuideMessages } from "./guideMessages.ko";
import type { GuideMessageKey } from "./guideTopics";

// 검수 전 초안. 키는 ko와 같아야 한다(satisfies가 확인). 외부 키 답은 ko처럼 app에서 넣는다.
export const GUIDE_OWN_MESSAGES_EN = {
  "usage.getNumbers.question": "How do I get numbers?",
  "usage.getNumbers.answer":
    "On the first screen, tap the map to bring Haechi close to a Seoul Edition place. The place info opens, and when you close it, you get 2 numbers: the row and column of the square where the place is. You can get numbers only once per place, and guide spots like the hanok experience don't give numbers. Tap 'Numbers' on the screen to see the numbers you've collected.",
  "usage.numberPurpose.question": "What are the numbers for?",
  "usage.numberPurpose.answer":
    "Numbers are clues for picking the district where you start exploring. On the Seoul map board on the first screen, you can throw darts or pick a start only on the row and column lines that match your numbers. The more places you visit, the more lines you can use.",
  "usage.dartBlocked.question": "The dart won't work",
  "usage.dartBlocked.answer":
    "You can't throw darts without numbers. Go to a Seoul Edition place and close its info to get numbers. The dart screen opens when you bring Haechi to the Seoul map board with the bow and target. Darts only land on the squares of your number lines, shown in pink, and tapping other squares won't launch them. After one throw, tap 'Draw again' to throw again.",
  "usage.throwDart.question": "How do I throw a dart?",
  "usage.throwDart.answer":
    "On the first screen, bring Haechi to the Seoul map board with the bow and target to open the dart screen. You can also tap 'Play darts' in the alert that appears after you get numbers. Tap the arrow and it lands on one of the pink number line squares, or tap a pink square yourself to aim. When the district of that square appears, tap the 'Explore' button to go to that district's exploration map.",
  "usage.startPointDraw.question": "How do I pick a start?",
  "usage.startPointDraw.answer":
    "Tap 'Pick a start' at the bottom right of the first screen, and Haechi goes to the draw map board. Tap START, and the squares on your number lines flash in turn until one is picked. You can start exploring in the district of the picked square, or tap 'Draw again' to pick again. You can't draw without any numbers.",
  "usage.stamps.question": "How do I collect stamps?",
  "usage.stamps.answer":
    "On the exploration map, bring Haechi to a place to open its info. Tap 'Add to course' to get a stamp and add the place to your course. You can collect up to 6 stamps, and removing a place from your course also removes its stamp.",
  "usage.course.question": "How do I add places, get directions, and share my course?",
  "usage.course.answer":
    "Tap 'Add to course' in the place info to add it to your course (up to 6 places). Tap 'View course' below the map to see the places you added, and use 'Edit' to reorder or remove them. With 2 or more places, you can get Kakao walking directions in the order you added them, and 'Save image' downloads a picture of your course. Naver directions and link sharing aren't available yet.",
  "usage.nearby.question": "What are nearby picks?",
  "usage.nearby.answer":
    "When you add a Seoul Edition 25 place to your course, we recommend Seoul Future Heritage, Seoul Night View Spots, Seoul Mulbit Naru, Soul Spot, and Oraegage places within 1 km of it, nearest first. The recommended places also appear on the map, and you can reopen the list with the 'Nearby picks' button. If your course has several Seoul Edition 25 places, you can choose the reference place at the top of the list.",
  "usage.mapColors.question": "What do the colored squares and numbers on the map mean?",
  "usage.mapColors.answer":
    "On the dart screen, pink squares are on your number lines, where darts can land. On the pick-a-start map, blue squares are on your number lines, and yellow squares are the ones with Seoul Edition places where you got numbers. A blue cross marks the square a dart hits or that gets picked. On the exploration map, 2025 (blue) and 2026 (pink) on place photos are selection years, and 'Seoul Edition 25 2/5' at the top left shows the places you visited out of all places in that district.",
  "concept.service.question": "What is Seoul Tambang GO?",
  "concept.service.answer":
    "Seoul Tambang GO is a Seoul exploration service where you look around Seoul Edition 25 places with Haechi, collect numbers, and keep exploring in the district those numbers pick. On the exploration map, you visit places to build a stamp course and get recommendations for other themed places nearby.",
  "concept.seoulEdition25.question": "What is Seoul Edition 25?",
  "concept.seoulEdition25.answer":
    "Seoul Edition 25 is a Seoul Metropolitan Government project that selects one landmark for each district from candidates recommended by citizens and districts, through expert review and an online citizen vote. The 2025 and 2026 on places are the selection years.",
  "concept.smartSeoulMap.question": "What is Smart Seoul Map?",
  "concept.smartSeoulMap.answer":
    "Smart Seoul Map is the Seoul Metropolitan Government's integrated map portal, the best place to check everyday information for citizens, policies, statistics, and how Seoul has changed over time (map.seoul.go.kr). The place info in Seoul Tambang GO comes from Smart Seoul Map.",
  "concept.gridNumber.question": "What is a grid number?",
  "concept.gridNumber.answer":
    "A grid number is the number given to each square when Seoul is divided into 1 km squares. It's written as 2 Korean letters and 4 digits, and the first two digits and the last two digits show the east-west and north-south position. The 2 numbers you get at places are these two-digit numbers. It's based on the National Point Number, which marks locations by dividing the country into a grid.",
  "concept.theme.question": "What is a theme?",
  "concept.theme.answer":
    "A theme is a group of places on the same topic in Smart Seoul Map. Seoul Tambang GO shows exploration places from the Seoul Edition 25 theme, and recommends nearby places from 5 themes: Seoul Future Heritage, Seoul Night View Spots, Seoul Mulbit Naru, Soul Spot, and Oraegage.",
  "theme.100032.question": "What is Seoul Future Heritage?",
  "theme.100032.answer":
    "Seoul Future Heritage is the heritage of modern and contemporary Seoul that holds the shared memories and feelings many citizens have built together.",
  "theme.1741228380725.question": "What are Seoul Night View Spots?",
  "theme.1741228380725.answer":
    "Seoul Night View Spots are places the Seoul Metropolitan Government introduces as great for enjoying the night scenery.",
  "theme.1777251935025.question": "What is Seoul Mulbit Naru?",
  "theme.1725252918740.question": "What is Soul Spot?",
  "theme.1725252918740.answer":
    "Soul Spot is where you can visit and experience places related to K-content such as dramas, movies, and songs. It features the main locations of much-loved works.",
  "theme.100575.question": "What is Oraegage?",
  "theme.100575.answer":
    "Oraegage means 'shops that have lasted long, and that we hope will last even longer.' The Seoul Metropolitan Government takes recommendations from citizens and, after on-site checks and expert review, introduces shops that have been loved for a long time.",
  "asset.hanok.question": "What is the hanok experience?",
  "asset.store.question": "What is Seoul Maeum Pyeonuijeom?",
} as const satisfies Record<Exclude<GuideMessageKey, GuideExternalMessageKey>, string>;

export function createGuideMessagesEn(
  externalMessages: Readonly<Record<GuideExternalMessageKey, string>>
): GuideMessages {
  return { ...GUIDE_OWN_MESSAGES_EN, ...externalMessages };
}
