import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useId, useRef } from "react";
import type { MouseEvent } from "react";
import type { SalesOptions } from "../../services/salesOptions";

import {
  Save,
  FilePenLine,
  SquareX,
  ChevronDown,
  Volume2,
  VolumeX,
} from "lucide-react";

export default function SalesActions({ teamCount = 0, onSave, canSave, options, onOptionsChange }: { teamCount?: number; onSave: () => void; canSave: boolean; options: SalesOptions; onOptionsChange: (options: SalesOptions) => void }) {
  const navigate = useNavigate();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  function positionMenu(event: MouseEvent<HTMLButtonElement>) {
    const menu = menuRef.current;
    if (!menu) return;
    const rect = event.currentTarget.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 228))}px`;
    menu.style.top = `${Math.max(8, rect.top - 164)}px`;
  }

  return (
    <div className="sales-actions">

      <div className="sales-action-buttons">

        <button
          type="button"
          className="sales-action-button"
          disabled={!canSave}
          onClick={onSave}
        >
          <Save />
          <span>သိမ်းရန်</span>
        </button>

        <div className="sales-split-button">
          <button
            type="button"
            className="sales-action-button"
            popoverTarget={menuId}
            onClick={positionMenu}
          >
            <FilePenLine />
            <span>အထွေထွ</span>
          </button>

          <button
            type="button"
            className="sales-split-dropdown"
            aria-label="အထွေထွ"
            popoverTarget={menuId}
            onClick={positionMenu}
          >
            <ChevronDown />
          </button>
        </div>

        <div ref={menuRef} id={menuId} popover="auto" className="sales-options-menu" aria-label="အထွေထွ">
          <label><input type="checkbox" checked={options.printAfterSave} onChange={event => onOptionsChange({ ...options, printAfterSave: event.target.checked })} />ပရင့်ထုတ်</label>
          <label><input type="checkbox" disabled />ပွဲပြီးဖျောက်</label>
          <label><input type="checkbox" checked={options.hideByTime} onChange={event => onOptionsChange({ ...options, hideByTime: event.target.checked })} />အချိန်ဖြင့်ဖျောက်</label>
          <label><input type="checkbox" disabled />ဖုန်းဖြင့်ပို့ရန်</label>
        </div>

        <button
          type="button"
          className="sales-action-button sales-exit-button"
          onClick={() => navigate("/")}
        >
          <SquareX />
          <span>ထွက်ရန်</span>
        </button>

      </div>

      <div className="sales-extra-actions">

        <label className="sales-slip-checkbox">
          <input type="checkbox" />
          <span>ဘောင်ချာဖြတ်ရန်</span>
        </label>

        <div className="sales-extra-bottom">

          <button
            type="button"
            className="sales-sound-button"
            aria-label="Toggle sound"
            aria-pressed={soundEnabled}
            onClick={() =>
              setSoundEnabled((current) => !current)
            }
          >
            {soundEnabled ? <Volume2 /> : <VolumeX />}
          </button>

          <label className="sales-team-count">
            <span>အသင်းအရေအတွက်</span>

            <input
              type="text"
              value={teamCount}
              readOnly
            />
          </label>

        </div>

      </div>

    </div>
  );
}

