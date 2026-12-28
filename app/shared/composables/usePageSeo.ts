/** Title and description of an indexable page, for search engines and link previews. */
export function usePageSeo(title: string, description: string) {
  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
  });
}
