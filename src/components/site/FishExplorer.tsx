import { Check, X } from "lucide-react";
import { useState } from "react";
import fishPhoto from "@/assets/fish-sample.jpg";
import { CHECKLISTS } from "@/lib/assessment";

/** Where each check sits on the photo, in percent. */
const SPOTS = [
  { id: "eyes", x: 45, y: 46 },
  { id: "gills", x: 66, y: 64 },
  { id: "skin", x: 76, y: 31 },
  { id: "flesh", x: 86, y: 54 },
] as const;

export function FishExplorer() {
  const [active, setActive] = useState<string>("eyes");
  const item = CHECKLISTS.fish.find((i) => i.id === active) ?? CHECKLISTS.fish[0];

  return (
    <div className="explorer">
      <div className="explorer-photo">
        <img src={fishPhoto} alt="ภาพประกอบหัวปลาบนน้ำแข็ง" width="1024" height="1024" />
        {SPOTS.map((spot) => {
          const title = CHECKLISTS.fish.find((i) => i.id === spot.id)?.title;
          return (
            <button
              key={spot.id}
              type="button"
              className="spot"
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              aria-pressed={active === spot.id}
              aria-label={`ดูวิธีสังเกต${title}`}
              onClick={() => setActive(spot.id)}
              onMouseEnter={() => setActive(spot.id)}
            >
              <span aria-hidden="true">{title}</span>
            </button>
          );
        })}
      </div>
      <div className="explorer-card" aria-live="polite" key={item.id}>
        <h2>{item.title}</h2>
        <p className="explorer-how">{item.how}</p>
        <p className="explorer-sign ok">
          <Check aria-label="ปกติ" size={18} />
          {item.normal}
        </p>
        <p className="explorer-sign bad">
          <X aria-label="ผิดปกติ" size={18} />
          {item.abnormal}
        </p>
      </div>
    </div>
  );
}
