import { products as fallbackProducts } from '../data/products'

const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

function normalizeProduct(item) {
  const category = typeof item.category === 'string' ? item.category : item.category?.name
  const gallery = item.gallery?.length ? item.gallery : [item.image].filter(Boolean)
  return {
    ...item,
    id: item.sku || String(item.id),
    backendId: item.id,
    category,
    image: gallery[0],
    gallery,
    oldPrice: item.old_price ?? item.oldPrice,
    isFlash: item.is_flash ?? item.isFlash,
    isActive: item.is_active ?? item.isActive,
    specs: item.specifications ?? item.specs ?? [],
  }
}

export async function fetchCatalog() {
  try {
    const response = await fetch(`${API_URL}/products?per_page=48`)
    if (!response.ok) throw new Error(`Catalog API ${response.status}`)
    const payload = await response.json()
    const remoteProducts = (payload.data || []).map(normalizeProduct)
    return remoteProducts.length ? remoteProducts : fallbackProducts.map(item => ({ ...item, backendId: Number(String(item.id).replace('PRD-', '')) }))
  } catch (error) {
    console.warn('Backend Laravel indisponible, utilisation du catalogue local.', error)
    return fallbackProducts.map(item => ({ ...item, backendId: Number(String(item.id).replace('PRD-', '')) }))
  }
}

export async function fetchCategories() {
  const response = await fetch(`${API_URL}/categories`)
  if (!response.ok) throw new Error('Impossible de charger les catégories.')
  return response.json()
}

export async function fetchSiteContent() {
  const response = await fetch(`${API_URL}/site-content`)
  if (!response.ok) throw new Error('Impossible de charger le contenu de l’accueil.')
  return response.json()
}

export async function saveSiteContent(content, sections) {
  const response = await fetch(`${API_URL}/admin/site-content`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      hero_title: content.heroTitle,
      hero_copy: content.heroCopy,
      hero_image: content.heroImage,
      flash_title: content.flashTitle,
      flash_copy: content.flashCopy,
      flash_image: content.flashImage,
      sections: sections.map(section => typeof section === 'string' ? { title: section, image: '', product_ids: [] } : { title: section.title, image: section.image || '', product_ids: Array.isArray(section.product_ids) ? section.product_ids.map(String) : [] }),
    }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || Object.values(data.errors || {})[0]?.[0] || 'Impossible d’enregistrer le contenu.')
  return data
}

export async function saveProduct(product, productId = null) {
  const response = await fetch(`${API_URL}/admin/products${productId ? `/${productId}` : ''}`, {
    method: productId ? 'PATCH' : 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(product),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || Object.values(data.errors || {})[0]?.[0] || 'Impossible d’enregistrer le produit.')
  return data
}

export async function deleteProduct(productId) {
  const response = await fetch(`${API_URL}/admin/products/${productId}`, { method: 'DELETE', credentials: 'include', headers: { Accept: 'application/json' } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Impossible de supprimer le produit.')
  return data
}

export async function uploadProductImage(file) {
  const optimizedFile = await optimizeImageForUpload(file)
  const body = new FormData()
  body.append('image', optimizedFile, optimizedFile.name)
  const response = await fetch(`${API_URL}/admin/uploads/image`, { method: 'POST', credentials: 'include', headers: { Accept: 'application/json' }, body })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || Object.values(data.errors || {})[0]?.[0] || 'Impossible d’importer cette image.')
  return data.url
}

async function optimizeImageForUpload(file) {
  if (!file?.type?.startsWith('image/') || file.size < 400 * 1024 || typeof document === 'undefined') return file
  try {
    const bitmap = await createImageBitmap(file)
    const maxDimension = 1600
    const scale = Math.min(1, maxDimension / bitmap.width, maxDimension / bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.82))
    if (!blob || blob.size >= file.size) return file
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image-produit'
    return new File([blob], `${baseName}.webp`, { type: 'image/webp', lastModified: Date.now() })
  } catch {
    return file
  }
}

export async function createOrder(payload) {
  const idempotencyKey = payload.idempotency_key || (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `dt-${Date.now()}-${Math.random().toString(36).slice(2)}`)
  const response = await fetch(`${API_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ ...payload, idempotency_key: idempotencyKey }),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Impossible de créer la commande.')
  return data
}

export async function fetchOrders() {
  const response = await fetch(`${API_URL}/admin/orders?per_page=50`, { credentials: 'include' })
  if (response.status === 401) throw new Error('AUTH_REQUIRED')
  if (!response.ok) throw new Error(`Orders API ${response.status}`)
  return response.json()
}

export async function fetchCustomers() {
  const response = await fetch(`${API_URL}/admin/customers`, { credentials: 'include', headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Impossible de charger les clients.')
  return response.json()
}

export async function fetchDashboard() {
  const response = await fetch(`${API_URL}/admin/dashboard`, { credentials: 'include', headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Impossible de charger le dashboard.')
  return response.json()
}

export async function getCurrentUser() {
  const response = await fetch(`${API_URL}/me`, { credentials: 'include', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
  if (response.status === 401) return null
  if (!response.ok) throw new Error(`Auth API ${response.status}`)
  const payload = await response.json()
  return payload.user || null
}

export async function updateOrder(orderId, payload) {
  const response = await fetch(`${API_URL}/admin/orders/${orderId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'include',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Impossible de mettre à jour la commande.')
  return data
}

export async function requireDepositForPhone(phone, reason) {
  const response = await fetch(`${API_URL}/admin/payment-rules`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ phone, reason }) })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Impossible d’enregistrer la règle client.')
  return data
}

export async function logoutAdmin() {
  await fetch(`${API_URL}/auth/logout`, { method: 'POST', credentials: 'include', headers: { Accept: 'application/json' } })
}
