/**
 * Preliminary seafood screening rules.
 *
 * Principle: a photo can raise a concern but can never certify that food is safe.
 * Smell and texture cannot be seen, so a "no abnormality" result also requires
 * the user to complete every self-check item.
 *
 * Sensory signs follow consumer guidance from the US FDA and the FAO description
 * of the Quality Index Method. This has NOT been validated against laboratory results.
 */

export type SeafoodType = "fish" | "shrimp" | "squid" | "shellfish";

export const SEAFOOD_LABELS: Record<SeafoodType, string> = {
  fish: "ปลา",
  shrimp: "กุ้ง",
  squid: "หมึก",
  shellfish: "หอย",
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

/** Measurements taken from the photo. Ratios are 0..1. */
export interface PhotoMeasures {
  brightness: number;
  edgeSharpness: number;
  darkSpotRatio: number;
  dullYellowBrownRatio: number;
  shortSidePx: number;
}

export function photoProblems(m: PhotoMeasures): string[] {
  if (Object.values(m).some((v) => !Number.isFinite(v))) return ["อ่านค่าจากภาพไม่ได้"];
  const problems: string[] = [];
  if (m.brightness < 0.18) problems.push("ภาพมืดเกินไป");
  if (m.brightness > 0.85) problems.push("ภาพสว่างจ้าเกินไป");
  if (m.edgeSharpness < 0.06) problems.push("ภาพเบลอหรือรายละเอียดน้อย");
  if (m.shortSidePx < 400) problems.push("ภาพมีขนาดเล็กเกินไป");
  return problems;
}

export function photoConcerns(type: SeafoodType, m: PhotoMeasures): string[] {
  if (Object.values(m).some((v) => !Number.isFinite(v))) return [];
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
  concerns: string[];
  problems: string[];
}

export function assess(
  type: SeafoodType,
  answers: Answers,
  photo: PhotoMeasures | null,
): Assessment {
  const items = CHECKLISTS[type];
  const abnormal = items.filter((i) => answers[i.id] === "abnormal");
  // "na" never counts as normal: an unchecked item cannot support a clear result.
  const unanswered = items.filter((i) => !answers[i.id] || answers[i.id] === "na");
  const problems = photo ? photoProblems(photo) : [];
  const concerns = photo ? photoConcerns(type, photo) : [];

  let verdict: Verdict;
  if (abnormal.some((i) => i.severity === "danger") || abnormal.length >= 2) {
    verdict = "reject";
  } else if (abnormal.length > 0 || concerns.length > 0) {
    verdict = "caution";
  } else if (unanswered.length > 0 || !photo || problems.length > 0) {
    verdict = "incomplete";
  } else {
    verdict = "clear";
  }

  return { verdict, abnormal, unanswered, concerns, problems };
}

export const VERDICT_COPY: Record<Verdict, { title: string; advice: string }> = {
  reject: {
    title: "ไม่ควรรับประทาน",
    advice:
      "พบสัญญาณของการเน่าเสีย ควรทิ้งและไม่ชิมเพื่อทดสอบ การปรุงสุกไม่ได้ทำให้ปลอดภัยขึ้นเสมอไป",
  },
  caution: {
    title: "ควรระวัง",
    advice: "พบจุดที่ควรตรวจซ้ำ ไม่แนะนำให้รับประทาน หากไม่แน่ใจให้ทิ้ง และห้ามรับประทานดิบ",
  },
  incomplete: {
    title: "ยังสรุปไม่ได้",
    advice:
      "ต้องมีภาพที่ชัดเจนและตอบรายการตรวจให้ครบทุกข้อ ข้อที่ตอบว่าตรวจไม่ได้ (เช่น เนื้อแล่หรือหอยแกะเปลือก) ทำให้สรุปว่าปกติไม่ได้",
  },
  clear: {
    title: "ไม่พบสัญญาณผิดปกติเบื้องต้น",
    advice:
      "ผลนี้ไม่ได้รับรองว่าปลอดภัย กลิ่นและหน้าตาบอกฮิสตามีนหรือเชื้อโรคไม่ได้ ควรแช่เย็นไม่เกิน 4°C ปรุงให้สุกทั่ว และใช้ภายใน 2 วัน หรือแช่แข็ง",
  },
};
