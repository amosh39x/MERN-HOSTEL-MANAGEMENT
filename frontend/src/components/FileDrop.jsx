import { useEffect, useRef, useState } from "react";

const MAX_MB = 5;

// Click-or-drop file picker with an instant preview. Calls onChange(file | null).
export default function FileDrop({ label, hint, accept, file, onChange, onError, round = false, existingUrl = "" }) {
  const input = useRef();
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (file && file.type.startsWith("image/")) {
      const u = URL.createObjectURL(file);
      setPreview(u);
      return () => URL.revokeObjectURL(u);
    }
    setPreview("");
  }, [file]);

  const take = (f) => {
    if (!f) return;
    const okType = accept.split(",").map((t) => t.trim()).includes(f.type);
    if (!okType) return onError?.(`"${f.name}" is not a supported file type`);
    if (f.size > MAX_MB * 1024 * 1024) return onError?.(`"${f.name}" is larger than ${MAX_MB} MB`);
    onChange(f);
  };

  const shown = preview || existingUrl;
  return (
    <div className="field">
      {label && <label>{label}</label>}
      <div
        className={`dropzone ${over ? "over" : ""} ${round ? "round" : ""}`}
        onClick={() => input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
        role="button" tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current.click())}
      >
        {shown ? <img src={shown} alt="Preview" /> : file ? (
          <div className="drop-file"><strong>PDF</strong><span>{file.name}</span></div>
        ) : (
          <div className="drop-empty"><span className="drop-plus">+</span><span>Drop a file or click to browse</span></div>
        )}
        <input ref={input} type="file" accept={accept} hidden onChange={(e) => { take(e.target.files[0]); e.target.value = ""; }} />
      </div>
      <div className="row spread" style={{ marginTop: 4 }}>
        <span className="sub">{file ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB` : hint}</span>
        {file && <button type="button" className="link-btn" onClick={() => onChange(null)}>Remove</button>}
      </div>
    </div>
  );
}
