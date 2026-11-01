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
      className="relative flex items-center justify-center aspect-square w-full overflow-hidden border-[10px] border-white p-[10%]"
      style={{ borderRadius: "10%", backgroundColor: "#F1F2EC" }}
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
