import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { extractImageFeaturesAndValidation } from "@/lib/imageFeatures";
import { prepareImageForAnalysis } from "@/lib/imageResize";
import {
  assess,
  CHECKLISTS,
  SEAFOOD_LABELS,
  SEAFOOD_TYPES,
  VERDICT_COPY,
  type Answer,
  type Answers,
  type PhotoMeasures,
  type SeafoodType,
} from "@/lib/assessment";

export const Route = createFileRoute("/analyze")({
  validateSearch: (search: Record<string, unknown>): { type?: SeafoodType } => ({
    type: SEAFOOD_TYPES.find((t) => t === search.type),
  }),
  head: () => ({ meta: [{ title: "ตรวจอาหารทะเล | FreshScan" }] }),
  component: AnalyzePage,
});

type Photo =
  | { status: "empty" }
  | { status: "reading" }
  | { status: "error"; message: string }
  | { status: "ready"; forType: SeafoodType; src: string; measures: PhotoMeasures };

async function readPhoto(file: File, forType: SeafoodType): Promise<Photo> {
  try {
    const prepared = await prepareImageForAnalysis(file);
    const { features, validation } = await extractImageFeaturesAndValidation(prepared.file);
    if (!validation.isValid) {
      return {
        status: "error",
        message: validation.errorMessage ?? "ไม่พบอาหารทะเลในภาพ กรุณาถ่ายใหม่",
      };
    }
    const { width, height } = prepared.originalDimensions;
    return {
      status: "ready",
      forType,
      src: prepared.dataUrl,
      measures: { ...features, shortSidePx: Math.min(width, height) },
    };
  } catch {
    return {
      status: "error",
      message: "เปิดไฟล์ภาพนี้ไม่ได้ กรุณาใช้ไฟล์ JPEG, PNG หรือ WebP",
    };
  }
}

function AnalyzePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const type = search.type ?? "fish";
  const [photo, setPhoto] = useState<Photo>({ status: "empty" });
  // Answers are kept per type so a change of type can never reuse the wrong ones.
  const [answersByType, setAnswersByType] = useState<Partial<Record<SeafoodType, Answers>>>({});
  const latestRead = useRef(0);

  useEffect(
    () => () => {
      latestRead.current += 1;
    },
    [],
  );

  const answers = answersByType[type] ?? {};
  // A photo only counts for the type it was taken for.
  const usable = photo.status === "ready" && photo.forType === type ? photo : null;
  const staleType = photo.status === "ready" && photo.forType !== type ? photo.forType : null;
  const result = assess(type, answers, usable ? usable.measures : null);
  const started = photo.status === "ready" || Object.keys(answers).length > 0;
  const copy = VERDICT_COPY[result.verdict];

  const choosePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const run = ++latestRead.current;
    const replacing = photo.status === "ready";
    setPhoto({ status: "reading" });
    const next = await readPhoto(file, type);
    if (latestRead.current !== run) return;
    setPhoto(next);
    // A replaced photo means a different item, so earlier answers no longer apply.
    if (replacing && next.status === "ready") setAnswersByType({});
  };

  const answer = (id: string, value: Answer) =>
    setAnswersByType((all) => ({ ...all, [type]: { ...all[type], [id]: value } }));

  const reset = () => {
    latestRead.current += 1;
    setPhoto({ status: "empty" });
    setAnswersByType({});
  };

  return (
    <SiteLayout>
      <h1>ตรวจอาหารทะเล</h1>
      <div className="assess">
        <div className="steps">
          <fieldset className="no-print">
            <legend>1. เลือกประเภท</legend>
            <div className="segmented">
              {SEAFOOD_TYPES.map((t) => (
                <label key={t}>
                  <input
                    type="radio"
                    name="type"
                    checked={type === t}
                    onChange={() => navigate({ search: { type: t }, replace: true })}
                  />
                  <span>{SEAFOOD_LABELS[t]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>2. ถ่ายภาพ</legend>
            <p className="hint no-print">
              ถ่ายในที่สว่าง ให้เห็นทั้งตัว ใช้พื้นหลังสีเรียบ และอย่าใช้ฟิลเตอร์
            </p>
            <div className="actions no-print">
              <label className="button secondary">
                ถ่ายด้วยกล้อง
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={choosePhoto}
                />
              </label>
              <label className="button secondary">
                เลือกจากเครื่อง
                <input className="sr-only" type="file" accept="image/*" onChange={choosePhoto} />
              </label>
            </div>
            <div aria-live="polite">
              {photo.status === "reading" && <p>กำลังตรวจภาพ…</p>}
              {photo.status === "error" && (
                <p className="error" role="alert">
                  {photo.message}
                </p>
              )}
              {staleType && (
                <p className="error">
                  ภาพที่เลือกไว้เป็นของ{SEAFOOD_LABELS[staleType]} กรุณาถ่ายภาพ
                  {SEAFOOD_LABELS[type]}ใหม่
                </p>
              )}
            </div>
            {usable && <img className="preview" src={usable.src} alt="ภาพที่เลือกเพื่อตรวจ" />}
          </fieldset>

          <fieldset>
            <legend>3. ตรวจด้วยตัวเอง</legend>
            <p className="hint no-print">ข้อที่ยังไม่ได้ตรวจให้เว้นว่างไว้</p>
            {CHECKLISTS[type].map((item) => (
              <fieldset className="check" key={`${type}-${item.id}`}>
                <legend>{item.title}</legend>
                <p className="hint">{item.how}</p>
                {(["normal", "abnormal", "na"] as const).map((value) => (
                  <label key={value} className={`choice ${value}`}>
                    <input
                      type="radio"
                      name={`${type}-${item.id}`}
                      checked={answers[item.id] === value}
                      onChange={() => answer(item.id, value)}
                    />
                    <span>
                      {value === "na" ? (
                        <>
                          <strong>ตรวจไม่ได้</strong> เช่น เนื้อแล่ ไม่มีหัว หรือหอยแกะเปลือก
                        </>
                      ) : (
                        <>
                          <strong>{value === "normal" ? "ปกติ" : "ผิดปกติ"}</strong> {item[value]}
                        </>
                      )}
                    </span>
                  </label>
                ))}
              </fieldset>
            ))}
          </fieldset>
        </div>

        <aside className="result" aria-label="ผลการคัดกรอง">
          <h2>ผลการคัดกรอง{`: ${SEAFOOD_LABELS[type]}`}</h2>
          <div aria-live="polite">
            {started ? (
              <div className={`verdict ${result.verdict}`}>
                <p className="verdict-title">{copy.title}</p>
                <p>{copy.advice}</p>
              </div>
            ) : (
              <p className="hint">ผลจะแสดงเมื่อเลือกภาพหรือตอบรายการตรวจ</p>
            )}
          </div>

          {started && (
            <>
              <h3>จากการตรวจด้วยตัวเอง</h3>
              {result.abnormal.length > 0 && (
                <ul>
                  {result.abnormal.map((i) => (
                    <li key={i.id}>
                      {i.title}: {i.abnormal}
                    </li>
                  ))}
                </ul>
              )}
              <p className="hint">
                ตอบแล้ว {CHECKLISTS[type].length - result.unanswered.length} จาก{" "}
                {CHECKLISTS[type].length} ข้อ
              </p>

              <h3>จากภาพ</h3>
              {!usable ? (
                <p className="hint">ยังไม่มีภาพ</p>
              ) : result.concerns.length + result.problems.length === 0 ? (
                <p className="hint">ไม่พบจุดสีที่น่ากังวล ทั้งนี้ภาพไม่สามารถยืนยันความสดได้</p>
              ) : (
                <ul>
                  {result.problems.map((p) => (
                    <li key={p}>{p} กรุณาถ่ายใหม่</li>
                  ))}
                  {result.concerns.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
              <div className="actions no-print">
                <button type="button" className="button secondary" onClick={() => window.print()}>
                  พิมพ์ผล
                </button>
                <button type="button" className="button secondary" onClick={reset}>
                  ตรวจตัวใหม่
                </button>
              </div>
            </>
          )}
          <p className="hint">
            <Link to="/about">ระบบนี้มีข้อจำกัดอะไร</Link>
          </p>
        </aside>
      </div>
    </SiteLayout>
  );
}
