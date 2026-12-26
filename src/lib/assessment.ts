/**
 * Preliminary seafood screening rules.
 *
 * Principle: a photo can raise a concern but can never certify that food is safe.
 * Smell and texture cannot be seen, so a "no abnormality" result also requires
 * the user to complete every self-check item and describe how the food was kept
 * and how it will be eaten.
 *
 * Sensory signs follow consumer guidance from the US FDA and the FAO description
 * of the Quality Index Method. The 2-hour / 1-hour (above 32 °C) limit for food left
 * out of the fridge is the standard US FDA/USDA rule. This has NOT been validated
 * against laboratory results.
 */

import { MAX_GLARE, MIN_FOCUS } from "./quality.ts";

export type SeafoodType = "fish" | "shrimp" | "squid" | "shellfish";

export const SEAFOOD_LABELS: Record<SeafoodType, string> = {
  fish: "ปลา",
  shrimp: "กุ้ง",
  squid: "หมึก",
  shellfish: "หอย",
};

export const SEAFOOD_HINTS: Record<SeafoodType, string> = {
  fish: "ปลาทั้งตัว หรือเนื้อปลาแล่",
  shrimp: "กุ้งสด ทั้งเปลือก",
  squid: "หมึกกล้วย หมึกกระดอง",
  shellfish: "หอยสด ยังไม่แกะเปลือก",
};

export const PHOTO_TIPS: Record<SeafoodType, string> = {
  fish: "ให้เห็นทั้งตัว โดยเฉพาะดวงตาและผิวด้านข้าง",
  shrimp: "วางเรียงบนพื้นเรียบ ให้เห็นหัว ลำตัว และหาง",
  squid: "วางหมึกให้เห็นลำตัวและหนวดชัดเจน",
  shellfish: "วางเรียงเป็นชั้นเดียว ให้เห็นเปลือกด้านนอก",
};

export const SEAFOOD_TYPES = Object.keys(SEAFOOD_LABELS) as SeafoodType[];

export interface CheckItem {
  id: string;
  title: string;
  how: string;
  normal: string;
  abnormal: string;
  /** "danger" alone is enough to advise against eating. */
  severity: "danger" | "warn";
}

const smell: CheckItem = {
  id: "smell",
  title: "กลิ่น",
  how: "ดมใกล้ ๆ หลังล้างน้ำสะอาด",
  normal: "กลิ่นอ่อน คล้ายน้ำทะเลหรือแทบไม่มีกลิ่น",
  abnormal: "เหม็นเปรี้ยว ฉุนคล้ายแอมโมเนีย หรือเน่า",
  severity: "danger",
};

export const CHECKLISTS: Record<SeafoodType, CheckItem[]> = {
  fish: [
    smell,
    {
      id: "eyes",
      title: "ดวงตา",
      how: "มองตรงและมองเฉียง",
      normal: "ใส นูน เป็นเงา",
      abnormal: "ขุ่นขาว แบน หรือยุบ",
      severity: "warn",
    },
    {
      id: "gills",
      title: "เหงือก",
      how: "เปิดแผ่นปิดเหงือกดู",
      normal: "สีแดงหรือชมพูสด เมือกใส",
      abnormal: "สีน้ำตาล เทา หรือเมือกข้นเหนียว",
      severity: "warn",
    },
    {
      id: "skin",
      title: "ผิวและเกล็ด",
      how: "ดูผิวด้านข้างตลอดตัว ใต้แสงสว่าง",
      normal: "เป็นเงา สีสด เกล็ดติดแน่น",
      abnormal: "ซีดหม่น เกล็ดหลุดง่าย หรือมีเมือกขุ่น",
      severity: "warn",
    },
    {
      id: "flesh",
      title: "เนื้อ",
      how: "ใช้นิ้วกดข้างลำตัว",
      normal: "แน่น กดแล้วเด้งคืน",
      abnormal: "นิ่มเละ กดแล้วเป็นรอยบุ๋ม",
      severity: "warn",
    },
    {
      id: "belly",
      title: "ท้อง",
      how: "ดูแนวท้องตลอดตัว",
      normal: "เรียบ ไม่ฉีกขาด",
      abnormal: "ท้องแตกหรือมีของเหลวไหล",
      severity: "danger",
    },
  ],
  shrimp: [
    smell,
    {
      id: "head",
      title: "หัวและเปลือก",
      how: "จับหัวและลำตัวขยับเบา ๆ",
      normal: "หัวติดแน่น เปลือกแนบเนื้อ",
      abnormal: "หัวหลุดง่าย เปลือกล่อน",
      severity: "warn",
    },
    {
      id: "color",
      title: "สี",
      how: "ดูบริเวณหัว ข้อต่อ และหาง",
      normal: "ใสหรือสีตามชนิด สม่ำเสมอ",
      abnormal: "คล้ำดำตามข้อ หรือเปลี่ยนเป็นสีชมพูทั้งที่ยังดิบ",
      severity: "warn",
    },
    {
      id: "flesh",
      title: "เนื้อและเมือก",
      how: "กดและลูบผิว",
      normal: "เนื้อแน่น ไม่เหนียวมือ",
      abnormal: "เนื้อยุ่ย หรือเมือกเหนียว",
      severity: "warn",
    },
  ],
  squid: [
    smell,
    {
      id: "skin",
      title: "ผิว",
      how: "ดูสีลำตัว",
      normal: "ใสหรือขาวเป็นเงา มีจุดสีชัด",
      abnormal: "เปลี่ยนเป็นสีชมพู ม่วง หรือเหลือง",
      severity: "warn",
    },
    {
      id: "flesh",
      title: "เนื้อและเมือก",
      how: "กดลำตัวและลูบผิว",
      normal: "แน่น ยืดหยุ่น ไม่เหนียวมือ",
      abnormal: "นิ่มเละ หรือเมือกเหนียว",
      severity: "warn",
    },
  ],
  shellfish: [
    smell,
    {
      id: "closed",
      title: "ฝาหอย",
      how: "หอยที่ยังดิบ: เคาะฝาที่อ้าอยู่เบา ๆ",
      normal: "ปิดสนิท หรือหุบเมื่อเคาะ",
      abnormal: "อ้าค้าง ไม่หุบเมื่อเคาะ",
      severity: "danger",
    },
    {
      id: "shell",
      title: "เปลือก",
      how: "ดูรอบตัวหอย",
      normal: "สมบูรณ์ ชุ่มชื้น",
      abnormal: "แตกหรือร้าว",
      severity: "danger",
    },
  ],
};

/** "na" means the user could not check this item (e.g. fillets have no eyes). */
export type Answer = "normal" | "abnormal" | "na";
export type Answers = Partial<Record<string, Answer>>;

/** How the food has been kept since it was caught or bought. */
export type Storage = "cold" | "old" | "short" | "long" | "unknown";
/** How the food will be eaten. */
export type Eating = "cooked" | "raw";

export interface Context {
  storage?: Storage;
  eating?: Eating;
  /** Pregnant, young child, older adult, or weakened immune system. */
  vulnerable?: boolean;
}

export const STORAGE_OPTIONS: { value: Storage; label: string; detail: string }[] = [
  {
    value: "cold",
    label: "แช่เย็นหรือแช่น้ำแข็งตลอด ไม่เกิน 2 วัน",
    detail: "นับจากวันที่ซื้อหรือจับมา ในตู้เย็น ถังน้ำแข็ง หรือแผงน้ำแข็ง",
  },
  {
    value: "old",
    label: "แช่เย็นมานานกว่า 2 วัน",
    detail: "ไม่ได้แช่แข็ง",
  },
  {
    value: "short",
    label: "อยู่นอกตู้เย็นไม่นาน",
    detail: "ไม่เกิน 2 ชั่วโมง หรือไม่เกิน 1 ชั่วโมงหากอากาศร้อนเกิน 32°C",
  },
  {
    value: "long",
    label: "อยู่นอกตู้เย็นนานกว่านั้น",
    detail: "เช่น วางไว้ในรถหรือบนโต๊ะหลายชั่วโมง",
  },
  { value: "unknown", label: "ไม่ทราบ", detail: "ไม่รู้ว่าผู้ขายเก็บมาอย่างไร" },
];

export const EATING_OPTIONS: { value: Eating; label: string; detail: string }[] = [
  { value: "cooked", label: "ปรุงให้สุกทั่ว", detail: "ต้ม ผัด ทอด นึ่ง ย่าง" },
  { value: "raw", label: "รับประทานดิบหรือกึ่งดิบ", detail: "ซาชิมิ ยำ ดอง หรือลวกพอผิว" },
];

/** Measurements taken from the photo. Ratios are 0..1. */
export interface PhotoMeasures {
  brightness: number;
  edgeSharpness: number;
  darkSpotRatio: number;
  dullYellowBrownRatio: number;
  shortSidePx: number;
  focus: number;
  glare: number;
}

const finite = (m: PhotoMeasures) => Object.values(m).every((v) => Number.isFinite(v));

export function photoProblems(m: PhotoMeasures): string[] {
  if (!finite(m)) return ["อ่านค่าจากภาพไม่ได้"];
  const problems: string[] = [];
  if (m.brightness < 0.18) problems.push("ภาพมืดเกินไป");
  if (m.brightness > 0.85) problems.push("ภาพสว่างจ้าเกินไป");
  if (m.edgeSharpness < 0.06 || m.focus < MIN_FOCUS) problems.push("ภาพเบลอหรือรายละเอียดน้อย");
  if (m.shortSidePx < 400) problems.push("ภาพมีขนาดเล็กเกินไป");
  if (m.glare > MAX_GLARE) problems.push("มีแสงสะท้อนหรือพื้นที่ขาวจ้ามากเกินไป");
  return problems;
}

/** Pass/fail per quality criterion, for showing the user what to fix. */
export function photoChecks(m: PhotoMeasures): { label: string; ok: boolean }[] {
  const ok = finite(m);
  return [
    { label: "แสงพอเหมาะ", ok: ok && m.brightness >= 0.18 && m.brightness <= 0.85 },
    { label: "ภาพคมชัด", ok: ok && m.edgeSharpness >= 0.06 && m.focus >= MIN_FOCUS },
    { label: "ไม่มีแสงสะท้อนจ้า", ok: ok && m.glare <= MAX_GLARE },
    { label: "ขนาดภาพเพียงพอ", ok: ok && m.shortSidePx >= 400 },
  ];
}

export function photoConcerns(type: SeafoodType, m: PhotoMeasures): string[] {
  if (!finite(m)) return [];
  const concerns: string[] = [];
  // Shellfish are naturally dark, so dark areas carry no information for them.
  if (type !== "shellfish" && m.darkSpotRatio >= 0.07) {
    concerns.push("มีบริเวณสีคล้ำในภาพ อาจเป็นรอยคล้ำ เงา หรือพื้นหลัง");
  }
  if (m.dullYellowBrownRatio >= 0.08) {
    concerns.push("มีบริเวณสีเหลืองน้ำตาลหม่น อาจเป็นสีที่เปลี่ยนไป แสงไฟ หรือพื้นหลัง");
  }
  return concerns;
}

export type Verdict = "reject" | "caution" | "incomplete" | "clear";

export interface Assessment {
  verdict: Verdict;
  abnormal: CheckItem[];
  unanswered: CheckItem[];
  /** Context questions that still need an answer. */
  missingContext: string[];
  concerns: string[];
  problems: string[];
  /** Plain-language reasons behind a reject or caution verdict. */
  reasons: string[];
}

export function assess(
  type: SeafoodType,
  answers: Answers,
  photo: PhotoMeasures | null,
  context: Context,
): Assessment {
  const items = CHECKLISTS[type];
  const abnormal = items.filter((i) => answers[i.id] === "abnormal");
  // "na" never counts as normal: an unchecked item cannot support a clear result.
  const unanswered = items.filter((i) => !answers[i.id] || answers[i.id] === "na");
  const problems = photo ? photoProblems(photo) : [];
  const concerns = photo ? photoConcerns(type, photo) : [];

  const missingContext: string[] = [];
  if (!context.storage) missingContext.push("การเก็บรักษา");
  if (!context.eating) missingContext.push("วิธีรับประทาน");

  const rejectReasons: string[] = [];
  const cautionReasons: string[] = [];

  for (const item of abnormal) {
    const text = `${item.title}: ${item.abnormal}`;
    (item.severity === "danger" ? rejectReasons : cautionReasons).push(text);
  }
  if (abnormal.length >= 2) {
    rejectReasons.push(`พบความผิดปกติพร้อมกัน ${abnormal.length} จุด`);
  }
  if (context.storage === "long") {
    rejectReasons.push("อยู่นอกตู้เย็นนานเกินเวลาที่ปลอดภัย (เกิน 2 ชั่วโมง)");
  }
  if (context.storage === "old") {
    cautionReasons.push("แช่เย็นนานเกิน 2 วัน ควรใช้ภายใน 1 ถึง 2 วัน หรือแช่แข็งไว้ก่อน");
  }
  if (context.storage === "unknown") {
    cautionReasons.push("ไม่ทราบประวัติการเก็บรักษา");
  }
  if (context.eating === "raw") {
    (context.vulnerable ? rejectReasons : cautionReasons).push(
      context.vulnerable
        ? "ผู้รับประทานอยู่ในกลุ่มเสี่ยง ไม่ควรรับประทานอาหารทะเลดิบหรือกึ่งดิบ"
        : "รับประทานดิบ การดูและดมไม่สามารถยืนยันความปลอดภัยของอาหารดิบได้",
    );
  }
  for (const c of concerns) cautionReasons.push(c);

  let verdict: Verdict;
  if (rejectReasons.length > 0) {
    verdict = "reject";
  } else if (cautionReasons.length > 0) {
    verdict = "caution";
  } else if (unanswered.length > 0 || missingContext.length > 0 || !photo || problems.length > 0) {
    verdict = "incomplete";
  } else {
    verdict = "clear";
  }

  return {
    verdict,
    abnormal,
    unanswered,
    missingContext,
    concerns,
    problems,
    reasons: [...rejectReasons, ...cautionReasons],
  };
}

export const VERDICT_COPY: Record<Verdict, { title: string; advice: string }> = {
  reject: {
    title: "ไม่ควรรับประทาน",
    advice:
      "พบสัญญาณที่เสี่ยงต่อความปลอดภัย ควรทิ้งและไม่ชิมเพื่อทดสอบ การปรุงสุกไม่ได้ทำให้ปลอดภัยขึ้นเสมอไป เพราะสารพิษบางชนิดทนความร้อน",
  },
  caution: {
    title: "ควรระวัง",
    advice: "พบจุดที่ควรตรวจซ้ำ ไม่แนะนำให้รับประทาน หากไม่แน่ใจให้ทิ้ง",
  },
  incomplete: {
    title: "ยังสรุปไม่ได้",
    advice:
      "ต้องมีภาพที่ชัดเจน ตอบรายการตรวจและข้อมูลการเก็บให้ครบ ข้อที่ตอบว่าตรวจไม่ได้ (เช่น เนื้อแล่หรือหอยแกะเปลือก) ทำให้สรุปว่าปกติไม่ได้",
  },
  clear: {
    title: "ไม่พบสัญญาณผิดปกติเบื้องต้น",
    advice:
      "ผลนี้ไม่ได้รับรองว่าปลอดภัย กลิ่นและหน้าตาบอกฮิสตามีนหรือเชื้อโรคไม่ได้ ควรแช่เย็นไม่เกิน 4°C ปรุงให้สุกทั่ว และใช้ภายใน 1 ถึง 2 วัน หรือแช่แข็ง",
  },
};
