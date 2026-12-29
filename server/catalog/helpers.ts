import type { DietaryType, MenuItem } from '../../src/types.ts';
import {
  CAFE_ADDONS,
  CURRY_ADDONS,
  IMG,
  REG_FULL_PORTIONS,
  STARTER_ADDONS,
  r,
} from '../panIndiaMenuPart1.ts';

export type ImgKey = keyof typeof IMG;

export interface CompactDishSpec {
  id: string;
  name: string;
  diet: DietaryType;
  price: number;
  desc: string;
  img: ImgKey;
  origin: string;
  prep: number;
  cook: number;
  diff: 'Easy' | 'Medium' | 'Chef';
  ing: string[];
  steps: string[];
  tip: string;
  pop?: boolean;
  rating?: number;
  reviews?: number;
  servings?: string;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildCategoryItems(
  category: string,
  specs: CompactDishSpec[]
): MenuItem[] {
  const isCurry = category === 'North Indian' || category === 'Regional Specials';
  const isRice = category === 'Biryani & Rice';
  const isStarter = category === 'Tandoor & Starters';
  const isCafe = category === 'Cafe Classics';

  return specs.map((s) => {
    const h = stableHash(s.id);
    const defaultRating = s.pop
      ? Number((4.7 + (h % 3) * 0.1).toFixed(1))
      : Number((4.4 + (h % 5) * 0.1).toFixed(1));
    const defaultReviews = s.pop ? 140 + (h % 210) : 42 + (h % 135);
    const prepTimeMins = Math.max(5, Math.min(35, Math.round(s.cook * 0.45 + 6)));

    const item: MenuItem = {
      id: s.id,
      name: s.name,
      category,
      diet: s.diet,
      price: s.price,
      description: s.desc,
      image: IMG[s.img],
      rating: s.rating ?? defaultRating,
      reviewsCount: s.reviews ?? defaultReviews,
      isPopular: Boolean(s.pop),
      available: true,
      prepTimeMins,
      recipe: r(
        s.origin,
        s.servings ?? (category === 'Beverages & Shakes' ? '2 glasses' : category === 'Combos & Thalis' ? '2–4 servings' : '3–4 servings'),
        s.prep,
        s.cook,
        s.diff,
        s.ing,
        s.steps,
        s.tip
      ),
    };

    if (isCurry || isRice) {
      item.portions = REG_FULL_PORTIONS;
      item.addons = CURRY_ADDONS;
    } else if (isStarter) {
      item.addons = STARTER_ADDONS;
    } else if (isCafe && (s.img === 'cafeCoffee' || s.img === 'masalaChai')) {
      item.addons = CAFE_ADDONS;
    }

    return item;
  });
}
