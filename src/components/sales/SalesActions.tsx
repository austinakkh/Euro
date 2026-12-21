import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Save,
  FilePenLine,
  SquareX,
  ChevronDown,
  Volume2,
  VolumeX,
} from "lucide-react";

export default function SalesActions({ teamCount = 0, onSave, canSave }: { teamCount?: number; onSave: () => void; canSave: boolean }) {
  const navigate = useNavigate();
  const [soundEnabled, setSoundEnabled] = useState(true);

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
            disabled
          >
            <FilePenLine />
            <span>စာရွက်</span>
          </button>

          <button
            type="button"
            className="sales-split-dropdown"
            aria-label="Slip options"
            disabled
          >
            <ChevronDown />
          </button>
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

