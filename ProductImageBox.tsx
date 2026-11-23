import { Package } from "lucide-react";
import type { ReactNode } from "react";

/** App-owned frame, separate from the original transparent packaging asset. */
export function ProductImageBox({
  src,
  alt,
  children,
}: {
  src: string;
  alt: string;
  children?: ReactNode;
}) {
  return (
    <div
      className="relative flex items-center justify-center h-[clamp(180px,35dvh,320px)] w-full overflow-hidden border-[6px] border-white p-3"
      style={{ borderRadius: "22px", backgroundColor: "#F1F2EC" }}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-contain"
          style={{ filter: "none", boxShadow: "none" }}
        />
      ) : (
        <span className="flex flex-col items-center gap-2 text-center text-sm">
          <Package size={32} />
          <span>ছবি দেওয়া হয়নি / Image unavailable</span>
        </span>
      )}
      {children}
    </div>
  );
}
