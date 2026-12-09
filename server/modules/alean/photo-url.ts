export function aleanPhotoUrl(photo: { Url: string, localUrl?: string | null }) {
  return photo.localUrl || photo.Url
}
