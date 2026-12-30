import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Camera,
  Check,
  CircleHelp,
  ImagePlus,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { extractImageFeaturesAndValidation } from "@/lib/imageFeatures";
import { prepareImageForAnalysis } from "@/lib/imageResize";
import { measurePhotoQuality } from "@/lib/quality";
import {
  assess,
  CHECKLISTS,
  EATING_OPTIONS,
  PHOTO_TIPS,
  photoChecks,
  SEAFOOD_HINTS,
  SEAFOOD_LABELS,
  SEAFOOD_TYPES,
  STORAGE_OPTIONS,
  VERDICT_COPY,
  type Answer,
  type Answers,
  type Context,
  type PhotoMeasures,
  type SeafoodType,
  type Verdict,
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
  | { status: "reading"; src: string }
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
    const quality = await measurePhotoQuality(prepared.dataUrl);
    return {
      status: "ready",
      forType,
      src: prepared.dataUrl,
      measures: { ...features, ...quality, shortSidePx: Math.min(width, height) },
    };
  } catch {
    return {
      status: "error",
      message: "เปิดไฟล์ภาพนี้ไม่ได้ กรุณาใช้ไฟล์ JPEG, PNG หรือ WebP",
    };
  }
}

const VERDICT_ICON: Record<Verdict, typeof Check> = {
  reject: ShieldAlert,
  caution: AlertTriangle,
  incomplete: CircleHelp,
  clear: ShieldCheck,
};

function StepHead({ no, title, note }: { no: number; title: string; note?: string }) {
  return (
    <div className="step-head">
      <span className="step-no" aria-hidden="true">
        {no}
      </span>
      <div>
        <h2 id={`s${no}`}>{title}</h2>
        {note && <p className="hint no-print">{note}</p>}
      </div>
    </div>
  );
}

function AnalyzePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const type = search.type ?? "fish";
  const [photo, setPhoto] = useState<Photo>({ status: "empty" });
  // Answers are kept per type so a change of type can never reuse the wrong ones.
  const [answersByType, setAnswersByType] = useState<Partial<Record<SeafoodType, Answers>>>({});
  const [context, setContext] = useState<Context>({});
  const latestRead = useRef(0);
  // Kind of food the last successfully read photo was for.
  const lastReady = useRef<SeafoodType | null>(null);

  useEffect(
    () => () => {
      latestRead.current += 1;
    },
    [],
  );

  const items = CHECKLISTS[type];
  const answers = answersByType[type] ?? {};
  // A photo only counts for the type it was taken for.
  const usable = photo.status === "ready" && photo.forType === type ? photo : null;
  const staleType = photo.status === "ready" && photo.forType !== type ? photo.forType : null;
  const result = assess(type, answers, usable ? usable.measures : null, context);
  const started =
    photo.status === "ready" ||
    Object.keys(answers).length > 0 ||
    context.storage !== undefined ||
    context.eating !== undefined;
  const copy = VERDICT_COPY[result.verdict];
  const VerdictIcon = VERDICT_ICON[result.verdict];

  const itemsDone = items.length - result.unanswered.length;
  const photoDone = usable && result.problems.length === 0 ? 1 : 0;
  const total = items.length + 2 + 1;
  const done = itemsDone + (2 - result.missingContext.length) + photoDone;
  const percent = Math.round((done / total) * 100);

  const choosePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const run = ++latestRead.current;
    const previewUrl = URL.createObjectURL(file);
    setPhoto({ status: "reading", src: previewUrl });
    // Keep the scan visible long enough to read, without delaying slow devices further.
    const [next] = await Promise.all([
      readPhoto(file, type),
      new Promise((resolve) => setTimeout(resolve, 900)),
    ]);
    URL.revokeObjectURL(previewUrl);
    if (latestRead.current !== run) return;
    setPhoto(next);
    if (next.status === "ready") {
      // A new photo of the same kind of food means a different item, so earlier
      // answers no longer apply. This holds even if a failed read came in between.
      if (lastReady.current === type) {
        setAnswersByType((all) => ({ ...all, [type]: {} }));
        setContext({});
      }
      lastReady.current = type;
    }
  };

  const answer = (id: string, value: Answer) =>
    setAnswersByType((all) => ({ ...all, [type]: { ...all[type], [id]: value } }));

  const reset = () => {
    latestRead.current += 1;
    lastReady.current = null;
    setPhoto({ status: "empty" });
    setAnswersByType({});
    setContext({});
  };

  return (
    <SiteLayout>
      <header className="page-head">
        <h1>ตรวจอาหารทะเล</h1>
        <p className="lead">
          ตอบให้ครบทุกส่วน ผลจะปรับตามที่คุณตอบทันที ส่วนที่ 3 คือส่วนสำคัญที่สุด
        </p>
      </header>

      <div className="assess">
        <div className="steps">
          <section className="step no-print" aria-labelledby="s1">
            <StepHead no={1} title="เลือกประเภท" />
            <fieldset className="type-grid">
              <legend className="sr-only">ประเภทอาหารทะเล</legend>
              {SEAFOOD_TYPES.map((t) => (
                <label key={t} className="type-tile">
                  <input
                    type="radio"
                    name="type"
                    checked={type === t}
                    onChange={() => {
                      setContext({});
                      navigate({ search: { type: t }, replace: true });
                    }}
                  />
                  <span className="type-name">{SEAFOOD_LABELS[t]}</span>
                  <span className="type-hint">{SEAFOOD_HINTS[t]}</span>
                </label>
              ))}
            </fieldset>
          </section>

          <section className="step" aria-labelledby="s2">
            <StepHead no={2} title="ถ่ายภาพ" note={PHOTO_TIPS[type]} />
            <div className="photo-box">
              {usable ? (
                <div className="photo-ready">
                  <img className="preview" src={usable.src} alt="ภาพที่เลือกเพื่อตรวจ" />
                  <ul className="photo-checks">
                    {photoChecks(usable.measures).map((c) => (
                      <li key={c.label} className={c.ok ? "ok" : "bad"}>
                        {c.ok ? (
                          <Check aria-hidden="true" size={16} />
                        ) : (
                          <X aria-hidden="true" size={16} />
                        )}
                        {c.label}
                        <span className="sr-only">{c.ok ? " ผ่าน" : " ไม่ผ่าน"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : photo.status === "reading" ? (
                <div className="scanning">
                  <img className="preview" src={photo.src} alt="" />
                </div>
              ) : (
                <p className="photo-empty">ถ่ายในที่สว่าง ใช้พื้นหลังสีเรียบ และอย่าใช้ฟิลเตอร์</p>
              )}
              <div className="actions no-print">
                <label className="button">
                  <Camera aria-hidden="true" size={18} />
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
                  <ImagePlus aria-hidden="true" size={18} />
                  เลือกจากเครื่อง
                  <input className="sr-only" type="file" accept="image/*" onChange={choosePhoto} />
                </label>
              </div>
              <div aria-live="polite">
                {photo.status === "reading" && <p className="hint">กำลังตรวจภาพ…</p>}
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
            </div>
          </section>

          <section className="step primary-step" aria-labelledby="s3">
            <StepHead
              no={3}
              title="ตรวจด้วยตัวเอง"
              note="ภาพบอกกลิ่นและความแน่นของเนื้อไม่ได้ ส่วนนี้จึงมีน้ำหนักต่อผลมากที่สุด"
            />
            <div
              className="meter"
              role="img"
              aria-label={`ตอบแล้ว ${itemsDone} จาก ${items.length} ข้อ`}
            >
              <div className="meter-bar">
                <span style={{ width: `${(itemsDone / items.length) * 100}%` }} />
              </div>
              <span className="meter-text">
                ตอบแล้ว {itemsDone} จาก {items.length} ข้อ
              </span>
            </div>

            {items.map((item) => {
              const value = answers[item.id];
              const name = `${type}-${item.id}`;
              return (
                <fieldset key={name} className={`check ${value ?? "blank"}`}>
                  <legend>
                    <span className="check-title">{item.title}</span>
                    {item.severity === "danger" && (
                      <span className="badge">สำคัญต่อความปลอดภัย</span>
                    )}
                  </legend>
                  <p className="how">
                    <b>วิธีตรวจ</b> {item.how}
                  </p>
                  <div className="choices">
                    <label className="choice normal">
                      <input
                        type="radio"
                        name={name}
                        checked={value === "normal"}
                        onChange={() => answer(item.id, "normal")}
                      />
                      <span className="choice-body">
                        <span className="choice-label">
                          <Check aria-hidden="true" size={20} /> ปกติ
                        </span>
                        <span className="choice-text">{item.normal}</span>
                      </span>
                    </label>
                    <label className="choice abnormal">
                      <input
                        type="radio"
                        name={name}
                        checked={value === "abnormal"}
                        onChange={() => answer(item.id, "abnormal")}
                      />
                      <span className="choice-body">
                        <span className="choice-label">
                          <X aria-hidden="true" size={20} /> ผิดปกติ
                        </span>
                        <span className="choice-text">{item.abnormal}</span>
                      </span>
                    </label>
                  </div>
                  <label className="na-row">
                    <input
                      type="radio"
                      name={name}
                      checked={value === "na"}
                      onChange={() => answer(item.id, "na")}
                    />
                    <span>ตรวจไม่ได้ เช่น เนื้อแล่ ไม่มีหัว หรือหอยแกะเปลือก</span>
                  </label>
                </fieldset>
              );
            })}
          </section>

          <section className="step" aria-labelledby="s4">
            <StepHead
              no={4}
              title="การเก็บรักษาและการรับประทาน"
              note="สองข้อนี้มีผลต่อความปลอดภัยพอ ๆ กับหน้าตาของอาหาร"
            />
            <fieldset className="ctx">
              <legend>ตั้งแต่ซื้อหรือจับมา อาหารทะเลถูกเก็บอย่างไร</legend>
              {STORAGE_OPTIONS.map((o) => (
                <label key={o.value} className="row-choice">
                  <input
                    type="radio"
                    name="storage"
                    checked={context.storage === o.value}
                    onChange={() => setContext((c) => ({ ...c, storage: o.value }))}
                  />
                  <span>
                    <b>{o.label}</b>
                    <small>{o.detail}</small>
                  </span>
                </label>
              ))}
            </fieldset>
            <fieldset className="ctx">
              <legend>จะรับประทานอย่างไร</legend>
              {EATING_OPTIONS.map((o) => (
                <label key={o.value} className="row-choice">
                  <input
                    type="radio"
                    name="eating"
                    checked={context.eating === o.value}
                    onChange={() => setContext((c) => ({ ...c, eating: o.value }))}
                  />
                  <span>
                    <b>{o.label}</b>
                    <small>{o.detail}</small>
                  </span>
                </label>
              ))}
              <label className="row-choice">
                <input
                  type="checkbox"
                  checked={context.vulnerable === true}
                  onChange={(e) => setContext((c) => ({ ...c, vulnerable: e.target.checked }))}
                />
                <span>
                  <b>มีผู้รับประทานที่อยู่ในกลุ่มเสี่ยง</b>
                  <small>หญิงตั้งครรภ์ เด็กเล็ก ผู้สูงอายุ หรือผู้ที่ภูมิคุ้มกันต่ำ</small>
                </span>
              </label>
            </fieldset>
          </section>
        </div>

        <aside id="result" className="result" aria-label="ผลการคัดกรอง">
          <p className="result-kicker">ผลการคัดกรอง {SEAFOOD_LABELS[type]}</p>
          <p className="sr-only" role="status">
            {started ? copy.title : ""}
          </p>
          <div>
            {started ? (
              <div key={result.verdict} className={`verdict ${result.verdict}`}>
                <VerdictIcon aria-hidden="true" size={30} />
                <div>
                  <p className="verdict-title">{copy.title}</p>
                  <p className="verdict-advice">{copy.advice}</p>
                </div>
              </div>
            ) : (
              <p className="hint">ผลจะแสดงที่นี่เมื่อคุณเลือกภาพหรือเริ่มตอบรายการตรวจ</p>
            )}
          </div>

          {started && (
            <>
              <div
                className="progress-row"
                role="img"
                aria-label={`ข้อมูลครบ ${percent} เปอร์เซ็นต์`}
              >
                <svg viewBox="0 0 44 44" className="progress-ring" aria-hidden="true">
                  <circle cx="22" cy="22" r="18" />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    pathLength="100"
                    strokeDasharray={`${percent} 100`}
                  />
                </svg>
                <span className="meter-text">ข้อมูลครบ {percent}%</span>
              </div>

              {result.reasons.length > 0 && (
                <>
                  <h3>เหตุผล</h3>
                  <ul className="reasons">
                    {result.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </>
              )}

              {result.verdict === "incomplete" && (
                <>
                  <h3>ที่ยังขาด</h3>
                  <ul className="reasons">
                    {!usable && <li>ภาพถ่าย</li>}
                    {result.problems.map((p) => (
                      <li key={p}>{p} กรุณาถ่ายใหม่</li>
                    ))}
                    {result.unanswered.map((i) => (
                      <li key={i.id}>ตรวจ{i.title}</li>
                    ))}
                    {result.missingContext.map((m) => (
                      <li key={m}>ระบุ{m}</li>
                    ))}
                  </ul>
                </>
              )}

              <h3>สรุปการตรวจ</h3>
              <ul className="summary">
                {items.map((i) => {
                  const v = answers[i.id];
                  return (
                    <li key={i.id}>
                      <span>{i.title}</span>
                      <span className={`chip ${v ?? "blank"}`}>
                        {v === "normal"
                          ? "ปกติ"
                          : v === "abnormal"
                            ? "ผิดปกติ"
                            : v === "na"
                              ? "ตรวจไม่ได้"
                              : "ยังไม่ตอบ"}
                      </span>
                    </li>
                  );
                })}
                <li>
                  <span>ภาพถ่าย</span>
                  <span
                    className={`chip ${!usable ? "blank" : result.problems.length ? "abnormal" : result.concerns.length ? "abnormal" : "normal"}`}
                  >
                    {!usable
                      ? "ยังไม่มี"
                      : result.problems.length
                        ? "ใช้ไม่ได้"
                        : result.concerns.length
                          ? "มีข้อสังเกต"
                          : "ไม่พบข้อสังเกต"}
                  </span>
                </li>
              </ul>
              <p className="hint">ภาพถ่ายไม่สามารถยืนยันความสดได้ ใช้เพื่อเตือนเท่านั้น</p>

              <div className="actions no-print">
                <button type="button" className="button secondary" onClick={() => window.print()}>
                  <Printer aria-hidden="true" size={18} />
                  พิมพ์ผล
                </button>
                <button type="button" className="button secondary" onClick={reset}>
                  <RotateCcw aria-hidden="true" size={18} />
                  ตรวจตัวใหม่
                </button>
              </div>
            </>
          )}
          <p className="hint">
            <Link to="/about">ดูหลักเกณฑ์และข้อจำกัดของระบบ</Link>
          </p>
        </aside>
      </div>

      {started && (
        <a href="#result" className={`statusbar no-print ${result.verdict}`}>
          <VerdictIcon aria-hidden="true" size={22} />
          <span className="statusbar-text">
            <strong>{copy.title}</strong>
            <small>ข้อมูลครบ {percent}%</small>
          </span>
          <span className="statusbar-go">ดูผล</span>
        </a>
      )}
    </SiteLayout>
  );
}
