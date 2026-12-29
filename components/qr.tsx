"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function Qr({ path, className }: { path: string; className?: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    QRCode.toDataURL(location.origin + path, { width: 800, margin: 2 }).then(setSrc);
  }, [path]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="QR code pour envoyer ses photos" className={className} /> : <div className={className} />;
}
