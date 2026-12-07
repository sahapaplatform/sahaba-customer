"use client";
import { useSheetLock } from "../../core/lib/sheet-lock";

// الخلفية المعتمة تحت أي شيت. بتقفل السحب-للتحديث وقت ما شيت مفتوح، وبتقفل الشيت لما تدوس برّه.
export default function Scrim({ children, onClose }) {
  useSheetLock(); // شيت مفتوح = اقفل السحب للتحديث لحد ما يقفل
  return <div className="scrim" onClick={onClose}>{children}</div>;
}
