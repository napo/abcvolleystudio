import { ImageOff } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { contentAssetUrl } from "../../infrastructure/content-package/loadContentPackage";
import { useServices } from "../../app/services";
import { useTranslation } from "react-i18next";

export function AssetImage({
  assetId,
  variant = "thumbnail",
  alt,
  className,
}: {
  assetId: string | null;
  variant?: "thumbnail" | "full";
  alt: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const { bundled } = useServices();
  const { data: asset } = useQuery({
    queryKey: ["asset", assetId],
    queryFn: () => (assetId ? bundled.getAsset(assetId) : null),
    enabled: Boolean(assetId),
  });
  const source = asset?.[variant] ?? asset?.thumbnail ?? asset?.full;
  if (!source) {
    return (
      <div className={`asset-placeholder ${className ?? ""}`} role="img" aria-label={alt}>
        <ImageOff size={28} />
        <span>{t("common.noPreview")}</span>
      </div>
    );
  }
  return (
    <img
      className={className}
      src={contentAssetUrl(source.path)}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
}
