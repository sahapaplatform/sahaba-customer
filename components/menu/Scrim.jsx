export default function Scrim({ children, onClose }) {
  return <div className="scrim" onClick={onClose}>{children}</div>;
}
