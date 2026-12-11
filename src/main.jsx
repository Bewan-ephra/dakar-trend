import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BarChart3, BadgePercent, Check, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, CircleUserRound, Clock3, CreditCard, Eye, Filter,
  Grid2X2, Heart, HelpCircle, Home, LayoutDashboard, LogOut, MapPin, Menu, MessageCircle,
  Minus, MoreHorizontal, Package, PanelLeftClose, PanelLeftOpen, Plus, RotateCcw, Search,
  ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles, Star, Store, Tags,
  Trash2, Truck, UserCheck, UsersRound, Wrench, X, Zap
} from 'lucide-react'
import { categories, formatPrice, products } from './data/products'
import { createOrder, deleteProduct, fetchCatalog, fetchCategories, fetchCustomers, fetchDashboard, fetchOrders, fetchSiteContent, getCurrentUser, logoutAdmin, requireDepositForPhone, saveProduct, saveSiteContent, updateOrder, uploadProductImage } from './lib/api'
import { checkPaymentRule, deletePaymentRule, fetchPaymentRules, updatePaymentRule } from './lib/risk'
import './styles.css'

const navCategories = ['Femme', 'Homme', 'Enfant', 'Chaussures', 'Bijoux', 'Montres', 'Audio']
const ADMIN_PATH = `/${(import.meta.env.VITE_ADMIN_PATH || 'gestion-privee').replace(/^\/+|\/+$/g, '')}`
const ADMIN_LOGIN_PATH = `${ADMIN_PATH}/connexion`
const heroSlides = [
  { eyebrow: 'DROP 01 / 2026', title: 'Le style qui\narrive avant toi.', copy: 'Nouveaux looks, prix doux. Jusqu’à -50% sur une sélection qui part vite.', cta: 'Shopper la sélection', filter: 'Vêtements', image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1600&q=90&auto=format&fit=crop', tone: 'coral' },
  { eyebrow: 'FLASH WEEK', title: 'Les bons plans\nne patientent pas.', copy: 'Des pièces repérées, des quantités limitées et la livraison à Dakar dès 2 000 FCFA.', cta: 'Voir les ventes flash', filter: 'Tout', image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1600&q=90&auto=format&fit=crop', tone: 'ink' },
  { eyebrow: 'TERANGA EDIT', title: 'Ton quotidien,\nmais en mieux.', copy: 'Mode, bijoux et tech : tout ce qu’il faut pour upgrader ton panier.', cta: 'Explorer Dakar Trend', filter: 'Tout', image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&q=90&auto=format&fit=crop', tone: 'sand' },
]
const defaultSiteContent = { heroTitle: 'Le style qui arrive avant toi.', heroCopy: 'Nouveaux looks, prix doux. Jusqu’à -50% sur une sélection qui part vite.', heroImage: heroSlides[0].image, flashTitle: 'Flash Week — jusqu’à -50%', flashCopy: 'Des pièces repérées, des quantités limitées et la livraison à Dakar dès 2 000 FCFA.', flashImage: heroSlides[1].image }
const defaultHomeSections = ['Ventes flash', 'Nouveautés', 'Meilleures ventes', 'Bons plans à petit prix']
const normalizeHomeSections = sections => (Array.isArray(sections) ? sections : defaultHomeSections).map(section => typeof section === 'string' ? { title: section, image: '', product_ids: [] } : { title: section?.title || 'Nouvelle section', image: section?.image || '', product_ids: Array.isArray(section?.product_ids) ? section.product_ids.map(String) : [] })
const sectionTitle = section => typeof section === 'string' ? section : section?.title || ''
const readStored = (key, fallback) => { try { const value = window.localStorage.getItem(key); if (!value) return fallback; const parsed = JSON.parse(value); return Array.isArray(fallback) ? (Array.isArray(parsed) ? parsed : fallback) : { ...fallback, ...(parsed && typeof parsed === 'object' ? parsed : {}) } } catch { return fallback } }

const money = (value) => formatPrice(value)

function App() {
  const [path, setPath] = useState(window.location.pathname || '/')
  const [cart, setCart] = useState([])
  const [favorites, setFavorites] = useState([])
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('Tout')
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [orderResult, setOrderResult] = useState(null)
  const [adminSection, setAdminSection] = useState('dashboard')
  const [catalogProducts, setCatalogProducts] = useState(products)
  const [adminAccess, setAdminAccess] = useState('idle')
  const [siteContent, setSiteContent] = useState(() => readStored('dakartend-site-content', { ...defaultSiteContent, sections: defaultHomeSections }))
  const [cookieConsent, setCookieConsent] = useState(() => window.localStorage.getItem('dakartend-cookie-consent'))

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    const metadata = {
      '/': ['Dakar Trend — Les looks qui partent vite', 'Mode, bijoux et tech tendance livrés à Dakar. Paiement à la livraison et retrait showroom.'],
      '/catalogue': ['Catalogue Dakar Trend — Mode, bijoux et tech', 'Découvrez les produits Dakar Trend : mode, chaussures, bijoux et accessoires livrés à Dakar.'],
      '/a-propos': ['À propos de Dakar Trend', 'Découvrez Dakar Trend, une boutique en ligne de mode, bijoux et tech pensée pour Dakar.'],
      '/contact': ['Contact Dakar Trend', 'Contactez Dakar Trend pour une question sur une taille, une livraison ou une commande.'],
      '/faq': ['FAQ Dakar Trend — Questions fréquentes', 'Les réponses sur la livraison, le paiement à la livraison, les échanges et les commandes Dakar Trend.'],
      '/cgv': ['Conditions générales de vente — Dakar Trend', 'Consultez les conditions applicables aux commandes passées sur Dakar Trend.'],
      '/confidentialite': ['Politique de confidentialité — Dakar Trend', 'Découvrez comment Dakar Trend utilise et protège vos données personnelles.'],
      '/retours': ['Retours et échanges — Dakar Trend', 'Consultez les règles de retour et d’échange des commandes Dakar Trend.'],
    }
    const [title, description] = metadata[path] || ['Page introuvable — Dakar Trend', 'La page demandée n’existe pas sur Dakar Trend.']
    const privateRoute = path === ADMIN_PATH || path === ADMIN_LOGIN_PATH
    const unknownRoute = !metadata[path] && !path.startsWith('/produit/')
    document.title = privateRoute ? 'Back office — Dakar Trend' : title
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    document.querySelector('meta[name="robots"]')?.setAttribute('content', privateRoute || unknownRoute ? 'noindex,nofollow' : 'index,follow')
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title)
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description)
    const origin = import.meta.env.VITE_PUBLIC_SITE_URL?.replace(/\/$/, '')
    let canonical = document.querySelector('link[rel="canonical"]')
    if (origin && !privateRoute && !unknownRoute) {
      if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical) }
      canonical.href = `${origin}${path === '/' ? '' : path}`
    } else canonical?.remove()
  }, [path])

  useEffect(() => {
    let active = true
    fetchCatalog().then(items => { if (active) setCatalogProducts(items) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    fetchSiteContent().then(remote => {
      if (!active) return
      setSiteContent(current => ({
        ...current,
        heroTitle: remote.hero_title || current.heroTitle,
        heroCopy: remote.hero_copy || current.heroCopy,
        heroImage: remote.hero_image || current.heroImage,
        flashTitle: remote.flash_title || current.flashTitle,
        flashCopy: remote.flash_copy || current.flashCopy,
        flashImage: remote.flash_image || current.flashImage,
        sections: remote.sections || current.sections || defaultHomeSections,
      }))
    }).catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (cookieConsent !== 'accepted') return
    const src = import.meta.env.VITE_ANALYTICS_SCRIPT_URL
    const domain = import.meta.env.VITE_ANALYTICS_DOMAIN
    if (!src || !domain || document.querySelector('script[data-dakar-analytics]')) return
    const script = document.createElement('script')
    script.src = src
    script.defer = true
    script.dataset.domain = domain
    script.dataset.dakarAnalytics = 'true'
    document.head.appendChild(script)
  }, [cookieConsent])

  useEffect(() => {
    if (path !== ADMIN_PATH) { setAdminAccess('idle'); return undefined }
    let active = true
    setAdminAccess('checking')
    getCurrentUser().then(user => {
      if (user) setAdminAccess('authenticated')
      else window.location.href = ADMIN_LOGIN_PATH
    }).catch(() => {
      if (active) {
        setAdminAccess('error')
        window.setTimeout(() => { window.location.href = ADMIN_LOGIN_PATH }, 250)
      }
    })
    return () => { active = false }
  }, [path])

  const navigate = (nextPath) => {
    const cleanPath = nextPath.split('?')[0]
    window.history.pushState({}, '', nextPath)
    setPath(cleanPath)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (cleanPath !== '/catalogue') setActiveCategory('Tout')
  }

  const notify = (message) => {
    setToast(message)
    window.clearTimeout(window.__dakartendToast)
    window.__dakartendToast = window.setTimeout(() => setToast(''), 2600)
  }

  const addToCart = (product, options = {}) => {
    setCart((current) => {
      const key = `${product.id}-${options.size || ''}-${options.color || ''}`
      const existing = current.find(item => item.key === key)
      if (existing) return current.map(item => item.key === key ? { ...item, quantity: Math.min(item.quantity + (options.quantity || 1), product.stock) } : item)
      return [...current, { key, product, quantity: options.quantity || 1, size: options.size || product.sizes[0], color: options.color || product.colors[0] }]
    })
    notify(`${product.name} ajouté au panier`)
    setCartOpen(true)
  }

  const updateQuantity = (key, delta) => {
    setCart(current => current.map(item => item.key === key ? { ...item, quantity: Math.max(1, Math.min(item.quantity + delta, item.product.stock)) } : item))
  }

  const removeFromCart = (key) => setCart(current => current.filter(item => item.key !== key))

  const toggleFavorite = (product) => {
    setFavorites(current => current.includes(product.id) ? current.filter(id => id !== product.id) : [...current, product.id])
    notify(favorites.includes(product.id) ? 'Retiré des favoris' : 'Ajouté aux favoris')
  }

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const cartTotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0)
  const favoriteProducts = catalogProducts.filter(product => favorites.includes(product.id))
  const routeProduct = path.startsWith('/produit/') ? catalogProducts.find(product => product.id === path.split('/').pop()) : null

  const selectCategory = (category) => {
    setActiveCategory(category)
    navigate('/catalogue')
  }

  const renderPage = () => {
    if (path === ADMIN_PATH) return adminAccess === 'authenticated' ? <AdminPage section={adminSection} setSection={setAdminSection} navigate={navigate} notify={notify} catalogProducts={catalogProducts} setCatalogProducts={setCatalogProducts} siteContent={siteContent} setSiteContent={setSiteContent} /> : <section className="container info-page"><span className="kicker">BACK OFFICE</span><h1>{adminAccess === 'error' ? 'Connexion nécessaire' : 'Vérification de la session…'}</h1><p>{adminAccess === 'error' ? 'La session a expiré. Redirection vers la connexion administrateur…' : 'Vérification de vos accès administrateur.'}</p><button className="button button-coral" onClick={() => { window.location.href = ADMIN_LOGIN_PATH }}>Se connecter</button></section>
    if (path === '/catalogue') return <CataloguePage products={catalogProducts} activeCategory={activeCategory} setActiveCategory={setActiveCategory} search={search} setSearch={setSearch} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} />
    if (path === '/favoris') return <FavoritesPage products={favoriteProducts} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} />
    if (path === '/panier') return <CartPage cart={cart} updateQuantity={updateQuantity} removeFromCart={removeFromCart} cartTotal={cartTotal} navigate={navigate} />
    if (path === '/checkout') return <CheckoutPage cart={cart} cartTotal={cartTotal} setCart={setCart} orderPlaced={orderPlaced} setOrderPlaced={setOrderPlaced} orderResult={orderResult} setOrderResult={setOrderResult} navigate={navigate} notify={notify} />
    if (path === '/compte') return <AccountPage navigate={navigate} notify={notify} />
    if (routeProduct) return <ProductPage product={routeProduct} products={catalogProducts} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} />
    if (path !== '/') return <InfoPage path={path} navigate={navigate} />
    return <HomePage products={catalogProducts} content={siteContent} selectCategory={selectCategory} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} />
  }

  if (path === ADMIN_LOGIN_PATH) return <AdminLoginPage onSuccess={() => navigate(ADMIN_PATH)} />

  return (
    <div className="app-shell">
      <AnnouncementBar />
      <Header path={path} search={search} setSearch={setSearch} navigate={navigate} cartCount={cartCount} favoriteCount={favorites.length} selectCategory={selectCategory} />
      <main>{renderPage()}</main>
      <Footer navigate={navigate} />
      <MobileNav path={path} navigate={navigate} cartCount={cartCount} favoriteCount={favorites.length} />
      <CartDrawer open={cartOpen} setOpen={setCartOpen} cart={cart} updateQuantity={updateQuantity} removeFromCart={removeFromCart} cartTotal={cartTotal} navigate={navigate} />
      <button className="whatsapp-float" aria-label="Écrire sur WhatsApp" onClick={() => notify('WhatsApp : +221 77 000 00 00')}><MessageCircle size={21} /><span>Besoin d’aide ?</span></button>
      <button className="back-top" aria-label="Retour en haut" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={18} /></button>
      {!cookieConsent && <CookieBanner onChoice={choice => { window.localStorage.setItem('dakartend-cookie-consent', choice); setCookieConsent(choice) }} />}
      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  )
}

function CookieBanner({ onChoice }) {
  const openPrivacy = () => { window.history.pushState({}, '', '/confidentialite'); window.dispatchEvent(new PopStateEvent('popstate')) }
  return <aside className="cookie-banner" aria-label="Consentement aux cookies"><div><b>Confidentialité</b><p>Dakar Trend utilise les cookies nécessaires au fonctionnement du site. Les mesures d’audience restent désactivées sans votre accord.</p><button className="text-link" onClick={openPrivacy}>Lire la politique de confidentialité</button></div><div className="cookie-actions"><button className="button button-outline" onClick={() => onChoice('refused')}>Refuser</button><button className="button button-coral" onClick={() => onChoice('accepted')}>Accepter</button></div></aside>
}

function AdminLoginPage({ onSuccess }) {
  const [email, setEmail] = useState('admin@dakartend.sn')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.message || payload.errors?.email?.[0] || 'Identifiants administrateur incorrects.')
      onSuccess()
    } catch (submitError) {
      setError(submitError.message || 'Connexion impossible. Vérifiez que le serveur Laravel est démarré.')
    } finally {
      setLoading(false)
    }
  }

  return <main className="admin-login-page"><form className="admin-login-card" onSubmit={submit}>
    <span className="kicker">DAKAR TREND / BACK OFFICE</span>
    <h1>Connexion administrateur</h1>
    <p>Connectez-vous pour consulter les commandes et gérer la boutique.</p>
    {error && <div className="admin-login-error" role="alert">{error}</div>}
    <label htmlFor="admin-email">Email</label>
    <input id="admin-email" type="email" value={email} onChange={event => setEmail(event.target.value)} required autoComplete="username" />
    <label htmlFor="admin-password">Mot de passe</label>
    <input id="admin-password" type="password" value={password} onChange={event => setPassword(event.target.value)} required autoComplete="current-password" />
    <button className="button button-coral admin-login-submit" type="submit" disabled={loading}>{loading ? 'Connexion…' : 'Se connecter'}</button>
  </form></main>
}

function AnnouncementBar() {
  return <div className="announcement"><div className="announcement-track"><span><Truck size={14} /> Livraison à Dakar dès 2 000 FCFA</span><span><Zap size={14} /> Paiement Wave & Orange Money</span><span><Store size={14} /> Retrait gratuit au showroom</span><span><ShieldCheck size={14} /> Échange sous 7 jours</span><span><Truck size={14} /> Livraison à Dakar dès 2 000 FCFA</span></div></div>
}

function Header({ path, search, setSearch, navigate, cartCount, favoriteCount, selectCategory }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const submitSearch = (event) => {
    event.preventDefault()
    navigate('/catalogue')
  }
  return <>
    <header className="site-header">
      <div className="header-main container">
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Ouvrir le menu">{menuOpen ? <X /> : <Menu />}</button>
        <button className="brand" onClick={() => navigate('/')} aria-label="Dakar Trend accueil"><span className="brand-mark">DT<span>•</span></span><span className="brand-copy">Dakar <b>Trend</b><small>DAKAR / ONLINE</small></span></button>
        <form className="search-form" onSubmit={submitSearch}><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher une pièce, une vibe..." /><kbd>⌘ K</kbd></form>
        <div className="header-actions">
          <button className="icon-action" onClick={() => navigate('/compte')}><CircleUserRound size={20} /><span>Compte</span></button>
          <button className="icon-action" onClick={() => navigate('/favoris')}><span className="icon-badge"><Heart size={20} />{favoriteCount > 0 && <b>{favoriteCount}</b>}</span><span>Favoris</span></button>
          <button className="icon-action" onClick={() => navigate('/panier')}><span className="icon-badge"><ShoppingBag size={20} />{cartCount > 0 && <b>{cartCount}</b>}</span><span>Panier</span></button>
        </div>
      </div>
      <div className={`category-bar ${menuOpen ? 'open' : ''}`}><div className="container category-scroll"><button className={path === '/' ? 'active' : ''} onClick={() => navigate('/')}>Accueil</button>{navCategories.map(category => <button key={category} onClick={() => selectCategory(category === 'Audio' ? 'Audio & accessoires' : category)}>{category}</button>)}<button className="promo-link" onClick={() => selectCategory('Tout')}><BadgePercent size={15} /> Promos</button></div></div>
    </header>
  </>
}

function HomePage({ products, content, selectCategory, addToCart, favorites, toggleFavorite, navigate }) {
  const [slide, setSlide] = useState(0)
  useEffect(() => { const timer = window.setInterval(() => setSlide(current => (current + 1) % heroSlides.length), 5600); return () => window.clearInterval(timer) }, [])
  const sections = normalizeHomeSections(content.sections)
  const flash = products.filter(p => p.isFlash).slice(0, 5)
  const fresh = products.filter(p => p.badge === 'Nouveau').slice(0, 5)
  const best = products.filter(p => p.badge === 'Best-seller').slice(0, 5)
  const deals = products.filter(p => p.price < 15000).slice(0, 5)
  const productsForSection = (index, fallback) => {
    const ids = sections[index]?.product_ids || []
    return ids.length ? ids.map(id => products.find(product => String(product.id) === String(id))).filter(Boolean).slice(0, 5) : fallback
  }
  const customSections = sections.slice(4).filter(section => section.product_ids?.length)
  return <>
    <section className="hero container">
      <div className={`hero-main tone-${heroSlides[slide].tone}`} style={{ backgroundImage: `linear-gradient(90deg, rgba(13,13,15,.87) 0%, rgba(13,13,15,.45) 48%, rgba(13,13,15,.06) 100%), url(${slide === 0 ? content.heroImage || heroSlides[slide].image : slide === 1 ? content.flashImage || heroSlides[slide].image : heroSlides[slide].image})` }}>
        <div className="hero-content"><span className="eyebrow">{heroSlides[slide].eyebrow}</span><h1>{(slide === 0 ? content.heroTitle : heroSlides[slide].title).split('\n').map((line, i) => <React.Fragment key={`${line}-${i}`}>{i > 0 && <br />}{line}</React.Fragment>)}</h1><p>{slide === 0 ? content.heroCopy : heroSlides[slide].copy}</p><button className="button button-light" onClick={() => selectCategory(heroSlides[slide].filter)}>{heroSlides[slide].cta}<ArrowRight size={16} /></button></div>
        <div className="hero-dots">{heroSlides.map((item, index) => <button key={item.eyebrow} className={index === slide ? 'active' : ''} onClick={() => setSlide(index)} aria-label={`Slide ${index + 1}`} />)}</div>
        <div className="hero-count">0{slide + 1}<span>/ 03</span></div>
      </div>
      <div className="hero-side"><button className="editorial-card editorial-order" onClick={() => navigate('/contact')}><span>PERSONNALISE</span><strong>Sur<br />commande</strong><ArrowUpRight /></button><button className="editorial-card editorial-browse" onClick={() => navigate('/catalogue')}><span>LA SÉLECTION DT</span><strong>Parcourir<br />les produits</strong><ArrowUpRight /></button></div>
    </section>
    <section className="trust-strip"><div className="container trust-items"><span><Truck /> Livraison rapide à Dakar <small>en 24–48h</small></span><span><Store /> Retrait showroom <small>gratuit aux Almadies</small></span><span><ShieldCheck /> Paiement sécurisé <small>Wave, Orange Money</small></span><span><RotateCcw /> Échanges faciles <small>sous 7 jours</small></span></div></section>
    <FlashCountdown products={productsForSection(0, flash)} coverImage={content.sections?.[0]?.image} title={content.flashTitle} copy={content.flashCopy} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} />
    <ProductRail title={sectionTitle(content.sections?.[1]) || 'Nouveautés'} coverImage={content.sections?.[1]?.image} kicker="DROP FRESH" products={productsForSection(1, fresh)} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} action="Voir tout" />
    <CategoryTiles selectCategory={selectCategory} />
    <ProductRail title={sectionTitle(content.sections?.[2]) || 'Meilleures ventes'} coverImage={content.sections?.[2]?.image} kicker="VU SUR DAKAR" products={productsForSection(2, best)} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} action="Les best-sellers" dark />
    <ProductRail title={sectionTitle(content.sections?.[3]) || 'Bons plans à petit prix'} coverImage={content.sections?.[3]?.image} kicker="MOINS DE 15 000 FCFA" products={productsForSection(3, deals)} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} action="Tout à petit prix" />
    {customSections.map(section => { const index = sections.indexOf(section); return <ProductRail key={`${section.title}-${index}`} title={section.title} coverImage={section.image} kicker="SÉLECTION DAKAR TREND" products={productsForSection(index, [])} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} action="Voir tout" /> })}
    <section className="story-banner container"><div><span className="eyebrow">Dakar Trend / Studio</span><h2>Pas besoin d’attendre<br /><em>pour être remarquable.</em></h2><p>Une sélection pensée pour ton quotidien, tes envies et ton budget. Choisis ton rythme : livraison, retrait, ou commande personnalisée.</p><button className="button button-dark" onClick={() => navigate('/a-propos')}>Notre histoire <ArrowRight size={16} /></button></div><div className="story-stamp">DT<br /><small>TERANGA<br />EDIT</small></div></section>
  </>
}

function FlashCountdown({ products, coverImage, title, copy, addToCart, favorites, toggleFavorite, navigate }) {
  return <section className="section container flash-section"><div className="section-head"><div className="section-heading-with-image">{coverImage && <img className="section-cover-image" src={coverImage} alt="" />}<div><span className="kicker"><Zap size={14} /> LIVE NOW</span><h2>{title || 'Ventes flash'}</h2><p>{copy || 'Les quantités ne sont pas timides. Ton panier non plus.'}</p></div></div><div className="countdown"><span>Se termine dans</span><b>08</b><i>:</i><b>42</b><i>:</i><b>17</b></div><button className="text-link" onClick={() => navigate('/catalogue')}>Tout voir <ArrowRight size={16} /></button></div><div className="flash-pills"><span><span className="pulse-dot" /> Offre active</span><span>Jusqu’à -50%</span><span>Stock limité</span></div><div className="flash-products">{products.map(product => <ProductCard key={product.id} product={product} addToCart={addToCart} isFavorite={favorites.includes(product.id)} toggleFavorite={toggleFavorite} navigate={navigate} />)}</div></section>
}

function ProductRail({ title, coverImage, kicker, products, addToCart, favorites, toggleFavorite, navigate, action, dark = false }) {
  return <section className={`section container product-section ${dark ? 'section-dark' : ''}`}><div className="section-head"><div className="section-heading-with-image">{coverImage && <img className="section-cover-image" src={coverImage} alt="" />}<div><span className="kicker">{kicker}</span><h2>{title}</h2></div></div><button className="text-link" onClick={() => navigate('/catalogue')}>{action} <ArrowRight size={16} /></button></div><div className="product-rail">{products.map(product => <ProductCard key={product.id} product={product} addToCart={addToCart} isFavorite={favorites.includes(product.id)} toggleFavorite={toggleFavorite} navigate={navigate} />)}</div></section>
}

function CategoryTiles({ selectCategory }) {
  const tileData = [
    ['Vêtements', 'Le look en premier', 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=900&q=85&auto=format&fit=crop'],
    ['Chaussures', 'Marche comme tu veux', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85&auto=format&fit=crop'],
    ['Bijoux', 'Le détail qui change tout', 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=900&q=85&auto=format&fit=crop'],
    ['Tech', 'Ton quotidien, chargé', 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=900&q=85&auto=format&fit=crop'],
  ]
  return <section className="section container categories-section"><div className="section-head"><div><span className="kicker">SHOP PAR UNIVERS</span><h2>Top catégories</h2></div><span className="section-note">Choisis ta vibe <Sparkles size={15} /></span></div><div className="category-tiles">{tileData.map(([name, tagline, image]) => <button className="category-tile" key={name} onClick={() => selectCategory(name === 'Tech' ? 'Audio & accessoires' : name)} style={{ backgroundImage: `linear-gradient(180deg, rgba(10,10,10,.02), rgba(10,10,10,.77)), url(${image})` }}><span>{tagline}</span><strong>{name}</strong><ArrowUpRight /></button>)}</div></section>
}

function ProductCard({ product, addToCart, isFavorite, toggleFavorite, navigate }) {
  return <article className="product-card" onClick={() => navigate(`/produit/${product.id}`)}><div className="product-image-wrap"><img src={product.image} alt={product.name} loading="lazy" /><div className="product-badges"><span className={product.badge === 'Petit prix' ? 'badge badge-green' : 'badge'}>{product.badge}</span>{product.discount > 20 && <span className="discount-badge">-{product.discount}%</span>}</div><button className={`favorite-button ${isFavorite ? 'is-favorite' : ''}`} onClick={(event) => { event.stopPropagation(); toggleFavorite(product) }} aria-label="Ajouter aux favoris"><Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} /></button><button className="quick-add" onClick={(event) => { event.stopPropagation(); addToCart(product) }} aria-label="Ajouter rapidement au panier"><Plus size={18} /></button></div><div className="product-info"><div className="product-meta"><span>{product.category}</span><span>{product.stock < 8 ? 'Stock limité' : 'En stock'}</span></div><h3>{product.name}</h3><div className="rating"><span className="stars">{'★'.repeat(Math.round(product.rating))}</span><span>{product.rating}</span><small>({product.reviews})</small></div><div className="price-row"><strong>{money(product.price)}</strong><del>{money(product.oldPrice)}</del></div></div></article>
}

function CataloguePage({ products, activeCategory, setActiveCategory, search, setSearch, addToCart, favorites, toggleFavorite, navigate }) {
  const [sort, setSort] = useState('recommended')
  const [visible, setVisible] = useState(12)
  const [mobileFilters, setMobileFilters] = useState(false)
  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim()
    const result = products.filter(product => (activeCategory === 'Tout' || product.category === activeCategory || (activeCategory === 'Femme' && product.category === 'Vêtements') || (activeCategory === 'Homme' && product.category === 'Vêtements') || (activeCategory === 'Enfant' && product.category === 'Vêtements') || (activeCategory === 'Chaussures' && product.category === 'Chaussures') || (activeCategory === 'Audio' && product.category === 'Audio & accessoires')) && (!query || `${product.name} ${product.category}`.toLowerCase().includes(query)))
    return [...result].sort((a, b) => sort === 'price-up' ? a.price - b.price : sort === 'price-down' ? b.price - a.price : sort === 'new' ? (b.badge === 'Nouveau') - (a.badge === 'Nouveau') : b.rating - a.rating)
  }, [products, activeCategory, search, sort])
  const filterButtons = ['Tout', 'Vêtements', 'Chaussures', 'Bijoux', 'Montres', 'Audio & accessoires']
  return <section className="catalogue-page container"><div className="breadcrumbs"><button onClick={() => navigate('/')}>Accueil</button><ChevronRight size={14} /><span>Catalogue</span></div><div className="catalogue-head"><div><span className="kicker">SHOP THE DROP</span><h1>{activeCategory === 'Tout' ? 'Tous les produits' : activeCategory}</h1><p>{filtered.length} pièces sélectionnées pour toi</p></div><button className="button button-outline mobile-filter-button" onClick={() => setMobileFilters(true)}><SlidersHorizontal size={16} /> Filtres</button></div><div className="catalogue-layout"><aside className={`filters ${mobileFilters ? 'mobile-open' : ''}`}><div className="filter-mobile-head"><b>Filtrer par</b><button onClick={() => setMobileFilters(false)}><X size={19} /></button></div><div className="filter-group"><span className="filter-label">Catégories</span>{filterButtons.map(item => <button key={item} className={activeCategory === item ? 'filter-option active' : 'filter-option'} onClick={() => { setActiveCategory(item); setVisible(12); setMobileFilters(false) }}>{item}<small>{item === 'Tout' ? products.length : products.filter(p => p.category === item).length}</small></button>)}</div><div className="filter-group"><span className="filter-label">Prix</span><div className="price-inputs"><input placeholder="Min" /><span>—</span><input placeholder="Max" /></div><div className="range-line"><span /><i /><span /></div></div><div className="filter-group"><span className="filter-label">Disponibilité</span><label className="check-row"><input type="checkbox" defaultChecked /> En stock <small>39</small></label><label className="check-row"><input type="checkbox" /> Promotions <small>28</small></label></div><div className="filter-tip"><Sparkles size={17} /><b>Besoin d’aide ?</b><p>Notre équipe peut te conseiller par WhatsApp.</p><button onClick={() => setMobileFilters(false)}>Écrire à l’équipe <ArrowRight size={14} /></button></div></aside><div className="catalogue-results"><div className="catalogue-toolbar"><span><b>{filtered.length}</b> résultats</span><div className="sort-select"><span>Trier par</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Recommandés</option><option value="new">Nouveautés</option><option value="price-up">Prix croissant</option><option value="price-down">Prix décroissant</option><option value="popular">Popularité</option></select><ChevronDown size={15} /></div></div>{filtered.length === 0 ? <div className="empty-state"><Search size={34} /><h3>Aucune pièce trouvée</h3><p>Essaie avec un autre mot-clé ou retire un filtre.</p><button className="button button-dark" onClick={() => { setSearch(''); setActiveCategory('Tout') }}>Réinitialiser</button></div> : <><div className="product-grid">{filtered.slice(0, visible).map(product => <ProductCard key={product.id} product={product} addToCart={addToCart} isFavorite={favorites.includes(product.id)} toggleFavorite={toggleFavorite} navigate={navigate} />)}</div>{visible < filtered.length && <button className="load-more" onClick={() => setVisible(value => value + 12)}>Voir plus de produits <ArrowDownIcon /></button>}</>}</div></div></section>
}

function ArrowDownIcon() { return <ChevronDown size={17} /> }

function ProductPage({ product, products, addToCart, favorites, toggleFavorite, navigate }) {
  const [selectedImage, setSelectedImage] = useState(0)
  const [size, setSize] = useState(product.sizes[0])
  const [color, setColor] = useState(product.colors[0])
  const [quantity, setQuantity] = useState(1)
  const [detailsOpen, setDetailsOpen] = useState('description')
  const similar = products.filter(item => item.category === product.category && item.id !== product.id).slice(0, 4)
  return <section className="product-page container"><div className="breadcrumbs"><button onClick={() => navigate('/catalogue')}>Catalogue</button><ChevronRight size={14} /><span>{product.name}</span></div><div className="product-detail"><div className="product-gallery"><div className="thumbs">{product.gallery.map((image, index) => <button className={selectedImage === index ? 'active' : ''} key={image} onClick={() => setSelectedImage(index)}><img src={image} alt={`${product.name} vue ${index + 1}`} /></button>)}</div><div className="main-product-image"><img src={product.gallery[selectedImage]} alt={product.name} /><span className="zoom-hint"><Eye size={15} /> survolez pour zoomer</span></div></div><div className="product-detail-copy"><div className="product-meta"><span>{product.category}</span><span className="stock-live"><span /> {product.stock} en stock</span></div><h1>{product.name}</h1><div className="detail-rating"><span className="stars">★★★★★</span><b>{product.rating}</b><button>{product.reviews} avis</button><span className="ref">Réf. {product.id}</span></div><div className="detail-price"><strong>{money(product.price)}</strong><del>{money(product.oldPrice)}</del><span>-{product.discount}%</span></div><p className="detail-description">{product.description}</p><div className="variant-block"><div className="variant-head"><b>Couleur</b><span>{color}</span></div><div className="color-options">{product.colors.map(item => <button key={item} title={item} className={color === item ? 'active' : ''} onClick={() => setColor(item)}><span style={{ background: colorValue(item) }} /></button>)}</div></div><div className="variant-block"><div className="variant-head"><b>{product.kind === 'shoes' ? 'Pointure' : product.kind === 'clothing' ? 'Taille' : 'Format'}</b>{product.kind === 'clothing' && <button className="size-guide">Guide des tailles</button>}</div><div className="size-options">{product.sizes.map(item => <button key={item} className={size === item ? 'active' : ''} onClick={() => setSize(item)}>{item}</button>)}</div></div><div className="purchase-row"><div className="quantity-control"><button onClick={() => setQuantity(value => Math.max(1, value - 1))}><Minus size={16} /></button><b>{quantity}</b><button onClick={() => setQuantity(value => Math.min(product.stock, value + 1))}><Plus size={16} /></button></div><button className="button button-coral add-product" onClick={() => addToCart(product, { size, color, quantity })}>Ajouter au panier <Plus size={17} /></button><button className={`heart-detail ${favorites.includes(product.id) ? 'active' : ''}`} onClick={() => toggleFavorite(product)}><Heart fill={favorites.includes(product.id) ? 'currentColor' : 'none'} /></button></div><div className="detail-benefits"><span><Truck size={18} /><b>Livraison Dakar</b><small>24–48h</small></span><span><Store size={18} /><b>Retrait showroom</b><small>gratuit</small></span><span><ShieldCheck size={18} /><b>Paiement local</b><small>Wave / OM</small></span></div></div></div><div className="product-tabs"><div className="tabs-nav"><button className={detailsOpen === 'description' ? 'active' : ''} onClick={() => setDetailsOpen('description')}>Description</button><button className={detailsOpen === 'specs' ? 'active' : ''} onClick={() => setDetailsOpen('specs')}>Détails & composition</button><button className={detailsOpen === 'reviews' ? 'active' : ''} onClick={() => setDetailsOpen('reviews')}>Avis clients <span>{product.reviews}</span></button></div><div className="tab-content">{detailsOpen === 'description' && <p>{product.description} Cette pièce est vérifiée par notre équipe avant expédition. Pour toute question sur la coupe, écris-nous directement sur WhatsApp.</p>}{detailsOpen === 'specs' && <div className="spec-list">{product.specs.map(spec => <span key={spec}><Check size={15} /> {spec}</span>)}</div>}{detailsOpen === 'reviews' && <div className="reviews-summary"><div><strong>{product.rating}</strong><span className="stars">★★★★★</span><small>Basé sur {product.reviews} avis</small></div><button className="button button-outline">Écrire un avis</button></div>}</div></div><ProductRail title="Tu pourrais aimer" kicker="À PORTÉE DE CLIC" products={similar} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} navigate={navigate} action="Voir plus" /></section>
}

function colorValue(color) {
  return { Noir: '#161619', 'Rose poudré': '#e8b7bd', Écru: '#e9dfcb', Blanc: '#f6f6f4', Rose: '#fa7893', Doré: '#d7a94f', Argenté: '#ccd1d8', Acier: '#88909a', Or: '#d7a94f', Argent: '#c8cbd1' }[color] || '#ff3b5c'
}

function CartDrawer({ open, setOpen, cart, updateQuantity, removeFromCart, cartTotal, navigate }) {
  const shippingLeft = Math.max(0, 50000 - cartTotal)
  return <div className={`drawer-layer ${open ? 'open' : ''}`}><div className="drawer-backdrop" onClick={() => setOpen(false)} /><aside className="cart-drawer"><div className="drawer-head"><div><span className="kicker">TON PANIER</span><h2>{cart.length} article{cart.length > 1 ? 's' : ''}</h2></div><button onClick={() => setOpen(false)}><X /></button></div>{cart.length === 0 ? <div className="drawer-empty"><ShoppingBag size={42} /><h3>Ton panier est vide</h3><p>Il y a sûrement une pièce qui t’attend quelque part.</p><button className="button button-dark" onClick={() => { setOpen(false); navigate('/catalogue') }}>Découvrir les produits</button></div> : <><div className="free-shipping">{shippingLeft > 0 ? <>Plus que <b>{money(shippingLeft)}</b> pour la livraison offerte</> : <><CheckCircle2 size={15} /> Livraison offerte débloquée</>}</div><div className="drawer-items">{cart.map(item => <div className="drawer-item" key={item.key}><img src={item.product.image} alt={item.product.name} /><div className="drawer-item-copy"><b>{item.product.name}</b><small>{item.color} · {item.size}</small><strong>{money(item.product.price)}</strong><div className="mini-quantity"><button onClick={() => updateQuantity(item.key, -1)}><Minus size={13} /></button><span>{item.quantity}</span><button onClick={() => updateQuantity(item.key, 1)}><Plus size={13} /></button></div></div><button className="remove-item" onClick={() => removeFromCart(item.key)}><Trash2 size={15} /></button></div>)}</div><div className="drawer-foot"><div className="drawer-total"><span>Sous-total</span><strong>{money(cartTotal)}</strong></div><small>Livraison calculée à l’étape suivante</small><button className="button button-coral full-width" onClick={() => { setOpen(false); navigate('/checkout') }}>Passer la commande <ArrowRight size={17} /></button><button className="continue-shopping" onClick={() => setOpen(false)}>Continuer mes achats</button></div></>}</aside></div>
}

function CartPage({ cart, updateQuantity, removeFromCart, cartTotal, navigate }) {
  return <section className="cart-page container"><div className="breadcrumbs"><button onClick={() => navigate('/')}>Accueil</button><ChevronRight size={14} /><span>Panier</span></div><div className="page-title-row"><div><span className="kicker">RÉCAP EXPRESS</span><h1>Ton panier</h1></div><span>{cart.length} ligne{cart.length > 1 ? 's' : ''}</span></div>{cart.length === 0 ? <div className="empty-page"><ShoppingBag size={45} /><h2>Ton panier attend son premier coup de cœur.</h2><button className="button button-dark" onClick={() => navigate('/catalogue')}>Parcourir les produits <ArrowRight size={16} /></button></div> : <div className="cart-layout"><div className="cart-list"><div className="cart-alert"><Truck size={18} /><span><b>Livraison offerte</b> dès 50 000 FCFA à Dakar</span></div>{cart.map(item => <div className="cart-line" key={item.key}><img src={item.product.image} alt={item.product.name} /><div className="cart-line-copy"><span>{item.product.category}</span><h3>{item.product.name}</h3><p>{item.color} · {item.size}</p><button onClick={() => removeFromCart(item.key)}><Trash2 size={14} /> Retirer</button></div><div className="cart-line-actions"><strong>{money(item.product.price * item.quantity)}</strong><div className="quantity-control"><button onClick={() => updateQuantity(item.key, -1)}><Minus size={15} /></button><b>{item.quantity}</b><button onClick={() => updateQuantity(item.key, 1)}><Plus size={15} /></button></div></div></div>)}</div><OrderSummary cartTotal={cartTotal} navigate={navigate} /></div>}</section>
}

function OrderSummary({ cartTotal, navigate }) {
  return <aside className="order-summary"><h2>Résumé de commande</h2><div><span>Sous-total</span><b>{money(cartTotal)}</b></div><div><span>Livraison</span><b>{cartTotal >= 50000 ? 'Offerte' : '2 000 FCFA'}</b></div><hr /><div className="summary-total"><span>Total estimé</span><strong>{money(cartTotal + (cartTotal >= 50000 ? 0 : 2000))}</strong></div><button className="button button-coral full-width" onClick={() => navigate('/checkout')}>Continuer <ArrowRight size={17} /></button><div className="secure-note"><ShieldCheck size={15} /> Paiement sécurisé et données protégées</div></aside>
}

function CheckoutPage({ cart, cartTotal, setCart, orderPlaced, setOrderPlaced, orderResult, setOrderResult, navigate, notify }) {
  const [mode, setMode] = useState('delivery')
  const [payment, setPayment] = useState('cod')
  const [form, setForm] = useState({ firstName: '', lastName: '', address: '', city: 'Dakar', phone: '', website: '' })
  const [error, setError] = useState('')
  const [paymentRule, setPaymentRule] = useState(null)
  const update = (key, value) => setForm(current => ({ ...current, [key]: value }))
  useEffect(() => {
    const phone = form.phone.trim()
    if (phone.replace(/\D/g, '').length < 8) { setPaymentRule(null); return undefined }
    const timer = setTimeout(() => checkPaymentRule(phone).then(result => { setPaymentRule(result); if (result.requires_deposit) setPayment('wave') }).catch(() => setPaymentRule(null)), 450)
    return () => clearTimeout(timer)
  }, [form.phone])
  const submit = async (event) => {
    event.preventDefault()
    if (!cart.length) return navigate('/catalogue')
    const required = mode === 'pickup' ? ['firstName', 'lastName', 'phone'] : ['firstName', 'lastName', 'address', 'city', 'phone']
    const missing = required.find(key => !form[key].trim())
    if (missing) { setError('Complète les champs obligatoires pour continuer.'); return }
    setError('')
    try {
      const result = await createOrder({ first_name: form.firstName, last_name: form.lastName, phone: form.phone, delivery_mode: mode, address: mode === 'delivery' ? form.address : null, city: mode === 'delivery' ? form.city : null, payment_method: payment, website_url: form.website, items: cart.map(item => ({ product_id: item.product.backendId || item.product.id, quantity: item.quantity, size: item.size, color: item.color })) })
      setOrderResult(result.order); setOrderPlaced(true); setCart([]); notify('Commande enregistrée')
    } catch (submissionError) { setError(submissionError.message || 'Impossible d’enregistrer la commande.') }
  }
  if (orderPlaced) return <section className="checkout-page container"><div className="success-page"><div className="success-icon"><CheckCircle2 size={42} /></div><span className="kicker">MERCI POUR TA CONFIANCE</span><h1>Commande confirmée.</h1><p>{orderResult?.payment_method === 'cod' ? <>Tu paieras <b>à la réception</b> de ta commande. Notre équipe te recontactera sur WhatsApp pour confirmer la livraison.</> : <>Ton lien de paiement pour l’acompte de 50 % sera envoyé par WhatsApp au <b>{form.phone}</b>.</>}</p><div className="success-card"><div><span>Référence</span><b>{orderResult?.reference || 'En cours de génération'}</b></div><div><span>{orderResult?.payment_method === 'cod' ? 'Paiement' : 'Acompte'}</span><b>{orderResult?.payment_method === 'cod' ? 'À la livraison' : money(orderResult?.deposit_amount || 0)}</b></div><div><span>Statut</span><b className="status-pill green">Commande enregistrée</b></div></div><button className="button button-dark" onClick={() => { setOrderPlaced(false); navigate('/') }}>Retourner à l’accueil <ArrowRight size={16} /></button></div></section>
  return <section className="checkout-page container"><div className="breadcrumbs"><button onClick={() => navigate('/panier')}>Panier</button><ChevronRight size={14} /><span>Paiement</span></div><div className="checkout-head"><div><span className="kicker">DERNIÈRE ÉTAPE</span><h1>Finaliser la commande</h1></div><span className="checkout-secure"><ShieldCheck size={16} /> Checkout sécurisé</span></div><form className="checkout-layout" onSubmit={submit}><div className="checkout-form"><div className="checkout-card"><div className="card-title"><span>01</span><div><h2>Contact</h2><p>Nous te contacterons sur WhatsApp pour confirmer la livraison.</p></div></div><div className="form-grid"><Field label="Prénom" value={form.firstName} onChange={value => update('firstName', value)} required /><Field label="Nom" value={form.lastName} onChange={value => update('lastName', value)} required /><Field label="Téléphone WhatsApp" value={form.phone} onChange={value => update('phone', value)} placeholder="+221 77 000 00 00" required wide /></div><label className="anti-spam-field" aria-hidden="true">Site web<input tabIndex="-1" autoComplete="off" value={form.website} onChange={event => update('website', event.target.value)} /></label></div><div className="checkout-card"><div className="card-title"><span>02</span><div><h2>Mode de réception</h2><p>Choisis ce qui te convient le mieux.</p></div></div><div className="delivery-options"><button type="button" className={mode === 'delivery' ? 'delivery-option active' : 'delivery-option'} onClick={() => setMode('delivery')}><Truck /><span><b>Expédier ma commande</b><small>À partir de 2 000 FCFA · 24–48h</small></span><Check size={17} /></button><button type="button" className={mode === 'pickup' ? 'delivery-option active' : 'delivery-option'} onClick={() => setMode('pickup')}><Store /><span><b>Retrait au showroom</b><small>Gratuit · Almadies, Dakar</small></span><Check size={17} /></button></div>{mode === 'delivery' && <div className="form-grid address-grid"><Field label="Adresse de livraison" value={form.address} onChange={value => update('address', value)} placeholder="Quartier, rue, repère..." required wide /><Field label="Ville" value={form.city} onChange={value => update('city', value)} required /></div>}{mode === 'pickup' && <div className="pickup-note"><MapPin size={17} /><span>Showroom Dakar Trend<br /><small>Route des Almadies, Dakar · Lun–Sam 10h–19h</small></span></div>}</div><div className="checkout-card"><div className="card-title"><span>03</span><div><h2>Paiement</h2><p>Le paiement à la livraison est proposé par défaut.</p></div></div>{paymentRule?.requires_deposit && <div className="payment-rule-alert">Ce numéro doit régler un acompte de 50 % avant livraison. Choisis Wave ou Orange Money.</div>}<div className="payment-options"><button type="button" disabled={paymentRule?.requires_deposit} className={payment === 'cod' ? 'payment-option active' : 'payment-option'} onClick={() => setPayment('cod')}><span className="payment-logo cod">↓</span><span><b>Paiement à la livraison</b><small>Tu paies quand tu reçois ta commande</small></span><Check size={17} /></button><button type="button" className={payment === 'wave' ? 'payment-option active' : 'payment-option'} onClick={() => setPayment('wave')}><span className="payment-logo wave">W</span><span><b>Wave</b><small>Acompte de 50 % par lien WhatsApp</small></span><Check size={17} /></button><button type="button" className={payment === 'orange' ? 'payment-option active' : 'payment-option'} onClick={() => setPayment('orange')}><span className="payment-logo orange">OM</span><span><b>Orange Money</b><small>Acompte de 50 % par lien WhatsApp</small></span><Check size={17} /></button></div><button type="button" className="how-pay"><HelpCircle size={16} /> Un client peut être soumis à un acompte <ArrowRight size={14} /></button></div>{error && <div className="form-error"><Wrench size={16} /> {error}</div>}<button type="submit" className="button button-coral checkout-submit">Confirmer la commande <ArrowRight size={18} /></button></div><OrderSummary cartTotal={cartTotal} navigate={navigate} /></form></section>
}

function Field({ label, value, onChange, placeholder = '', required = false, wide = false }) { return <label className={`field ${wide ? 'wide' : ''}`}><span>{label} {required && <i>*</i>}</span><input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} required={required} /></label> }

function FavoritesPage({ products, addToCart, favorites, toggleFavorite, navigate }) {
  return <section className="favorites-page container"><div className="breadcrumbs"><button onClick={() => navigate('/')}>Accueil</button><ChevronRight size={14} /><span>Favoris</span></div><div className="page-title-row"><div><span className="kicker">TES COUPS DE CŒUR</span><h1>Favoris</h1></div><span>{products.length} pièce{products.length > 1 ? 's' : ''}</span></div>{products.length ? <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} addToCart={addToCart} isFavorite={favorites.includes(product.id)} toggleFavorite={toggleFavorite} navigate={navigate} />)}</div> : <div className="empty-page"><Heart size={45} /><h2>Pas encore de favoris.</h2><p>Appuie sur le cœur des pièces qui te font de l’œil.</p><button className="button button-dark" onClick={() => navigate('/catalogue')}>Explorer la sélection <ArrowRight size={16} /></button></div>}</section>
}

function AccountPage({ navigate, notify }) {
  const [section, setSection] = useState('profile')
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('Awa Ndiaye')
  const [phone, setPhone] = useState('+221 77 000 00 00')
  const selectSection = (value) => setSection(value)
  return <section className="account-page container"><div className="breadcrumbs"><button onClick={() => navigate('/')}>Accueil</button><ChevronRight size={14} /><span>Mon compte</span></div><div className="account-hero"><div className="avatar">AN</div><div><span className="kicker">BIENVENUE À NOUVEAU</span><h1>{name}</h1><p>awa.ndiaye@email.com · Membre depuis mars 2026</p></div><button className="button button-outline" onClick={() => setEditing(value => !value)}><Wrench size={15} /> {editing ? 'Fermer' : 'Modifier le profil'}</button></div>{editing && <div className="account-edit-card"><div className="form-grid"><Field label="Nom complet" value={name} onChange={setName} /><Field label="Téléphone WhatsApp" value={phone} onChange={setPhone} /></div><button className="button button-coral" onClick={() => { setEditing(false); notify('Profil mis à jour') }}>Enregistrer les modifications <Check size={16} /></button></div>}<div className="account-layout"><aside className="account-nav"><button className={section === 'profile' ? 'active' : ''} onClick={() => selectSection('profile')}><CircleUserRound size={17} /> Profil</button><button className={section === 'orders' ? 'active' : ''} onClick={() => selectSection('orders')}><Package size={17} /> Mes commandes <span>3</span></button><button className={section === 'addresses' ? 'active' : ''} onClick={() => selectSection('addresses')}><MapPin size={17} /> Mes adresses</button><button className={section === 'favorites' ? 'active' : ''} onClick={() => navigate('/favoris')}><Heart size={17} /> Mes favoris</button><button onClick={() => notify('Vous êtes déjà connecté(e) à cet espace')}><LogOut size={17} /> Se déconnecter</button></aside><div className="account-content">{section === 'orders' ? <><div className="account-section-head"><div><span className="kicker">HISTORIQUE</span><h2>Mes commandes</h2></div></div><div className="order-history-card"><div className="order-history-top"><div><b>Commande #DT-2026-1008</b><span>12 octobre 2026 · 2 articles</span></div><span className="status-pill purple">Expédiée</span></div><div className="order-timeline"><TimelineItem label="En attente" done /><TimelineItem label="Confirmée" done /><TimelineItem label="Expédiée" done active /><TimelineItem label="Livrée" /></div><div className="order-history-foot"><span>Montant total <b>44 900 FCFA</b></span><button className="button button-outline" onClick={() => notify('Détail de la commande DT-2026-1008')}>Détails de la commande</button></div></div></> : section === 'addresses' ? <><div className="account-section-head"><div><span className="kicker">ADRESSES</span><h2>Mes adresses</h2></div><button className="button button-outline" onClick={() => notify('Formulaire d’adresse ouvert')}>Ajouter une adresse <Plus size={15} /></button></div><div className="account-info-grid"><div><MapPin size={20} /><b>Adresse principale</b><p>Route des Almadies, Dakar</p><button className="text-link" onClick={() => notify('Modification de l’adresse')}>Modifier <ArrowRight size={15} /></button></div></div></> : <><div className="account-section-head"><div><span className="kicker">DERNIÈRES COMMANDES</span><h2>Suivre mes commandes</h2></div><button className="text-link" onClick={() => selectSection('orders')}>Voir tout <ArrowRight size={15} /></button></div><div className="order-history-card"><div className="order-history-top"><div><b>Commande #DT-2026-1008</b><span>12 octobre 2026 · 2 articles</span></div><span className="status-pill purple">Expédiée</span></div><div className="order-timeline"><TimelineItem label="En attente" done /><TimelineItem label="Confirmée" done /><TimelineItem label="Expédiée" done active /><TimelineItem label="Livrée" /></div><div className="order-history-foot"><span>Montant total <b>44 900 FCFA</b></span><button className="button button-outline" onClick={() => selectSection('orders')}>Détails de la commande</button></div></div><div className="account-section-head compact"><div><span className="kicker">POUR TOI</span><h2>Infos pratiques</h2></div></div><div className="account-info-grid"><div><Truck size={20} /><b>Livraison suivie</b><p>On te prévient sur WhatsApp à chaque étape.</p></div><div><ShieldCheck size={20} /><b>Paiements sécurisés</b><p>Wave et Orange Money, sans prise de tête.</p></div><div><RotateCcw size={20} /><b>Échanges simples</b><p>Une taille ne va pas ? On trouve une solution.</p></div></div></>}</div></div></section>
}

function TimelineItem({ label, done, active }) { return <div className={`timeline-item ${done ? 'done' : ''} ${active ? 'active' : ''}`}><span>{done ? <Check size={12} /> : ''}</span><small>{label}</small></div> }

function InfoPage({ path, navigate }) {
  const content = {
    '/a-propos': { kicker: 'DERRIÈRE LA VIBE', title: 'Dakar Trend, le style qui circule.', intro: 'On sélectionne des pièces tendance, accessibles et prêtes à vivre au rythme de Dakar.', sections: [['Une sélection qui bouge', 'Chaque semaine, notre équipe repère les silhouettes, accessoires et petits appareils qui ont le bon mix entre style, qualité et prix.'], ['Un commerce local, vraiment', 'Showroom aux Almadies, livraison partout dans Dakar et une équipe disponible sur WhatsApp : on reste proche, même quand la commande est en ligne.']] },
    '/contact': { kicker: 'ON EST LÀ', title: 'Parlons de ton prochain look.', intro: 'Une question sur une taille, une livraison ou une commande personnalisée ? Notre équipe répond du lundi au samedi.', sections: [['WhatsApp', '+221 77 000 00 00'], ['Showroom', 'Route des Almadies, Dakar — 10h à 19h'], ['Email', 'hello@dakartend.sn']] },
    '/faq': { kicker: 'QUESTIONS FRÉQUENTES', title: 'Les réponses, sans détour.', intro: 'Tout ce qu’il faut savoir avant de cliquer sur « ajouter au panier ».', sections: [['Quels sont les délais ?', 'À Dakar, compte 24 à 48h pour une livraison standard. Le retrait showroom est disponible gratuitement.'], ['Comment payer ?', 'Le paiement à la livraison est proposé pour les commandes normales. Un acompte de 50 % peut être demandé pour un numéro ayant déjà refusé une livraison.'], ['Puis-je échanger ?', 'Oui, sous 7 jours après réception, si la pièce est intacte et non portée.']] },
    '/cgv': { kicker: 'TRANSPARENCE', title: 'Les règles du jeu.', intro: 'Des conditions simples pour une expérience claire des deux côtés.', sections: [['Commande', 'Les prix sont affichés en FCFA. Une commande est confirmée après vérification de la disponibilité et des coordonnées de livraison.'], ['Paiement', 'Le paiement à la livraison est le mode principal. Un acompte de 50 % peut être imposé aux clients à risque et confirmé manuellement par Dakar Trend.'], ['Données', 'Les données de contact servent uniquement à traiter et suivre la commande. Consultez la politique de confidentialité pour plus de détails.']] },
    '/retours': { kicker: 'NO STRESS', title: 'Retours & échanges.', intro: 'Une taille ne va pas ou la couleur n’est pas celle imaginée ? On trouve une solution.', sections: [['Délai', 'Contacte-nous sous 7 jours après réception via WhatsApp avec ta référence de commande.'], ['État', 'La pièce doit être non portée, avec ses étiquettes et son emballage d’origine.'], ['Solution', 'Selon le stock, nous proposons un échange ou un avoir.']] },
    '/confidentialite': { kicker: 'DONNÉES & CONFIANCE', title: 'Politique de confidentialité.', intro: 'Dakar Trend utilise vos données uniquement pour traiter vos commandes, répondre à vos demandes et sécuriser le service.', sections: [['Données collectées', 'Nous collectons les informations nécessaires à la commande : identité, téléphone, adresse de livraison, email facultatif et contenu du panier.'], ['Utilisation', 'Ces données servent à confirmer la commande, organiser la livraison, gérer les retours et répondre au client. Elles ne sont pas vendues.'], ['Durée et droits', 'Les données sont conservées pendant la durée nécessaire au suivi commercial et légal. Vous pouvez demander l’accès, la correction ou la suppression de vos données via hello@dakartend.sn.'], ['Cookies', 'Le site utilise les cookies nécessaires à son fonctionnement. Les mesures d’audience non essentielles restent désactivées sans consentement.']] },
  }[path] || { kicker: 'ERREUR 404', title: 'Cette page n’existe pas.', intro: 'Le lien recherché est peut-être ancien ou l’adresse contient une erreur.', sections: [['Que faire ?', 'Retourne à l’accueil ou ouvre le catalogue pour découvrir les produits disponibles à Dakar.']] }
  return <section className="info-page container"><div className="info-hero"><span className="kicker">{content.kicker}</span><h1>{content.title}</h1><p>{content.intro}</p></div><div className="info-grid">{content.sections.map(([title, text], index) => <article key={title}><span className="info-index">0{index + 1}</span><h2>{title}</h2><p>{text}</p></article>)}</div><button className="button button-dark" onClick={() => navigate(path === '/confidentialite' ? '/' : '/catalogue')}>{path === '/confidentialite' ? 'Retour à l’accueil' : 'Explorer la boutique'} <ArrowRight size={16} /></button></section>
}

function AdminPage({ section, setSection, navigate, notify, catalogProducts, setCatalogProducts, siteContent, setSiteContent }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const menu = [['dashboard', 'Dashboard', LayoutDashboard], ['products', 'Produits', Tags], ['orders', 'Commandes', ShoppingCart], ['risk', 'Clients à risque', ShieldCheck], ['clients', 'Clients', UsersRound], ['content', 'Accueil & contenu', Wrench]]
  const handleLogout = async () => { await logoutAdmin(); notify('Déconnexion réussie'); window.location.href = '/' }
  return <section className="admin-page"><aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}><button className="admin-mobile-close" onClick={() => setSidebarOpen(false)}><PanelLeftClose size={18} /></button><div className="admin-brand"><span className="brand-mark">DT<span>•</span></span><div><b>DAKAR TREND</b><small>BACK OFFICE</small></div></div><div className="admin-menu">{menu.map(([key, label, Icon]) => <button className={section === key ? 'active' : ''} key={key} onClick={() => { setSection(key); setSidebarOpen(false) }}><Icon size={17} /> {label}{key === 'orders' && <em>↗</em>}</button>)}</div><div className="admin-user"><div className="avatar small">AM</div><div><b>Aminata Mbaye</b><small>Administratrice</small></div><button onClick={handleLogout} aria-label="Se déconnecter"><LogOut size={15} /></button></div></aside><div className="admin-main"><div className="admin-topbar"><div><button className="mobile-admin-menu" onClick={() => setSidebarOpen(true)}><PanelLeftOpen size={18} /></button><span className="kicker">BACK OFFICE / {section.toUpperCase()}</span><h1>{section === 'dashboard' ? 'Bonjour Aminata, voici la tendance.' : menu.find(item => item[0] === section)?.[1]}</h1></div><div className="admin-actions"><button onClick={() => navigate('/')}><Eye size={16} /> Voir la boutique</button><button className="admin-avatar" onClick={handleLogout} aria-label="Se déconnecter">AM</button></div></div>{section === 'dashboard' && <AdminDashboard setSection={setSection} />}{section === 'products' && <AdminProducts notify={notify} navigate={navigate} catalogProducts={catalogProducts} setCatalogProducts={setCatalogProducts} />}{section === 'orders' && <AdminOrders notify={notify} setSection={setSection} />}{section === 'risk' && <AdminRiskClients notify={notify} />}{section === 'clients' && <AdminClients notify={notify} />}{section === 'content' && <AdminContent content={siteContent} setContent={setSiteContent} catalogProducts={catalogProducts} notify={notify} />}</div></section>
}

function AdminDashboard({ setSection, notify }) {
  const [data, setData] = useState(null)
  useEffect(() => { fetchDashboard().then(setData).catch(error => notify(error.message)) }, [])
  const stats = data ? [['Produits actifs', data.products_active, 'Catalogue MySQL', Tags, 'purple'], ['Commandes en attente', data.orders_pending, 'À confirmer', ShoppingCart, 'coral'], ['Chiffre d’affaires', money(data.revenue), 'Commandes non annulées', BarChart3, 'green'], ['Clients', data.customers, 'Clients avec commande', UsersRound, 'blue']] : [['Produits actifs', '—', 'Chargement…', Tags, 'purple'], ['Commandes en attente', '—', 'Chargement…', ShoppingCart, 'coral'], ['Chiffre d’affaires', '—', 'Chargement…', BarChart3, 'green'], ['Clients', '—', 'Chargement…', UsersRound, 'blue']]
  const status = { pending_confirmation: ['À confirmer', 'yellow'], confirmed: ['Confirmée', 'blue'], processing: ['En préparation', 'purple'], shipped: ['Expédiée', 'purple'], delivered: ['Livrée', 'green'], cancelled: ['Annulée', 'coral'] }
  return <div className="admin-content"><div className="stats-grid">{stats.map(([label, value, delta, Icon, tone]) => <div className={`stat-card ${tone}`} key={label}><div className="stat-top"><span>{label}</span><Icon size={19} /></div><strong>{value}</strong><small>{delta}</small></div>)}</div><div className="admin-grid-main"><div className="admin-card recent-card"><div className="admin-card-head"><div><span className="kicker">LIVE</span><h2>Dernières commandes</h2></div><button className="more-button" onClick={() => setSection('orders')}><MoreHorizontal size={18} /></button></div><div className="recent-orders">{(data?.recent_orders || []).map(order => { const state = status[order.order_status] || ['En attente', 'yellow']; return <RecentOrder key={order.reference} name={`${order.first_name} ${order.last_name}`} ref={order.reference} total={money(order.total)} status={state[0]} tone={state[1]} avatar={`${order.first_name?.[0] || ''}${order.last_name?.[0] || ''}`} /> })}</div>{data?.recent_orders?.length ? <button className="admin-link" onClick={() => setSection('orders')}>Voir toutes les commandes <ArrowRight size={14} /></button> : <div className="admin-empty">Aucune commande enregistrée.</div>}</div><div className="admin-card top-products-card"><div className="admin-card-head"><div><span className="kicker">BEST-SELLERS</span><h2>Produits les plus vendus</h2></div><button className="admin-link" onClick={() => setSection('products')}>Voir le catalogue <ArrowRight size={14} /></button></div><div className="top-products">{(data?.top_products || []).map((product, index) => <div key={product.id}><span className="rank">{String(index + 1).padStart(2, '0')}</span><img src={product.gallery?.[0] || ''} alt="" /><span className="top-product-name"><b>{product.name}</b><small>{product.category?.name} · {product.order_items_sum_quantity || 0} vendus</small></span><strong>{money(product.price)}</strong><span className="stock-dot">{product.stock} en stock</span></div>)}</div></div></div></div>
}
function RecentOrder({ name, ref: reference, total, status, tone, avatar }) { return <div className="recent-order"><div className="avatar mini">{avatar}</div><div><b>{name}</b><small>{reference} · {total}</small></div><span className={`status-pill ${tone}`}>{status}</span></div> }

function AdminProducts({ notify, navigate, catalogProducts, setCatalogProducts }) {
  const [query, setQuery] = useState('')
  const [limitedOnly, setLimitedOnly] = useState(false)
  const [form, setForm] = useState(null)
  const [categoriesList, setCategoriesList] = useState([])
  const [saving, setSaving] = useState(false)
  const shown = catalogProducts.filter(product => (!query || `${product.name} ${product.id} ${product.category}`.toLowerCase().includes(query.toLowerCase())) && (!limitedOnly || product.stock < 8))
  useEffect(() => { fetchCategories().then(setCategoriesList).catch(error => notify(error.message)) }, [])
  const openForm = product => setForm(product ? { ...product, category_id: product.category_id || product.category?.id, image: product.gallery?.[0] || product.image || '' } : { name: '', sku: '', category_id: categoriesList[0]?.id || '', price: '', old_price: '', stock: 0, image: '', badge: '', description: '', is_flash: false, is_active: true })
  const submit = async event => {
    event.preventDefault(); setSaving(true)
    try {
      const payload = { category_id: Number(form.category_id), ...(form.sku.trim() ? { sku: form.sku.trim() } : {}), name: form.name.trim(), price: Number(form.price), old_price: form.old_price ? Number(form.old_price) : null, stock: Number(form.stock), badge: form.badge || null, description: form.description || null, gallery: form.image ? [form.image] : [], colors: form.colors || [], sizes: form.sizes || [], is_flash: Boolean(form.is_flash), is_active: Boolean(form.is_active) }
      const saved = await saveProduct(payload, form.backendId)
      const normalized = { ...saved, id: saved.sku, backendId: saved.id, category: saved.category?.name, image: saved.gallery?.[0] || '', gallery: saved.gallery || [], oldPrice: saved.old_price, isFlash: saved.is_flash, specs: saved.specifications || [] }
      setCatalogProducts(current => form.backendId ? current.map(item => item.backendId === form.backendId ? normalized : item) : [normalized, ...current]); setForm(null); notify(form.backendId ? 'Produit modifié' : 'Produit ajouté au catalogue')
    } catch (error) { notify(error.message) } finally { setSaving(false) }
  }
  const remove = async product => { if (!window.confirm(`Supprimer « ${product.name} » ?`)) return; try { const result = await deleteProduct(product.backendId); setCatalogProducts(current => current.filter(item => item.backendId !== product.backendId)); notify(result.message || 'Produit supprimé') } catch (error) { notify(error.message) } }
  return <div className="admin-content"><div className="admin-toolbar"><div className="admin-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Rechercher un produit..." /></div><div className="admin-head-actions"><button className="button button-coral" onClick={() => openForm()}><Plus size={16} /> Ajouter un produit</button><button className={`button ${limitedOnly ? 'button-coral' : 'button-outline'}`} onClick={() => setLimitedOnly(value => !value)}><Filter size={15} /> {limitedOnly ? 'Tous' : 'Stock limité'}</button></div></div>{form && <ProductForm form={form} setForm={setForm} categories={categoriesList} saving={saving} onSubmit={submit} onCancel={() => setForm(null)} />}{!form && <div className="admin-card table-card"><div className="admin-card-head"><div><span className="kicker">CATALOGUE</span><h2>{shown.length} produits affichés</h2></div><button className="button button-outline" onClick={() => fetchCatalog().then(setCatalogProducts).then(() => notify('Catalogue actualisé')).catch(error => notify(error.message))}><RotateCcw size={15} /> Actualiser</button></div><div className="admin-table"><div className="table-row table-heading"><span>Produit</span><span>Référence</span><span>Prix</span><span>Stock</span><span>Statut</span><span /></div>{shown.slice(0, 100).map(product => <div className="table-row" key={product.backendId || product.id}><button className="table-product table-product-button" onClick={() => navigate(`/produit/${product.id}`)}><img src={product.image} alt="" /><b>{product.name}<small>{product.category}</small></b></button><span>{product.id}</span><span><b>{money(product.price)}</b>{product.oldPrice && <del>{money(product.oldPrice)}</del>}</span><span>{product.stock}</span><span><span className={`status-pill ${product.isActive === false ? 'purple' : product.stock < 8 ? 'yellow' : 'green'}`}>{product.isActive === false ? 'Archivé' : product.stock < 8 ? 'Limité' : 'Actif'}</span></span><span className="admin-row-actions"><button className="text-link" onClick={() => openForm(product)}>Modifier</button><button className="text-link danger" onClick={() => remove(product)}>Supprimer</button></span></div>)}</div></div>}</div>
}

function ProductForm({ form, setForm, categories, saving, onSubmit, onCancel }) {
  const [uploading, setUploading] = useState(false)
  const update = (key, value) => setForm(current => ({ ...current, [key]: value }))
  const chooseImage = async event => { const file = event.target.files?.[0]; if (!file) return; setUploading(true); try { update('image', await uploadProductImage(file)) } catch (error) { window.alert(error.message) } finally { setUploading(false) } }
  return <form className="admin-card product-form" onSubmit={onSubmit}><div className="admin-card-head"><div><span className="kicker">CATALOGUE / PRODUIT</span><h2>{form.backendId ? 'Modifier le produit' : 'Ajouter un produit'}</h2></div><button type="button" className="more-button" onClick={onCancel}><X size={18} /></button></div><div className="product-form-grid"><label><span>Nom du produit *</span><input value={form.name} onChange={event => update('name', event.target.value)} required /></label><label><span>Référence SKU <small className="field-help">Laisser vide pour générer automatiquement une référence unique.</small></span><input value={form.sku} onChange={event => update('sku', event.target.value)} placeholder="Générée automatiquement si vide" /></label><label><span>Catégorie *</span><select value={form.category_id} onChange={event => update('category_id', event.target.value)} required><option value="">Choisir une catégorie</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label><span>Prix FCFA *</span><input type="number" min="0" value={form.price} onChange={event => update('price', event.target.value)} required /></label><label><span>Ancien prix</span><input type="number" min="0" value={form.old_price || ''} onChange={event => update('old_price', event.target.value)} /></label><label><span>Stock *</span><input type="number" min="0" value={form.stock} onChange={event => update('stock', event.target.value)} required /></label><label className="wide"><span>Photo du produit</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} disabled={uploading} /><small className="field-help">JPG, PNG ou WebP · 5 Mo maximum {uploading ? '· Import en cours…' : ''}</small>{form.image && <img className="product-image-preview" src={form.image} alt="Aperçu du produit" />}</label><label className="wide"><span>Description</span><textarea value={form.description || ''} onChange={event => update('description', event.target.value)} rows="3" /></label></div><div className="product-form-options"><label><input type="checkbox" checked={Boolean(form.is_flash)} onChange={event => update('is_flash', event.target.checked)} /> Vente flash</label><label><input type="checkbox" checked={form.is_active !== false} onChange={event => update('is_active', event.target.checked)} /> Produit actif</label></div><div className="admin-form-actions"><button className="button button-coral" disabled={saving || uploading} type="submit">{saving ? 'Enregistrement…' : 'Enregistrer le produit'}</button><button className="button button-outline" type="button" onClick={onCancel}>Annuler</button></div></form>
}

function AdminRiskClients({ notify }) {
  const [rules, setRules] = useState([])
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(null)
  const load = () => fetchPaymentRules().then(payload => setRules(payload.data || [])).catch(error => notify(error.message))
  useEffect(() => { load() }, [])
  const saveRule = async event => { event.preventDefault(); try { const data = { phone: form.phone.trim(), reason: form.reason.trim(), requires_deposit: true }; const result = form.id ? await updatePaymentRule(form.id, data) : await requireDepositForPhone(form.phone, form.reason); setRules(current => form.id ? current.map(item => item.id === form.id ? result : item) : [result.rule, ...current]); setForm(null); notify(form.id ? 'Règle modifiée' : 'Numéro ajouté aux clients à risque') } catch (error) { notify(error.message) } }
  const removeRule = async rule => { try { await deletePaymentRule(rule.id); setRules(current => current.filter(item => item.id !== rule.id)); notify('Règle supprimée') } catch (error) { notify(error.message) } }
  const filtered = rules.filter(rule => `${rule.phone} ${rule.reason}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="admin-content"><div className="admin-card table-card"><div className="admin-card-head"><div><span className="kicker">PRÉVENTION</span><h2>Clients à risque ({filtered.length})</h2></div><div className="admin-head-actions"><button className="button button-coral" onClick={() => setForm({ phone: '', reason: 'Commande non honorée à la livraison.' })}><Plus size={15} /> Ajouter un numéro</button><button className="button button-outline" onClick={load}><RotateCcw size={15} /> Actualiser</button></div></div><p className="admin-helper">Ces numéros doivent régler 50 % avant une prochaine livraison. La règle ne supprime pas le client.</p>{form && <form className="risk-rule-form" onSubmit={saveRule}><label><span>Numéro de téléphone</span><input value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} placeholder="+221 77 123 45 67" required /></label><label><span>Motif</span><input value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })} required /></label><button className="button button-coral" type="submit">Enregistrer</button><button className="button button-outline" type="button" onClick={() => setForm(null)}>Annuler</button></form>}{filtered.length === 0 ? <div className="admin-empty">Aucun numéro bloqué pour le moment.</div> : <div className="admin-table"><div className="table-row table-heading"><span>Numéro</span><span>Motif</span><span>Créé le</span><span>Statut</span><span /></div>{filtered.map(rule => <div className="table-row" key={rule.id}><span><b>{rule.phone}</b><small>Clé : {rule.phone_key}</small></span><span>{rule.reason || 'Acompte obligatoire'}</span><span>{new Date(rule.created_at).toLocaleDateString('fr-FR')}</span><span><span className="status-pill yellow">Acompte 50 %</span></span><span className="admin-row-actions"><button className="text-link" onClick={() => setForm({ id: rule.id, phone: rule.phone, reason: rule.reason || '' })}>Modifier</button><button className="text-link danger" onClick={() => removeRule(rule)}>Supprimer</button></span></div>)}</div>}</div></div>
}

function AdminInputDialog({ dialog, setDialog, onSubmit }) {
  const [value, setValue] = useState('')
  useEffect(() => { setValue(dialog?.value || '') }, [dialog])
  if (!dialog) return null
  const title = dialog.kind === 'payment' ? 'Confirmer l’acompte' : dialog.kind === 'link' ? 'Préparer le lien de paiement' : 'Imposer un acompte'
  const label = dialog.kind === 'payment' ? 'Référence du paiement' : dialog.kind === 'link' ? 'Lien Wave ou Orange Money' : 'Motif de la règle'
  return <div className="admin-dialog-backdrop"><form className="admin-dialog" onSubmit={event => { event.preventDefault(); if (value.trim()) onSubmit(value) }}><h3>{title}</h3><p>{dialog.order?.reference || dialog.order?.phone || ''}</p><label>{label}<input autoFocus value={value} onChange={event => setValue(event.target.value)} required /></label><div><button className="button button-coral" type="submit">Valider</button><button className="button button-outline" type="button" onClick={() => setDialog(null)}>Annuler</button></div></form></div>
}

function AdminOrders({ notify, setSection }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState(null)
  useEffect(() => { fetchOrders().then(payload => setOrders(payload.data || [])).catch(error => { if (error.message === 'AUTH_REQUIRED') window.location.href = ADMIN_LOGIN_PATH; else notify('Impossible de charger les commandes') }).finally(() => setLoading(false)) }, [])
  const tone = status => status === 'delivered' ? 'green' : status === 'shipped' ? 'purple' : status === 'confirmed' ? 'blue' : 'yellow'
  const label = status => ({ pending_confirmation: 'À confirmer', confirmed: 'Confirmée', processing: 'En préparation', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' }[status] || status)
  const changeStatus = async (order, value) => { try { await updateOrder(order.id, { order_status: value }); setOrders(current => current.map(item => item.id === order.id ? { ...item, order_status: value } : item)); notify('Statut de la commande mis à jour') } catch (error) { notify(error.message) } }
  const confirmPayment = order => setDialog({ kind: 'payment', order, value: '' })
  const requireDeposit = order => setDialog({ kind: 'risk', order, value: 'Commande non honorée à la livraison.' })
  const requireDepositForPhoneFromAdmin = () => setSection('risk')
  const preparePaymentLink = order => setDialog({ kind: 'link', order, value: order.payments?.[0]?.payment_link || '' })
  const submitDialog = async value => { const { kind, order } = dialog; try { if (kind === 'payment') { await updateOrder(order.id, { payment_status: 'paid', payment_reference: value.trim() }); setOrders(current => current.map(item => item.id === order.id ? { ...item, payment_status: 'paid' } : item)); notify('Acompte confirmé et référence enregistrée') } else if (kind === 'risk') { await requireDepositForPhone(order.phone, value.trim()); notify('Acompte obligatoire activé pour ce numéro') } else { await updateOrder(order.id, { payment_status: 'link_sent', payment_link: value.trim() }); const text = `Bonjour ${order.first_name}, voici le lien pour régler l’acompte de ${money(order.deposit_amount)} de votre commande ${order.reference} : ${value.trim()}`; window.open(`https://wa.me/${String(order.phone).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer'); notify('Lien enregistré et message WhatsApp préparé') } setDialog(null) } catch (error) { notify(error.message) } }
  return <div className="admin-content"><div className="stats-grid compact-stats"><div className="stat-card coral"><div className="stat-top"><span>À traiter aujourd’hui</span><Clock3 size={19} /></div><strong>{orders.filter(order => order.order_status === 'pending_confirmation').length.toString().padStart(2, '0')}</strong><small>Commandes à confirmer</small></div><div className="stat-card green"><div className="stat-top"><span>Commandes reçues</span><CheckCircle2 size={19} /></div><strong>{orders.length}</strong><small>Depuis la base MySQL</small></div></div><div className="admin-card table-card"><div className="admin-card-head"><div><span className="kicker">OPERATIONS</span><h2>Commandes récentes</h2></div><div className="admin-head-actions"><button className="button button-outline" onClick={requireDepositForPhoneFromAdmin}>Acompte obligatoire</button><button className="button button-outline" onClick={() => fetchOrders().then(payload => setOrders(payload.data || []))}><RotateCcw size={15} /> Actualiser</button></div></div>{loading ? <div className="admin-empty">Chargement des commandes…</div> : orders.length === 0 ? <div className="admin-empty">Aucune commande enregistrée pour le moment.</div> : <div className="admin-table"><div className="table-row table-heading"><span>Client</span><span>Référence</span><span>Date</span><span>Total</span><span>Statut / paiement</span><span /></div>{orders.map(order => <div className="table-row" key={order.reference}><span><b>{order.first_name} {order.last_name}</b><small>{order.phone}</small></span><span>{order.reference}</span><span>{new Date(order.created_at).toLocaleDateString('fr-FR')}</span><span><b>{money(order.total)}</b><small>Acompte {money(order.deposit_amount)}</small></span><span><select className="admin-status-select" value={order.order_status} onChange={event => changeStatus(order, event.target.value)}><option value="pending_confirmation">À confirmer</option><option value="confirmed">Confirmée</option><option value="processing">En préparation</option><option value="shipped">Expédiée</option><option value="delivered">Livrée</option><option value="cancelled">Annulée</option></select><button className="text-link" onClick={() => preparePaymentLink(order)}><MessageCircle size={13} /> {order.payment_status === 'link_sent' ? 'Renvoyer le lien' : 'Préparer le lien'}</button><button className="text-link" onClick={() => confirmPayment(order)}>Confirmer l’acompte</button><button className="text-link" onClick={() => requireDeposit(order)}>Acompte obligatoire</button></span><button className="more-button" onClick={() => notify(`Paiement ${order.payment_method} · statut ${order.payment_status || 'pending'}`)}><MoreHorizontal size={18} /></button></div>)}</div>}</div></div>
}

function AdminClients({ notify }) {
  const [query, setQuery] = useState('')
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { fetchCustomers().then(payload => setCustomers(payload.data || [])).catch(error => notify(error.message)).finally(() => setLoading(false)) }, [])
  const rows = customers.filter(customer => `${customer.name} ${customer.email || ''} ${customer.phone}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="admin-content"><div className="admin-card table-card"><div className="admin-card-head"><div><span className="kicker">CRM</span><h2>{rows.length} clients affichés</h2></div><div className="admin-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Rechercher un client..." /></div></div>{loading ? <div className="admin-empty">Chargement des clients…</div> : rows.length === 0 ? <div className="admin-empty">Aucun client issu d’une commande.</div> : <div className="admin-table"><div className="table-row table-heading"><span>Client</span><span>Contact</span><span>Commandes</span><span>Dépensé</span><span>Statut</span><span /></div>{rows.map(customer => { const initials = customer.name.split(' ').map(x => x[0]).join(''); const vip = customer.spent >= 250000; return <div className="table-row" key={customer.phone}><span className="table-product"><span className="avatar mini">{initials}</span><b>{customer.name}<small>Dernière commande {new Date(customer.last_order_at).toLocaleDateString('fr-FR')}</small></b></span><span>{customer.email || customer.phone}</span><span>{customer.orders_count}</span><span><b>{money(customer.spent)}</b></span><span><span className={`status-pill ${vip ? 'purple' : 'green'}`}>{vip ? 'VIP' : 'Actif'}</span></span><button className="more-button" onClick={() => notify(`${customer.name} · ${customer.phone}`)} aria-label={`Voir ${customer.name}`}><MoreHorizontal size={18} /></button></div> })}</div>}</div></div>
}

function AdminContent({ content, setContent, catalogProducts, notify }) {
  const [editor, setEditor] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [sections, setSections] = useState(() => normalizeHomeSections(readStored('dakartend-home-sections', defaultHomeSections)))
  const [saving, setSaving] = useState(false)
  const [sectionProductQuery, setSectionProductQuery] = useState('')
  useEffect(() => { fetchSiteContent().then(remote => { const nextSections = normalizeHomeSections(remote.sections || defaultHomeSections); setSections(nextSections); setContent(current => ({ ...current, heroTitle: remote.hero_title || current.heroTitle, heroCopy: remote.hero_copy || current.heroCopy, heroImage: remote.hero_image || current.heroImage, flashTitle: remote.flash_title || current.flashTitle, flashCopy: remote.flash_copy || current.flashCopy, flashImage: remote.flash_image || current.flashImage, sections: nextSections })) }).catch(error => notify(error.message)) }, [])
  const openEditor = type => setEditor({ type, title: type === 'hero' ? content.heroTitle : content.flashTitle, copy: type === 'hero' ? content.heroCopy : content.flashCopy, image: type === 'hero' ? content.heroImage : content.flashImage })
  const openSectionEditor = index => { const section = sections[index]; setSectionProductQuery(''); setEditor({ type: 'section', index, title: section.title, copy: '', image: section.image, productIds: section.product_ids || [] }) }
  const chooseImage = async event => { const file = event.target.files?.[0]; if (!file) return; setUploading(true); try { const image = await uploadProductImage(file); setEditor(current => ({ ...current, image })); notify('Image importée') } catch (error) { notify(error.message) } finally { setUploading(false) } }
  const persist = async (nextContent, nextSections, message) => { setSaving(true); try { const saved = await saveSiteContent(nextContent, nextSections); setContent(current => ({ ...current, heroTitle: saved.hero_title, heroCopy: saved.hero_copy, heroImage: saved.hero_image, flashTitle: saved.flash_title, flashCopy: saved.flash_copy, flashImage: saved.flash_image, sections: saved.sections || nextSections })); setSections(saved.sections || nextSections); setEditor(null); notify(message) } catch (error) { notify(error.message) } finally { setSaving(false) } }
  const saveEditor = event => { event.preventDefault(); if (editor.type === 'section') { const next = sections.map((section, index) => index === editor.index ? { ...section, title: editor.title.trim(), image: editor.image || '', product_ids: editor.productIds || [] } : section); persist(content, next, 'Section modifiée'); return } const next = editor.type === 'hero' ? { ...content, heroTitle: editor.title, heroCopy: editor.copy, heroImage: editor.image } : { ...content, flashTitle: editor.title, flashCopy: editor.copy, flashImage: editor.image }; persist(next, sections, 'Contenu enregistré et publié sur l’accueil') }
  const addSection = () => { const next = [...sections, { title: 'Nouvelle section', image: '', product_ids: [] }]; setSections(next); persist(content, next, 'Section ajoutée') }
  const removeSection = index => { const next = sections.filter((_, itemIndex) => itemIndex !== index); setSections(next); persist(content, next, 'Section supprimée') }
  return <div className="admin-content"><div className="admin-content-grid"><div className="admin-card content-card"><div className="content-image" style={{ backgroundImage: `url(${content.heroImage || heroSlides[0].image})` }}><span className="status-pill green">En ligne</span></div><div><span className="kicker">BANNIÈRE PRINCIPALE</span><h2>{content.heroTitle}</h2><p>{content.heroCopy}</p><button className="button button-outline" onClick={() => openEditor('hero')}>Modifier <Wrench size={15} /></button></div></div><div className="admin-card content-card"><div className="content-image" style={{ backgroundImage: `url(${content.flashImage || heroSlides[1].image})` }}><span className="status-pill yellow">Planifiée</span></div><div><span className="kicker">VENTE FLASH</span><h2>{content.flashTitle}</h2><p>{content.flashCopy}</p><button className="button button-outline" onClick={() => openEditor('flash')}>Modifier <Wrench size={15} /></button></div></div></div><div className="admin-card sections-manager"><div className="admin-card-head"><div><span className="kicker">HOME BUILDER</span><h2>Sections de l’accueil</h2></div><button className="button button-coral" onClick={addSection} disabled={saving}><Plus size={15} /> Ajouter</button></div>{sections.map((section, index) => { const selectedCount = section.product_ids?.length ? section.product_ids.filter(id => catalogProducts.some(product => String(product.id) === String(id))).length : (index === 0 ? catalogProducts.filter(product => product.isFlash).length : index === 1 ? catalogProducts.filter(product => product.badge === 'Nouveau').length : index === 2 ? catalogProducts.filter(product => product.badge === 'Best-seller').length : index === 3 ? catalogProducts.filter(product => product.price < 15000).length : 0); return <div className="section-manager-row" key={`${section.title}-${index}`}><span className="drag">⋮⋮</span><span className="manager-number">{String(index + 1).padStart(2, '0')}</span><b>{section.title}</b>{section.image ? <img className="section-manager-image" src={section.image} alt="" /> : <span className="section-manager-image section-manager-image-empty" aria-hidden="true" />}<span className="manager-products">{selectedCount} produit{selectedCount > 1 ? 's' : ''}</span><span className="status-pill green">{section.product_ids?.length ? 'Manuelle' : 'Automatique'}</span><span className="admin-row-actions"><button className="text-link" onClick={() => openSectionEditor(index)}>Modifier</button><button className="more-button" onClick={() => removeSection(index)} disabled={saving} aria-label={`Supprimer ${section.title}`}><Trash2 size={16} /></button></span></div> })}</div>{editor && <div className="admin-dialog-backdrop"><form className="admin-dialog content-editor" onSubmit={saveEditor}><h3>{editor.type === 'section' ? 'Modifier la section' : 'Modifier le contenu'}</h3><p>{editor.type === 'section' ? 'Renomme cette section de l’accueil.' : 'Les changements sont enregistrés dans MySQL.'}</p><label>{editor.type === 'section' ? 'Nom de la section' : 'Titre'}<input value={editor.title} onChange={event => setEditor({ ...editor, title: event.target.value })} required /></label>{editor.type !== 'section' && <label>Texte<textarea rows="3" value={editor.copy} onChange={event => setEditor({ ...editor, copy: event.target.value })} /></label>}<label>Image de la section<input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} disabled={uploading} /><small className="field-help">JPG, PNG ou WebP · 5 Mo maximum {uploading ? '· Import en cours…' : ''}</small>{editor.image && <img className="product-image-preview" src={editor.image} alt="Aperçu de l’image" />}</label>{editor.type === 'section' && <fieldset className="section-product-picker"><legend>Produits de cette section ({(editor.productIds || []).length})</legend><input value={sectionProductQuery} onChange={event => setSectionProductQuery(event.target.value)} placeholder="Rechercher un produit…" />{catalogProducts.filter(product => !sectionProductQuery || `${product.name} ${product.id}`.toLowerCase().includes(sectionProductQuery.toLowerCase())).slice(0, 60).map(product => <label className="section-product-option" key={product.id}><input type="checkbox" checked={(editor.productIds || []).includes(String(product.id))} onChange={event => setEditor(current => ({ ...current, productIds: event.target.checked ? [...new Set([...(current.productIds || []), String(product.id)])] : (current.productIds || []).filter(id => id !== String(product.id)) }))} /><img src={product.image} alt="" /><span><b>{product.name}</b><small>{money(product.price)} · {product.stock} en stock</small></span></label>)}</fieldset>}<div><button className="button button-coral" type="submit" disabled={uploading || saving}>{uploading || saving ? 'Enregistrement…' : 'Enregistrer'}</button><button className="button button-outline" type="button" onClick={() => setEditor(null)}>Annuler</button></div></form></div>}</div>
}

function Footer({ navigate }) {
  return <footer className="site-footer"><div className="container footer-top"><div className="footer-brand"><button className="brand footer-brand-button" onClick={() => navigate('/')}><span className="brand-mark">DT<span>•</span></span><span className="brand-copy">Dakar <b>Trend</b><small>DAKAR / ONLINE</small></span></button><p>Le style qui circule. Mode, bijoux et tech tendance livrés à Dakar.</p><div className="socials"><span>ig</span><span>tk</span><span>wa</span></div></div><div className="footer-column"><b>Découvrir</b><button onClick={() => navigate('/catalogue')}>Nouveautés</button><button onClick={() => navigate('/catalogue')}>Best-sellers</button><button onClick={() => navigate('/catalogue')}>Ventes flash</button><button onClick={() => navigate('/catalogue')}>Toutes les catégories</button></div><div className="footer-column"><b>Besoin d’aide ?</b><button onClick={() => navigate('/contact')}>Contact</button><button onClick={() => navigate('/faq')}>FAQ</button><button onClick={() => navigate('/retours')}>Retours & échanges</button><button onClick={() => navigate('/contact')}>Livraison</button></div><div className="footer-column"><b>Dakar Trend</b><button onClick={() => navigate('/a-propos')}>Notre histoire</button><button onClick={() => navigate('/cgv')}>CGV</button><button onClick={() => navigate('/confidentialite')}>Confidentialité</button><button onClick={() => navigate('/contact')}>Showroom</button></div><div className="footer-newsletter"><span className="kicker">DROP ALERTS</span><h3>Les nouveautés,<br />sans le bruit.</h3><p>Une dose de tendances et de bons plans dans ta boîte.</p><div><input placeholder="Ton email" /><button aria-label="S’inscrire"><ArrowRight size={16} /></button></div></div></div><div className="container footer-bottom"><span>© 2026 Dakar Trend. Fait avec intention à Dakar.</span><span>Wave · Orange Money · Visa · Mastercard</span></div></footer>
}

function MobileNav({ path, navigate, cartCount, favoriteCount }) {
  return <nav className="mobile-nav"><button className={path === '/' ? 'active' : ''} onClick={() => navigate('/')}><Home size={19} /><span>Accueil</span></button><button className={path === '/catalogue' ? 'active' : ''} onClick={() => navigate('/catalogue')}><Grid2X2 size={19} /><span>Catégories</span></button><button className={path === '/favoris' ? 'active' : ''} onClick={() => navigate('/favoris')}><span className="mobile-nav-badge">{favoriteCount > 0 && favoriteCount}</span><Heart size={19} /><span>Favoris</span></button><button className={path === '/panier' ? 'active' : ''} onClick={() => navigate('/panier')}><span className="mobile-nav-badge">{cartCount > 0 && cartCount}</span><ShoppingBag size={19} /><span>Panier</span></button><button className={path === '/compte' ? 'active' : ''} onClick={() => navigate('/compte')}><CircleUserRound size={19} /><span>Compte</span></button></nav>
}

createRoot(document.getElementById('root')).render(<App />)
