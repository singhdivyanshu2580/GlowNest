const PLACEHOLDER_BASE = '/assets/products/placeholders';

const SUBCATEGORY_PLACEHOLDERS = {
  'Face Care': {
    serum: `${PLACEHOLDER_BASE}/serum.svg`,
    'face oil': `${PLACEHOLDER_BASE}/serum.svg`,
    'face wash': `${PLACEHOLDER_BASE}/face-wash.svg`,
    moisturiser: `${PLACEHOLDER_BASE}/moisturizer.svg`,
    'face cream': `${PLACEHOLDER_BASE}/moisturizer.svg`,
    'night cream': `${PLACEHOLDER_BASE}/moisturizer.svg`,
    'day cream': `${PLACEHOLDER_BASE}/moisturizer.svg`,
    gel: `${PLACEHOLDER_BASE}/moisturizer.svg`,
    sunscreen: `${PLACEHOLDER_BASE}/sunscreen.svg`,
    toner: `${PLACEHOLDER_BASE}/toner.svg`,
    cleanser: `${PLACEHOLDER_BASE}/cleanser.svg`,
    scrub: `${PLACEHOLDER_BASE}/face-scrub.svg`,
    peel: `${PLACEHOLDER_BASE}/face-scrub.svg`,
    'face mask': `${PLACEHOLDER_BASE}/face-scrub.svg`,
    'face pack': `${PLACEHOLDER_BASE}/face-scrub.svg`,
    'sheet mask': `${PLACEHOLDER_BASE}/face-scrub.svg`,
    'facial kit': `${PLACEHOLDER_BASE}/face-scrub.svg`,
    bleach: `${PLACEHOLDER_BASE}/face-scrub.svg`,
    'eye cream': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'eye mask': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'spot treatment': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'lip care': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'lip balm': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'lip mask': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'lip oil': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'lip scrub': `${PLACEHOLDER_BASE}/face-treatment.svg`,
    'lip serum': `${PLACEHOLDER_BASE}/face-treatment.svg`,
  },
  'Hair Care': {
    shampoo: `${PLACEHOLDER_BASE}/shampoo.svg`,
    conditioner: `${PLACEHOLDER_BASE}/conditioner.svg`,
    'hair oil': `${PLACEHOLDER_BASE}/hair-oil.svg`,
    'hair tonic': `${PLACEHOLDER_BASE}/hair-oil.svg`,
    'scalp treatment': `${PLACEHOLDER_BASE}/hair-oil.svg`,
    serum: `${PLACEHOLDER_BASE}/hair-serum.svg`,
    'hair serum': `${PLACEHOLDER_BASE}/hair-serum.svg`,
    'hair spray': `${PLACEHOLDER_BASE}/hair-serum.svg`,
    'hair mask': `${PLACEHOLDER_BASE}/hair-mask.svg`,
    'hair cream': `${PLACEHOLDER_BASE}/hair-mask.svg`,
    'hair treatment': `${PLACEHOLDER_BASE}/hair-mask.svg`,
    'styling gel': `${PLACEHOLDER_BASE}/hair-mask.svg`,
    'styling wax': `${PLACEHOLDER_BASE}/hair-mask.svg`,
  },
  'Body Care': {
    'body wash': `${PLACEHOLDER_BASE}/body-wash.svg`,
    soap: `${PLACEHOLDER_BASE}/body-wash.svg`,
    'body lotion': `${PLACEHOLDER_BASE}/body-lotion.svg`,
    'body cream': `${PLACEHOLDER_BASE}/body-lotion.svg`,
    'body oil': `${PLACEHOLDER_BASE}/body-lotion.svg`,
    'body serum': `${PLACEHOLDER_BASE}/body-lotion.svg`,
    'hand cream': `${PLACEHOLDER_BASE}/body-lotion.svg`,
    'foot cream': `${PLACEHOLDER_BASE}/body-lotion.svg`,
    'body sunscreen': `${PLACEHOLDER_BASE}/sunscreen.svg`,
    'body scrub': `${PLACEHOLDER_BASE}/body-scrub.svg`,
    'body mask': `${PLACEHOLDER_BASE}/body-scrub.svg`,
    'foot mask': `${PLACEHOLDER_BASE}/body-scrub.svg`,
    deodorant: `${PLACEHOLDER_BASE}/deodorant.svg`,
  },
};

const CATEGORY_FALLBACKS = {
  'Face Care': `${PLACEHOLDER_BASE}/moisturizer.svg`,
  'Hair Care': `${PLACEHOLDER_BASE}/shampoo.svg`,
  'Body Care': `${PLACEHOLDER_BASE}/body-lotion.svg`,
};

export function getProductPlaceholder(category, subcategory) {
  const catMap = SUBCATEGORY_PLACEHOLDERS[category];
  const subKey = typeof subcategory === 'string' ? subcategory.trim().toLowerCase() : '';
  if (catMap && subKey && catMap[subKey]) {
    return catMap[subKey];
  }
  return CATEGORY_FALLBACKS[category] || `${PLACEHOLDER_BASE}/default-product.svg`;
}
