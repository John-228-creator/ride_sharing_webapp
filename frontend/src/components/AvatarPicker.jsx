import { useRef, useState, useCallback, useEffect } from "react";
import { Check, X, RotateCcw } from "lucide-react";

const MIN_SIZE   = 64;
const TARGET     = 256;
const MAX_DISP   = 400;
const MIN_BOX_PX = 40;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const AvatarPicker = ({ onChange }) => {
    const inputRef   = useRef(null);
    const dragRef    = useRef(null);

    const [phase,     setPhase]     = useState("idle");
    const [error,     setError]     = useState(null);
    const [imgSrc,    setImgSrc]    = useState(null);
    const [natSize,   setNatSize]   = useState({ w: 0, h: 0 });
    const [dispSize,  setDispSize]  = useState({ w: 0, h: 0 });
    const [dispScale, setDispScale] = useState(1);
    const [box,       setBox]       = useState({ x: 0, y: 0, size: 0 });
    const [cropSrc,   setCropSrc]   = useState(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        setError(null);

        const blobUrl = URL.createObjectURL(file);
        const img     = new Image();

        img.onload = () => {
            const nw = img.naturalWidth;
            const nh = img.naturalHeight;
            URL.revokeObjectURL(blobUrl);

            if (nw < MIN_SIZE || nh < MIN_SIZE) {
                setError(
                    `Imaginea este prea mică (${nw}x${nh} px). ` +
                    `Dimensiunea minimă acceptată este ${MIN_SIZE}x${MIN_SIZE} px.`
                );
                return;
            }

            const scale = Math.min(MAX_DISP / nw, MAX_DISP / nh, 1);
            const dw    = Math.round(nw * scale);
            const dh    = Math.round(nh * scale);

            const natBoxSz  = Math.min(TARGET, nw, nh);
            const dispBoxSz = Math.round(natBoxSz * scale);

            const reader = new FileReader();
            reader.onload = (ev) => {
                setImgSrc(ev.target.result);
                setNatSize({ w: nw, h: nh });
                setDispSize({ w: dw, h: dh });
                setDispScale(scale);
                setBox({
                    x:    Math.round((dw - dispBoxSz) / 2),
                    y:    Math.round((dh - dispBoxSz) / 2),
                    size: dispBoxSz,
                });
                setPhase("cropping");
            };
            reader.readAsDataURL(file);
        };
        img.src = blobUrl;
    };

    const getPos = (e) =>
        e.touches
            ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
            : { x: e.clientX,            y: e.clientY            };

    const startDrag = useCallback((e, type) => {
        e.preventDefault();
        e.stopPropagation();
        const { x, y } = getPos(e);
        dragRef.current = { type, startX: x, startY: y, startBox: { ...box } };
    }, [box]);

    useEffect(() => {
        if (phase !== "cropping") return;

        const onMove = (e) => {
            if (!dragRef.current) return;
            const { type, startX, startY, startBox: sb } = dragRef.current;
            const { x: cx, y: cy } = getPos(e);
            const dx  = cx - startX;
            const dy  = cy - startY;
            const dw  = dispSize.w;
            const dh  = dispSize.h;

            setBox(() => {
                switch (type) {
                    case "move": {
                        return {
                            x:    clamp(sb.x + dx, 0, dw - sb.size),
                            y:    clamp(sb.y + dy, 0, dh - sb.size),
                            size: sb.size,
                        };
                    }
                    case "resize-br": {
                        const d     = (dx + dy) / 2;
                        const newSz = clamp(sb.size + d, MIN_BOX_PX, Math.min(dw - sb.x, dh - sb.y));
                        return { x: sb.x, y: sb.y, size: newSz };
                    }
                    case "resize-bl": {
                        const d     = (-dx + dy) / 2;
                        const newSz = clamp(sb.size + d, MIN_BOX_PX, Math.min(sb.x + sb.size, dh - sb.y));
                        return { x: sb.x + sb.size - newSz, y: sb.y, size: newSz };
                    }
                    case "resize-tr": {
                        const d     = (dx - dy) / 2;
                        const newSz = clamp(sb.size + d, MIN_BOX_PX, Math.min(dw - sb.x, sb.y + sb.size));
                        return { x: sb.x, y: sb.y + sb.size - newSz, size: newSz };
                    }
                    case "resize-tl": {
                        const d     = (-dx - dy) / 2;
                        const newSz = clamp(sb.size + d, MIN_BOX_PX, Math.min(sb.x + sb.size, sb.y + sb.size));
                        return {
                            x:    sb.x + sb.size - newSz,
                            y:    sb.y + sb.size - newSz,
                            size: newSz,
                        };
                    }
                    default: return { x: sb.x, y: sb.y, size: sb.size };
                }
            });
        };

        const onEnd = () => { dragRef.current = null; };

        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup",   onEnd);
        window.addEventListener("touchmove", onMove, { passive: false });
        window.addEventListener("touchend",  onEnd);
        return () => {
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup",   onEnd);
            window.removeEventListener("touchmove", onMove);
            window.removeEventListener("touchend",  onEnd);
        };
    }, [phase, dispSize]);

    const handleConfirm = () => {
        const img  = new Image();
        img.onload = () => {
            const natX  = box.x    / dispScale;
            const natY  = box.y    / dispScale;
            const natSz = box.size / dispScale;

            const canvas      = document.createElement("canvas");
            canvas.width      = TARGET;
            canvas.height     = TARGET;
            canvas.getContext("2d")
                  .drawImage(img, natX, natY, natSz, natSz, 0, 0, TARGET, TARGET);

            const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
            setCropSrc(dataUrl);
            setPhase("done");

            canvas.toBlob((blob) => {
                if (blob) onChange(new File([blob], "avatar.jpg", { type: "image/jpeg" }));
            }, "image/jpeg", 0.92);
        };
        img.src = imgSrc;
    };

    const handleReset = () => {
        setPhase("idle");
        setImgSrc(null);
        setCropSrc(null);
        setError(null);
    };

    const DarkOverlay = () => {
        const { x, y, size } = box;
        const { w, h }       = dispSize;
        const s = { position: "absolute", background: "rgba(0,0,0,0.58)", pointerEvents: "none" };
        return (
            <>
                <div style={{ ...s, left: 0,        top: 0,        width: w,            height: y            }} />
                <div style={{ ...s, left: 0,        top: y + size, width: w,            height: h - y - size }} />
                <div style={{ ...s, left: 0,        top: y,        width: x,            height: size         }} />
                <div style={{ ...s, left: x + size, top: y,        width: w - x - size, height: size         }} />
            </>
        );
    };

    return (
        <div className="avatar-picker">
            <input
                type="file"
                accept="image/*"
                ref={inputRef}
                style={{ display: "none" }}
                onChange={handleFileChange}
            />

            {error && <p className="avatar-error">{error}</p>}

            {phase === "idle" && (
                <button
                    type="button"
                    className="avatar-placeholder"
                    onClick={() => inputRef.current.click()}
                >
                    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.5"
                         strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="8" r="4" />
                        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                    </svg>
                    <span>Adaugă fotografie</span>
                </button>
            )}

            {phase === "cropping" && (
                <div className="avatar-crop-wrapper">
                    <p className="avatar-crop-hint">
                        Trage chenarul . Trage colțurile pentru redimensionare
                    </p>

                    <div
                        className="avatar-crop-container"
                        style={{ width: dispSize.w, height: dispSize.h }}
                    >
                        <img
                            src={imgSrc}
                            alt=""
                            draggable={false}
                            style={{ display: "block", width: dispSize.w, height: dispSize.h }}
                        />

                        <DarkOverlay />

                        <div
                            className="crop-box"
                            style={{ left: box.x, top: box.y, width: box.size, height: box.size }}
                            onMouseDown={(e) => startDrag(e, "move")}
                            onTouchStart={(e) => startDrag(e, "move")}
                        >
                            <div className="crop-circle-guide" />
                            <div className="crop-grid-line crop-grid-h1" />
                            <div className="crop-grid-line crop-grid-h2" />
                            <div className="crop-grid-line crop-grid-v1" />
                            <div className="crop-grid-line crop-grid-v2" />

                            {["tl","tr","bl","br"].map((c) => (
                                <div
                                    key={c}
                                    className={`crop-handle crop-handle-${c}`}
                                    onMouseDown={(e) => startDrag(e, `resize-${c}`)}
                                    onTouchStart={(e) => startDrag(e, `resize-${c}`)}
                                />
                            ))}
                        </div>
                    </div>

                    <p className="avatar-size-info">
                        {natSize.w}x{natSize.h} px
                        {(natSize.w < TARGET || natSize.h < TARGET) &&
                            " . Va fi mărită la 256x256 px"}
                    </p>

                    <div className="avatar-crop-actions">
                        <button type="button" className="avatar-btn avatar-btn-confirm" onClick={handleConfirm}>
                            <span className="icon-label"><Check size={14} /> Confirmă</span>
                        </button>
                        <button type="button" className="avatar-btn avatar-btn-cancel" onClick={handleReset}>
                            <span className="icon-label"><X size={14} /> Anulează</span>
                        </button>
                    </div>
                </div>
            )}

            {phase === "done" && (
                <div className="avatar-done">
                    <div className="avatar-done-ring">
                        <img src={cropSrc} alt="avatar preview" className="avatar-done-img" />
                    </div>
                    <button
                        type="button"
                        className="avatar-btn avatar-btn-change"
                        onClick={() => inputRef.current.click()}
                    >
                        <RotateCcw size={13} /> Schimbă fotografia
                    </button>
                </div>
            )}
        </div>
    );
};

export default AvatarPicker;
