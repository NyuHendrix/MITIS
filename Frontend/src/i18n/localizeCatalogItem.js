export function localizeCatalogItem(item, t) {
  if (!item) return null;
  const base = `landing.catalog.${item.slug}`;
  return {
    ...item,
    title: t(`${base}.title`),
    category: t(`landing.categories.${item.categorySlug}`),
    duration: t(`${base}.duration`),
    level: t(`${base}.level`),
    description: t(`${base}.description`),
    features: t(`${base}.features`)
  };
}
