UPDATE "ProductImage"
SET
  "url" = '/images/malabar tamarind.jpg',
  "alt" = 'Malabar Tamarind — illustrative ingredient photograph'
FROM "Product"
WHERE "ProductImage"."productId" = "Product"."id"
  AND "Product"."slug" = 'malabar-tamarind'
  AND "ProductImage"."url" = '/images/tamarind.jpg';

UPDATE "Category"
SET "image" = '/images/malabar tamarind.jpg'
WHERE "slug" = 'kerala-specialties'
  AND "image" = '/images/tamarind.jpg';
