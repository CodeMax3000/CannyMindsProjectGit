import { useRef, useState } from 'react';

export function FileDropzone({ file, onFile }) {
  const inputRef = useRef(null);
  const [active, setActive] = useState(false);

  const takeFile = (next) => {
    if (next) onFile(next);
  };

  return (
    <div
      className={`dropzone ${active ? 'dropzone-active' : ''}`}
      onDragOver={(event) => {
        event.preventDefault();
        setActive(true);
      }}
      onDragLeave={() => setActive(false)}
      onDrop={(event) => {
        event.preventDefault();
        setActive(false);
        takeFile(event.dataTransfer.files?.[0]);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click();
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp,image/tiff"
        hidden
        onChange={(event) => {
          takeFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <strong>{file ? file.name : 'Drop a PDF or image here'}</strong>
      <span>{file ? 'Click to replace the file' : 'PDF, PNG, JPEG, WEBP, or TIFF'}</span>
    </div>
  );
}
