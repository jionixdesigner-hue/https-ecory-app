import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  FileBadge,
  ImageIcon,
  MapPin,
  MessageSquareQuote,
  Star,
  Tag,
  type LucideIcon,
} from "lucide-react";
import { flagFields } from "@/lib/field-validation";
import {
  AdminEditorShell,
  EdArea,
  EdField,
  EdGrid,
  EdInput,
  EdSeg,
  EdSelect,
} from "@/components/AdminEditorShell";

type Row = Record<string, unknown>;
export type ContentTable = "offers" | "posts" | "reviews" | "certifications" | "outlets";
type Kind = "text" | "area" | "number" | "date" | "select" | "image" | "file" | "product" | "url";
type FieldDef = {
  key: string;
  en?: string | undefined;
  label: string;
  enLabel?: string | undefined;
  kind?: Kind | undefined;
  options?: [string, string][] | undefined;
  ph?: string | undefined;
  hint?: string | undefined;
  wide?: boolean | undefined;
  required?: boolean | undefined;
  folder?: string | undefined;
  show?: ((v: Row, ctx: { postKind?: string | undefined }) => boolean) | undefined;
};
type Section = { id: string; label: string; sub: string; icon: LucideIcon; fields: FieldDef[] };
type Spec = {
  noun: string;
  titleKey: string;
  thumbKey?: string | undefined;
  thumbFit?: "cover" | "contain" | undefined;
  subtitle?: (v: Row, products: { id: string; name_bn: string }[]) => string;
  status?: {
    key: string;
    options: [string, string, "green" | "amber" | "red" | "gray"][];
    boolean?: "true-is-first" | "true-is-second";
  };
  sections: Section[];
  validate?: ((v: Row) => Record<string, string | false>) | undefined;
};
const str = (v: unknown) => (v == null ? "" : String(v));
const n = (v: unknown) => (v == null || v === "" ? null : Number(v));

const SPECS: Record<ContentTable, Spec> = {
  offers: {
    noun: "অফার",
    titleKey: "title_bn",
    thumbKey: "image",
    thumbFit: "contain",
    subtitle: (v) =>
      v["price"]
        ? `৳${Number(v["price"]).toLocaleString("bn-BD")}${v["old_price"] ? ` · আগে ৳${Number(v["old_price"]).toLocaleString("bn-BD")}` : ""}`
        : "দাম দেওয়া হয়নি",
    status: {
      key: "visible",
      options: [
        ["true", "দেখানো", "green"],
        ["false", "লুকানো", "gray"],
      ],
      boolean: "true-is-first",
    },
    sections: [
      {
        id: "main",
        label: "অফার",
        sub: "নাম, বিবরণ ও কোন প্রোডাক্ট",
        icon: Tag,
        fields: [
          {
            key: "title_bn",
            en: "title_en",
            label: "অফারের নাম",
            enLabel: "Offer title",
            required: true,
            wide: true,
          },
          {
            key: "description_bn",
            en: "description_en",
            label: "বিবরণ",
            enLabel: "Description",
            kind: "area",
            wide: true,
          },
          {
            key: "product_id",
            label: "যুক্ত প্রোডাক্ট",
            kind: "product",
            hint: "ঐচ্ছিক — অফারটা কোনো প্রোডাক্টের হলে বেছে নিন",
            wide: true,
          },
        ],
      },
      {
        id: "price",
        label: "দাম ও ছবি",
        sub: "অফার মূল্য, আগের দাম ও ছবি",
        icon: ImageIcon,
        fields: [
          { key: "price", label: "অফার মূল্য ৳", kind: "number", required: true, ph: "যেমন 990" },
          {
            key: "old_price",
            label: "আগের দাম ৳",
            kind: "number",
            hint: "ঐচ্ছিক — দিলে কাটা দাম দেখাবে",
          },
          {
            key: "image",
            label: "অফারের ছবি",
            kind: "image",
            folder: "offers",
            hint: "১:১ PNG, ১২০০×১২০০px",
            wide: true,
          },
        ],
      },
    ],
    validate: (v) => ({
      title_bn: !str(v["title_bn"]).trim() && "অফারের নাম লিখুন",
      price:
        (n(v["price"]) == null || !Number.isInteger(n(v["price"])) || Number(v["price"]) <= 0) &&
        "সঠিক অফার মূল্য দিন (পূর্ণ সংখ্যা)",
      old_price:
        n(v["old_price"]) != null &&
        Number(v["old_price"]) <= Number(v["price"] ?? 0) &&
        "আগের দাম অফার মূল্যের চেয়ে বেশি দিন",
      image: !str(v["image"]).trim() && "অফারের ছবি দিন",
    }),
  },
  posts: {
    noun: "লেখা",
    titleKey: "title_bn",
    thumbKey: "image",
    subtitle: (v) => str(v["excerpt_bn"]).slice(0, 90) || "সারাংশ দেওয়া হয়নি",
    status: {
      key: "status",
      options: [
        ["draft", "ড্রাফট", "amber"],
        ["published", "প্রকাশিত", "green"],
        ["archived", "আর্কাইভ", "gray"],
      ],
    },
    sections: [
      {
        id: "write",
        label: "লেখা",
        sub: "শিরোনাম, সারাংশ ও মূল লেখা",
        icon: BookOpen,
        fields: [
          {
            key: "title_bn",
            en: "title_en",
            label: "শিরোনাম",
            enLabel: "Title",
            required: true,
            wide: true,
          },
          {
            key: "excerpt_bn",
            en: "excerpt_en",
            label: "ছোট সারাংশ",
            enLabel: "Excerpt",
            kind: "area",
            wide: true,
            hint: "তালিকায় শিরোনামের নিচে দেখায়",
          },
          {
            key: "body_bn",
            en: "body_en",
            label: "মূল লেখা",
            enLabel: "Body",
            kind: "area",
            wide: true,
          },
        ],
      },
      {
        id: "meta",
        label: "ছবি ও তথ্য",
        sub: "কভার ছবি, ক্যাটাগরি ও তথ্যসূত্র",
        icon: ImageIcon,
        fields: [
          {
            key: "image",
            label: "কভার ছবি",
            kind: "image",
            folder: "posts",
            hint: "১৬:৯, ১২০০×৬৭৫px",
            wide: true,
          },
          {
            key: "category",
            label: "ক্যাটাগরি",
            kind: "select",
            options: [
              ["", "—"],
              ["digestion", "পেট ও হজম"],
              ["herbs", "পাতা ও ভেষজ"],
              ["seeds", "বীজ ও পুষ্টি"],
              ["foods", "প্রাকৃতিক খাবার"],
              ["daily", "দৈনন্দিন যত্ন"],
            ],
            show: (_v, c) => c.postKind === "tip",
          },
          { key: "reviewed_at", label: "রিভিউর তারিখ", kind: "date" },
          {
            key: "sources",
            label: "তথ্যসূত্র লিংক",
            kind: "area",
            wide: true,
            hint: "প্রতি লাইনে একটি লিংক",
          },
        ],
      },
    ],
    validate: (v) => ({ title_bn: !str(v["title_bn"]).trim() && "শিরোনাম লিখুন" }),
  },
  reviews: {
    noun: "রিভিউ",
    titleKey: "name",
    thumbKey: "media_url",
    thumbFit: "contain",
    subtitle: (v, products) =>
      products.find((p) => p.id === v["product_id"])?.name_bn ?? "সাধারণ রিভিউ",
    status: {
      key: "hidden",
      options: [
        ["false", "দেখানো", "green"],
        ["true", "লুকানো", "gray"],
      ],
      boolean: "true-is-second",
    },
    sections: [
      {
        id: "review",
        label: "রিভিউ",
        sub: "গ্রাহকের নাম, রেটিং ও মন্তব্য",
        icon: MessageSquareQuote,
        fields: [
          {
            key: "name",
            en: "name_en",
            label: "গ্রাহকের নাম",
            enLabel: "Customer name",
            hint: "ঐচ্ছিক",
          },
          {
            key: "rating",
            label: "রেটিং (১–৫)",
            kind: "number",
            hint: "গ্রাহক নিজে দিলে তবেই লিখুন",
          },
          {
            key: "text_bn",
            en: "text_en",
            label: "মন্তব্য",
            enLabel: "Review text",
            kind: "area",
            wide: true,
          },
          { key: "product_id", label: "কোন প্রোডাক্টের রিভিউ", kind: "product", wide: true },
        ],
      },
      {
        id: "media",
        label: "ছবি / ভিডিও",
        sub: "রিভিউর ছবি বা ভিডিও লিংক",
        icon: Star,
        fields: [
          {
            key: "media_type",
            label: "ধরন",
            kind: "select",
            options: [
              ["image", "ছবি"],
              ["video", "ভিডিও"],
            ],
          },
          {
            key: "aspect",
            label: "ভিডিওর মাপ",
            kind: "select",
            options: [
              ["16/9", "16:9 (চওড়া)"],
              ["9/16", "9:16 (খাড়া)"],
              ["4/3", "4:3"],
              ["1/1", "1:1"],
            ],
            show: (v) => v["media_type"] === "video",
          },
          {
            key: "media_url",
            label: "ছবি / ভিডিও (YouTube লিংক চলবে)",
            kind: "image",
            folder: "reviews",
            required: true,
            wide: true,
          },
          {
            key: "source_url",
            label: "সোর্স লিংক",
            kind: "url",
            ph: "https://",
            wide: true,
            hint: "ঐচ্ছিক — যেখান থেকে রিভিউ নেওয়া",
          },
        ],
      },
    ],
    validate: (v) => ({
      media_url: !str(v["media_url"]).trim() && "ছবি বা ভিডিও লিংক দিন",
      rating:
        n(v["rating"]) != null &&
        !(Number(v["rating"]) >= 1 && Number(v["rating"]) <= 5) &&
        "১ থেকে ৫-এর মধ্যে দিন",
    }),
  },
  certifications: {
    noun: "সার্টিফিকেট",
    titleKey: "title",
    thumbKey: "image",
    thumbFit: "contain",
    subtitle: (v) =>
      [str(v["issuer"]), str(v["cert_no"])].filter(Boolean).join(" · ") || "প্রদানকারী ও নম্বর দিন",
    sections: [
      {
        id: "info",
        label: "তথ্য",
        sub: "নাম, প্রদানকারী, নম্বর ও মেয়াদ",
        icon: FileBadge,
        fields: [
          {
            key: "title",
            en: "title_en",
            label: "সার্টিফিকেটের নাম",
            enLabel: "Title",
            required: true,
            wide: true,
          },
          { key: "issuer", en: "issuer_en", label: "প্রদানকারী / মালিকানা", enLabel: "Issuer" },
          { key: "cert_no", label: "নম্বর" },
          { key: "scope", en: "scope_en", label: "পরিধি (scope)", enLabel: "Scope", wide: true },
          { key: "valid_until", label: "মেয়াদ", ph: "যেমন ২০২৭" },
        ],
      },
      {
        id: "files",
        label: "ছবি ও ফাইল",
        sub: "সার্টিফিকেটের ছবি ও PDF",
        icon: ImageIcon,
        fields: [
          { key: "image", label: "ছবি", kind: "image", folder: "certifications", wide: true },
          {
            key: "doc_url",
            label: "PDF / ল্যাব রিপোর্ট",
            kind: "file",
            folder: "certifications",
            wide: true,
          },
        ],
      },
    ],
    validate: (v) => ({ title: !str(v["title"]).trim() && "সার্টিফিকেটের নাম লিখুন" }),
  },
  outlets: {
    noun: "আউটলেট",
    titleKey: "name",
    thumbKey: "photo",
    subtitle: (v) => str(v["address"]).split("\n")[0] || "ঠিকানা দিন",
    status: {
      key: "visible",
      options: [
        ["true", "দেখানো", "green"],
        ["false", "লুকানো", "gray"],
      ],
      boolean: "true-is-first",
    },
    sections: [
      {
        id: "info",
        label: "আউটলেট",
        sub: "নাম, ফোন, ঠিকানা, ম্যাপ ও ছবি",
        icon: MapPin,
        fields: [
          { key: "name", en: "name_en", label: "নাম", enLabel: "Name", required: true },
          { key: "phone", label: "ফোন", ph: "01XXXXXXXXX" },
          {
            key: "address",
            en: "address_en",
            label: "ঠিকানা",
            enLabel: "Address",
            kind: "area",
            wide: true,
          },
          {
            key: "map_url",
            label: "ম্যাপ লিংক",
            kind: "url",
            ph: "https://maps.google.com/…",
            wide: true,
            hint: "খালি রাখলে ঠিকানা দিয়ে খুঁজবে",
          },
          {
            key: "photo",
            label: "ছবি",
            kind: "image",
            folder: "outlets",
            hint: "৪:৩, ১২০০×৯০০px",
            wide: true,
          },
        ],
      },
    ],
    validate: (v) => ({
      name: !str(v["name"]).trim() && "আউটলেটের নাম লিখুন",
      phone:
        !!str(v["phone"]).trim() &&
        !/^(\+?88)?01\d{9}$/.test(str(v["phone"]).replace(/[\s-]/g, "")) &&
        "সঠিক মোবাইল নম্বর দিন",
    }),
  },
};

const ICON_FOR: Record<ContentTable, LucideIcon> = {
  offers: Tag,
  posts: BookOpen,
  reviews: MessageSquareQuote,
  certifications: FileBadge,
  outlets: MapPin,
};

export function AdminContentEditor({
  table,
  initial,
  postKind,
  products,
  onSave,
  onBack,
  renderUpload,
}: {
  table: ContentTable;
  initial: Row;
  postKind?: string | undefined;
  products: { id: string; name_bn: string }[];
  onSave: (row: Row) => Promise<boolean>;
  onBack: () => void;
  renderUpload: (opts: {
    folder: string;
    value: string;
    onChange: (url: string) => void;
    file?: boolean;
  }) => ReactNode;
}) {
  const spec = SPECS[table];
  const [v, setV] = useState<Row>(initial);
  const [lang, setLang] = useState<"bn" | "en">("bn");
  const [tab, setTab] = useState(spec.sections[0]!.id);
  const [bad, setBad] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const keys = useMemo(
    () => [
      ...new Set([
        ...spec.sections.flatMap((s) => s.fields.flatMap((f) => (f.en ? [f.key, f.en] : [f.key]))),
        ...(spec.status ? [spec.status.key] : []),
      ]),
    ],
    [spec],
  );
  const changed = keys.filter(
    (k) => JSON.stringify(v[k] ?? null) !== JSON.stringify(initial[k] ?? null),
  ).length;
  const set = (k: string, val: unknown) => setV((cur) => ({ ...cur, [k]: val }));
  const hasEn = spec.sections.some((s) => s.fields.some((f) => f.en));
  const missingEn = spec.sections
    .flatMap((s) => s.fields)
    .filter((f) => f.en && str(v[f.key]).trim() && !str(v[f.en]).trim()).length;
  const current = spec.sections.find((s) => s.id === tab) ?? spec.sections[0]!;
  const isNew = !initial["id"];
  const Icon = ICON_FOR[table];

  async function save() {
    const errors = spec.validate?.(v) ?? {};
    const wrong = spec.sections
      .filter((s) => s.fields.some((f) => errors[f.key] || (f.en && errors[f.en])))
      .map((s) => s.id);
    if (wrong.length) {
      setBad(new Set(wrong));
      setLang("bn");
      setTab(wrong.includes(tab) ? tab : wrong[0]!);
      window.setTimeout(() => flagFields(errors, root.current), 40);
      return;
    }
    setBad(new Set());
    setSaving(true);
    try {
      await onSave(v);
    } finally {
      setSaving(false);
    }
  }

  const control = (f: FieldDef) => {
    const key = lang === "en" && f.en ? f.en : f.key;
    const value = v[key];
    switch (f.kind) {
      case "area":
        return (
          <EdArea
            check={key}
            data-admin-translation-field={key}
            value={value}
            placeholder={lang === "bn" ? f.ph : undefined}
            onChange={(s) => set(key, s)}
            max={key.startsWith("body_") ? 520 : 360}
          />
        );
      case "number":
        return (
          <EdInput
            check={key}
            type="number"
            inputMode="decimal"
            value={value}
            placeholder={f.ph}
            onChange={(s) => set(key, s.trim() === "" ? null : Number(s))}
          />
        );
      case "date":
        return (
          <EdInput check={key} type="date" value={value} onChange={(s) => set(key, s || null)} />
        );
      case "select":
        return (
          <EdSelect
            check={key}
            value={str(value ?? f.options![0]![0])}
            options={f.options!}
            onChange={(s) => set(key, s)}
          />
        );
      case "product":
        return (
          <EdSelect
            check={key}
            value={str(value)}
            options={[
              ["", "— কোনো নির্দিষ্ট প্রোডাক্ট নয়"],
              ...products.map((p) => [p.id, p.name_bn] as [string, string]),
            ]}
            onChange={(s) => set(key, s || null)}
          />
        );
      case "image":
      case "file":
        return (
          <div data-check={key} tabIndex={-1} className="eca-ed-upload">
            {renderUpload({
              folder: f.folder ?? table,
              value: str(value),
              onChange: (u) => set(key, u),
              file: f.kind === "file",
            })}
          </div>
        );
      default:
        return (
          <EdInput
            check={key}
            data-admin-translation-field={key}
            type={f.kind === "url" ? "url" : "text"}
            value={value}
            placeholder={lang === "bn" || !f.en ? f.ph : undefined}
            onChange={(s) => set(key, s)}
          />
        );
    }
  };

  const statusValue = spec.status
    ? str(
        v[spec.status.key] ??
          (spec.status.boolean === "true-is-second"
            ? "false"
            : spec.status.boolean
              ? "true"
              : spec.status.options[0]![0]),
      )
    : "";
  const price = n(v["price"]);
  const old = n(v["old_price"]);

  return (
    <AdminEditorShell
      shellRef={root}
      title={str(v[spec.titleKey]).trim() || (isNew ? `নতুন ${spec.noun}` : "নাম দেওয়া নেই")}
      subtitle={spec.subtitle?.(v, products)}
      thumb={
        spec.thumbKey &&
        /^(https?:|data:)/.test(str(v[spec.thumbKey])) &&
        !/youtu/.test(str(v[spec.thumbKey])) ? (
          str(v[spec.thumbKey])
        ) : (
          <Icon size={20} />
        )
      }
      thumbFit={spec.thumbFit}
      headerRight={
        spec.status && (
          <EdSeg
            label="অবস্থা"
            value={statusValue}
            options={spec.status.options.map(([k, l]) => [k, l] as [string, string])}
            tones={Object.fromEntries(spec.status.options.map(([k, , t]) => [k, t]))}
            onChange={(k) => set(spec.status!.key, spec.status!.boolean ? k === "true" : k)}
          />
        )
      }
      tabs={spec.sections.map((s) => ({
        id: s.id,
        label: s.label,
        icon: s.icon,
        error: bad.has(s.id),
      }))}
      tab={tab}
      onTab={setTab}
      lang={hasEn ? lang : undefined}
      onLang={hasEn ? setLang : undefined}
      missingEn={missingEn}
      cardTitle={current.label}
      cardSub={current.sub}
      dirtyCount={changed}
      saving={saving}
      saveLabel={isNew ? `${spec.noun} যোগ করুন` : "সেভ করুন"}
      onSave={() => void save()}
      onBack={onBack}
      backLabel={`${spec.noun} তালিকা`}
    >
      <EdGrid>
        {current.fields
          .filter((f) => !f.show || f.show(v, { postKind }))
          .map((f) => (
            <EdField
              key={`${f.key}-${lang}`}
              as={f.kind === "image" || f.kind === "file" ? "div" : "label"}
              label={lang === "en" && f.en ? (f.enLabel ?? f.label) : f.label}
              required={f.required && (lang === "bn" || !f.en)}
              note={
                lang === "en" && !f.en && f.kind !== "image" && f.kind !== "file"
                  ? "সব ভাষায় একই"
                  : undefined
              }
              hint={f.hint}
              wide={f.wide}
            >
              {control(f)}
            </EdField>
          ))}
        {table === "offers" &&
          current.id === "price" &&
          price != null &&
          old != null &&
          old > price && (
            <p className="eca-ed-save-chip">
              গ্রাহক বাঁচাবেন ৳{(old - price).toLocaleString("bn-BD")} (
              {Math.round(((old - price) / old) * 100).toLocaleString("bn-BD")}%)
            </p>
          )}
      </EdGrid>
    </AdminEditorShell>
  );
}
