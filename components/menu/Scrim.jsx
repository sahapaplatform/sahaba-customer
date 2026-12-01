"use client";
import { useSheetLock } from "../../lib/sheet-lock";

export default function Scrim({ children, onClose }) {
  useSheetLock(); // شيت مفتوح = اقفل السحب للتحديث لحد ما يقفل
  return <div className="scrim" onClick={onClose}>{children}</div>;
}
