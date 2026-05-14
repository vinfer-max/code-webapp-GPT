import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Coffee, Home, Instagram, Mail, MapPin, Martini, Menu, Phone, UtensilsCrossed, Wine, X, Clock, Info, Lock, LogOut, Plus, Pencil, Trash2, Eye, EyeOff, Search, Facebook, Globe, MessageCircle, Calendar, User, Star, Heart, Tag, ChevronUp, ChevronDown, type LucideIcon } from 'lucide-react';
import logoGiannino from './assets/logo-giannino.png';
import heroImg from './assets/hero-sala.jpg';
import { slugify, type Category, type CategoryNode, type Product, type Section } from './lib/catalog';
import { ADMIN_PASSWORD, ADMIN_USERNAME, adminLogin, adminLogout, deleteCategory, deleteContactItem, deleteProduct, getContactsFromDb, getDb, getSectionFromDb, isAdminLoggedIn, reorderCategories, reorderContactItems, reorderProducts, resetDb, updateContactInfo, upsertCategory, upsertContactItem, upsertProduct, type CategoryInput, type ContactInfoRecord, type ContactItemRecord, type ProductInput } from './lib/localDb';

type Page = 'home' | 'menu' | 'caffetteria' | 'drink' | 'vini' | 'contatti' | 'admin';

type NavItem = {
  title: string;
  page: Page;
  icon: LucideIcon;
};

const navItems: NavItem[] = [
  { title: 'Home', page: 'home', icon: Home },
  { title: 'Menù', page: 'menu', icon: UtensilsCrossed },
  { title: 'Caffetteria', page: 'caffetteria', icon: Coffee },
  { title: 'Drink List', page: 'drink', icon: Martini },
  { title: 'Carta dei Vini', page: 'vini', icon: Wine },
  { title: 'Contatti', page: 'contatti', icon: Mail },
];

const pageTitles: Record<Page, string> = {
  home: 'Giannino Bistrot Cafè',
  menu: 'Menù',
  caffetteria: 'Caffetteria',
  drink: 'Drink List',
  vini: 'Carta dei Vini',
  contatti: 'Contatti',
  admin: 'Admin',
};

const sectionLabels: Record<Section, string> = {
  menu: 'Menù',
  caffetteria: 'Caffetteria',
  drink: 'Drink List',
  vini: 'Carta dei Vini',
};

const iconMap: Record<string, LucideIcon> = {
  Phone,
  Mail,
  Instagram,
  Clock,
  Info,
  MapPin,
  Facebook,
  Globe,
  MessageCircle,
  Calendar,
  User,
  Star,
  Heart,
  Tag,
};

const contactIconOptions = ['Phone', 'Mail', 'Instagram', 'Clock', 'Info', 'MapPin', 'Facebook', 'Globe', 'MessageCircle', 'Calendar', 'User', 'Star', 'Heart', 'Tag'];

function initialPage(): Page {
  const path = window.location.pathname.replace(/^\//, '').replace(/\/$/, '');
  if (path === 'menu' || path === 'caffetteria' || path === 'drink' || path === 'vini' || path === 'contatti' || path === 'admin') return path;
  return 'home';
}

function App() {
  const [page, setPage] = useState<Page>(initialPage);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onPop = () => setPage(initialPage());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title = page === 'home' ? 'Giannino Bistrot Cafè' : `${pageTitles[page]} — Giannino Bistrot Cafè`;
  }, [page]);

  const navigate = (next: Page) => {
    setPage(next);
    setMobileOpen(false);
    const path = next === 'home' ? '/' : `/${next}`;
    window.history.pushState({}, '', path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MobileTopBar page={page} onOpen={() => setMobileOpen(true)} onNavigate={navigate} />
      <button
        onClick={() => navigate('admin')}
        className={`fixed right-5 top-5 z-40 hidden rounded-full border p-3 shadow-lg backdrop-blur transition lg:inline-flex ${
          page === 'admin' ? 'border-accent bg-accent text-accent-foreground' : 'border-border bg-background/90 text-foreground hover:border-accent hover:text-accent'
        }`}
        aria-label="Area admin"
        title="Area admin"
      >
        <Lock className="h-5 w-5" />
      </button>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:block">
        <Sidebar page={page} onNavigate={navigate} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Chiudi navigazione" className="absolute inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <div className="relative h-full w-[286px] border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl">
            <button className="absolute right-4 top-4 rounded-full border border-sidebar-border p-2 text-sidebar-foreground/70" onClick={() => setMobileOpen(false)} aria-label="Chiudi menu">
              <X className="h-4 w-4" />
            </button>
            <Sidebar page={page} onNavigate={navigate} />
          </div>
        </div>
      )}

      <main className="lg:pl-[272px]">
        {page === 'home' && <HomePage onNavigate={navigate} />}
        {page === 'menu' && <SimpleMenuPage section="menu" title="Menù" />}
        {page === 'caffetteria' && <SimpleMenuPage section="caffetteria" title="Caffetteria" compact />}
        {page === 'drink' && <NestedMenuPage section="drink" title="Drink List" indexLabel="Indice drink list" />}
        {page === 'vini' && <NestedMenuPage section="vini" title="Carta dei Vini" indexLabel="Indice carta dei vini" wine />}
        {page === 'contatti' && <ContactsPage />}
        {page === 'admin' && <AdminPage />}
      </main>
    </div>
  );
}

function MobileTopBar({ page, onOpen, onNavigate }: { page: Page; onOpen: () => void; onNavigate: (page: Page) => void }) {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background/92 px-4 backdrop-blur lg:hidden">
      <div className="flex items-center gap-3">
        <button onClick={onOpen} className="rounded-full border border-border p-2" aria-label="Apri navigazione">
          <Menu className="h-5 w-5" />
        </button>
        <img src={logoGiannino} alt="Giannino" className="h-10 w-10 rounded-full object-cover" />
        <div>
          <p className="font-serif text-lg leading-none">Giannino</p>
          <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Bistrot · Cafè</p>
        </div>
      </div>
      <button
        onClick={() => onNavigate('admin')}
        className={`rounded-full border p-2 transition ${page === 'admin' ? 'border-accent bg-accent text-accent-foreground' : 'border-border hover:border-accent hover:text-accent'}`}
        aria-label="Area admin"
        title="Area admin"
      >
        <Lock className="h-5 w-5" />
      </button>
    </header>
  );
}

function Sidebar({ page, onNavigate }: { page: Page; onNavigate: (page: Page) => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-sidebar-border px-6 py-8 text-center">
        <img src={logoGiannino} alt="Giannino Bistrot Cafè" className="mx-auto h-[125px] w-[125px] rounded-full object-cover" />
        <span className="mt-3 block text-[10px] uppercase tracking-[0.25em] text-sidebar-foreground/60">Est. 1974</span>
        <h1 className="mt-1 font-serif text-xl leading-tight text-sidebar-foreground">
          Giannino<br />
          <span className="text-sm text-sidebar-foreground/70">Bistrot · Cafè</span>
        </h1>
      </div>
      <nav className="px-3 py-6">
        <p className="mb-2 px-3 text-[10px] uppercase tracking-[0.25em] text-sidebar-foreground/50">Navigazione</p>
        <ul className="space-y-1">
          {navItems.map((item) => {
            const active = page === item.page;
            return (
              <li key={item.page}>
                <button
                  onClick={() => onNavigate(item.page)}
                  className={`flex h-11 w-full items-center gap-3 px-3 text-left text-sm uppercase tracking-wider transition ${
                    active ? 'border-l-2 border-accent bg-sidebar-accent text-accent' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function PageHeader({ title }: { title: string }) {
  return (
    <header className="mb-12">
      <p className="mb-4 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Giannino Bistrot Cafè</p>
      <h1 className="font-serif text-5xl font-light leading-tight text-foreground md:text-6xl">{title}</h1>
      <div className="mt-6 h-px w-16 bg-accent" />
    </header>
  );
}

function HomePage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  return (
    <article className="mx-auto max-w-7xl px-6 py-12 md:px-16 md:py-20 lg:px-24">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="flex flex-col justify-center lg:col-span-7">
          <h1 className="mb-10 text-balance font-serif text-5xl font-light leading-[1.05] text-foreground md:text-6xl lg:text-7xl">
            Stesse radici,<br />
            <em className="text-accent">nuovo orizzonte.</em>
          </h1>
          <div className="max-w-[58ch] space-y-6 font-serif text-lg font-light leading-relaxed text-muted-foreground md:text-xl">
            <p className="text-justify">Accanto alla tradizione, nasce un nuovo gusto.</p>
            <p className="text-justify">C'è la Trattoria che conoscete da cinquant'anni, e da oggi c'è un nuovo posto dove incontrarsi.</p>
            <p className="text-justify">Siamo orgogliosi di presentarvi il nostro Bistrot: il luogo dove la nostra storia dal 1974 incontra la contemporaneità.</p>
            <p className="text-justify">Colazione, brunch, pranzo, lounge e aperitivi. Atmosfera curata, sapori ricercati e un'accoglienza che ti fa sentire sempre al posto giusto.</p>
            <p className="text-justify">Benvenuti a questa tavola di antiche radici, nate nel lontano 1974 dal garbo di Giannino e dal cuore di Maria. Qui, dove l'arte della ceramica incontra la passione per la buona cucina, la Musa dipinta sui nostri tavoli si fa custode dei nostri segreti e porta con grazia sul capo i simboli della nostra storia: il polpo, ricordo di Giannino giovanissimo pescatore; il pollo, protagonista dei sui celebri spiedi; le mani infarinate di Maria, pilastro della nostra cucina, che trasformava gesti semplici in riti immortali.</p>
            <p className="text-justify">Da lei abbiamo imparato l'arte delle torte della nonna e la sapienza della storica salsa alla Giuseppina, una ricetta che profuma ancora oggi i nostri piatti di famiglia. Qui, tra i vecchi ricordi di sarde, pomodori e cannoli o tra le pennellate di verderame e ocra del nostro design, potete gustare, un boccone alla volta, l'evoluzione gentile della nostra cucina, cultura del gusto e simbolo d'ospitalità.</p>
            <p className="text-right italic">Elena e Mario</p>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <button onClick={() => onNavigate('menu')} className="border border-accent bg-accent px-5 py-3 text-xs uppercase tracking-[0.22em] text-accent-foreground transition hover:bg-transparent">Scopri il menù</button>
            <button onClick={() => onNavigate('contatti')} className="border border-border px-5 py-3 text-xs uppercase tracking-[0.22em] text-foreground transition hover:border-accent hover:text-accent">Contatti</button>
          </div>
        </div>
        <div className="lg:col-span-5">
          <figure className="relative border border-border bg-card p-3 shadow-2xl shadow-foreground/10">
            <img src={heroImg} alt="Sala interna della Giannino Bistrot Cafè al tramonto" className="aspect-[4/5] w-full object-cover" />
            <div className="pointer-events-none absolute inset-3 bg-accent/10 mix-blend-overlay" />
          </figure>
        </div>
      </div>
    </article>
  );
}

function useSection(section: Section) {
  const [cats, setCats] = useState<CategoryNode[] | null>(null);
  useEffect(() => {
    setCats(null);
    const load = () => setCats(getSectionFromDb(section));
    load();
    window.addEventListener('giannino-db-updated', load);
    return () => window.removeEventListener('giannino-db-updated', load);
  }, [section]);
  return cats;
}

function SimpleMenuPage({ section, title, compact = false }: { section: Section; title: string; compact?: boolean }) {
  const cats = useSection(section);
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 md:px-12 md:py-20 lg:px-20">
      <PageHeader title={title} />
      {!cats ? (
        <p className="text-muted-foreground">Caricamento…</p>
      ) : cats.length === 0 ? (
        <p className="italic text-muted-foreground">Nessun elemento disponibile al momento.</p>
      ) : (
        <div className={compact ? 'space-y-12' : 'space-y-14'}>
          {cats.map((cat) => (
            <section key={cat.id}>
              {(!compact || cats.length > 1) && (
                <div className="mb-6">
                  <h2 className="font-serif text-3xl text-foreground">{cat.name}</h2>
                  {cat.schedule && <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{cat.schedule}</p>}
                </div>
              )}
              <ItemList items={cat.products} bordered />
              {cat.description && <p className="mt-3 text-right text-xs italic text-muted-foreground">{cat.description}</p>}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function NestedMenuPage({ section, title, indexLabel, wine = false }: { section: Section; title: string; indexLabel: string; wine?: boolean }) {
  const cats = useSection(section);
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 md:px-12 md:py-20 lg:px-20">
      <PageHeader title={title} />
      {cats && cats.length > 0 && (
        <nav aria-label={indexLabel} className="mb-16 border-y border-border py-6">
          <span className="mb-3 block text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Indice</span>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {cats.map((cat) => (
              <li key={cat.id}>
                <a href={`#${slugify(cat.name)}`} className="text-sm text-foreground/80 underline-offset-4 transition hover:text-accent hover:underline">{cat.name}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {!cats ? (
        <p className="text-muted-foreground">Caricamento…</p>
      ) : (
        <div className="space-y-20">
          {cats.map((group) => (
            <section key={group.id} id={slugify(group.name)} className="scroll-mt-20">
              <h2 className="mb-2 font-serif text-3xl font-light text-foreground md:text-4xl">{group.name}</h2>
              <div className="mb-10 h-px w-12 bg-accent" />
              <div className="space-y-10">
                {group.products.length > 0 && <ItemList items={group.products} />}
                {group.children.map((sub) => (
                  <div key={sub.id}>
                    {sub.name !== group.name && <h3 className="mb-5 text-[11px] font-medium uppercase tracking-[0.3em] text-accent">{sub.name}</h3>}
                    <ItemList items={sub.products} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {wine && <p className="mt-20 border-t border-border pt-8 text-xs italic text-muted-foreground">I prezzi si intendono per bottiglia. Per disponibilità di annate diverse o calici fuori carta, chiedere al sommelier.</p>}
    </div>
  );
}

function ItemList({ items, bordered = false }: { items: Product[]; bordered?: boolean }) {
  return (
    <ul className={`divide-y divide-border/60 ${bordered ? 'border-y border-border' : ''}`}>
      {items.map((item) => (
        <li key={item.id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-4 md:py-5">
          <div className="min-w-0">
            <p className="font-serif text-lg leading-snug text-foreground md:text-xl">{item.name}</p>
            {item.description && <p className="mt-1 text-sm font-light text-muted-foreground">{item.description}</p>}
          </div>
          {item.price && <span className="whitespace-nowrap font-serif text-lg tabular-nums text-accent md:text-xl">€ {item.price}</span>}
        </li>
      ))}
    </ul>
  );
}

function ContactsPage() {
  const [{ contactInfo, contactItems }, setContacts] = useState(getContactsFromDb);
  useEffect(() => {
    const load = () => setContacts(getContactsFromDb());
    window.addEventListener('giannino-db-updated', load);
    return () => window.removeEventListener('giannino-db-updated', load);
  }, []);
  const query = encodeURIComponent(contactInfo.maps_pin_address);
  const mapsEmbed = `https://maps.google.com/maps?q=${query}&t=&z=18&ie=UTF8&iwloc=&output=embed`;
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${query}`;
  const sortedItems = useMemo(() => contactItems.filter((item) => item.visible).sort((a, b) => a.sort_order - b.sort_order), []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-16 md:px-12 md:py-24">
      <PageHeader title="Contatti" />
      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <div className="space-y-10">
          <div className="flex items-start gap-4">
            <MapPin className="mt-1 h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Dove siamo</p>
              <p className="font-serif text-xl leading-snug text-foreground">{contactInfo.address_line1}</p>
              <p className="font-serif text-xl leading-snug text-foreground">{contactInfo.address_line2}</p>
              <a href={mapsLink} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs uppercase tracking-[0.2em] text-accent underline-offset-4 hover:underline">Indicazioni stradali →</a>
            </div>
          </div>

          <div className="h-px w-16 bg-accent" />

          {sortedItems.map((item) => {
            const Icon = iconMap[item.icon] ?? Info;
            const value = <span className="font-serif text-xl text-foreground transition hover:text-accent">{item.value}</span>;
            return (
              <div key={item.id} className="flex items-start gap-4">
                <Icon className="mt-1 h-5 w-5 shrink-0 text-accent" />
                <div>
                  {item.label && <p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{item.label}</p>}
                  {item.href && (item.href.startsWith('http') || item.href.startsWith('mailto:') || item.href.startsWith('tel:')) ? (
                    <a href={item.href} target={item.href.startsWith('http') ? '_blank' : undefined} rel={item.href.startsWith('http') ? 'noreferrer' : undefined}>{value}</a>
                  ) : value}
                  {item.note && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{item.note}</p>}
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <p className="mb-4 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">La nostra posizione</p>
          <div className="relative aspect-[4/5] w-full overflow-hidden border border-border bg-muted md:aspect-[3/4]">
            <iframe title="Mappa Giannino Bistrot Cafè" src={mapsEmbed} className="absolute inset-0 h-full w-full" style={{ border: 0 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </div>
      </div>
    </div>
  );
}

type ProductFormState = {
  name: string;
  description: string;
  price: string;
  category_id: string;
  sort_order: number;
  visible: boolean;
};

type CategoryFormState = {
  section: Section;
  name: string;
  description: string;
  schedule: string;
  parent_id: string;
  sort_order: number;
  visible: boolean;
};

type ContactItemFormState = {
  label: string;
  value: string;
  note: string;
  href: string;
  icon: string;
  visible: boolean;
};

function AdminPage() {
  const [logged, setLogged] = useState(isAdminLoggedIn);
  const [username, setUsername] = useState(ADMIN_USERNAME);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeSection, setActiveSection] = useState<Section>('menu');
  const [tab, setTab] = useState<'products' | 'categories' | 'contacts'>('products');
  const [searchOpen, setSearchOpen] = useState(false);
  const [dbVersion, setDbVersion] = useState(0);

  const db = useMemo(() => getDb(), [dbVersion]);
  const sectionCategories = useMemo(
    () => flattenCategoriesForAdmin(db.categories.filter((category) => category.section === activeSection)),
    [activeSection, db.categories],
  );
  const categoryIds = useMemo(() => new Set(sectionCategories.map((category) => category.id)), [sectionCategories]);
  const sectionProducts = useMemo(
    () => db.products.filter((product) => categoryIds.has(product.category_id)).sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
    [categoryIds, db.products],
  );

  const refresh = () => setDbVersion((value) => value + 1);

  if (!logged) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm border border-border bg-card p-8">
          <div className="mb-8 text-center">
            <h1 className="font-serif text-2xl text-foreground">Area Riservata</h1>
            <p className="mt-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">Accesso amministratore</p>
          </div>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (adminLogin(username, password)) {
                setLogged(true);
                setLoginError('');
              } else {
                setLoginError('Credenziali non valide. Riprova.');
              }
            }}
          >
            <AdminField label="Utente">
              <input value={username} onChange={(event) => setUsername(event.target.value)} className="admin-input" autoComplete="username" />
            </AdminField>
            <AdminField label="Password">
              <input value={password} onChange={(event) => setPassword(event.target.value)} className="admin-input" type="password" autoComplete="current-password" />
            </AdminField>
            {loginError && <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loginError}</p>}
            <button className="w-full rounded-md bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90">Accedi</button>
            <p className="text-center text-xs text-muted-foreground">Credenziali demo: <strong>{ADMIN_USERNAME}</strong> / <strong>{ADMIN_PASSWORD}</strong></p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-12">
      <div className="mb-4 flex justify-end gap-2">
        <button onClick={() => { window.history.pushState({}, '', '/'); setDbVersion((v) => v + 1); }} className="admin-outline-button">Sito</button>
        <button onClick={() => { adminLogout(); setLogged(false); }} className="admin-outline-button"><LogOut className="mr-1 h-4 w-4" /> Esci</button>
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-serif text-2xl text-foreground">Pannello Admin</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {tab === 'contacts' ? 'Gestione contatti' : 'Gestione catalogo'}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {tab === 'contacts'
              ? 'Modifica indirizzo, mappa e voci informative mostrate nella pagina Contatti.'
              : 'Modifica prodotti e categorie mostrati nelle pagine menù, caffetteria, drink e vini.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setSearchOpen(true)} className="admin-icon-button" title="Cerca" aria-label="Cerca"><Search className="h-4 w-4" /></button>
          <button onClick={() => { resetDb(); refresh(); }} className="admin-outline-button">Reset</button>
        </div>
      </div>

      <SearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        categories={db.categories}
        products={db.products}
        onJumpToCategory={(category) => { setActiveSection(category.section); setTab('categories'); setSearchOpen(false); }}
        onJumpToProduct={(product, section) => { setActiveSection(section); setTab('products'); setSearchOpen(false); window.dispatchEvent(new CustomEvent('edit-product', { detail: product })); }}
      />

      {tab !== 'contacts' && <div className="mb-6 flex flex-wrap items-center gap-4">
        <span className="text-xs uppercase tracking-widest text-muted-foreground">Sezione</span>
        {(Object.keys(sectionLabels) as Section[]).map((section) => (
          <button key={section} onClick={() => setActiveSection(section)} className={`rounded-md border px-3 py-2 text-sm transition ${activeSection === section ? 'border-foreground bg-foreground text-background' : 'border-border bg-background hover:border-accent hover:text-accent'}`}>
            {sectionLabels[section]}
          </button>
        ))}
      </div>}

      <div className="mb-6 inline-flex rounded-md bg-muted p-1">
        <button onClick={() => setTab('products')} className={`rounded-sm px-4 py-2 text-sm font-medium ${tab === 'products' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Prodotti</button>
        <button onClick={() => setTab('categories')} className={`rounded-sm px-4 py-2 text-sm font-medium ${tab === 'categories' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Categorie</button>
        <button onClick={() => setTab('contacts')} className={`rounded-sm px-4 py-2 text-sm font-medium ${tab === 'contacts' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Contatti</button>
      </div>

      {tab === 'products' ? (
        <ProductsManager products={sectionProducts} categories={sectionCategories} onChange={refresh} />
      ) : tab === 'categories' ? (
        <CategoriesManager activeSection={activeSection} categories={sectionCategories} onChange={refresh} />
      ) : (
        <ContactsManager onChange={refresh} />
      )}
    </div>
  );
}

function AdminField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[10px] uppercase tracking-[0.24em] text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2 text-sm">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-[oklch(0.74_0.09_70)]" />
    </label>
  );
}

function DialogShell({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6">
      <button className="absolute inset-0 bg-black/45" aria-label="Chiudi finestra" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-background p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="font-serif text-2xl text-foreground">{title}</h2>
          <button onClick={onClose} className="admin-icon-button" aria-label="Chiudi"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function catLabel(categories: Category[], id: string) {
  const category = categories.find((item) => item.id === id);
  if (!category) return '—';
  const parent = category.parent_id ? categories.find((item) => item.id === category.parent_id) : null;
  return parent ? `${parent.name} › ${category.name}` : category.name;
}

function categoriesInPageOrder(categories: Category[]) {
  const roots = categories
    .filter((category) => category.parent_id === null)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  return roots.flatMap((root) => [
    root,
    ...categories
      .filter((category) => category.parent_id === root.id)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
  ]);
}

function flattenCategoriesForAdmin(categories: Category[]) {
  const roots = categories
    .filter((category) => category.parent_id === null)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  const result: Category[] = [];
  roots.forEach((root) => {
    result.push(root);
    categories
      .filter((category) => category.parent_id === root.id)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      .forEach((child) => result.push(child));
  });
  return result;
}

function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [removed] = next.splice(from, 1);
  next.splice(to, 0, removed);
  return next;
}

function OrderButtons({ index, total, onMove }: { index: number; total: number; onMove: (direction: -1 | 1) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <button className="admin-order-button" disabled={index === 0} onClick={() => onMove(-1)} title="Sposta su" aria-label="Sposta su">
        <ChevronUp className="h-4 w-4" />
      </button>
      <button className="admin-order-button" disabled={index === total - 1} onClick={() => onMove(1)} title="Sposta giù" aria-label="Sposta giù">
        <ChevronDown className="h-4 w-4" />
      </button>
    </div>
  );
}

function CategoryDialog({ activeSection, categories, category, onClose, onSaved }: { activeSection: Section; categories: Category[]; category: Category | null; onClose: () => void; onSaved: () => void }) {
  const emptyForm: CategoryFormState = { section: activeSection, name: '', description: '', schedule: '', parent_id: '', sort_order: categories.length, visible: true };
  const [form, setForm] = useState<CategoryFormState>(category ? { section: category.section, name: category.name, description: category.description ?? '', schedule: category.schedule ?? '', parent_id: category.parent_id ?? '', sort_order: category.sort_order, visible: category.visible } : emptyForm);

  return (
    <DialogShell title={category ? 'Modifica categoria' : 'Nuova categoria'} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!form.name.trim()) return;
          const input: CategoryInput = { ...form, name: form.name.trim(), description: form.description.trim() || null, schedule: form.schedule.trim() || null, parent_id: form.parent_id || null, sort_order: Number(form.sort_order), visible: form.visible };
          upsertCategory(input, category?.id);
          onSaved();
        }}
      >
        <AdminField label="Sezione">
          <select value={form.section} onChange={(event) => setForm({ ...form, section: event.target.value as Section, parent_id: '' })} className="admin-input">
            {(Object.keys(sectionLabels) as Section[]).map((section) => <option key={section} value={section}>{sectionLabels[section]}</option>)}
          </select>
        </AdminField>
        <AdminField label="Nome categoria">
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="admin-input" required />
        </AdminField>
        <AdminField label="Sottocategoria di">
          <select value={form.parent_id} onChange={(event) => setForm({ ...form, parent_id: event.target.value })} className="admin-input">
            <option value="">Categoria principale</option>
            {categories.filter((item) => item.id !== category?.id && item.parent_id === null).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </AdminField>
        <AdminField label="Descrizione / nota">
          <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="admin-input min-h-20" />
        </AdminField>
        <div className="grid grid-cols-2 gap-3">
          <AdminField label="Orario">
            <input value={form.schedule} onChange={(event) => setForm({ ...form, schedule: event.target.value })} className="admin-input" />
          </AdminField>
          <AdminField label="Ordine">
            <input value={form.sort_order} onChange={(event) => setForm({ ...form, sort_order: Number(event.target.value) })} className="admin-input" type="number" />
          </AdminField>
        </div>
        <ToggleField label="Visibile al pubblico" checked={form.visible} onChange={(checked) => setForm({ ...form, visible: checked })} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="admin-outline-button">Annulla</button>
          <button className="admin-primary-button">Salva</button>
        </div>
      </form>
    </DialogShell>
  );
}

function ProductDialog({ categories, product, defaultCategoryId, onClose, onSaved }: { categories: Category[]; product: Product | null; defaultCategoryId: string; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<ProductFormState>({ name: product?.name ?? '', description: product?.description ?? '', price: product?.price ?? '', category_id: product?.category_id ?? defaultCategoryId, sort_order: product?.sort_order ?? 0, visible: product?.visible ?? true });
  const orderedCategories = categoriesInPageOrder(categories);

  return (
    <DialogShell title={product ? 'Modifica prodotto' : 'Nuovo prodotto'} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!form.name.trim() || !form.category_id) return;
          const input: ProductInput = { ...form, name: form.name.trim(), description: form.description.trim() || null, price: form.price.trim() || null, sort_order: Number(form.sort_order), visible: form.visible, available: true };
          upsertProduct(input, product?.id);
          onSaved();
        }}
      >
        <AdminField label="Nome prodotto">
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="admin-input" required />
        </AdminField>
        <AdminField label="Categoria">
          <select value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value })} className="admin-input" required>
            {orderedCategories.map((category) => <option key={category.id} value={category.id}>{category.parent_id ? '↳ ' : ''}{category.name}</option>)}
          </select>
        </AdminField>
        <AdminField label="Descrizione">
          <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="admin-input min-h-20" />
        </AdminField>
        <div className="grid grid-cols-2 gap-3">
          <AdminField label="Prezzo">
            <input value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} className="admin-input" placeholder="8,50" />
          </AdminField>
          <AdminField label="Ordine">
            <input value={form.sort_order} onChange={(event) => setForm({ ...form, sort_order: Number(event.target.value) })} className="admin-input" type="number" />
          </AdminField>
        </div>
        <div>
          <ToggleField label="Visibile" checked={form.visible} onChange={(checked) => setForm({ ...form, visible: checked })} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="admin-outline-button">Annulla</button>
          <button className="admin-primary-button">Salva</button>
        </div>
      </form>
    </DialogShell>
  );
}

function CategoriesManager({ activeSection, categories, onChange }: { activeSection: Section; categories: Category[]; onChange: () => void }) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const roots = categories.filter((category) => category.parent_id === null);
  const childrenOf = (id: string) => categories.filter((category) => category.parent_id === id).sort((a, b) => a.sort_order - b.sort_order);

  const moveCategory = (list: Category[], index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const ordered = moveItem(list, index, target);
    reorderCategories(ordered.map((item) => item.id));
    onChange();
  };

  const renderRow = (category: Category, list: Category[], index: number, isChild = false) => (
    <div key={category.id} className="flex items-center gap-3 border-b border-border px-1 py-3 last:border-b-0">
      <OrderButtons index={index} total={list.length} onMove={(direction) => moveCategory(list, index, direction)} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{isChild && <span className="text-muted-foreground">↳ </span>}{category.name}</p>
        {category.schedule && <p className="text-xs text-muted-foreground">{category.schedule}</p>}
      </div>
      <button className="admin-icon-button" onClick={() => { upsertCategory({ ...category, visible: !category.visible }, category.id); onChange(); }} title={category.visible ? 'Nascondi' : 'Mostra'}>
        {category.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
      </button>
      <button className="admin-icon-button" onClick={() => setEditing(category)}><Pencil className="h-4 w-4" /></button>
      <button className="admin-icon-button text-red-700" onClick={() => { if (confirm('Eliminare la categoria? Verranno eliminati anche prodotti e sotto-categorie associati.')) { deleteCategory(category.id); onChange(); } }}><Trash2 className="h-4 w-4" /></button>
    </div>
  );

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button onClick={() => setCreating(true)} className="admin-primary-button"><Plus className="mr-1 h-4 w-4" /> Nuova categoria</button>
      </div>
      {categories.length === 0 ? <p className="italic text-muted-foreground">Nessuna categoria.</p> : (
        <div className="border-y border-border">
          {roots.map((category, index) => (
            <div key={category.id}>
              {renderRow(category, roots, index)}
              {childrenOf(category.id).length > 0 && <div className="ml-6 border-l border-border pl-3">{childrenOf(category.id).map((child, childIndex) => renderRow(child, childrenOf(category.id), childIndex, true))}</div>}
            </div>
          ))}
        </div>
      )}
      {(editing || creating) && <CategoryDialog activeSection={activeSection} categories={categories} category={editing} onClose={() => { setEditing(null); setCreating(false); }} onSaved={() => { setEditing(null); setCreating(false); onChange(); }} />}
    </div>
  );
}

function ProductsManager({ products, categories, onChange }: { products: Product[]; categories: Category[]; onChange: () => void }) {
  const [filterCat, setFilterCat] = useState('__all__');
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const filtered = filterCat === '__all__' ? products : products.filter((product) => product.category_id === filterCat);
  const orderedCategories = categoriesInPageOrder(categories);
  const visibleGroupIds = orderedCategories
    .map((category) => category.id)
    .filter((categoryId) => filtered.some((product) => product.category_id === categoryId));

  useEffect(() => {
    const handler = (event: Event) => {
      setEditing((event as CustomEvent<Product>).detail);
      setCreating(false);
    };
    window.addEventListener('edit-product', handler);
    return () => window.removeEventListener('edit-product', handler);
  }, []);

  const moveProduct = (list: Product[], index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const ordered = moveItem(list, index, target);
    reorderProducts(ordered.map((item) => item.id));
    onChange();
  };

  return (
    <div>
      {categories.length === 0 ? <p className="italic text-muted-foreground">Crea prima almeno una categoria nella scheda Categorie.</p> : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <AdminField label="Filtra per categoria">
              <select value={filterCat} onChange={(event) => setFilterCat(event.target.value)} className="admin-input w-[280px]">
                <option value="__all__">Tutte</option>
                {orderedCategories.map((category) => <option key={category.id} value={category.id}>{catLabel(categories, category.id)}</option>)}
              </select>
            </AdminField>
            <button onClick={() => setCreating(true)} className="admin-primary-button"><Plus className="mr-1 h-4 w-4" /> Nuovo prodotto</button>
          </div>
          {filtered.length === 0 ? <p className="italic text-muted-foreground">Nessun prodotto.</p> : (
            <div className="space-y-6">
              {visibleGroupIds.map((catId) => (
                <div key={catId}>
                  {filterCat === '__all__' && <p className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">{catLabel(categories, catId)}</p>}
                  <div className="border-y border-border">
                    {filtered.filter((product) => product.category_id === catId).map((product, index, group) => (
                      <div key={product.id} className="flex items-center gap-3 border-b border-border px-1 py-3 last:border-b-0">
                        <OrderButtons index={index} total={group.length} onMove={(direction) => moveProduct(group, index, direction)} />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground">{product.name}{product.price && <span className="ml-3 tabular-nums text-accent">€ {product.price}</span>}</p>
                          {product.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{product.description}</p>}
                        </div>
                        <button className="admin-icon-button" onClick={() => { upsertProduct({ ...product, visible: !product.visible }, product.id); onChange(); }}>{product.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}</button>
                        <button className="admin-icon-button" onClick={() => setEditing(product)}><Pencil className="h-4 w-4" /></button>
                        <button className="admin-icon-button text-red-700" onClick={() => { if (confirm('Eliminare il prodotto?')) { deleteProduct(product.id); onChange(); } }}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {(editing || creating) && <ProductDialog categories={categories} product={editing} defaultCategoryId={filterCat !== '__all__' ? filterCat : categories[0]?.id ?? ''} onClose={() => { setEditing(null); setCreating(false); }} onSaved={() => { setEditing(null); setCreating(false); onChange(); }} />}
    </div>
  );
}

function ContactItemDialog({ item, nextSortOrder, onClose, onSaved }: { item: ContactItemRecord | null; nextSortOrder: number; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<ContactItemFormState>({ label: item?.label ?? '', value: item?.value ?? '', note: item?.note ?? '', href: item?.href ?? '', icon: item?.icon ?? 'Info', visible: item?.visible ?? true });

  return (
    <DialogShell title={item ? 'Modifica voce di contatto' : 'Nuova voce di contatto'} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!form.value.trim()) return;
          upsertContactItem({ label: form.label.trim(), value: form.value.trim(), note: form.note.trim() || null, href: form.href.trim() || null, icon: form.icon, visible: form.visible, sort_order: item?.sort_order ?? nextSortOrder }, item?.id);
          onSaved();
        }}
      >
        <AdminField label="Etichetta">
          <input value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} className="admin-input" placeholder="Telefono, Email, Orari…" />
        </AdminField>
        <AdminField label="Valore">
          <input value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} className="admin-input" required placeholder="0921 995719" />
        </AdminField>
        <AdminField label="Nota piccola opzionale">
          <textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} className="admin-input min-h-20 text-xs leading-relaxed" placeholder="Testo mostrato sotto al valore con font più piccolo" />
        </AdminField>
        <AdminField label="Link opzionale">
          <input value={form.href} onChange={(event) => setForm({ ...form, href: event.target.value })} className="admin-input" placeholder="tel:..., mailto:..., https://..." />
        </AdminField>
        <AdminField label="Icona">
          <select value={form.icon} onChange={(event) => setForm({ ...form, icon: event.target.value })} className="admin-input">
            {contactIconOptions.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
          </select>
        </AdminField>
        <ToggleField label="Visibile" checked={form.visible} onChange={(checked) => setForm({ ...form, visible: checked })} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="admin-outline-button">Annulla</button>
          <button className="admin-primary-button">Salva</button>
        </div>
      </form>
    </DialogShell>
  );
}

function ContactsManager({ onChange }: { onChange: () => void }) {
  const [{ contactInfo, contactItems }, setContacts] = useState(getContactsFromDb);
  const [infoForm, setInfoForm] = useState<ContactInfoRecord>(contactInfo);
  const [editing, setEditing] = useState<ContactItemRecord | null>(null);
  const [creating, setCreating] = useState(false);

  const refreshContacts = () => {
    const next = getContactsFromDb();
    setContacts(next);
    setInfoForm(next.contactInfo);
    onChange();
  };

  const updateInfo = <K extends keyof ContactInfoRecord>(key: K, value: ContactInfoRecord[K]) => {
    setInfoForm((current) => ({ ...current, [key]: value }));
  };

  const moveContactItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= contactItems.length) return;
    const ordered = moveItem(contactItems, index, target).map((item, orderIndex) => ({ ...item, sort_order: orderIndex }));
    setContacts((current) => ({ ...current, contactItems: ordered }));
    reorderContactItems(ordered.map((item) => item.id));
    onChange();
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(320px,560px)_1fr]">
      <section className="space-y-4">
        <div>
          <h2 className="font-serif text-2xl text-foreground">Indirizzo e dati principali</h2>
          <p className="mt-1 text-sm text-muted-foreground">Modifica ogni informazione usata nella pagina Contatti e nella mappa.</p>
        </div>
        <div className="grid gap-4">
          <AdminField label="Indirizzo riga 1"><input value={infoForm.address_line1} onChange={(event) => updateInfo('address_line1', event.target.value)} className="admin-input" /></AdminField>
          <AdminField label="Indirizzo riga 2"><input value={infoForm.address_line2} onChange={(event) => updateInfo('address_line2', event.target.value)} className="admin-input" /></AdminField>
          <AdminField label="Pin mappa Google"><input value={infoForm.maps_pin_address} onChange={(event) => updateInfo('maps_pin_address', event.target.value)} className="admin-input" /></AdminField>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Telefono"><input value={infoForm.phone ?? ''} onChange={(event) => updateInfo('phone', event.target.value)} className="admin-input" /></AdminField>
            <AdminField label="Email"><input value={infoForm.email ?? ''} onChange={(event) => updateInfo('email', event.target.value)} className="admin-input" /></AdminField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Instagram handle"><input value={infoForm.instagram_handle ?? ''} onChange={(event) => updateInfo('instagram_handle', event.target.value)} className="admin-input" /></AdminField>
            <AdminField label="Instagram URL"><input value={infoForm.instagram_url ?? ''} onChange={(event) => updateInfo('instagram_url', event.target.value)} className="admin-input" /></AdminField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Orari principali"><input value={infoForm.schedule_main ?? ''} onChange={(event) => updateInfo('schedule_main', event.target.value)} className="admin-input" /></AdminField>
            <AdminField label="Nota orari"><input value={infoForm.schedule_note ?? ''} onChange={(event) => updateInfo('schedule_note', event.target.value)} className="admin-input" /></AdminField>
          </div>
        </div>
        <div className="flex justify-end">
          <button onClick={() => { updateContactInfo(infoForm); refreshContacts(); }} className="admin-primary-button">Salva dati principali</button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-foreground">Voci di contatto</h2>
            <p className="mt-1 text-sm text-muted-foreground">Usa le frecce per riordinare. Puoi aggiungere telefono, social, orari o qualsiasi nuova info.</p>
          </div>
          <button onClick={() => setCreating(true)} className="admin-primary-button"><Plus className="mr-1 h-4 w-4" /> Nuova voce</button>
        </div>

        <div className="border-y border-border">
          {contactItems.map((item, index) => {
            const Icon = iconMap[item.icon] ?? Info;
            return (
              <div key={item.id} className="flex items-center gap-3 border-b border-border px-1 py-3 last:border-b-0">
                <OrderButtons index={index} total={contactItems.length} onMove={(direction) => moveContactItem(index, direction)} />
                <Icon className="h-4 w-4 text-accent" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{item.value}</p>
                  {item.note && <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{item.note}</p>}
                  <p className="truncate text-xs text-muted-foreground">{item.label || '—'} · {item.icon}{item.href ? ` · ${item.href}` : ''} · {item.visible ? 'visibile' : 'nascosta'}</p>
                </div>
                <button className="admin-icon-button" title={item.visible ? 'Rendi non visibile' : 'Rendi visibile'} aria-label={item.visible ? 'Rendi non visibile' : 'Rendi visibile'} onClick={() => { upsertContactItem({ ...item, visible: !item.visible }, item.id); refreshContacts(); }}>{item.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}</button>
                <button className="admin-icon-button" title="Modifica" aria-label="Modifica" onClick={() => setEditing(item)}><Pencil className="h-4 w-4" /></button>
                <button className="admin-icon-button text-red-700" title="Elimina" aria-label="Elimina" onClick={() => { if (confirm('Eliminare questa voce di contatto?')) { deleteContactItem(item.id); refreshContacts(); } }}><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      </section>
      {(editing || creating) && <ContactItemDialog item={editing} nextSortOrder={contactItems.length} onClose={() => { setEditing(null); setCreating(false); }} onSaved={() => { setEditing(null); setCreating(false); refreshContacts(); }} />}
    </div>
  );
}

function SearchDialog({ open, onOpenChange, categories, products, onJumpToCategory, onJumpToProduct }: { open: boolean; onOpenChange: (open: boolean) => void; categories: Category[]; products: Product[]; onJumpToCategory: (category: Category) => void; onJumpToProduct: (product: Product, section: Section) => void }) {
  const [query, setQuery] = useState('');
  if (!open) return null;
  const q = query.trim().toLowerCase();
  const matchedCategories = q ? categories.filter((category) => category.name.toLowerCase().includes(q)) : [];
  const matchedProducts = q ? products.filter((product) => product.name.toLowerCase().includes(q)) : [];
  const sectionOfProduct = (product: Product) => categories.find((category) => category.id === product.category_id)?.section ?? 'menu';
  const breadcrumb = (category: Category) => `${sectionLabels[category.section]} › ${catLabel(categories, category.id)}`;

  return (
    <DialogShell title="Cerca nel catalogo" onClose={() => onOpenChange(false)}>
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome di categoria, sotto-categoria o prodotto…" className="admin-input pl-9" />
        </div>
        <div className="max-h-[60vh] overflow-y-auto">
          {!q ? <p className="text-sm italic text-muted-foreground">Inizia a digitare per cercare.</p> : matchedCategories.length === 0 && matchedProducts.length === 0 ? <p className="text-sm italic text-muted-foreground">Nessun risultato.</p> : (
            <div className="space-y-6">
              {matchedCategories.length > 0 && <div><p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Categorie e sotto-categorie ({matchedCategories.length})</p><ul className="divide-y divide-border border-y border-border">{matchedCategories.map((category) => <li key={category.id}><button onClick={() => onJumpToCategory(category)} className="w-full px-1 py-2 text-left transition hover:bg-accent/10"><p className="font-medium">{category.name}</p><p className="text-xs text-muted-foreground">{breadcrumb(category)}{!category.visible && ' · nascosta'}</p></button></li>)}</ul></div>}
              {matchedProducts.length > 0 && <div><p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Prodotti ({matchedProducts.length})</p><ul className="divide-y divide-border border-y border-border">{matchedProducts.map((product) => { const category = categories.find((item) => item.id === product.category_id); return <li key={product.id}><button onClick={() => onJumpToProduct(product, sectionOfProduct(product))} className="w-full px-1 py-2 text-left transition hover:bg-accent/10"><p className="font-medium">{product.name}{product.price && <span className="ml-2 text-accent">€ {product.price}</span>}</p><p className="text-xs text-muted-foreground">{category ? breadcrumb(category) : 'Categoria rimossa'}{!product.visible && ' · nascosto'}</p></button></li>; })}</ul></div>}
            </div>
          )}
        </div>
      </div>
    </DialogShell>
  );
}

export default App;
