import { categories as seedCategories, contactInfo as seedContactInfo, contactItems as seedContactItems, products as seedProducts, type Category, type CategoryNode, type Product, type Section } from './catalog';

export type ContactInfoRecord = {
  id: string;
  address_line1: string;
  address_line2: string;
  phone?: string;
  email?: string;
  instagram_handle?: string;
  instagram_url?: string;
  maps_pin_address: string;
  schedule_main?: string;
  schedule_note?: string;
};

export type ContactItemRecord = {
  id: string;
  label: string;
  value: string;
  note?: string | null;
  href: string | null;
  icon: string;
  sort_order: number;
  visible: boolean;
};

export type GianninoDb = {
  version: number;
  categories: Category[];
  products: Product[];
  contactInfo: ContactInfoRecord;
  contactItems: ContactItemRecord[];
};

export type CategoryInput = {
  section: Section;
  name: string;
  description: string | null;
  schedule: string | null;
  parent_id: string | null;
  sort_order: number;
  visible: boolean;
};

export type ProductInput = {
  category_id: string;
  name: string;
  description: string | null;
  price: string | null;
  sort_order: number;
  visible: boolean;
  available: boolean;
};

const DB_KEY = 'giannino_bistrot_catalog_db_v1';
export const AUTH_KEY = 'giannino_bistrot_admin_auth_v1';
export const ADMIN_USERNAME = 'admin';
export const ADMIN_PASSWORD = 'Giannino1974!';

function cloneDb(db: GianninoDb): GianninoDb {
  return JSON.parse(JSON.stringify(db)) as GianninoDb;
}

function seedDb(): GianninoDb {
  return normalizeDb({
    version: 1,
    categories: JSON.parse(JSON.stringify(seedCategories)) as Category[],
    products: JSON.parse(JSON.stringify(seedProducts)) as Product[],
    contactInfo: JSON.parse(JSON.stringify(seedContactInfo)) as ContactInfoRecord,
    contactItems: JSON.parse(JSON.stringify(seedContactItems)) as ContactItemRecord[],
  });
}

function normalizeDb(db: GianninoDb): GianninoDb {
  let categories = [...db.categories];
  const drinkChildrenWithMissingParent = categories.filter((category) => category.section === 'drink' && category.parent_id && !categories.some((item) => item.id === category.parent_id));

  categories = categories
    .filter((category) => !(category.section === 'drink' && category.name === 'Analcolici' && category.parent_id === null))
    .map((category) => {
      if (category.section === 'drink' && (category.name === 'Acque Minerali' || category.name === 'Bibite')) {
        return { ...category, parent_id: null };
      }
      if (drinkChildrenWithMissingParent.some((item) => item.id === category.id)) {
        return { ...category, parent_id: null };
      }
      return category;
    });

  const drinkRoots = categories
    .filter((category) => category.section === 'drink' && category.parent_id === null)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  drinkRoots.forEach((category, index) => {
    category.sort_order = index;
  });

  return { ...db, categories };
}

export function getDb(): GianninoDb {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const initial = seedDb();
    saveDb(initial);
    return initial;
  }

  try {
    const parsed = JSON.parse(raw) as GianninoDb;
    if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) throw new Error('Invalid DB');
    if (!parsed.contactInfo || !Array.isArray(parsed.contactItems)) {
      const seeded = seedDb();
      const migrated: GianninoDb = {
        ...parsed,
        contactInfo: parsed.contactInfo ?? seeded.contactInfo,
        contactItems: Array.isArray(parsed.contactItems) ? parsed.contactItems : seeded.contactItems,
      };
      saveDb(migrated);
      return migrated;
    }
    parsed.contactItems = parsed.contactItems.map((item) => ({ ...item, note: item.note ?? null }));
    const normalized = normalizeDb(parsed);
    if (JSON.stringify(normalized.categories) !== JSON.stringify(parsed.categories)) saveDb(normalized);
    return normalized;
  } catch {
    const initial = seedDb();
    saveDb(initial);
    return initial;
  }
}

export function saveDb(db: GianninoDb) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  window.dispatchEvent(new CustomEvent('giannino-db-updated'));
}

export function resetDb() {
  saveDb(seedDb());
}

export function isAdminLoggedIn() {
  return localStorage.getItem(AUTH_KEY) === 'true';
}

export function adminLogin(username: string, password: string) {
  const ok = username.trim() === ADMIN_USERNAME && password === ADMIN_PASSWORD;
  if (ok) localStorage.setItem(AUTH_KEY, 'true');
  return ok;
}

export function adminLogout() {
  localStorage.removeItem(AUTH_KEY);
}

export function getSectionFromDb(section: Section, opts: { includeHidden?: boolean } = {}): CategoryNode[] {
  const includeHidden = !!opts.includeHidden;
  const db = getDb();
  const cats = db.categories
    .filter((c) => c.section === section && (includeHidden || c.visible))
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  const prods = db.products
    .filter((p) => includeHidden || (p.visible && p.available))
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));

  const byCat = new Map<string, Product[]>();
  prods.forEach((p) => {
    const arr = byCat.get(p.category_id) ?? [];
    arr.push(p);
    byCat.set(p.category_id, arr);
  });

  const nodes = new Map<string, CategoryNode>();
  cats.forEach((c) => nodes.set(c.id, { ...c, products: byCat.get(c.id) ?? [], children: [] }));

  const roots: CategoryNode[] = [];
  cats.forEach((c) => {
    const node = nodes.get(c.id)!;
    if (c.parent_id && nodes.has(c.parent_id)) {
      nodes.get(c.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export function upsertCategory(input: CategoryInput, id?: string) {
  const db = getDb();
  const category: Category = {
    id: id ?? crypto.randomUUID(),
    ...input,
  };

  if (id) {
    db.categories = db.categories.map((item) => (item.id === id ? category : item));
    db.categories = db.categories.map((item) => (item.parent_id === id && category.parent_id === item.id ? { ...item, parent_id: null } : item));
  } else {
    db.categories.push(category);
  }
  saveDb(db);
  return category;
}

export function deleteCategory(id: string) {
  const db = getDb();
  const childIds = new Set<string>([id]);
  let changed = true;
  while (changed) {
    changed = false;
    db.categories.forEach((category) => {
      if (category.parent_id && childIds.has(category.parent_id) && !childIds.has(category.id)) {
        childIds.add(category.id);
        changed = true;
      }
    });
  }
  db.categories = db.categories.filter((category) => !childIds.has(category.id));
  db.products = db.products.filter((product) => !childIds.has(product.category_id));
  saveDb(db);
}

export function upsertProduct(input: ProductInput, id?: string) {
  const db = getDb();
  const product: Product = {
    id: id ?? crypto.randomUUID(),
    ...input,
  };

  if (id) {
    db.products = db.products.map((item) => (item.id === id ? product : item));
  } else {
    db.products.push(product);
  }
  saveDb(db);
  return product;
}

export function deleteProduct(id: string) {
  const db = getDb();
  db.products = db.products.filter((product) => product.id !== id);
  saveDb(db);
}

export function reorderCategories(ids: string[]) {
  const db = getDb();
  const order = new Map(ids.map((id, index) => [id, index]));
  db.categories = db.categories.map((category) => (
    order.has(category.id) ? { ...category, sort_order: order.get(category.id)! } : category
  ));
  saveDb(db);
}

export function reorderProducts(ids: string[]) {
  const db = getDb();
  const order = new Map(ids.map((id, index) => [id, index]));
  db.products = db.products.map((product) => (
    order.has(product.id) ? { ...product, sort_order: order.get(product.id)! } : product
  ));
  saveDb(db);
}

export function getContactsFromDb() {
  const db = getDb();
  return {
    contactInfo: db.contactInfo,
    contactItems: [...db.contactItems].sort((a, b) => a.sort_order - b.sort_order),
  };
}

export function updateContactInfo(input: ContactInfoRecord) {
  const db = getDb();
  db.contactInfo = input;
  saveDb(db);
  return input;
}

export function upsertContactItem(input: Omit<ContactItemRecord, 'id'>, id?: string) {
  const db = getDb();
  const item: ContactItemRecord = { id: id ?? crypto.randomUUID(), ...input };
  if (id) {
    db.contactItems = db.contactItems.map((existing) => (existing.id === id ? item : existing));
  } else {
    db.contactItems.push(item);
  }
  saveDb(db);
  return item;
}

export function deleteContactItem(id: string) {
  const db = getDb();
  db.contactItems = db.contactItems.filter((item) => item.id !== id).map((item, index) => ({ ...item, sort_order: index }));
  saveDb(db);
}

export function reorderContactItems(ids: string[]) {
  const db = getDb();
  const order = new Map(ids.map((id, index) => [id, index]));
  db.contactItems = db.contactItems
    .map((item) => ({ ...item, sort_order: order.get(item.id) ?? item.sort_order }))
    .sort((a, b) => a.sort_order - b.sort_order);
  saveDb(db);
}
