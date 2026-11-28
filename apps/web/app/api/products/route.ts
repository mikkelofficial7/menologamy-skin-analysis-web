import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { toProduct, type ProductRow } from "@/lib/rag/product-row";

const SLOT_CATEGORY_MAP: Record<string, { categories: string[]; namePattern?: string }> = {
  cleanser: { categories: ["cleanser"] },
  serum: { categories: ["treatment", "skin-care"], namePattern: "%serum%" },
  moisturizer: { categories: ["moisturizer"] },
  spf: { categories: ["sun-care"] },
  mask: { categories: ["mask"] },
};

const HEALTHY_CATEGORIES = [
  "cleanser",
  "face",
  "mask",
  "moisturizer",
  "skin-care",
  "sun-care",
  "treatment",
];
const HEALTHY_PATTERNS = [
  "%healthy%",
  "%clear%",
  "%protect%",
  "%sunscreen%",
  "%spf%",
  "%niacinamide%",
  "%salicylic acid%",
  "%centella%",
  "%vitamin c%",
  "%ceramide%",
  "%hyaluronic acid%",
  "%sehat%",
  "%jernih%",
  "%jerawat%",
  "%perlindungan%",
];
const NATURAL_PATTERNS = [
  "%natural%",
  "%botanical%",
  "%plant%",
  "%herbal%",
  "%organic%",
  "%alami%",
  "%fresh%",
  "%segar%",
  "%lightweight%",
  "%ringan%",
  "%effortless%",
  "%easy%",
  "%mudah%",
  "%daily%",
];
const PRACTICAL_PATTERNS = [
  "%practical%",
  "%praktis%",
  "%comfortable%",
  "%nyaman%",
  "%gentle%",
  "%lembut%",
  "%easy%",
  "%mudah%",
  "%travel%",
  "%non-sticky%",
  "%lightweight%",
  "%ringan%",
];
const AFFORDABLE_PRICE = 200000;

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category");
  const search = request.nextUrl.searchParams.get("search");
  const ids = request.nextUrl.searchParams.get("ids");
  const limit = Math.min(60, Number(request.nextUrl.searchParams.get("limit")) || 24);
  const wantHealthySkin = request.nextUrl.searchParams.get("healthyClearProtectedSkin") === "true";
  const wantNaturalLook = request.nextUrl.searchParams.get("naturalFreshEffortlessAppearance") === "true";
  const wantPracticalValue =
    request.nextUrl.searchParams.get("practicalComfortableAffordableProducts") === "true";
  const maxPriceParam = request.nextUrl.searchParams.get("maxPrice");
  const maxPrice = maxPriceParam ? Number(maxPriceParam) : null;
  const sortBy = request.nextUrl.searchParams.get("sortBy");

  // Batch lookup by id — used to resolve cart/saved-product previews for
  // the EXACT variant rows referenced (cart/saved reference a specific
  // product id, so this path intentionally does NOT dedupe by parent_sku).
  if (ids) {
    const idList = ids.split(",").filter(Boolean);
    const result = await pool.query<ProductRow>(
      `SELECT *,
         (SELECT count(*) FROM products p2 WHERE p2.parent_sku = products.parent_sku) AS variant_count,
         (SELECT array_agg(DISTINCT p3.color_variant) FROM products p3
           WHERE p3.parent_sku = products.parent_sku AND p3.color_variant IS NOT NULL AND p3.stock_quantity > 0) AS color_palette,
         (SELECT array_agg(DISTINCT p4.color_variant) FROM products p4
           WHERE p4.parent_sku = products.parent_sku AND p4.color_variant IS NOT NULL AND p4.stock_quantity = 0) AS disabled_color_palette
       FROM products WHERE id = ANY($1)`,
      [idList]
    );
    return NextResponse.json(result.rows.map((row) => toProduct(row)));
  }

  const params: unknown[] = [];
  let where = "stock_quantity > 0";

  if (category && category !== "all") {
    const slot = SLOT_CATEGORY_MAP[category] ?? { categories: [category] };
    params.push(slot.categories);
    where += ` AND category = ANY($${params.length})`;
    if (slot.namePattern) {
      params.push(slot.namePattern);
      where += ` AND name ILIKE $${params.length}`;
    }
  }
  if (search) {
    params.push(`%${search}%`);
    where += ` AND name ILIKE $${params.length}`;
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    params.push(maxPrice);
    where += ` AND price <= $${params.length}`;
  }

  // Account-level product preferences from the Profile screen — same rules as
  // detectLifestyleTags() in lib/rag/dictionaries.ts, applied as real SQL
  // filters so toggling a preference changes what Shop returns.
  if (wantHealthySkin) {
    params.push(HEALTHY_CATEGORIES);
    const categories = `$${params.length}`;
    params.push(HEALTHY_PATTERNS);
    const patterns = `$${params.length}`;
    where += ` AND (category = ANY(${categories}) OR name ILIKE ANY(${patterns}) OR description ILIKE ANY(${patterns}) OR ingredients ILIKE ANY(${patterns}))`;
  }
  if (wantNaturalLook) {
    params.push(NATURAL_PATTERNS);
    const patterns = `$${params.length}`;
    where += ` AND (name ILIKE ANY(${patterns}) OR description ILIKE ANY(${patterns}) OR ingredients ILIKE ANY(${patterns}))`;
  }
  if (wantPracticalValue) {
    params.push(PRACTICAL_PATTERNS);
    const patterns = `$${params.length}`;
    params.push(AFFORDABLE_PRICE);
    const price = `$${params.length}`;
    where += ` AND (name ILIKE ANY(${patterns}) OR description ILIKE ANY(${patterns}) OR price <= ${price})`;
  }

  params.push(limit);

  // Final display order — defaults to the catalog's usual rating-based
  // ranking; "price_asc"/"price_desc" overrides it for the Shop filter's
  // sort-by-price radio buttons.
  const orderClause =
    sortBy === "price_asc"
      ? "ORDER BY price ASC"
      : sortBy === "price_desc"
        ? "ORDER BY price DESC"
        : "ORDER BY rating DESC NULLS LAST, total_review DESC NULLS LAST";

  // Most rows in the real catalog are color/size variants of the same base
  // product sharing one parent_sku (verified: 24,940 of 24,941 rows share
  // a parent_sku with at least one sibling row — e.g. one lipstick scraped
  // as 72 separate shade rows). DISTINCT ON (parent_sku) collapses each
  // variant family down to a single representative row (its best-rated
  // variant) so product LISTINGS show one tile per real product, not one
  // per color/size variant. Cart/saved lookups above intentionally skip
  // this since those reference an exact purchased variant.
  const sql = `
    SELECT * FROM (
      SELECT DISTINCT ON (parent_sku) *,
        (SELECT count(*) FROM products p2 WHERE p2.parent_sku = products.parent_sku) AS variant_count,
        (SELECT array_agg(DISTINCT p3.color_variant) FROM products p3
          WHERE p3.parent_sku = products.parent_sku AND p3.color_variant IS NOT NULL AND p3.stock_quantity > 0) AS color_palette,
        (SELECT array_agg(DISTINCT p4.color_variant) FROM products p4
          WHERE p4.parent_sku = products.parent_sku AND p4.color_variant IS NOT NULL AND p4.stock_quantity = 0) AS disabled_color_palette
      FROM products
      WHERE ${where}
      ORDER BY parent_sku, rating DESC NULLS LAST, total_review DESC NULLS LAST
    ) AS deduped
    ${orderClause}
    LIMIT $${params.length}
  `;

  const result = await pool.query<ProductRow>(sql, params);
  return NextResponse.json(result.rows.map((row) => toProduct(row)));
}
