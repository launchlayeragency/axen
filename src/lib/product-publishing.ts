export function getPublishBlockReason(published: boolean, downloadableAssetCount: number) {
  if (published && downloadableAssetCount === 0) {
    return "Upload a downloadable file or version before publishing this product";
  }
  return null;
}
