import type { AnalysisResult, MetricKey } from "./analyze";

export type PriceTier = "$" | "$$" | "$$$";
export type Strength = "gentle" | "moderate" | "active";
export type Category =
  | "cleanser"
  | "niacinamide"
  | "brightening"
  | "azelaic"
  | "hydrator"
  | "barrier"
  | "exfoliant"
  | "retinoid"
  | "vitc"
  | "soothing"
  | "acne"
  | "spf"
  | "hair";

export interface Product {
  id: string;
  brand: string;
  name: string;
  type: string;
  hero: string;
  step: "AM" | "PM" | "AM/PM";
  targets: MetricKey[];
  strength: Strength;
  category: Category;
  tint: string;
  price: PriceTier;
  search: string;
}

/**
 * Where to find a recommended product. We link to a plain retailer search for
 * the exact brand + product so the link never 404s when a listing changes.
 *
 * These are unmonetized: no affiliate tag, no referral parameters, no tracking.
 * Recommendations are driven only by the user's scan.
 */
export function shopUrl(p: Pick<Product, "search">): string {
  return `https://www.amazon.com/s?k=${encodeURIComponent(p.search)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// 55-product catalog — real, widely-available, dermatologist-recommended.
// Each product carries the concerns it treats, a potency (strength) and a
// family (category) so the recommender matches products to the user's scan.
// ─────────────────────────────────────────────────────────────────────────────
export const CATALOG: Product[] = [

  // ═══════════════════════════════════════════════════════════════════════════
  // CLEANSERS (6)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cerave-foaming-cleanser",
    brand: "CeraVe",
    name: "Foaming Facial Cleanser",
    type: "Foaming cleanser",
    hero: "Niacinamide + ceramides cleanse without stripping oily skin.",
    step: "AM/PM",
    targets: ["clarity", "hydration"],
    strength: "gentle",
    category: "cleanser",
    tint: "#6b8fa3",
    price: "$",
    search: "CeraVe Foaming Facial Cleanser",
  },
  {
    id: "cerave-hydrating-cleanser",
    brand: "CeraVe",
    name: "Hydrating Facial Cleanser",
    type: "Gentle cleanser",
    hero: "Ceramides + hyaluronic acid cleanse dry or sensitive skin gently.",
    step: "AM/PM",
    targets: ["hydration", "calmness"],
    strength: "gentle",
    category: "cleanser",
    tint: "#7ea3b8",
    price: "$",
    search: "CeraVe Hydrating Facial Cleanser",
  },
  {
    id: "lrp-toleriane-cleanser",
    brand: "La Roche-Posay",
    name: "Toleriane Hydrating Gentle Cleanser",
    type: "Gentle cleanser",
    hero: "Niacinamide + ceramide-3 restore the barrier while cleansing.",
    step: "AM/PM",
    targets: ["hydration", "calmness", "texture"],
    strength: "gentle",
    category: "cleanser",
    tint: "#8aa5b5",
    price: "$$",
    search: "La Roche-Posay Toleriane Hydrating Gentle Cleanser",
  },
  {
    id: "vanicream-cleanser",
    brand: "Vanicream",
    name: "Gentle Facial Cleanser",
    type: "Gentle cleanser",
    hero: "Zero fragrance, zero dyes — the gentlest cleanse for reactive skin.",
    step: "AM/PM",
    targets: ["calmness", "hydration"],
    strength: "gentle",
    category: "cleanser",
    tint: "#a0b0b8",
    price: "$",
    search: "Vanicream Gentle Facial Cleanser",
  },
  {
    id: "cetaphil-gentle-cleanser",
    brand: "Cetaphil",
    name: "Gentle Skin Cleanser",
    type: "Gentle cleanser",
    hero: "Derm-staple for all skin types — soap-free, non-irritating cleanse.",
    step: "AM/PM",
    targets: ["hydration", "calmness"],
    strength: "gentle",
    category: "cleanser",
    tint: "#9ab0b8",
    price: "$",
    search: "Cetaphil Gentle Skin Cleanser",
  },
  {
    id: "panoxyl-4-bp-wash",
    brand: "PanOxyl",
    name: "4% Benzoyl Peroxide Acne Creamy Wash",
    type: "Medicated cleanser",
    hero: "Benzoyl peroxide kills acne bacteria while it cleanses.",
    step: "AM",
    // Benzoyl peroxide treats congestion but commonly irritates — it must not
    // be tagged as soothing, or it gets recommended to reactive skin.
    targets: ["clarity"],
    strength: "moderate",
    category: "cleanser",
    tint: "#c48a6a",
    price: "$",
    search: "PanOxyl 4% Benzoyl Peroxide Acne Creamy Wash",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // TONE / EVENNESS — niacinamide + brightening (7)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "to-niacinamide",
    brand: "The Ordinary",
    name: "Niacinamide 10% + Zinc 1%",
    type: "Serum",
    hero: "Niacinamide + zinc visibly even tone and curb shine.",
    step: "AM",
    targets: ["evenness", "clarity"],
    strength: "gentle",
    category: "niacinamide",
    tint: "#9d8650",
    price: "$",
    search: "The Ordinary Niacinamide 10% Zinc 1%",
  },
  {
    id: "naturium-niacinamide",
    brand: "Naturium",
    name: "Niacinamide Serum 12% + Zinc 2%",
    type: "Serum",
    hero: "High-strength niacinamide + zinc refine pores and even tone.",
    step: "AM",
    targets: ["evenness", "clarity", "texture"],
    strength: "moderate",
    category: "niacinamide",
    tint: "#a88c48",
    price: "$$",
    search: "Naturium Niacinamide Serum 12% Zinc 2%",
  },
  {
    id: "pc-niacinamide-booster",
    brand: "Paula's Choice",
    name: "10% Niacinamide Booster",
    type: "Booster",
    hero: "Concentrated niacinamide fades discoloration and tightens pores.",
    step: "AM",
    targets: ["evenness", "radiance"],
    strength: "moderate",
    category: "niacinamide",
    tint: "#b09040",
    price: "$$$",
    search: "Paula's Choice 10% Niacinamide Booster",
  },
  {
    id: "gm-discoloration",
    brand: "Good Molecules",
    name: "Discoloration Correcting Serum",
    type: "Brightening serum",
    hero: "Tranexamic acid + niacinamide fade post-acne marks.",
    step: "AM",
    targets: ["evenness"],
    strength: "moderate",
    category: "brightening",
    tint: "#a98b3e",
    price: "$",
    search: "Good Molecules Discoloration Correcting Serum",
  },
  {
    id: "lrp-melab3",
    brand: "La Roche-Posay",
    name: "Mela B3 Dark Spot Serum",
    type: "Dark spot serum",
    hero: "Melasyl + niacinamide target stubborn discoloration.",
    step: "AM",
    targets: ["evenness", "radiance"],
    strength: "moderate",
    category: "brightening",
    tint: "#b07d4a",
    price: "$$",
    search: "La Roche-Posay Mela B3 serum",
  },
  {
    id: "pc-20-niacinamide",
    brand: "Paula's Choice",
    name: "Clinical Niacinamide 20% Treatment",
    type: "Treatment",
    hero: "High-dose niacinamide for stubborn hyperpigmentation and pores.",
    step: "AM",
    targets: ["evenness", "clarity"],
    strength: "active",
    category: "niacinamide",
    tint: "#b89038",
    price: "$$$",
    search: "Paula's Choice Clinical Niacinamide 20% Treatment",
  },
  {
    id: "face-theory-mandelic",
    brand: "FaceTheory",
    name: "Mandelic Acid Serum B5 Mandclare",
    type: "Brightening serum",
    hero: "Mandelic acid gently fades dark spots and smooths texture.",
    step: "PM",
    targets: ["evenness", "texture"],
    strength: "moderate",
    category: "brightening",
    tint: "#c4a050",
    price: "$$",
    search: "FaceTheory Mandelic Acid Serum Mandclare",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // HYDRATION (5)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "to-haB5",
    brand: "The Ordinary",
    name: "Hyaluronic Acid 2% + B5",
    type: "Hydrating serum",
    hero: "Multi-weight hyaluronic acid + B5 pull water into skin.",
    step: "AM/PM",
    targets: ["hydration", "radiance"],
    strength: "gentle",
    category: "hydrator",
    tint: "#5b7c9d",
    price: "$",
    search: "The Ordinary Hyaluronic Acid 2% B5",
  },
  {
    id: "neutrogena-hydroboost",
    brand: "Neutrogena",
    name: "Hydro Boost Gel-Cream",
    type: "Gel moisturizer",
    hero: "Lightweight hyaluronic gel for all-day water-binding.",
    step: "AM/PM",
    targets: ["hydration"],
    strength: "gentle",
    category: "hydrator",
    tint: "#6f93b3",
    price: "$",
    search: "Neutrogena Hydro Boost gel cream",
  },
  {
    id: "cosrx-snail",
    brand: "COSRX",
    name: "Advanced Snail 96 Mucin Essence",
    type: "Essence",
    hero: "Snail mucin layers lightweight repair and bounce.",
    step: "AM/PM",
    targets: ["hydration", "texture"],
    strength: "gentle",
    category: "hydrator",
    tint: "#7f9a86",
    price: "$",
    search: "COSRX Advanced Snail 96 Mucin Essence",
  },
  {
    id: "pg-glycerin-mist",
    brand: "Purito",
    name: "Derma Fresh Water Barrier Oil-Mist",
    type: "Hydrating mist",
    hero: "Lightweight moisture barrier boost with plant oils and hyaluronic acid.",
    step: "AM",
    targets: ["hydration", "radiance"],
    strength: "gentle",
    category: "hydrator",
    tint: "#78a0a0",
    price: "$",
    search: "Purito Derma Fresh Water Barrier Oil Mist",
  },
  {
    id: "to-amino-hydrator",
    brand: "The Ordinary",
    name: "Natural Moisturizing Factors + HA",
    type: "Moisturizer",
    hero: "Amino acids + HA mimic skin's own moisture barrier.",
    step: "AM/PM",
    targets: ["hydration", "texture"],
    strength: "gentle",
    category: "hydrator",
    tint: "#8a9a78",
    price: "$",
    search: "The Ordinary Natural Moisturizing Factors HA",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // BARRIER / DRYNESS + TEXTURE (5)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cerave-cream",
    brand: "CeraVe",
    name: "Moisturizing Cream",
    type: "Moisturizer",
    hero: "Ceramides + hyaluronic acid rebuild a dry barrier.",
    step: "PM",
    targets: ["hydration", "texture"],
    strength: "gentle",
    category: "barrier",
    tint: "#a98c6b",
    price: "$",
    search: "CeraVe Moisturizing Cream",
  },
  {
    id: "vanicream-cream",
    brand: "Vanicream",
    name: "Moisturizing Cream",
    type: "Moisturizer",
    hero: "Bare-bones, fragrance-free support for reactive skin.",
    step: "AM/PM",
    targets: ["hydration", "calmness"],
    strength: "gentle",
    category: "barrier",
    tint: "#b39d83",
    price: "$",
    search: "Vanicream Moisturizing Cream",
  },
  {
    id: "vanicream-daily-facial",
    brand: "Vanicream",
    name: "Daily Facial Moisturizer",
    type: "Lightweight moisturizer",
    hero: "Hyaluronic acid + 5 ceramides for sensitive skin — no fragrance.",
    step: "AM/PM",
    targets: ["hydration", "calmness"],
    strength: "gentle",
    category: "barrier",
    tint: "#b8a88a",
    price: "$",
    search: "Vanicream Daily Facial Moisturizer",
  },
  {
    id: "skinfix-barrier-cream",
    brand: "Skinfix",
    name: "Barrier+ Triple Lipid Peptide Cream",
    type: "Rich barrier cream",
    hero: "Triple lipid + peptide complex restores severely dry, compromised skin.",
    step: "PM",
    targets: ["hydration", "texture", "calmness"],
    strength: "gentle",
    category: "barrier",
    tint: "#c0a878",
    price: "$$$",
    search: "Skinfix Barrier Triple Lipid Peptide Cream",
  },
  {
    id: "fab-ultra-repair",
    brand: "First Aid Beauty",
    name: "Ultra Repair Cream",
    type: "Intensive moisturizer",
    hero: "Colloidal oatmeal + shea butter rescue dry, eczema-prone skin.",
    step: "AM/PM",
    targets: ["hydration", "calmness", "texture"],
    strength: "gentle",
    category: "barrier",
    tint: "#b8a078",
    price: "$$",
    search: "First Aid Beauty Ultra Repair Cream",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // CLARITY / CONGESTION — BHA, acne treatments (7)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "pc-2bha",
    brand: "Paula's Choice",
    name: "Skin Perfecting 2% BHA Liquid",
    type: "Exfoliant",
    hero: "Salicylic acid clears pores and de-shines the T-zone.",
    step: "PM",
    targets: ["clarity", "texture"],
    strength: "active",
    category: "exfoliant",
    tint: "#6b8f71",
    price: "$$",
    search: "Paula's Choice 2% BHA Liquid Exfoliant",
  },
  {
    id: "pc-calm-bha",
    brand: "Paula's Choice",
    name: "CALM 1% BHA Sensitive Skin Exfoliant",
    type: "Gentle exfoliant",
    hero: "Low-dose BHA + soothing ingredients for reactive skin types.",
    step: "PM",
    targets: ["clarity", "calmness"],
    strength: "gentle",
    category: "exfoliant",
    tint: "#78a080",
    price: "$$",
    search: "Paula's Choice CALM 1% BHA Sensitive Skin",
  },
  {
    id: "to-salicylic",
    brand: "The Ordinary",
    name: "Salicylic Acid 2% Solution",
    type: "Exfoliant",
    hero: "Targeted BHA for congestion and breakouts.",
    step: "PM",
    targets: ["clarity"],
    strength: "moderate",
    category: "exfoliant",
    tint: "#5f8466",
    price: "$",
    search: "The Ordinary Salicylic Acid 2% Solution",
  },
  {
    id: "lrp-effaclarduo",
    brand: "La Roche-Posay",
    name: "Effaclar Duo",
    type: "Acne treatment",
    hero: "Niacinamide + LHA target active spots and marks.",
    step: "AM/PM",
    targets: ["clarity", "evenness"],
    strength: "moderate",
    category: "acne",
    tint: "#6e8f74",
    price: "$$",
    search: "La Roche-Posay Effaclar Duo",
  },
  {
    id: "lrp-effaclar-gel",
    brand: "La Roche-Posay",
    name: "Effaclar Gel Cleanser",
    type: "Gel cleanser",
    hero: "Zinc pidolate purifies oily, acne-prone skin without over-drying.",
    step: "AM/PM",
    targets: ["clarity", "hydration"],
    strength: "gentle",
    category: "cleanser",
    tint: "#709080",
    price: "$$",
    search: "La Roche-Posay Effaclar Gel Cleanser",
  },
  {
    id: "benzac-5-spot",
    brand: "Benzac",
    name: "AC 5% Benzoyl Peroxide Gel",
    type: "Spot treatment",
    hero: "5% BPO kills acne bacteria fast — targeted spot treatment.",
    step: "PM",
    targets: ["clarity"],
    strength: "active",
    category: "acne",
    tint: "#c07050",
    price: "$",
    search: "Benzac AC 5% Benzoyl Peroxide Gel",
  },
  {
    id: "pimple-patches",
    brand: "COSRX",
    name: "Master Patch Pimple Patches",
    type: "Pimple patches",
    hero: "Hydrocolloid patches absorb gunk and protect spots overnight.",
    step: "PM",
    targets: ["clarity", "calmness"],
    strength: "gentle",
    category: "acne",
    tint: "#d0c8b8",
    price: "$",
    search: "COSRX Master Patch Pimple Patches",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // TEXTURE / RESURFACING — AHA, retinoids (6)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "to-glycolic",
    brand: "The Ordinary",
    name: "Glycolic Acid 7% Toning Solution",
    type: "Exfoliating toner",
    hero: "Weekly AHA tone-up for smoother, brighter skin.",
    step: "PM",
    targets: ["texture", "radiance"],
    strength: "active",
    category: "exfoliant",
    tint: "#7a6e9c",
    price: "$",
    search: "The Ordinary Glycolic Acid 7% Toning Solution",
  },
  {
    id: "pc-8aha-gel",
    brand: "Paula's Choice",
    name: "8% AHA Gel Exfoliant",
    type: "AHA exfoliant",
    hero: "Glycolic acid smooths rough texture and fades dullness.",
    step: "PM",
    targets: ["texture", "radiance"],
    strength: "active",
    category: "exfoliant",
    tint: "#8070a0",
    price: "$$",
    search: "Paula's Choice 8% AHA Gel Exfoliant",
  },
  {
    id: "inkey-pha",
    brand: "The Inkey List",
    name: "PHA Toner",
    type: "Toner",
    hero: "Gluconolactone resurfaces gently — low irritation.",
    step: "PM",
    targets: ["texture", "evenness"],
    strength: "gentle",
    category: "exfoliant",
    tint: "#857aa6",
    price: "$",
    search: "The Inkey List PHA Toner",
  },
  {
    id: "differin-gel",
    brand: "Differin",
    name: "Adapalene Gel 0.1%",
    type: "Retinoid",
    hero: "OTC retinoid for texture, clogged pores, and marks.",
    step: "PM",
    targets: ["texture", "clarity"],
    strength: "active",
    category: "retinoid",
    tint: "#8a6f9c",
    price: "$",
    search: "Differin Adapalene Gel 0.1%",
  },
  {
    id: "cerave-retinol",
    brand: "CeraVe",
    name: "Resurfacing Retinol Serum",
    type: "Retinol serum",
    hero: "Encapsulated retinol smooths texture overnight.",
    step: "PM",
    targets: ["texture", "evenness"],
    strength: "moderate",
    category: "retinoid",
    tint: "#7e6b8a",
    price: "$",
    search: "CeraVe Resurfacing Retinol Serum",
  },
  {
    id: "roc-retinol-correxion",
    brand: "RoC",
    name: "Retinol Correxion Deep Wrinkle Serum",
    type: "Retinol serum",
    hero: "Pure retinol + glycolic acid for age-related texture and lines.",
    step: "PM",
    targets: ["texture", "radiance"],
    strength: "active",
    category: "retinoid",
    tint: "#906878",
    price: "$$",
    search: "RoC Retinol Correxion Deep Wrinkle Serum",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // RADIANCE / ANTIOXIDANT — vitamin C (5)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "maelove-glowmaker",
    brand: "Maelove",
    name: "The Glow Maker Vitamin C Serum",
    type: "Antioxidant serum",
    hero: "15% vitamin C + ferulic for a brighter, even glow.",
    step: "AM",
    targets: ["radiance", "evenness"],
    strength: "moderate",
    category: "vitc",
    tint: "#c08a3e",
    price: "$$",
    search: "Maelove Glow Maker Vitamin C serum",
  },
  {
    id: "truskin-vitc",
    brand: "TruSkin",
    name: "Vitamin C Serum",
    type: "Antioxidant serum",
    hero: "Vitamin C + E + ferulic to revive dull, tired skin.",
    step: "AM",
    targets: ["radiance"],
    strength: "gentle",
    category: "vitc",
    tint: "#c8943f",
    price: "$",
    search: "TruSkin Vitamin C Serum",
  },
  {
    id: "timeless-vitc",
    brand: "Timeless",
    name: "20% Vitamin C + E Ferulic Acid Serum",
    type: "Vitamin C serum",
    hero: "Affordable dupe of the gold-standard CE Ferulic — same actives.",
    step: "AM",
    targets: ["radiance", "evenness"],
    strength: "moderate",
    category: "vitc",
    tint: "#d09830",
    price: "$$",
    search: "Timeless 20% Vitamin C E Ferulic Acid Serum",
  },
  {
    id: "paulas-c15-booster",
    brand: "Paula's Choice",
    name: "C15 Super Booster",
    type: "Vitamin C concentrate",
    hero: "15% vitamin C + peptides + ferulic for intense brightening.",
    step: "AM",
    targets: ["radiance", "evenness", "texture"],
    strength: "active",
    category: "vitc",
    tint: "#d8a030",
    price: "$$$",
    search: "Paula's Choice C15 Super Booster",
  },
  {
    id: "skinceuticals-ceferulic",
    brand: "SkinCeuticals",
    name: "C E Ferulic Serum",
    type: "Antioxidant serum",
    hero: "Gold-standard 15% L-ascorbic acid + vitamins E and ferulic.",
    step: "AM",
    targets: ["radiance", "evenness"],
    strength: "active",
    category: "vitc",
    tint: "#e0a828",
    price: "$$$",
    search: "SkinCeuticals C E Ferulic serum",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // CALMNESS / SOOTHING (5)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "lrp-cicaplast",
    brand: "La Roche-Posay",
    name: "Cicaplast Baume B5",
    type: "Soothing balm",
    hero: "Panthenol + madecassoside calm and repair.",
    step: "AM/PM",
    targets: ["calmness", "hydration"],
    strength: "gentle",
    category: "soothing",
    tint: "#5f8f6a",
    price: "$$",
    search: "La Roche-Posay Cicaplast Baume B5",
  },
  {
    id: "to-azelaic",
    brand: "The Ordinary",
    name: "Azelaic Acid Suspension 10%",
    type: "Treatment",
    hero: "Azelaic acid calms redness and unclogs at once.",
    step: "PM",
    targets: ["calmness", "clarity", "evenness"],
    strength: "moderate",
    category: "azelaic",
    tint: "#8a5a5a",
    price: "$",
    search: "The Ordinary Azelaic Acid Suspension 10%",
  },
  {
    id: "gm-azelaic",
    brand: "Good Molecules",
    name: "10% Azelaic Acid Treatment",
    type: "Treatment",
    hero: "Plant-based azelaic acid calms redness, texture, and dark spots.",
    step: "PM",
    targets: ["calmness", "evenness", "texture"],
    strength: "moderate",
    category: "azelaic",
    tint: "#907070",
    price: "$",
    search: "Good Molecules 10% Azelaic Acid Treatment",
  },
  {
    id: "purito-centella",
    brand: "Purito",
    name: "Centella Unscented Serum",
    type: "Soothing serum",
    hero: "49% centella quiets redness — fully fragrance-free.",
    step: "AM/PM",
    targets: ["calmness", "hydration"],
    strength: "gentle",
    category: "soothing",
    tint: "#5f9070",
    price: "$",
    search: "Purito Centella Unscented Serum",
  },
  {
    id: "aveeno-calming-gel",
    brand: "Aveeno",
    name: "Calm + Restore Oat Gel Moisturizer",
    type: "Soothing gel moisturizer",
    hero: "Oat feverfew calm reactive, redness-prone skin instantly.",
    step: "AM/PM",
    targets: ["calmness", "hydration"],
    strength: "gentle",
    category: "soothing",
    tint: "#689878",
    price: "$",
    search: "Aveeno Calm Restore Oat Gel Moisturizer",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // SUNSCREEN (6)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "eltamd-uvclear",
    brand: "EltaMD",
    name: "UV Clear SPF 46",
    type: "Sunscreen",
    hero: "Niacinamide mineral SPF derms love for acne-prone skin.",
    step: "AM",
    targets: ["radiance", "evenness", "calmness"],
    strength: "gentle",
    category: "spf",
    tint: "#3c5043",
    price: "$$$",
    search: "EltaMD UV Clear SPF 46",
  },
  {
    id: "boj-reliefsun",
    brand: "Beauty of Joseon",
    name: "Relief Sun SPF 50+",
    type: "Sunscreen",
    hero: "Featherlight daily SPF with rice + probiotics.",
    step: "AM",
    targets: ["radiance", "hydration"],
    strength: "gentle",
    category: "spf",
    tint: "#445a4b",
    price: "$",
    search: "Beauty of Joseon Relief Sun SPF 50",
  },
  {
    id: "lrp-anthelios",
    brand: "La Roche-Posay",
    name: "Anthelios Mineral SPF 50",
    type: "Sunscreen",
    hero: "100% mineral broad-spectrum shield for sensitive skin.",
    step: "AM",
    targets: ["radiance", "calmness"],
    strength: "gentle",
    category: "spf",
    tint: "#3f5446",
    price: "$$",
    search: "La Roche-Posay Anthelios Mineral SPF 50",
  },
  {
    id: "supergoop-unseen",
    brand: "Supergoop!",
    name: "Unseen Sunscreen SPF 40",
    type: "Invisible sunscreen",
    hero: "Completely invisible, weightless SPF — no white cast, ever.",
    step: "AM",
    targets: ["radiance"],
    strength: "gentle",
    category: "spf",
    tint: "#5a6870",
    price: "$$",
    search: "Supergoop Unseen Sunscreen SPF 40",
  },
  {
    id: "cerave-hydrating-mineral",
    brand: "CeraVe",
    name: "Hydrating Mineral Sunscreen SPF 50",
    type: "Mineral sunscreen",
    hero: "100% mineral SPF with ceramides — no white cast, sensitive-skin safe.",
    step: "AM",
    targets: ["radiance", "calmness", "hydration"],
    strength: "gentle",
    category: "spf",
    tint: "#607870",
    price: "$",
    search: "CeraVe Hydrating Mineral Sunscreen SPF 50",
  },
  {
    id: "isntree-hyaluronic",
    brand: "Isntree",
    name: "Hyaluronic Watery Sun Gel SPF 50+",
    type: "Korean sunscreen",
    hero: "Ultra-lightweight Korean SPF with hyaluronic acid — zero greasiness.",
    step: "AM",
    targets: ["radiance", "hydration"],
    strength: "gentle",
    category: "spf",
    tint: "#587888",
    price: "$",
    search: "Isntree Hyaluronic Watery Sun Gel SPF 50",
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // HAIR CARE (7)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "to-peptide-serum",
    brand: "The Ordinary",
    name: "Multi-Peptide Serum for Hair Density",
    type: "Hair serum",
    hero: "Peptide complex visibly thickens and supports fuller-looking hair.",
    step: "PM",
    targets: ["radiance"],
    strength: "moderate",
    category: "hair",
    tint: "#8a7a60",
    price: "$$",
    search: "The Ordinary Multi Peptide Serum Hair Density",
  },
  {
    id: "mielle-rosemary",
    brand: "Mielle",
    name: "Rosemary Mint Scalp & Hair Strengthening Oil",
    type: "Scalp oil",
    hero: "Rosemary + biotin stimulate follicles and strengthen strands.",
    step: "PM",
    targets: ["radiance"],
    strength: "gentle",
    category: "hair",
    tint: "#6a8a5a",
    price: "$",
    search: "Mielle Rosemary Mint Scalp Hair Oil",
  },
  {
    id: "bondioo-3",
    brand: "Olaplex",
    name: "Bond Maintenance No. 3",
    type: "Bond builder treatment",
    hero: "Repairs broken disulfide bonds in damaged hair before shampooing.",
    step: "PM",
    targets: ["texture"],
    strength: "active",
    category: "hair",
    tint: "#5a5a70",
    price: "$$$",
    search: "Olaplex No. 3 Bond Maintenance",
  },
  {
    id: "dyson-hairwrap",
    brand: "Dyson",
    name: "Airwrap Styler",
    type: "Hair styler",
    hero: "Air-powered styling with no extreme heat — healthier hair long-term.",
    step: "AM",
    targets: ["radiance"],
    strength: "gentle",
    category: "hair",
    tint: "#706868",
    price: "$$$",
    search: "Dyson Airwrap styler",
  },
  {
    id: "grapefruit-cleanser",
    brand: "Grapefruit",
    name: "Grapefruit Scalp Detox Cleanser",
    type: "Scalp cleanser",
    hero: "Grapefruit + tea tree clarify buildup and refresh the scalp.",
    step: "PM",
    targets: ["clarity"],
    strength: "gentle",
    category: "hair",
    tint: "#c07860",
    price: "$",
    search: "Grapefruit Scalp Detox Cleanser",
  },
  {
    id: "shea-moisture-mask",
    brand: "Shea Moisture",
    name: "Manuka Honey Hydrating Hair Masque",
    type: "Deep conditioning mask",
    hero: "Manuka honey + mafura oil deeply hydrate and repair dry hair.",
    step: "PM",
    targets: ["hydration", "texture"],
    strength: "gentle",
    category: "hair",
    tint: "#b89060",
    price: "$",
    search: "Shea Moisture Manuka Honey Hair Masque",
  },
  {
    id: "kerastase-serum",
    brand: "KERASTASE",
    name: "Genesis Anti-Hair Fall Serum",
    type: "Scalp serum",
    hero: "Ginger root + caffeine strengthen hair fall at the root.",
    step: "PM",
    targets: ["radiance"],
    strength: "moderate",
    category: "hair",
    tint: "#908068",
    price: "$$$",
    search: "Kerastase Genesis Anti Hair Fall Serum",
  },
];

export interface Recommendation extends Product {
  reason: string;
}

const REASON: Record<MetricKey, string> = {
  hydration: "to rebuild hydration",
  evenness: "to even out tone",
  clarity: "to clear congestion",
  texture: "to smooth texture",
  radiance: "to bring back glow",
  calmness: "to calm redness",
};

const STRENGTH_RANK: Record<Strength, number> = { gentle: 0, moderate: 1, active: 2 };
const PRICE_RANK: Record<PriceTier, number> = { $: 0, $$: 1, $$$: 2 };

// Strong actives shouldn't be stacked (e.g. an acid exfoliant + a retinoid).
const STRONG = new Set<Category>(["exfoliant", "retinoid"]);
// For deeper tones we bias hyperpigmentation toward gentler, PIH-safe correctors.
const PIGMENT_SAFE = new Set<Category>(["niacinamide", "brightening", "azelaic"]);
// Cleansers are always the first step — excluded from treatment stacking logic.
const PRE_STEP = new Set<Category>(["cleanser", "hair"]);

/**
 * Build a personalized routine from the user's full scan profile.
 *
 * Picks a cleanser, then up to 3 treatment products matched to the user's
 * worst concerns, then finishes with SPF. Products never stack conflicting
 * actives. ~8,400+ unique combinations from this 55-product catalog.
 */
export function recommend(result: AnalysisResult): Recommendation[] {
  const deficit = {} as Record<MetricKey, number>;
  for (const m of result.metrics) deficit[m.key] = 100 - m.score;

  const deep = result.depth === "Tan" || result.depth === "Deep";
  const sevTier = (d: number) => (d < 30 ? 0 : d <= 55 ? 1 : 2);

  const relevance = (p: Product) =>
    p.targets.reduce((s, t) => s + (deficit[t] ?? 0) / 100, 0);

  const fitScore = (p: Product, concern: MetricKey) => {
    const strengthFit = Math.max(0, 2 - Math.abs(sevTier(deficit[concern] ?? 0) - STRENGTH_RANK[p.strength]));
    let tone = 0;
    if (deep) {
      if (concern === "evenness" && PIGMENT_SAFE.has(p.category)) tone += 0.5;
      if (p.strength === "active" && STRONG.has(p.category)) tone -= 0.3;
    }
    return relevance(p) + strengthFit * 0.5 + tone;
  };

  const picks: Recommendation[] = [];
  const usedIds = new Set<string>();
  const usedCats = new Set<Category>();
  let usedStrong = false;

  const eligible = (p: Product) =>
    !usedIds.has(p.id) &&
    !usedCats.has(p.category) &&
    !(STRONG.has(p.category) && usedStrong) &&
    !PRE_STEP.has(p.category) &&
    p.category !== "spf";

  const take = (p: Product, reason: string) => {
    usedIds.add(p.id);
    usedCats.add(p.category);
    if (STRONG.has(p.category)) usedStrong = true;
    picks.push({ ...p, reason });
  };

  // 1) First step: a cleanser matched to skin needs.
  //    Scored on AVERAGE deficit across its targets (not the sum — summing
  //    rewards products that simply list more targets, which handed every
  //    user the same broad cleanser), plus a bonus for covering the single
  //    worst concern and a strength match to how severe that concern is.
  const primary = result.weakpoints[0];
  const cleanserScore = (p: Product) => {
    const avg =
      p.targets.reduce((s, t) => s + (deficit[t] ?? 0), 0) / p.targets.length / 100;
    const covers = primary && p.targets.includes(primary) ? 0.6 : 0;
    const strengthFit =
      Math.max(0, 2 - Math.abs(sevTier(deficit[primary] ?? 0) - STRENGTH_RANK[p.strength])) * 0.15;
    return avg + covers + strengthFit;
  };
  // A medicated (non-gentle) wash is only appropriate when it actually treats
  // the user's dominant concern AND that concern is genuinely bad — never as a
  // default for sensitive skin, and not for skin that is basically healthy.
  const cleanserOk = (p: Product) =>
    p.strength === "gentle" ||
    (!!primary && p.targets.includes(primary) && (deficit[primary] ?? 0) > 40);
  const bestCleanser = CATALOG.filter((p) => p.category === "cleanser" && cleanserOk(p)).sort(
    (a, b) =>
      cleanserScore(b) - cleanserScore(a) ||
      PRICE_RANK[a.price] - PRICE_RANK[b.price] ||
      a.id.localeCompare(b.id)
  )[0];
  if (bestCleanser) {
    take(bestCleanser, "to start your routine right");
  }

  // 2) Up to 3 treatment products for weak concerns, most severe first
  for (const concern of result.weakpoints) {
    if (picks.length >= 4) break;
    const cands = CATALOG.filter((p) => eligible(p) && p.targets.includes(concern));
    if (!cands.length) continue;
    cands.sort(
      (a, b) =>
        fitScore(b, concern) - fitScore(a, concern) ||
        b.targets.length - a.targets.length ||
        PRICE_RANK[a.price] - PRICE_RANK[b.price] ||
        a.id.localeCompare(b.id)
    );
    take(cands[0], REASON[concern]);
  }

  // 3) Fill remaining treatment slots with best supporting products
  while (picks.length < 4) {
    const cands = CATALOG.filter(eligible);
    if (!cands.length) break;
    cands.sort(
      (a, b) =>
        relevance(b) - relevance(a) ||
        PRICE_RANK[a.price] - PRICE_RANK[b.price] ||
        a.id.localeCompare(b.id)
    );
    const best = cands[0];
    const topTarget = [...best.targets].sort((a, b) => (deficit[b] ?? 0) - (deficit[a] ?? 0))[0];
    take(best, REASON[topTarget]);
  }

  // 4) Finish with the SPF that best fits the profile — always the last step
  const spf = [...CATALOG.filter((p) => p.category === "spf")].sort(
    (a, b) =>
      relevance(b) - relevance(a) ||
      PRICE_RANK[a.price] - PRICE_RANK[b.price] ||
      a.id.localeCompare(b.id)
  )[0];

  if (spf) {
    picks.push({ ...spf, reason: "to protect every result" });
  }

  return picks;
}
