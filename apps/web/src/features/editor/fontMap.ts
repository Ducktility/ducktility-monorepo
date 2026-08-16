export const EDITOR_FONTS = {
  pretendard: {
    l: "프리텐다드",
    v: "'Pretendard Variable',Pretendard,-apple-system,'Apple SD Gothic Neo',sans-serif",
  },
  serif: { l: "Noto Serif KR", v: "'Noto Serif KR',serif" },
  gowun: { l: "고운 돋움", v: "'Gowun Dodum',sans-serif" },
  blackhan: { l: "검은고딕", v: "'Black Han Sans',sans-serif" },
  gaegu: { l: "개구쟁이", v: "'Gaegu',cursive" },
  pen: { l: "나눔손글씨 펜", v: "'Nanum Pen Script',cursive" },
  jalnan: { l: "여기어때 잘난체", v: "'YeogiOttaeJalnan',sans-serif" },
  aggro: { l: "어그로체", v: "'Aggravo',sans-serif" },
  cafe24Surround: { l: "카페24 써라운드", v: "'Cafe24Surround',sans-serif" },
  a2z: { l: "에이투지체", v: "'A2z',sans-serif" },
  isamanru: { l: "이사만루체", v: "'Isamanru',sans-serif" },
  schoolSmile: {
    l: "학교안심 둥근미소",
    v: "'SchoolSafetyRoundedSmile',sans-serif",
  },
  cafe24Air: { l: "카페24 써라운드에어", v: "'Cafe24SurroundAir',sans-serif" },
  paperozi: { l: "페이퍼로지", v: "'Paperozi',sans-serif" },
  gmarket: { l: "G마켓 산스", v: "'GMarketSans',sans-serif" },
  scoreDream: { l: "에스코어드림", v: "'Escoredream',sans-serif" },
  mabiyet: { l: "마비옛체", v: "'Mabiyet',sans-serif" },
  nostalgicCoco: {
    l: "그리운 코코초이툰",
    v: "'NostalgicCocochoitoon',sans-serif",
  },
  gangwonSaeum: { l: "강원교육새음체", v: "'GangwonEducationSaeum',sans-serif" },
  cafe24Dongdong: { l: "카페24 동동", v: "'Cafe24Dongdong',sans-serif" },
  roundedFixedsys: { l: "둥근모꼴", v: "'RoundedFixedsys',monospace" },
  pfStardust: { l: "PF스타더스트", v: "'PfStardust',sans-serif" },
  dosGothic: { l: "도스고딕", v: "'DosGothic',monospace" },
  umdot: { l: "움돋체", v: "'Umdot',monospace" },
  rimgul: { l: "림굴체", v: "'Rimgul',monospace" },
  dosStory: { l: "도스이야기", v: "'DosStory',monospace" },
} as const;

export type EditorFontKey = keyof typeof EDITOR_FONTS;

export function editorFontCSS(key?: string) {
  return EDITOR_FONTS[(key || "pretendard") as EditorFontKey]?.v || EDITOR_FONTS.pretendard.v;
}
