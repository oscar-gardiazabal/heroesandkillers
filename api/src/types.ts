export type ConstructorType = "Number" | "String" | "Object" | "Array" | "Boolean";

export interface WeekRecipe {
  id?: number;
  planning_id?: number;
  recipe_id?: number;
  previous_recipeId?: number;
  week: number;
  day: number;
  meal?: number; //OPTIONAL ATM
  type_recipe?: number;
  diners?: number;
}

export interface Supermarket {
  id: number;
  nameId: string;
  name: string;
  title: string;
  delivery?: string;
  country?: string;
  city?: string;
  district?: string;
  code?: string;
  visible?: boolean;
  vtex_api?: string; // DEPRECATED
  api?: string;
  api_url?: string;
}

export interface Planning {
  id?: number;
  // cost?: number;
  discount_code?: string; // DEPRECATED
  name?: string;
  member_family: number;
  paid?: number;
  // sent?: number;
  status?: number;
  supermarket_id?: number;
  supermarket?: string;
  user_id?: number;
  weekRecipes?: Array<WeekRecipe | undefined>;
  created_at?: string;
}

export interface Suggested {
  id?: number;
  name: string; // URL KEY
  people?: number;
  visible: number;
  style?: string;
  translation?: SuggestedTranslation;
  position: number;
  country: string;
  filter_name: string;
  filter_intolerances: string;
  icon: number;
}

export interface SuggestedTranslation {
  suggested_id: number;
  lang: string;
  description: string;
  name: string;
}

export interface Recipe {
  title: string; //DEPRECATED?
  category_recipes: CategoryRecipe[];
  // cook_time: number;
  cuisine_id: number;
  description: string;
  dish_kind_id: number;
  id: number;
  people: number;
  // prep_time: number;
  ingredients: RecipeIngredient[];
  translations?: RecipeTranslation[];
  translation?: RecipeTranslation;
  scalable: number;
  // skill_level: number;
  tags: string;
  user_id: number;
  visible: number;
  rating: number;
  created_at?: string;
  updated_at?: string;
}

export interface RecipeIngredient {
  id?: number;
  item_id: number;
  quantity_human: number;
  recipe_id?: number;
  unit_human_id: number;
  unit_human?: Unit;
  conversions?: Conversion[];
  // people?: number;
  // recipe: Recipe;
  recipe_people?: number;
}

export interface RecipeTranslation {
  lang: string;
  name: string;
  recipe_id: number;
  tags: string;
  title: string;
  description: string;
  instructions: string;
  created_at?: string;
  updated_at?: string;
}

export interface Item {
  name: string;
  category_help_id?: number | null;
  category_ingredient_id?: number | null;
  conversions?: Conversion[];
  help_group?: number;
  help_name?: string; // DEPRECEATED
  id: number;
  // translation?: ItemTranslation;
  translations?: ItemTranslation[];
  nutritionix?: string;
  persistent?: number;
  // people?: number;
}

export interface Unit {
  id: number;
  symbol: string;
  translation?: UnitTranslation;
}

export interface UnitTranslation {
  unit_id: number;
  lang: string;
  name: string;
  abbr: string;
}

export interface CategoryRecipe {
  id: number;
  // name: string;
  position: number;
  visible: number;
  translation?: CategoryRecipeTranslation;
  translations?: CategoryRecipeTranslation[];
}

export interface CategoryRecipeTranslation {
  category_recipe_id: number;
  lang: string;
  name: string;
}

// TODO: NOT DUPLICATE INFO FROM 'ShoppingListRow'
export interface ShoppingListItemBase {
  // brand?: string;
  // amount?: number;
  // near_quantity?: { [key: string]: Quantity };
  // UI
  // itemSelect?: boolean;
  // dialog?: boolean;
  selects: SupermarketSelects[];
}

export interface ShoppingListItem extends ShoppingListItemBase {
  item_id: string;
  name?: string; //sorting
  description?: string;
}

export interface ShoppingListItemByNameOnly extends ShoppingListItemBase {
  item_id: string;
  name: string;
  description?: string;
}
export interface ShoppingListItemByDescriptionOnly extends ShoppingListItemBase {
  item_id: string;
  name?: string;
  description: string;
}
export type ShoppingListItemByName = ShoppingListItemByNameOnly | ShoppingListItemByDescriptionOnly;

export interface SupermarketSelects {
  item_key: string;
  brand?: string;
  near_quantity?: { [key: string]: Quantity };
  amount?: number;
  // UI
  itemSelect?: boolean;
  dialog?: boolean;
  supermarkets: { [key: number]: SupermarketSelect };
}

export interface SupermarketSelect {
  item_id?: string;
  amount?: number | null;
  supermarket_id: number;
  product_id: string;
  brand?: string;
}

export interface ShoppingListProductPost extends SupermarketSelect {
  amount: number;
  price: number;
}

export interface ShoppingListProduct extends ShoppingListProductPost {
  id: number;
  planning_id: number;
}

export interface DishKind {
  id: number;
  // name: string;
  meal_id: number;
  pos: number;
  translation?: DishKindTranslation;
}

export interface DishKindTranslation {
  dish_kind_id: number;
  lang: string;
  name: string;
}

export interface Product {
  item_id: number;
  active: number;
  brand: string;
  code: string;
  name?: string;
  description?: string;
  html_description: string;
  unit: string;
  unit_id?: number;
  id: number;
  image: string;
  price: number;
  quantity: number;
}

export interface Conversion {
  name: string;
  quantity: number;
  // unit_product: string;
  // unit_recipe: string;
  product_unit: number;
  recipe_unit: number;
}

export interface ItemTranslation {
  item_id?: number;
  lang: string;
  name: string;
}

export interface Price {
  text: string;
  value: number;
  total: number;
  supermarketId: number;
  // nameId: string; //DEPRECATED?
  count: number;
}

export interface SocialAccount {
  provider: string;
  provider_user_id: number;
  user_id: number;
}

export interface User {
  business_id: string;
  created_at: string;
  description: string;
  full_name: string;
  id: number;
  paid: number; //DEPRECATED
  // sent: number;
  type: number;
  email?: string;
  updated_at?: string;
  social?: SocialAccount;
  // subscription_end: number;
  diners?: number;
  feedback_id?: number;
}

export interface Category {
  id: number;
  // name: string;
  icon: string;
  translation: CategoryTranslation;
}

export interface CategoryTranslation {
  category_ingredient_id?: number;
  category_help_id?: number;
  lang: string;
  name: string;
}

export interface Country {
  text: string;
  value: string;
}

export interface Quantity {
  quantity: number;
  // prefix: string;
  unit_id?: number;
  // data?: { category: number, name: string };
}

export interface ListQuantity {
  item_id: number;
  people: number;
  quantities: { [key: string]: Quantity };
}

export interface Business {
  client_id: string;
  name: string;
  server_url: string;
}

export interface Address {
  id: number;
  user_id: number;
  name: string;
  address: string;
  district: string;
}

export interface Payment {
  id?: number; //OPTIONAL IN POST
  user_id?: number; //OPTIONAL IN POST
  planning_id?: number;
  discount_code?: string;
  //
  user_email?: string;
  test?: number;
  //
  device?: string;
  method?: string;
  origin?: string;
  //
  product?: string;
  token?: string;
  //
  currency?: string;
  service?: number;
  total?: number;
  //
  paid?: number;
  subscription_end?: number;
  disabled?: number;
  //
  checked?: number;
  sent?: number;
  //
  discount?: string;
}

export interface Favorite {
  user_id: number;
  recipe_id: number;
}

export interface Rating {
  user_id: number;
  recipe_id: number;
  rating: number;
  comment: string;
  updated_at: string;
}

export interface Discount {
  id: string;
  type: number;
  discount: string;
  expiration: number;
}

export interface Meal {
  id: number;
  pos: number;
  key: string;
  translation: MealTranslation;
  translations: MealTranslation[];
}

export interface MealTranslation {
  lang: string;
  meal_id: number;
  name: string;
}

export interface Intolerance {
  id: number;
  // key: string;
  translation: IntoleranceTranslation;
  translations: IntoleranceTranslation[];
}

export interface IntoleranceTranslation {
  lang: string;
  intolerance_id: number;
  name: string;
}

export interface Nutrients {
  calories: number;
  cholesterol: number;
  dietary_fiber: number;
  phosphorus: number;
  potassium: number;
  protein: number;
  satured_fat: number;
  sodium: number;
  sugars: number;
  total_carbohydrate: number;
  total_fat: number;
  //
  thiamin: number;
  riboflavin: number;
  niacin: number;
  // minerals
  calcium: number;
  iron: number;
  magnesium: number;
  zinc: number;
  // vitamins
  A: number;
  B_6: number;
  B_9: number;
  B_12: number;
  C: number;
  //D: number; //IU
  E: number; //IU
  K: number;
}

export interface Option {
  text: string;
  value: number;
}

export interface OptionValue {
  item_id: string;
  name?: string;
  description?: string;
  product_id?: string;
}