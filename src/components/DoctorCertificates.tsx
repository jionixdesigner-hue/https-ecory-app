import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import "./DoctorCertificates.css";

export function DoctorCertificates({ images, bn }: { images: unknown; bn: boolean }) {
  const sources = [...new Set(
    (Array.isArray(images) ? images : typeof images === "string" ? images.split(/\r?\n/) : [])
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter(Boolean),
  )];
  if (!sources.length) return null;

  return (
    <div className="doctor-certificates" aria-label={bn ? "সনদের ছবি" : "Certificate images"}>
      {sources.map((src, index) => (
        <Dialog key={src}>
          <DialogTrigger asChild>
            <button
              type="button"
              className="doctor-certificate-thumb"
              aria-label={bn ? `সনদ ${index + 1} বড় করে দেখুন` : `View certificate ${index + 1}`}
            >
              <img src={src} alt={bn ? "পেশাগত সনদ" : "Professional certificate"} loading="lazy" decoding="async" />
            </button>
          </DialogTrigger>
          <DialogContent className="doctor-certificate-preview" aria-describedby={undefined}>
            <DialogTitle className="sr-only">{bn ? "পেশাগত সনদ" : "Professional certificate"}</DialogTitle>
            <img src={src} alt={bn ? "পেশাগত সনদ" : "Professional certificate"} />
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}
