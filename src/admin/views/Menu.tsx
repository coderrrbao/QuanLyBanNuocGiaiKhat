import React, { useEffect, useState, ChangeEvent } from 'react'
import NumericInput from '../components/NumericInput'
import { useToast } from '../components/ToastProvider'
import { apiRequest, allowedToppings, branch as branchApi, product as productApi, storePrice as storePriceApi, topping as toppingApi } from '../lib/api'
import { ApiError } from '../lib/api/client'
import { productSizes as productSizeApi } from '../lib/api/resource'
import type { ProductRecord, ProductInput } from '../lib/api/product'
import type { ToppingRecord, ToppingSource } from '../lib/api/topping'
import type { BranchProductPriceRecord, ProductSizeRecord } from '../lib/api/resource'

function fmt(n: number) { 
  return n.toLocaleString('vi-VN') + '₫' 
}

function SafeImage({
  src,
  alt,
  style,
}: {
  src: string | null | undefined
  alt: string
  style: React.CSSProperties
}) {
  const [hasError, setHasError] = useState(false)
  const imageSrc = src?.trim() ?? ''

  useEffect(() => {
    setHasError(false)
  }, [imageSrc])

  if (!imageSrc || hasError) {
    return <div role="img" aria-label={`${alt} (không có ảnh)`} style={{ ...style, background: '#f1f5f9' }} />
  }

  return <img src={imageSrc} alt={alt} style={style} onError={() => setHasError(true)} />
}

// ==============================================================================
// 1. KIỂU DỮ LIỆU ĐỒNG BỘ BACKEND & FILE UPLOAD
// ==============================================================================

export interface ToppingItem {
  toppingId: number
  toppingCode: string
  toppingName: string
  price: number
  itemType: 'semiProduct' | 'INGREDIENT'
  linkedItemName: string
  standardQuantity: number
  semiProductId?: number | null
  ingredientId?: number | null
  unit: string
  imageUrl?: string | null
  imagePreview: string
  imageFile?: File
  isActive: boolean
}

export interface ProductItem {
  productId: number
  productCode: string
  categoryId?: number | null
  productName: string
  categoryName: string
  price: number
  costEstimate: number
  productType: 'processed' | 'packaged'
  imagePreview: string
  imageFile?: File
  volume: number
  unit: string
  isActive: boolean
  allowedToppingIds: number[]
}

// ==============================================================================
// 2. MOCK DATA BAN ĐẦU
// ==============================================================================

const initialToppings: ToppingItem[] = [
  {
    toppingId: 1,
    toppingCode: 'TOP0001',
    toppingName: 'Trân Châu Đen Đường Nâu',
    price: 6000,
    itemType: 'semiProduct',
    linkedItemName: 'BTP Trân châu đen dẻo',
    standardQuantity: 40,
    unit: 'g',
    imagePreview: 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=400&auto=format&fit=crop&q=80',
    isActive: true
  },
  {
    toppingId: 2,
    toppingCode: 'TOP0002',
    toppingName: 'Kem Cheese Macchiato',
    price: 10000,
    itemType: 'semiProduct',
    linkedItemName: 'BTP Kem Cheese Foam',
    standardQuantity: 60,
    unit: 'ml',
    imagePreview: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&auto=format&fit=crop&q=80',
    isActive: true
  },
  {
    toppingId: 3,
    toppingCode: 'TOP0003',
    toppingName: 'Đào Miếng Giòn Ngâm',
    price: 8000,
    itemType: 'INGREDIENT',
    linkedItemName: 'Đào miếng hộp Kronos',
    standardQuantity: 2,
    unit: 'miếng',
    imagePreview: 'https://images.unsplash.com/photo-1629853406326-80572e92c2db?w=400&auto=format&fit=crop&q=80',
    isActive: true
  },
  {
    toppingId: 4,
    toppingCode: 'TOP0004',
    toppingName: 'Thạch Nha Đam Tươi',
    price: 6000,
    itemType: 'INGREDIENT',
    linkedItemName: 'Nha đam đường Aloka',
    standardQuantity: 35,
    unit: 'g',
    imagePreview: 'https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?w=400&auto=format&fit=crop&q=80',
    isActive: true
  }
]

const initialProducts: ProductItem[] = [
  {
    productId: 1,
    productCode: 'PRD00001',
    productName: 'Trà Sữa Trân Châu Hoàng Gia',
    categoryName: 'Trà Sữa',
    price: 35000,
    costEstimate: 11200,
    productType: 'processed',
    volume: 700,
    unit: 'ml',
    imagePreview: 'https://images.unsplash.com/photo-1558857563-b37cf5a8feaa?w=500&auto=format&fit=crop&q=80',
    isActive: true,
    allowedToppingIds: [1, 2, 4]
  },
  {
    productId: 2,
    productCode: 'PRD00002',
    productName: 'Trà Đào Cam Sả Thanh Nhiệt',
    categoryName: 'Trà Trái Cây',
    price: 39000,
    costEstimate: 12500,
    productType: 'processed',
    volume: 700,
    unit: 'ml',
    imagePreview: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
    isActive: true,
    allowedToppingIds: [3, 4]
  },
  {
    productId: 3,
    productCode: 'PRD00003',
    productName: 'Nước Suối Aquafina 500ml',
    categoryName: 'Đóng Chai',
    price: 10000,
    costEstimate: 4200,
    productType: 'packaged',
    volume: 500,
    unit: 'chai',
    imagePreview: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?w=500&auto=format&fit=crop&q=80',
    isActive: true,
    allowedToppingIds: []
  }
]

type CategoryRecord = { categoryId: number; categoryName: string }
type ProductSizeDraft = {
  sizeId: number | null
  sizeName: string
  sizeCode: string
  extraPrice: string
  ingredientPercentage: string
}

function normalizeProductSizes(sizes: ProductSizeRecord[]): ProductSizeRecord[] {
  return sizes.map(size => ({
    ...size,
    sizeId: Number(size.sizeId),
    productId: Number(size.productId),
  }))
}

function mapProduct(record: ProductRecord, categories: CategoryRecord[], supplement?: ProductItem): ProductItem {
  const mock = supplement ?? initialProducts.find(item => item.productId === record.productId)
  return {
    productId: record.productId,
    productCode: record.productCode,
    productName: record.productName,
    categoryId: record.categoryId,
    categoryName: categories.find(category => category.categoryId === record.categoryId)?.categoryName ?? mock?.categoryName ?? 'Chưa phân loại',
    price: Number(record.price),
    costEstimate: mock?.costEstimate ?? 0,
    productType: record.productType,
    imagePreview: record.imageUrl ?? mock?.imagePreview ?? '',
    volume: record.volume ?? 0,
    unit: record.unit,
    isActive: record.processingStatus === 'active',
    allowedToppingIds: [...new Set(supplement?.allowedToppingIds ?? [])],
  }
}

function mapTopping(record: ToppingRecord, sources: ToppingSource[], supplement?: ToppingItem): ToppingItem {
  const sourceId = record.itemType === 'semiProduct' ? record.semiProductId : record.ingredientId
  const source = sources.find(item => item.id === sourceId && item.itemType === record.itemType)
  const mock = supplement ?? initialToppings.find(item => item.toppingId === record.toppingId)
  return {
    toppingId: record.toppingId,
    toppingCode: record.toppingCode,
    toppingName: record.toppingName,
    price: Number(record.price),
    itemType: record.itemType,
    linkedItemName: source?.name ?? mock?.linkedItemName ?? '',
    standardQuantity: Number(record.standardQuantity),
    unit: source?.unit ?? mock?.unit ?? '',
    imageUrl: record.imageUrl,
    imagePreview: record.imageUrl ?? supplement?.imagePreview ?? mock?.imagePreview ?? '',
    semiProductId: record.semiProductId,
    ingredientId: record.ingredientId,
    isActive: record.isActive,
  }
}

interface Props {
  storeId?: number
  storeName?: string
  initialTab?: 'products' | 'toppings' | 'store-prices'
}

export default function Menu({
  storeId = 2,
  storeName = 'Cơ sở 1 – Q.1',
  initialTab = 'products',
}: Props) {
  const showToast = useToast()
  const [activeTab, setActiveTab] = useState<'products' | 'toppings' | 'store-prices'>(initialTab)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const [productsList, setProductsList] = useState<ProductItem[]>([])
  const [productSizesList, setProductSizesList] = useState<ProductSizeRecord[]>([])
  const [toppingsList, setToppingsList] = useState<ToppingItem[]>([])
  const [categoriesFromApi, setCategoriesFromApi] = useState<CategoryRecord[]>([])
  const [toppingSources, setToppingSources] = useState<ToppingSource[]>([])
  const [retailStores, setRetailStores] = useState<Array<{ id: number; name: string; code: string }>>([])
  const [loadingCatalog, setLoadingCatalog] = useState(true)

  const [selectedProductId, setSelectedProductId] = useState<number>(0)
  const [selectedToppingId, setSelectedToppingId] = useState<number>(0)

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null)
  const [productNameError, setProductNameError] = useState('')
  const [productPriceInput, setProductPriceInput] = useState('')
  const [productPriceError, setProductPriceError] = useState('')
  const [productVolumeInput, setProductVolumeInput] = useState('')
  const [productVolumeError, setProductVolumeError] = useState('')
  const [productUnitError, setProductUnitError] = useState('')
  const [editingProductSizes, setEditingProductSizes] = useState<ProductSizeDraft[]>([])
  const [productSizesError, setProductSizesError] = useState('')
  const [editingTopping, setEditingTopping] = useState<ToppingItem | null>(null)
  const [editingToppingProductIds, setEditingToppingProductIds] = useState<number[]>([])
  const [toppingValidationErrors, setToppingValidationErrors] = useState<Partial<Record<'toppingCode' | 'toppingName' | 'price' | 'standardQuantity' | 'source' | 'image', string>>>({})
  const [toppingPriceInput, setToppingPriceInput] = useState('')
  const [toppingQuantityInput, setToppingQuantityInput] = useState('')
  const [toppingSaving, setToppingSaving] = useState(false)

  // State giá theo từng cửa hàng (Key: `storeId-productId`)
  const [selectedPriceStore, setSelectedPriceStore] = useState<number>(storeId)
  const [storeCustomPrices, setStoreCustomPrices] = useState<Record<string, number>>({})
  const [savedPriceRows, setSavedPriceRows] = useState<Record<string, BranchProductPriceRecord>>({})

  useEffect(() => {
    let active = true
    Promise.all([
      productApi.findAll(),
      productSizeApi.findAll(),
      toppingApi.findAll(),
      toppingApi.findSources(),
      apiRequest<CategoryRecord[]>('catalog/categories'),
      allowedToppings.findAll(),
      branchApi.findAll({ type: 'retail', limit: 100 }),
    ])
      .then(([products, sizes, toppings, sources, categories, toppingLinks, branches]) => {
        if (!active) return
        setProductSizesList(normalizeProductSizes(sizes))
        setCategoriesFromApi(categories)
        setToppingSources(sources)
        setRetailStores(branches.data.map(({ id, name, code }) => ({ id, name, code })))
        const mappedProducts = products.map(record => mapProduct(record, categories))
        toppingLinks.forEach(link => {
          const item = mappedProducts.find(product => Number(product.productId) === Number(link.productId))
          const toppingId = Number(link.toppingId)
          if (item && !item.allowedToppingIds.includes(toppingId)) {
            item.allowedToppingIds.push(toppingId)
          }
        })
        const mappedToppings = toppings.map(record => mapTopping(record, sources))
        setProductsList(mappedProducts)
        setToppingsList(mappedToppings)
        setSelectedProductId(mappedProducts[0]?.productId ?? 0)
        setSelectedToppingId(mappedToppings[0]?.toppingId ?? 0)
        if (!branches.data.some(branch => branch.id === storeId) && branches.data[0]) {
          setSelectedPriceStore(branches.data[0].id)
        }
      })
      .catch(reason => {
        if (active && !(reason instanceof ApiError)) {
          showToast(reason instanceof Error ? reason.message : 'Không tải được dữ liệu thực đơn.', 'error')
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    storePriceApi.findAll({ storeId: selectedPriceStore })
      .then(records => {
        if (!active) return
        setSavedPriceRows(previous => {
          const next = Object.fromEntries(
            Object.entries(previous).filter(([key]) => !key.startsWith(`${selectedPriceStore}-`)),
          )
          records.forEach(record => {
            next[`${record.branchId}-${record.productId}`] = record
          })
          return next
        })
        setStoreCustomPrices(previous => {
          const next = { ...previous }
          Object.keys(next).filter(key => key.startsWith(`${selectedPriceStore}-`)).forEach(key => delete next[key])
          records.forEach(record => {
            next[`${record.branchId}-${record.productId}`] = Number(record.customPrice)
          })
          return next
        })
      })
      .catch(reason => {
        if (active && !(reason instanceof ApiError)) {
          showToast(reason instanceof Error ? reason.message : 'Không tải được bảng giá chi nhánh.', 'error')
        }
      })
    return () => { active = false }
  }, [selectedPriceStore])

  const categories = ['all', ...Array.from(new Set(productsList.map(p => p.categoryName)))]
  const currentProduct = productsList.find(p => p.productId === selectedProductId) || productsList[0]
  const currentProductSizes = currentProduct
    ? productSizesList.filter(size => Number(size.productId) === Number(currentProduct.productId))
    : []
  const currentTopping = toppingsList.find(t => t.toppingId === selectedToppingId) || toppingsList[0]
  const currentToppingProducts = currentTopping
    ? productsList.filter(product => product.allowedToppingIds.includes(currentTopping.toppingId))
    : []
  const currentStoreInfo = retailStores.find(s => s.id === selectedPriceStore)
  const activeCustomPriceCount = productsList.filter(p => storeCustomPrices[`${selectedPriceStore}-${p.productId}`] !== undefined).length

  const openToppingEditor = (topping: ToppingItem) => {
    setEditingTopping({ ...topping })
    setEditingToppingProductIds(productsList
      .filter(product => product.allowedToppingIds.includes(topping.toppingId))
      .map(product => product.productId))
    setToppingPriceInput(String(topping.price))
    setToppingQuantityInput(String(topping.standardQuantity))
    setToppingValidationErrors({})
  }

  const closeToppingEditor = () => {
    setEditingTopping(null)
    setEditingToppingProductIds([])
    setToppingValidationErrors({})
    setToppingSaving(false)
  }

  // Xử lý chọn file ảnh Sản phẩm
  const handleProductImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && editingProduct) {
      const file = e.target.files[0]
      setEditingProduct({
        ...editingProduct,
        imagePreview: URL.createObjectURL(file),
        imageFile: file
      })
    }
  }

  // Xử lý chọn file ảnh Topping
  const handleToppingImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && editingTopping) {
      const file = e.target.files[0]
      if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
        setToppingValidationErrors(previous => ({
          ...previous,
          image: 'Ảnh phải đúng định dạng và không vượt quá 10 MB.',
        }))
        e.target.value = ''
        return
      }
      setEditingTopping({
        ...editingTopping,
        imagePreview: URL.createObjectURL(file),
        imageFile: file
      })
      setToppingValidationErrors(previous => ({ ...previous, image: undefined }))
    }
  }

  const openProductEditor = (product: ProductItem) => {
    setEditingProduct({ ...product, allowedToppingIds: [...product.allowedToppingIds] })
    setEditingProductSizes(productSizesList
      .filter(size => Number(size.productId) === Number(product.productId))
      .map(size => ({
        sizeId: Number(size.sizeId),
        sizeName: size.sizeName,
        sizeCode: size.sizeCode,
        extraPrice: String(size.extraPrice),
        ingredientPercentage: String(size.ingredientPercentage),
      })))
    setProductSizesError('')
    setProductNameError('')
    setProductPriceInput(String(product.price))
    setProductPriceError('')
    setProductVolumeInput(String(product.volume))
    setProductVolumeError('')
    setProductUnitError('')
  }

  const closeProductEditor = () => {
    setEditingProduct(null)
    setProductNameError('')
    setProductPriceError('')
    setProductVolumeError('')
    setProductUnitError('')
    setEditingProductSizes([])
    setProductSizesError('')
  }

  const handleSaveProduct = async () => {
    if (!editingProduct) return
    const isCreatingProduct = editingProduct.productId < 0
    const name = editingProduct.productName.trim()
    if (name.length < 2 || name.length > 255) {
      setProductNameError('Tên sản phẩm phải có từ 2 đến 255 ký tự.')
      return
    }
    setProductNameError('')
    const priceInput = productPriceInput.trim()
    const price = Number(priceInput)
    if (!priceInput || !/^\d+$/.test(priceInput) || !Number.isSafeInteger(price)) {
      setProductPriceError(priceInput ? 'Giá niêm yết phải là số nguyên không âm.' : 'Vui lòng nhập giá niêm yết.')
      return
    }
    setProductPriceError('')
    const volumeInput = productVolumeInput.trim()
    const volume = volumeInput ? Number(volumeInput) : 0
    if (volumeInput && (!/^\d+$/.test(volumeInput) || !Number.isSafeInteger(volume) || volume < 0)) {
      setProductVolumeError('Định mức phải là số nguyên không âm.')
      return
    }
    setProductVolumeError('')
    const unit = editingProduct.unit.trim()
    if (!unit || unit.length > 20) {
      setProductUnitError('Đơn vị phải có từ 1 đến 20 ký tự.')
      return
    }
    setProductUnitError('')
    const sizeErrors: string[] = []
    const normalizedSizeCodes = new Set<string>()
    editingProductSizes.forEach((size, index) => {
      const sizeName = size.sizeName.trim()
      const sizeCode = size.sizeCode.trim().toUpperCase()
      const extraPriceInput = size.extraPrice.trim()
      const ingredientPercentageInput = size.ingredientPercentage.trim()
      const extraPrice = Number(extraPriceInput)
      const ingredientPercentage = Number(ingredientPercentageInput)

      if (!sizeName || sizeName.length > 50) sizeErrors.push(`Size ${index + 1}: nhập tên từ 1 đến 50 ký tự.`)
      if (!sizeCode || sizeCode.length > 50) {
        sizeErrors.push(`Size ${index + 1}: nhập mã từ 1 đến 50 ký tự.`)
      } else if (normalizedSizeCodes.has(sizeCode)) {
        sizeErrors.push(`Mã size "${sizeCode}" đang bị trùng.`)
      }
      if (sizeCode) normalizedSizeCodes.add(sizeCode)
      if (!extraPriceInput || !/^\d+(?:\.\d+)?$/.test(extraPriceInput) || !Number.isFinite(extraPrice) || extraPrice < 0) {
        sizeErrors.push(`Size ${index + 1}: giá cộng thêm phải là số không âm.`)
      }
      if (!ingredientPercentageInput || !/^\d+$/.test(ingredientPercentageInput) || !Number.isSafeInteger(ingredientPercentage) || ingredientPercentage < 0) {
        sizeErrors.push(`Size ${index + 1}: tỷ lệ định lượng phải là số nguyên không âm.`)
      }
    })
    if (sizeErrors.length > 0) {
      setProductSizesError(sizeErrors[0])
      showToast(sizeErrors[0], 'error')
      return
    }
    setProductSizesError('')

    let imageUrl: string | undefined
    let savingSizes = false
    try {
      if (editingProduct.imageFile) {
        imageUrl = await productApi.uploadImage(editingProduct.imageFile)
      } else if (editingProduct.imagePreview.startsWith('http')) {
        imageUrl = editingProduct.imagePreview
      }
    } catch (reason) {
      if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không tải được ảnh sản phẩm.', 'error')
      }
      return
    }
    const payload: ProductInput = {
      productCode: editingProduct.productCode,
      name,
      categoryId: editingProduct.categoryId,
      price,
      type: editingProduct.productType,
      ...(imageUrl !== undefined && { imageUrl }),
      volume: volume || null,
      unit,
      processingStatus: editingProduct.isActive ? 'active' : 'hidden',
    }
    try {
      const record = isCreatingProduct
        ? await productApi.create(payload)
        : await productApi.updateByCode(editingProduct.productCode, payload)
      const saved = mapProduct(record, categoriesFromApi, editingProduct)
      if (isCreatingProduct) {
        setEditingProduct(saved)
        setProductsList(previous => previous.some(item => item.productId === saved.productId)
          ? previous.map(item => item.productId === saved.productId ? saved : item)
          : [...previous, saved])
        setSelectedProductId(saved.productId)
      }
      savingSizes = true
      const retainedSizeIds = editingProductSizes
        .map(size => size.sizeId)
        .filter((sizeId): sizeId is number => sizeId !== null)
      const removedSizes = productSizesList.filter(size =>
        size.productId === record.productId && !retainedSizeIds.includes(size.sizeId),
      )
      for (const size of removedSizes) {
        await productSizeApi.delete(size.sizeId, { notifyError: false })
        setProductSizesList(previous => previous.filter(item => item.sizeId !== size.sizeId))
      }
      for (let index = 0; index < editingProductSizes.length; index += 1) {
        const draft = editingProductSizes[index]
        const sizePayload = {
          productId: record.productId,
          sizeName: draft.sizeName.trim(),
          sizeCode: draft.sizeCode.trim().toUpperCase(),
          extraPrice: Number(draft.extraPrice),
          ingredientPercentage: Number(draft.ingredientPercentage),
        }
        if (draft.sizeId === null) {
          const createdSize = await productSizeApi.create(sizePayload, { notifyError: false })
          setProductSizesList(previous => [...previous, createdSize])
          setEditingProductSizes(previous => previous.map((size, sizeIndex) =>
            sizeIndex === index ? { ...size, sizeId: createdSize.sizeId } : size,
          ))
        } else {
          const updatedSize = await productSizeApi.update(draft.sizeId, sizePayload, { notifyError: false })
          setProductSizesList(previous => previous.map(size =>
            size.sizeId === updatedSize.sizeId ? updatedSize : size,
          ))
        }
      }
      setProductsList(previous => previous.some(item => item.productId === saved.productId)
        ? previous.map(item => item.productId === saved.productId ? saved : item)
        : [...previous, saved])
      setSelectedProductId(saved.productId)
      closeProductEditor()
      showToast(isCreatingProduct
        ? `Đã thêm sản phẩm "${saved.productName}".`
        : `Đã lưu sản phẩm "${saved.productName}".`)
    } catch (reason) {
      if (savingSizes) {
        const detail = reason instanceof Error ? reason.message : 'Lỗi không xác định.'
        showToast(`Sản phẩm đã lưu nhưng phần kích cỡ chưa hoàn tất: ${detail}`, 'error')
      } else if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không lưu được sản phẩm.', 'error')
      }
    }
  }

  const handleSaveTopping = async () => {
    if (!editingTopping) return
    const isCreating = editingTopping.toppingId < 0
    const toppingCode = editingTopping.toppingCode.trim().toUpperCase()
    const toppingName = editingTopping.toppingName.trim()
    const priceValue = toppingPriceInput.trim()
    const quantityValue = toppingQuantityInput.trim()
    const price = Number(priceValue)
    const standardQuantity = Number(quantityValue)
    const sourceId = editingTopping.itemType === 'semiProduct'
      ? editingTopping.semiProductId
      : editingTopping.ingredientId
    const errors: typeof toppingValidationErrors = {}

    if (!toppingCode || toppingCode.length > 50) {
      errors.toppingCode = 'Mã topping phải có từ 1 đến 50 ký tự.'
    } else if (toppingsList.some(item =>
      item.toppingId !== editingTopping.toppingId && item.toppingCode.toUpperCase() === toppingCode,
    )) {
      errors.toppingCode = 'Mã topping đã tồn tại.'
    }
    if (!toppingName || toppingName.length > 100) {
      errors.toppingName = 'Tên topping phải có từ 1 đến 100 ký tự.'
    }
    if (!priceValue || !/^\d+(?:\.\d+)?$/.test(priceValue) || !Number.isFinite(price) || price < 0) {
      errors.price = 'Phụ thu phải là số không âm hợp lệ.'
    }
    if (!quantityValue || !/^\d+(?:\.\d+)?$/.test(quantityValue) || !Number.isFinite(standardQuantity) || standardQuantity <= 0) {
      errors.standardQuantity = 'Định mức phải là số lớn hơn 0.'
    }
    if (!toppingSources.some(source => source.itemType === editingTopping.itemType && source.id === sourceId)) {
      errors.source = 'Vui lòng chọn mặt hàng kho hợp lệ để trừ.'
    }
    setToppingValidationErrors(errors)
    if (Object.keys(errors).length > 0) return

    setToppingSaving(true)
    let toppingWasSaved = false
    try {
      const imageUrl = editingTopping.imageFile
        ? await productApi.uploadImage(editingTopping.imageFile)
        : editingTopping.imageUrl ?? null
      const payload = {
        toppingCode,
        name: toppingName,
        price,
        imageUrl,
        itemType: editingTopping.itemType,
        semiProductId: editingTopping.itemType === 'semiProduct' ? editingTopping.semiProductId ?? null : null,
        ingredientId: editingTopping.itemType === 'INGREDIENT' ? editingTopping.ingredientId ?? null : null,
        standardQuantity,
        isActive: editingTopping.isActive,
      }
      const record = isCreating
        ? await toppingApi.create(payload)
        : await toppingApi.updateByCode(editingTopping.toppingCode, payload)
      const saved = mapTopping(record, toppingSources, editingTopping)
      toppingWasSaved = true
      setToppingsList(previous => isCreating
        ? previous.some(item => item.toppingId === saved.toppingId) ? previous : [...previous, saved]
        : previous.map(item => item.toppingId === editingTopping.toppingId ? saved : item))
      setEditingTopping(saved)
      setSelectedToppingId(saved.toppingId)

      const currentLinks = await allowedToppings.findAll({ notifyError: false })
      const existingProductIds = currentLinks
        .filter(link => Number(link.toppingId) === Number(saved.toppingId))
        .map(link => Number(link.productId))
      const selectedProductIds = [...new Set(editingToppingProductIds.filter(id => id > 0))]
      await Promise.all([
        ...selectedProductIds.filter(id => !existingProductIds.includes(id)).map(productId =>
          allowedToppings.create({ productId, toppingId: saved.toppingId }, { notifyError: false }),
        ),
        ...existingProductIds.filter(id => !selectedProductIds.includes(id)).map(productId =>
          allowedToppings.delete(`${productId},${saved.toppingId}`, { notifyError: false }),
        ),
      ])
      setProductsList(previous => previous.map(product => ({
        ...product,
        allowedToppingIds: selectedProductIds.includes(product.productId)
          ? [...new Set([...product.allowedToppingIds, saved.toppingId])]
          : product.allowedToppingIds.filter(id => id !== saved.toppingId),
      })))
      closeToppingEditor()
      showToast(`Đã lưu topping và ${selectedProductIds.length} liên kết sản phẩm.`)
    } catch (reason) {
      if (toppingWasSaved) {
        const detail = reason instanceof Error ? reason.message : 'Lỗi không xác định.'
        showToast(`Đã lưu topping nhưng chưa cập nhật được liên kết sản phẩm: ${detail}`, 'error')
      } else if (isCreating && reason instanceof ApiError && reason.status === 409) {
        setToppingValidationErrors(previous => ({ ...previous, toppingCode: reason.message }))
      } else if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không lưu được topping.', 'error')
      }
    } finally {
      setToppingSaving(false)
    }
  }

  const handleDeleteProduct = async (item: ProductItem) => {
    if (!window.confirm(`Xóa sản phẩm "${item.productName}"?`)) return
    try {
      await productApi.deleteByCode(item.productCode)
      const next = productsList.filter(product => product.productId !== item.productId)
      setProductsList(next)
      setSelectedProductId(next[0]?.productId ?? 0)
    } catch (reason) {
      if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không xóa được sản phẩm.', 'error')
      }
    }
  }

  const handleDeleteTopping = async (item: ToppingItem) => {
    if (!window.confirm(`Xóa topping "${item.toppingName}"?`)) return
    try {
      await toppingApi.deleteByCode(item.toppingCode)
      const next = toppingsList.filter(topping => topping.toppingId !== item.toppingId)
      setToppingsList(next)
      setSelectedToppingId(next[0]?.toppingId ?? 0)
    } catch (reason) {
      if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không xóa được topping.', 'error')
      }
    }
  }

  const handlePriceChange = (productId: number, newPrice: number) => {
    const key = `${selectedPriceStore}-${productId}`
    if (newPrice > 0) setStoreCustomPrices(prev => ({ ...prev, [key]: newPrice }))
  }

  const handleDiffChange = (productId: number, basePrice: number, diff: number) => {
    const key = `${selectedPriceStore}-${productId}`
    const np = basePrice + diff
    if (np > 0) setStoreCustomPrices(prev => ({ ...prev, [key]: np }))
  }

  const handleResetSinglePrice = async (productId: number) => {
    const key = `${selectedPriceStore}-${productId}`
    const saved = savedPriceRows[key]
    try {
      if (saved) await storePriceApi.deleteByStoreAndProduct(selectedPriceStore, productId)
      setSavedPriceRows(previous => {
        const next = { ...previous }
        delete next[key]
        return next
      })
      setStoreCustomPrices(previous => {
        const next = { ...previous }
        delete next[key]
        return next
      })
    } catch (reason) {
      if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không thể khôi phục giá chuẩn.', 'error')
      }
    }
  }

  const handleResetAllPrices = async () => {
    if (!window.confirm(`Khôi phục tất cả món tại ${currentStoreInfo?.name} về đúng giá chuẩn HQ?`)) return
    const keys = Object.keys(savedPriceRows).filter(key => key.startsWith(`${selectedPriceStore}-`))
    setStoreCustomPrices(prev => {
      const next = { ...prev }
      Object.keys(next).filter(key => key.startsWith(`${selectedPriceStore}-`)).forEach(key => delete next[key])
      return next
    })
    try {
      await Promise.all(keys.map(key => {
        const productId = Number(key.slice(`${selectedPriceStore}-`.length))
        return storePriceApi.deleteByStoreAndProduct(selectedPriceStore, productId)
      }))
      setSavedPriceRows(previous => {
        const next = { ...previous }
        keys.forEach(key => delete next[key])
        return next
      })
    } catch (reason) {
      if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không thể khôi phục bảng giá.', 'error')
      }
    }
  }

  const handleSavePrices = async () => {
    try {
      const requests = productsList.flatMap(product => {
        const key = `${selectedPriceStore}-${product.productId}`
        const price = storeCustomPrices[key]
        if (price === undefined) return []
        return [storePriceApi.setPrice(selectedPriceStore, product.productId, price)]
      })
      const saved = await Promise.all(requests)
      setSavedPriceRows(previous => {
        const next = { ...previous }
        saved.forEach(record => { next[`${record.branchId}-${record.productId}`] = record })
        return next
      })
      showToast(`Đã lưu bảng giá chi nhánh ${currentStoreInfo?.name ?? ''}.`)
    } catch (reason) {
      if (!(reason instanceof ApiError)) {
        showToast(reason instanceof Error ? reason.message : 'Không lưu được bảng giá.', 'error')
      }
    }
  }

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 24px)', width: '100%', boxSizing: 'border-box', color: '#1e293b' }}>
      
      {/* 1. Header Quản lý */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>🍽️</span>
            <h1 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Quản Trị Thực Đơn & Giá Bán Chuỗi
            </h1>
            <span style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 700 }}>
              🏬 {storeName}
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0' }}>
            Quản lý danh mục món, ma trận topping kèm định lượng kho và tùy biến giá bán theo cơ sở
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {activeTab === 'products' && (
            <button
              onClick={() => {
                const newId = -Date.now()
                const newProd: ProductItem = {
                  productId: newId,
                  productCode: `PRD-${Date.now()}`,
                  productName: 'Món nước mới',
                  categoryId: categoriesFromApi[0]?.categoryId ?? null,
                  categoryName: categoriesFromApi[0]?.categoryName ?? 'Chưa phân loại',
                  price: 35000,
                  costEstimate: 11000,
                  productType: 'processed',
                  volume: 700,
                  unit: 'ml',
                  imagePreview: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&auto=format&fit=crop&q=80',
                  isActive: true,
                  allowedToppingIds: []
                }
                setSelectedProductId(newId)
                openProductEditor(newProd)
              }}
              style={{ background: '#00a884', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              + Tạo Món Bán
            </button>
          )}

          {activeTab === 'toppings' && (
            <button
              onClick={() => {
                const newId = -Date.now()
                const source = toppingSources.find(item => item.itemType === 'semiProduct') ?? toppingSources[0]
                const itemType = source?.itemType ?? 'semiProduct'
                const newTop: ToppingItem = {
                  toppingId: newId,
                  toppingCode: `TOP-${Date.now()}`,
                  toppingName: 'Topping mới',
                  price: 6000,
                  itemType,
                  linkedItemName: source?.name ?? '',
                  standardQuantity: 30,
                  unit: source?.unit ?? '',
                  imageUrl: null,
                  imagePreview: '',
                  semiProductId: itemType === 'semiProduct' ? source?.id ?? null : null,
                  ingredientId: itemType === 'INGREDIENT' ? source?.id ?? null : null,
                  isActive: true
                }
                setSelectedToppingId(newId)
                openToppingEditor(newTop)
              }}
              style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              + Thêm Topping
            </button>
          )}
        </div>
      </div>

      {loadingCatalog && <p style={{ color: '#64748b', margin: '0 0 12px' }}>Đang tải dữ liệu thực đơn...</p>}

      {/* 2. Thanh Tabs Điều Hướng & Bộ Lọc */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 2, borderRadius: 6 }}>
          <button
            onClick={() => setActiveTab('products')}
            style={{
              border: 'none',
              background: activeTab === 'products' ? '#fff' : 'transparent',
              padding: '6px 12px',
              borderRadius: 5,
              fontSize: 12,
              fontWeight: activeTab === 'products' ? 700 : 500,
              color: activeTab === 'products' ? '#0f172a' : '#64748b',
              boxShadow: activeTab === 'products' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer'
            }}
          >
            ☕ Sản Phẩm ({productsList.length})
          </button>
          <button
            onClick={() => setActiveTab('toppings')}
            style={{
              border: 'none',
              background: activeTab === 'toppings' ? '#fff' : 'transparent',
              padding: '6px 12px',
              borderRadius: 5,
              fontSize: 12,
              fontWeight: activeTab === 'toppings' ? 700 : 500,
              color: activeTab === 'toppings' ? '#0f172a' : '#64748b',
              boxShadow: activeTab === 'toppings' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer'
            }}
          >
            🧋 Topping ({toppingsList.length})
          </button>
          <button
            onClick={() => setActiveTab('store-prices')}
            style={{
              border: 'none',
              background: activeTab === 'store-prices' ? '#fff' : 'transparent',
              padding: '6px 12px',
              borderRadius: 5,
              fontSize: 12,
              fontWeight: activeTab === 'store-prices' ? 700 : 500,
              color: activeTab === 'store-prices' ? '#00a884' : '#64748b',
              boxShadow: activeTab === 'store-prices' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer'
            }}
          >
            🏷️ Giá Tại Chi Nhánh
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {activeTab === 'products' && (
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              style={{ padding: '5px 8px', fontSize: 12, fontWeight: 600, color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 5, background: '#fff', outline: 'none' }}
            >
              <option value="all">Tất cả nhóm ({productsList.length})</option>
              {categories.filter(c => c !== 'all').map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}

          <input
            type="text"
            placeholder={activeTab === 'toppings' ? 'Tìm tên/mã topping...' : 'Tìm tên/mã món...'}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ padding: '5px 8px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 5, width: 200, outline: 'none' }}
          />
        </div>
      </div>

      {/* =========================================================================
          TAB 1: SẢN PHẨM & MÓN BÁN (MASTER - DETAIL)
      ========================================================================= */}
      {activeTab === 'products' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: 14, alignItems: 'start' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {productsList
              .filter(p => (selectedCategory === 'all' || p.categoryName === selectedCategory) &&
                           p.productName.toLowerCase().includes(searchTerm.toLowerCase()))
              .map(prod => {
                const isSelected = prod.productId === selectedProductId
                const marginPct = prod.price > 0
                  ? `${Math.round(((prod.price - prod.costEstimate) / prod.price) * 100)}%`
                  : '—'

                return (
                  <div
                    key={prod.productId}
                    onClick={() => setSelectedProductId(prod.productId)}
                    style={{
                      display: 'flex', gap: 10, background: '#fff', borderRadius: 6, padding: 8,
                      border: isSelected ? '2px solid #00a884' : '1px solid #e2e8f0',
                      cursor: 'pointer', transition: 'border-color 0.15s'
                    }}
                  >
                    <div style={{ width: 70, height: 70, borderRadius: 5, overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
                      <SafeImage src={prod.imagePreview} alt={prod.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span style={{ position: 'absolute', bottom: 3, left: 3, background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: 8.5, fontWeight: 700, padding: '1px 4px', borderRadius: 2 }}>
                        {prod.productType === 'processed' ? `${prod.volume}${prod.unit}` : 'Gói'}
                      </span>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 10, color: '#0284c7', fontWeight: 700, fontFamily: 'monospace' }}>
                            {prod.productCode} · {prod.categoryName}
                          </span>
                          <span style={{ fontSize: 9.5, fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: prod.isActive ? '#ecfdf5' : '#f1f5f9', color: prod.isActive ? '#059669' : '#94a3b8' }}>
                            {prod.isActive ? 'Bán' : 'Ẩn'}
                          </span>
                        </div>
                        <strong style={{ fontSize: 13, color: isSelected ? '#00a884' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', marginTop: 2 }}>
                          {prod.productName}
                        </strong>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #f8fafc', paddingTop: 4 }}>
                        <span style={{ fontSize: 11, color: '#64748b' }}>Vốn: {fmt(prod.costEstimate)} ({marginPct})</span>
                        <strong style={{ fontSize: 13, color: '#0f172a' }}>{fmt(prod.price)}</strong>
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, position: 'sticky', top: 16 }}>
            {currentProduct && (
              <>
                <div style={{ display: 'flex', gap: 12, paddingBottom: 12, borderBottom: '1px solid #e2e8f0', alignItems: 'center' }}>
                  <SafeImage src={currentProduct.imagePreview} alt={currentProduct.productName} style={{ width: 68, height: 68, borderRadius: 6, objectFit: 'cover' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>{currentProduct.productCode}</span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          onClick={() => openProductEditor(currentProduct)}
                          style={{ background: '#00a884', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                        >
                          Sửa món
                        </button>
                        <button
                          onClick={() => void handleDeleteProduct(currentProduct)}
                          style={{ background: '#fff', color: '#dc2626', border: '1px solid #fecaca', padding: '4px 8px', borderRadius: 4, fontSize: 11.5, cursor: 'pointer' }}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{currentProduct.productName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                      Giá chuẩn: <strong style={{ color: '#00a884' }}>{fmt(currentProduct.price)}</strong> · Định mức: <strong>{currentProduct.volume} {currentProduct.unit}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                    Kích cỡ bán ({currentProductSizes.length})
                  </div>
                  {currentProductSizes.length === 0 ? (
                    <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', padding: 10, borderRadius: 6, fontSize: 11.5, color: '#64748b' }}>
                      Chưa khai báo size. Món đang dùng giá và định mức gốc.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {currentProductSizes.map(size => (
                        <div key={size.sizeId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '7px 9px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 5 }}>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ fontSize: 11.5, color: '#0f172a' }}>{size.sizeName}</strong>
                            <span style={{ marginLeft: 6, fontSize: 10, color: '#64748b' }}>{size.sizeCode}</span>
                          </div>
                          <div style={{ flexShrink: 0, textAlign: 'right', fontSize: 10.5, color: '#475569' }}>
                            <div>Phụ thu: <strong style={{ color: '#0284c7' }}>+{fmt(Number(size.extraPrice))}</strong></div>
                            <div>Định lượng: <strong>{Number(size.ingredientPercentage)}%</strong></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </>
            )}
          </div>

        </div>
      )}

      {/* =========================================================================
          TAB 2: TOPPING ĐI KÈM (MASTER - DETAIL)
      ========================================================================= */}
      {activeTab === 'toppings' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: 14, alignItems: 'start' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {toppingsList
              .filter(t => t.toppingName.toLowerCase().includes(searchTerm.toLowerCase()) || t.toppingCode.toLowerCase().includes(searchTerm.toLowerCase()))
              .map(top => {
                const isSelected = top.toppingId === selectedToppingId

                return (
                  <div
                    key={top.toppingId}
                    onClick={() => setSelectedToppingId(top.toppingId)}
                    style={{
                      display: 'flex', gap: 10, background: '#fff', borderRadius: 6, padding: 8,
                      border: isSelected ? '2px solid #0284c7' : '1px solid #e2e8f0',
                      cursor: 'pointer', transition: 'border-color 0.15s'
                    }}
                  >
                    <div style={{ width: 64, height: 64, borderRadius: 5, overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
                      <SafeImage src={top.imagePreview} alt={top.toppingName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 10, color: '#0284c7', fontWeight: 700, fontFamily: 'monospace' }}>{top.toppingCode}</span>
                          <span style={{ fontSize: 9.5, fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: top.itemType === 'semiProduct' ? '#eff6ff' : '#fef3c7', color: top.itemType === 'semiProduct' ? '#1d4ed8' : '#b45309' }}>
                            {top.itemType === 'semiProduct' ? 'BTP Nấu' : 'Kho Thô'}
                          </span>
                        </div>
                        <strong style={{ fontSize: 13, color: isSelected ? '#0284c7' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', marginTop: 2 }}>
                          {top.toppingName}
                        </strong>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #f8fafc', paddingTop: 4 }}>
                        <span style={{ fontSize: 11, color: '#64748b' }}>Múc: {top.standardQuantity} {top.unit}</span>
                        <strong style={{ fontSize: 13, color: '#0f172a' }}>+{fmt(top.price)}</strong>
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, position: 'sticky', top: 16 }}>
            {currentTopping && (
              <>
                <div style={{ display: 'flex', gap: 12, paddingBottom: 12, borderBottom: '1px solid #e2e8f0', alignItems: 'center' }}>
                  <SafeImage src={currentTopping.imagePreview} alt={currentTopping.toppingName} style={{ width: 68, height: 68, borderRadius: 6, objectFit: 'cover' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>{currentTopping.toppingCode}</span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          onClick={() => openToppingEditor(currentTopping)}
                          style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                        >
                          Sửa Topping
                        </button>
                        <button
                          onClick={() => void handleDeleteTopping(currentTopping)}
                          style={{ background: '#fff', color: '#dc2626', border: '1px solid #fecaca', padding: '4px 8px', borderRadius: 4, fontSize: 11.5, cursor: 'pointer' }}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{currentTopping.toppingName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                      Phụ thu: <strong style={{ color: '#0284c7' }}>+{fmt(currentTopping.price)}</strong> · Định mức: <strong>{currentTopping.standardQuantity} {currentTopping.unit}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                    Cơ Chế Trừ Tồn Kho Khi Bán
                  </div>
                  <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Nguồn khấu trừ:</span>
                      <strong style={{ color: '#0f172a' }}>{currentTopping.itemType === 'semiProduct' ? 'Bán Thành Phẩm (BTP Nấu mẻ)' : 'Kho Nguyên Liệu Thô'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Mặt hàng trừ kho:</span>
                      <strong style={{ color: '#0284c7' }}>{currentTopping.linkedItemName}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Định lượng tiêu hao / phần:</span>
                      <strong style={{ color: '#059669' }}>{currentTopping.standardQuantity} {currentTopping.unit}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                    Sản phẩm được phép thêm ({currentToppingProducts.length})
                  </div>
                  {currentToppingProducts.length === 0 ? (
                    <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', padding: 10, borderRadius: 6, fontSize: 11.5, color: '#64748b' }}>
                      Chưa liên kết sản phẩm với topping này.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {currentToppingProducts.map(product => (
                        <span key={product.productId} style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', padding: '4px 7px', borderRadius: 999, fontSize: 10.5, fontWeight: 600 }}>
                          {product.productName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

        </div>
      )}

      {/* =========================================================================
          TAB 3: BẢNG GIÁ THEO CHI NHÁNH (THIẾT KẾ MỚI GỌN GÀNG)
      ========================================================================= */}
      {activeTab === 'store-prices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div style={{
            background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#334151' }}>Chi nhánh:</span>
              <select
                value={selectedPriceStore}
                onChange={e => setSelectedPriceStore(Number(e.target.value))}
                style={{ padding: '5px 10px', fontSize: 12.5, fontWeight: 700, color: '#0369a1', border: '1.5px solid #0284c7', borderRadius: 5, background: '#f0f9ff', outline: 'none' }}
              >
                {retailStores.map(s => (
                  <option key={s.id} value={s.id}>🏬 {s.name} ({s.code})</option>
                ))}
              </select>

              <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 9999, background: activeCustomPriceCount > 0 ? '#fef3c7' : '#ecfdf5', color: activeCustomPriceCount > 0 ? '#92400e' : '#047857' }}>
                {activeCustomPriceCount > 0 ? `⚡ ${activeCustomPriceCount} món có giá riêng` : '✓ Đang dùng 100% giá chuẩn'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              {activeCustomPriceCount > 0 && (
                <button
                  onClick={handleResetAllPrices}
                  style={{ background: '#fff', color: '#64748b', border: '1px solid #cbd5e1', borderRadius: 5, padding: '5px 10px', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                >
                  ↺ Về chuẩn tất cả
                </button>
              )}
              <button
                onClick={() => void handleSavePrices()}
                style={{ background: '#00a884', color: '#fff', border: 'none', borderRadius: 5, padding: '5px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                💾 Lưu Bảng Giá
              </button>
            </div>
          </div>

         {/* Bảng giá FULL 100% MÀN HÌNH - KHÔNG BỊ CO CỤM - KHÔNG NHẢY GIÁ */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', width: '100%' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, tableLayout: 'fixed' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#fafbfc' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, width: '42%' }}>
                    TÊN MÓN
                  </th>
                  <th style={{ padding: '12px 14px', textAlign: 'right', color: '#64748b', fontSize: 11, fontWeight: 700, width: '16%' }}>
                    GIÁ CHUẨN HQ
                  </th>
                  <th style={{ padding: '12px 14px', textAlign: 'center', color: '#64748b', fontSize: 11, fontWeight: 700, width: '16%' }}>
                    CHÊNH LỆCH (+/-)
                  </th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', color: '#0369a1', fontSize: 11, fontWeight: 700, width: '18%' }}>
                    GIÁ TẠI QUÁN
                  </th>
                  <th style={{ padding: '12px 14px', textAlign: 'center', color: '#64748b', fontSize: 11, fontWeight: 700, width: '8%' }}>
                    LẠI GIÁ
                  </th>
                </tr>
              </thead>
              <tbody>
                {productsList
                  .filter(p => p.productName.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map(p => {
                    const key = `${selectedPriceStore}-${p.productId}`
                    const override = storeCustomPrices[key]
                    const currentPrice = override ?? p.price
                    const diff = currentPrice - p.price
                    const hasOverride = override !== undefined

                    return (
                      <tr key={p.productId} style={{ borderBottom: '1px solid #f1f5f9', background: hasOverride ? '#f0fdf4' : 'transparent' }}>
                        {/* 1. Tên món: Dãn tự nhiên theo 42% màn hình */}
                        <td style={{ padding: '12px 16px', overflow: 'hidden' }}>
                          <div style={{ fontWeight: 700, color: '#1e293b', fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.productName}
                          </div>
                          <span style={{ fontSize: 11, color: '#64748b' }}>{p.categoryName}</span>
                        </td>

                        {/* 2. Giá chuẩn HQ */}
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: '#64748b', fontSize: 13 }}>
                          {fmt(p.price)}
                        </td>

                        {/* 3. Input Chênh lệch */}
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <NumericInput
                              value={diff === 0 ? '' : diff}
                              placeholder="±0"
                              onChange={e => handleDiffChange(p.productId, p.price, Number(e.target.value))}
                              style={{
                                width: 78,
                                padding: '5px 6px',
                                fontSize: 12,
                                textAlign: 'right',
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                borderRadius: 5,
                                border: '1px solid ' + (diff !== 0 ? (diff > 0 ? '#86efac' : '#fca5a5') : '#cbd5e1'),
                                background: diff !== 0 ? (diff > 0 ? '#f0fdf4' : '#fef2f2') : '#fff',
                                color: diff > 0 ? '#15803d' : diff < 0 ? '#b91c1c' : '#64748b'
                              }}
                            />
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>₫</span>
                          </div>
                        </td>

                        {/* 4. Cột Giá tại quán (Khoá cố định vị trí, tuyệt đối không nhảy) */}
                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                          }}>
                            <NumericInput
                              value={currentPrice}
                              onChange={e => handlePriceChange(p.productId, Number(e.target.value))}
                              style={{
                                width: 100,
                                padding: '5px 8px',
                                fontSize: 13,
                                fontWeight: 700,
                                textAlign: 'right',
                                fontFamily: 'monospace',
                                borderRadius: 5,
                                border: hasOverride ? '1.5px solid #00a884' : '1px solid #cbd5e1',
                                color: hasOverride ? '#047857' : '#0f172a',
                                background: hasOverride ? '#fff' : '#fafbfc'
                              }}
                            />

                            {/* Slot giữ chỗ 60px cố định: Có tag hay không có tag thì ô input vẫn đứng im một chỗ */}
                            <div style={{ width: 60, textAlign: 'left', flexShrink: 0 }}>
                              {hasOverride && (
                                <span style={{
                                  display: 'inline-block',
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  background: diff >= 0 ? '#dcfce7' : '#fee2e2',
                                  color: diff >= 0 ? '#15803d' : '#991b1b',
                                  whiteSpace: 'nowrap',
                                  lineHeight: 1.2
                                }}>
                                  {diff > 0 ? `+${fmt(diff)}` : fmt(diff)}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 5. Nút Khôi phục chuẩn */}
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {hasOverride ? (
                            <button
                              onClick={() => handleResetSinglePrice(p.productId)}
                              title="Khôi phục giá chuẩn"
                              style={{
                                background: '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                borderRadius: 4,
                                padding: '3px 8px',
                                fontSize: 11,
                                color: '#64748b',
                                cursor: 'pointer'
                              }}
                            >
                              ↺
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: '#cbd5e1' }}>Chuẩn</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* =========================================================================
          MODAL 1: SỬA SẢN PHẨM & UPLOAD ẢNH LOCAL
      ========================================================================= */}
      {editingProduct && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 14 }}
          onClick={closeProductEditor}
        >
          <div style={{ background: '#fff', borderRadius: 8, width: '100%', maxWidth: 540, padding: 18, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>
                {editingProduct.productId < 0 ? 'Tạo sản phẩm mới' : `Chỉnh sửa món: ${editingProduct.productName}`}
              </strong>
              <button onClick={closeProductEditor} style={{ border: 'none', background: 'none', fontSize: 16, cursor: 'pointer', color: '#94a3b8' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              
              <div style={{ gridColumn: 'span 2', display: 'flex', gap: 10, alignItems: 'center', background: '#f8fafc', padding: 8, borderRadius: 6, border: '1px dashed #cbd5e1' }}>
                <SafeImage src={editingProduct.imagePreview} alt="Preview món" style={{ width: 56, height: 56, borderRadius: 4, objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334151', display: 'block', marginBottom: 3 }}>
                    Ảnh món (Tải từ máy)
                  </label>
                  <input type="file" accept="image/*" onChange={handleProductImageSelect} style={{ fontSize: 11, color: '#64748b' }} />
                </div>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Tên sản phẩm *</label>
                <input
                  type="text"
                  value={editingProduct.productName}
                  maxLength={255}
                  onChange={e => {
                    const productName = e.target.value
                    setEditingProduct({ ...editingProduct, productName })
                    setProductNameError(productName.trim().length < 2 ? 'Tên sản phẩm phải có ít nhất 2 ký tự.' : '')
                  }}
                  aria-invalid={Boolean(productNameError)}
                  aria-describedby={productNameError ? 'product-name-error' : undefined}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${productNameError ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4 }}
                />
                {productNameError && <p id="product-name-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{productNameError}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Danh mục</label>
                <select
                  value={editingProduct.categoryId ?? ''}
                  onChange={e => {
                    const category = categoriesFromApi.find(item => item.categoryId === Number(e.target.value))
                    setEditingProduct({
                      ...editingProduct,
                      categoryId: category?.categoryId ?? null,
                      categoryName: category?.categoryName ?? 'Chưa phân loại',
                    })
                  }}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="">Chưa phân loại</option>
                  {categoriesFromApi.map(category => <option key={category.categoryId} value={category.categoryId}>{category.categoryName}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Loại sản phẩm *</label>
                <select
                  value={editingProduct.productType}
                  onChange={e => {
                    const productType = e.target.value
                    if (productType === 'processed' || productType === 'packaged') {
                      setEditingProduct({ ...editingProduct, productType })
                    }
                  }}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="processed">Chế biến</option>
                  <option value="packaged">Đóng gói</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Giá niêm yết (VNĐ)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={productPriceInput}
                  onChange={e => {
                    const value = e.target.value
                    const normalizedValue = value.trim()
                    setProductPriceInput(value)
                    setProductPriceError(!normalizedValue
                      ? 'Vui lòng nhập giá niêm yết.'
                      : !/^\d+$/.test(normalizedValue) || !Number.isSafeInteger(Number(normalizedValue))
                        ? 'Giá niêm yết phải là số nguyên không âm.'
                        : '')
                  }}
                  aria-invalid={Boolean(productPriceError)}
                  aria-describedby={productPriceError ? 'product-price-error' : undefined}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${productPriceError ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4, fontWeight: 700 }}
                />
                {productPriceError && <p id="product-price-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{productPriceError}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Đơn vị *</label>
                <input
                  type="text"
                  value={editingProduct.unit}
                  maxLength={20}
                  placeholder="Ví dụ: ml, ly, chai, gói"
                  onChange={e => {
                    const unit = e.target.value
                    setEditingProduct({ ...editingProduct, unit })
                    setProductUnitError(unit.trim() ? '' : 'Vui lòng nhập đơn vị.')
                  }}
                  aria-invalid={Boolean(productUnitError)}
                  aria-describedby={productUnitError ? 'product-unit-error' : undefined}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${productUnitError ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4 }}
                />
                {productUnitError && <p id="product-unit-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{productUnitError}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Định mức ({editingProduct.unit})</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={productVolumeInput}
                  onChange={e => {
                    const value = e.target.value
                    setProductVolumeInput(value)
                    setProductVolumeError(value && !/^\d+$/.test(value) ? 'Định mức phải là số nguyên không âm.' : '')
                  }}
                  aria-invalid={Boolean(productVolumeError)}
                  aria-describedby={productVolumeError ? 'product-volume-error' : undefined}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${productVolumeError ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4 }}
                />
                {productVolumeError && <p id="product-volume-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{productVolumeError}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Trạng thái</label>
                <select
                  value={editingProduct.isActive ? 'active' : 'hidden'}
                  onChange={e => setEditingProduct({
                    ...editingProduct,
                    isActive: e.target.value === 'active',
                  })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="active">Đang bán</option>
                  <option value="hidden">Ẩn</option>
                </select>
              </div>

            </div>

            <section style={{ marginBottom: 14, padding: 10, border: '1px solid #e2e8f0', borderRadius: 6, background: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase' }}>Kích cỡ sản phẩm</div>
                  <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Khai báo size để POS tính phụ thu và định lượng nguyên liệu.</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProductSizes(previous => [...previous, {
                      sizeId: null,
                      sizeName: '',
                      sizeCode: '',
                      extraPrice: '0',
                      ingredientPercentage: '100',
                    }])
                    setProductSizesError('')
                  }}
                  style={{ border: '1px solid #00a884', color: '#008f70', background: '#fff', padding: '4px 8px', borderRadius: 4, fontSize: 10.5, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  + Thêm size
                </button>
              </div>

              {editingProductSizes.length === 0 && (
                <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>Chưa có size. POS sẽ dùng giá và định mức gốc của sản phẩm.</p>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {editingProductSizes.map((size, index) => {
                  const normalizedCode = size.sizeCode.trim().toUpperCase()
                  const duplicateCode = Boolean(normalizedCode) && editingProductSizes.some((other, otherIndex) =>
                    otherIndex !== index && other.sizeCode.trim().toUpperCase() === normalizedCode,
                  )
                  const nameError = !size.sizeName.trim() ? 'Nhập tên size.' : size.sizeName.length > 50 ? 'Tên tối đa 50 ký tự.' : ''
                  const codeError = !normalizedCode
                    ? 'Nhập mã size.'
                    : size.sizeCode.length > 50
                      ? 'Mã tối đa 50 ký tự.'
                      : duplicateCode
                        ? 'Mã size đang bị trùng.'
                        : ''
                  const extraPriceError = !/^\d+(?:\.\d+)?$/.test(size.extraPrice) || !Number.isFinite(Number(size.extraPrice)) || Number(size.extraPrice) < 0
                    ? 'Nhập số không âm.'
                    : ''
                  const percentageError = !/^\d+$/.test(size.ingredientPercentage) || !Number.isSafeInteger(Number(size.ingredientPercentage)) || Number(size.ingredientPercentage) < 0
                    ? 'Nhập số nguyên không âm.'
                    : ''
                  const updateSize = (patch: Partial<ProductSizeDraft>) => {
                    setEditingProductSizes(previous => previous.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, ...patch } : item,
                    ))
                    setProductSizesError('')
                  }
                  const inputStyle = (invalid: boolean): React.CSSProperties => ({
                    boxSizing: 'border-box',
                    width: '100%',
                    minWidth: 0,
                    padding: '5px 6px',
                    fontSize: 11,
                    border: `1px solid ${invalid ? '#ef4444' : '#cbd5e1'}`,
                    borderRadius: 4,
                  })
                  const fieldStyle: React.CSSProperties = { display: 'flex', minWidth: 0, flexDirection: 'column', gap: 2 }
                  const fieldError = (message: string) => message
                    ? <small role="alert" style={{ color: '#dc2626', fontSize: 9, lineHeight: 1.2 }}>{message}</small>
                    : null
                  return (
                    <div key={size.sizeId ?? `new-size-${index}`} style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr 0.85fr 0.9fr auto', gap: 5, alignItems: 'start' }}>
                      <div style={fieldStyle}>
                        <input
                          aria-label={`Tên size ${index + 1}`}
                          aria-invalid={Boolean(nameError)}
                          placeholder="Tên size"
                          maxLength={50}
                          value={size.sizeName}
                          onChange={event => updateSize({ sizeName: event.target.value })}
                          style={inputStyle(Boolean(nameError))}
                        />
                        {fieldError(nameError)}
                      </div>
                      <div style={fieldStyle}>
                        <input
                          aria-label={`Mã size ${index + 1}`}
                          aria-invalid={Boolean(codeError)}
                          placeholder="Mã size"
                          maxLength={50}
                          value={size.sizeCode}
                          onChange={event => updateSize({ sizeCode: event.target.value.toUpperCase() })}
                          style={inputStyle(Boolean(codeError))}
                        />
                        {fieldError(codeError)}
                      </div>
                      <div style={fieldStyle}>
                        <input
                          aria-label={`Phụ thu size ${index + 1}`}
                          aria-invalid={Boolean(extraPriceError)}
                          placeholder="Phụ thu"
                          inputMode="decimal"
                          value={size.extraPrice}
                          onChange={event => updateSize({ extraPrice: event.target.value })}
                          style={inputStyle(Boolean(extraPriceError))}
                        />
                        {fieldError(extraPriceError)}
                      </div>
                      <div style={fieldStyle}>
                        <input
                          aria-label={`Tỷ lệ định lượng size ${index + 1}`}
                          aria-invalid={Boolean(percentageError)}
                          placeholder="% định lượng"
                          inputMode="numeric"
                          value={size.ingredientPercentage}
                          onChange={event => updateSize({ ingredientPercentage: event.target.value })}
                          style={inputStyle(Boolean(percentageError))}
                        />
                        {fieldError(percentageError)}
                      </div>
                      <button
                        type="button"
                        aria-label={`Xóa size ${index + 1}`}
                        onClick={() => {
                          setEditingProductSizes(previous => previous.filter((_, itemIndex) => itemIndex !== index))
                          setProductSizesError('')
                        }}
                        style={{ border: 'none', background: 'transparent', color: '#dc2626', fontSize: 16, cursor: 'pointer', padding: '2px 4px' }}
                      >
                        ×
                      </button>
                    </div>
                  )
                })}
              </div>
              {productSizesError && <p role="alert" style={{ margin: '6px 0 0', color: '#dc2626', fontSize: 11 }}>{productSizesError}</p>}
            </section>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button onClick={closeProductEditor} style={{ border: '1px solid #cbd5e1', background: '#fff', padding: '5px 12px', borderRadius: 4, fontSize: 11.5, cursor: 'pointer' }}>
                Hủy
              </button>
              <button onClick={handleSaveProduct} style={{ border: 'none', background: '#00a884', color: '#fff', padding: '5px 14px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                {editingProduct.productId < 0 ? 'Tạo sản phẩm' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: SỬA TOPPING & UPLOAD ẢNH LOCAL
      ========================================================================= */}
      {editingTopping && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 14 }}
          onClick={closeToppingEditor}
        >
          <div style={{ background: '#fff', borderRadius: 8, width: '100%', maxWidth: 480, padding: 18, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>
                {editingTopping.toppingId < 0 ? 'Tạo topping mới' : `Chỉnh sửa topping: ${editingTopping.toppingName}`}
              </strong>
              <button onClick={closeToppingEditor} style={{ border: 'none', background: 'none', fontSize: 16, cursor: 'pointer', color: '#94a3b8' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              
              <div style={{ gridColumn: 'span 2', display: 'flex', gap: 10, alignItems: 'center', background: '#f8fafc', padding: 8, borderRadius: 6, border: '1px dashed #cbd5e1' }}>
                <SafeImage src={editingTopping.imagePreview} alt="Preview topping" style={{ width: 56, height: 56, borderRadius: 4, objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334151', display: 'block', marginBottom: 3 }}>
                    Ảnh Topping (Tải từ máy)
                  </label>
                  <input type="file" accept="image/*" onChange={handleToppingImageSelect} style={{ fontSize: 11, color: '#64748b' }} />
                  {toppingValidationErrors.image && <p role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{toppingValidationErrors.image}</p>}
                </div>
                {(editingTopping.imagePreview || editingTopping.imageUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTopping({ ...editingTopping, imagePreview: '', imageUrl: null, imageFile: undefined })
                      setToppingValidationErrors(previous => ({ ...previous, image: undefined }))
                    }}
                    style={{ border: '1px solid #fecaca', background: '#fff', color: '#dc2626', borderRadius: 4, padding: '4px 7px', fontSize: 11, cursor: 'pointer' }}
                  >
                    Bỏ ảnh
                  </button>
                )}
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Mã topping *</label>
                <input
                  type="text"
                  value={editingTopping.toppingCode}
                  disabled={editingTopping.toppingId >= 0}
                  maxLength={50}
                  onChange={e => {
                    const toppingCode = e.target.value
                    setEditingTopping({ ...editingTopping, toppingCode })
                    const normalizedCode = toppingCode.trim().toUpperCase()
                    const duplicate = toppingsList.some(item =>
                      item.toppingId !== editingTopping.toppingId && item.toppingCode.toUpperCase() === normalizedCode,
                    )
                    setToppingValidationErrors(previous => ({
                      ...previous,
                      toppingCode: !normalizedCode
                        ? 'Vui lòng nhập mã topping.'
                        : duplicate
                          ? 'Mã topping đã tồn tại.'
                          : undefined,
                    }))
                  }}
                  aria-invalid={Boolean(toppingValidationErrors.toppingCode)}
                  aria-describedby={toppingValidationErrors.toppingCode ? 'topping-code-error' : undefined}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${toppingValidationErrors.toppingCode ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4, background: editingTopping.toppingId >= 0 ? '#f8fafc' : '#fff' }}
                />
                {toppingValidationErrors.toppingCode && <p id="topping-code-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{toppingValidationErrors.toppingCode}</p>}
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Tên topping *</label>
                <input
                  type="text"
                  value={editingTopping.toppingName}
                  maxLength={100}
                  onChange={e => {
                    const toppingName = e.target.value
                    setEditingTopping({ ...editingTopping, toppingName })
                    setToppingValidationErrors(previous => ({
                      ...previous,
                      toppingName: toppingName.trim() ? undefined : 'Vui lòng nhập tên topping.',
                    }))
                  }}
                  aria-invalid={Boolean(toppingValidationErrors.toppingName)}
                  aria-describedby={toppingValidationErrors.toppingName ? 'topping-name-error' : undefined}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${toppingValidationErrors.toppingName ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4 }}
                />
                {toppingValidationErrors.toppingName && <p id="topping-name-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{toppingValidationErrors.toppingName}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Phụ thu (VNĐ) *</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={toppingPriceInput}
                  onChange={e => {
                    const price = e.target.value
                    setToppingPriceInput(price)
                    setToppingValidationErrors(previous => ({
                      ...previous,
                      price: /^\d+(?:\.\d+)?$/.test(price.trim()) && Number.isFinite(Number(price)) && Number(price) >= 0
                        ? undefined
                        : 'Phụ thu phải là số không âm hợp lệ.',
                    }))
                  }}
                  aria-invalid={Boolean(toppingValidationErrors.price)}
                  aria-describedby={toppingValidationErrors.price ? 'topping-price-error' : undefined}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${toppingValidationErrors.price ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4, fontWeight: 700 }}
                />
                {toppingValidationErrors.price && <p id="topping-price-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{toppingValidationErrors.price}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Định mức / phần *</label>
                <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={toppingQuantityInput}
                    onChange={e => {
                      const quantity = e.target.value
                      setToppingQuantityInput(quantity)
                      setToppingValidationErrors(previous => ({
                        ...previous,
                        standardQuantity: /^\d+(?:\.\d+)?$/.test(quantity.trim()) && Number.isFinite(Number(quantity)) && Number(quantity) > 0
                          ? undefined
                          : 'Định mức phải là số lớn hơn 0.',
                      }))
                    }}
                    aria-invalid={Boolean(toppingValidationErrors.standardQuantity)}
                    aria-describedby={toppingValidationErrors.standardQuantity ? 'topping-quantity-error' : undefined}
                    style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: `1px solid ${toppingValidationErrors.standardQuantity ? '#ef4444' : '#cbd5e1'}`, borderRadius: 4 }}
                  />
                  <span style={{ fontSize: 11, color: '#64748b' }}>{editingTopping.unit}</span>
                </div>
                {toppingValidationErrors.standardQuantity && <p id="topping-quantity-error" role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{toppingValidationErrors.standardQuantity}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Nguồn trừ kho</label>
                <select
                  value={editingTopping.itemType}
                  onChange={e => {
                    const itemType = e.target.value
                    if (itemType !== 'semiProduct' && itemType !== 'INGREDIENT') return
                    const source = toppingSources.find(item => item.itemType === itemType)
                    setEditingTopping({
                      ...editingTopping,
                      itemType,
                      linkedItemName: source?.name ?? '',
                      unit: source?.unit ?? '',
                      semiProductId: itemType === 'semiProduct' ? source?.id ?? null : null,
                      ingredientId: itemType === 'INGREDIENT' ? source?.id ?? null : null,
                    })
                    setToppingValidationErrors(previous => ({
                      ...previous,
                      source: source ? undefined : 'Không có mặt hàng kho thuộc loại nguồn này.',
                    }))
                  }}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="semiProduct">Bán Thành Phẩm (BTP Nấu)</option>
                  <option value="INGREDIENT">Nguyên Liệu Thô (Kho)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Mặt hàng kho liên kết</label>
                <select
                  value={editingTopping.itemType === 'semiProduct' ? editingTopping.semiProductId ?? '' : editingTopping.ingredientId ?? ''}
                  onChange={e => {
                    const source = toppingSources.find(item => item.itemType === editingTopping.itemType && item.id === Number(e.target.value))
                    setEditingTopping({
                      ...editingTopping,
                      linkedItemName: source?.name ?? '',
                      unit: source?.unit ?? '',
                      semiProductId: editingTopping.itemType === 'semiProduct' ? source?.id ?? null : null,
                      ingredientId: editingTopping.itemType === 'INGREDIENT' ? source?.id ?? null : null,
                    })
                    setToppingValidationErrors(previous => ({
                      ...previous,
                      source: source ? undefined : 'Vui lòng chọn mặt hàng kho để trừ.',
                    }))
                  }}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="">Chọn mặt hàng kho</option>
                  {toppingSources.filter(source => source.itemType === editingTopping.itemType).map(source =>
                    <option key={source.id} value={source.id}>{source.name}</option>,
                  )}
                </select>
                {toppingValidationErrors.source && <p role="alert" style={{ margin: '4px 0 0', color: '#dc2626', fontSize: 11 }}>{toppingValidationErrors.source}</p>}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Trạng thái</label>
                <select
                  value={editingTopping.isActive ? 'active' : 'hidden'}
                  onChange={e => setEditingTopping({ ...editingTopping, isActive: e.target.value === 'active' })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="active">Đang bán</option>
                  <option value="hidden">Ẩn</option>
                </select>
              </div>
            </div>

            <section style={{ marginBottom: 14, padding: 10, border: '1px solid #e2e8f0', borderRadius: 6, background: '#f8fafc' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 3 }}>
                Liên kết sản phẩm
              </div>
              <div style={{ fontSize: 10, color: '#64748b', marginBottom: 7 }}>
                Chọn các sản phẩm được phép gọi topping này. Liên kết sẽ lưu vào bảng sản phẩm-topping.
              </div>
              {productsList.length === 0 ? (
                <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>Chưa có sản phẩm để liên kết.</p>
              ) : (
                <div style={{ maxHeight: 150, overflowY: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                  {productsList.map(product => {
                    const checked = editingToppingProductIds.includes(product.productId)
                    return (
                      <label key={product.productId} style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, padding: '5px 6px', border: '1px solid #e2e8f0', borderRadius: 4, background: checked ? '#eff6ff' : '#fff', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={event => {
                            setEditingToppingProductIds(previous => event.target.checked
                              ? previous.includes(product.productId) ? previous : [...previous, product.productId]
                              : previous.filter(id => id !== product.productId))
                          }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 10.5, color: '#1e293b', fontWeight: checked ? 700 : 500 }}>
                          {product.productName}
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </section>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button type="button" onClick={closeToppingEditor} style={{ border: '1px solid #cbd5e1', background: '#fff', padding: '5px 12px', borderRadius: 4, fontSize: 11.5, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="button" disabled={toppingSaving} onClick={() => void handleSaveTopping()} style={{ border: 'none', background: '#0284c7', color: '#fff', padding: '5px 14px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: toppingSaving ? 'wait' : 'pointer', opacity: toppingSaving ? 0.7 : 1 }}>
                {toppingSaving ? 'Đang lưu...' : editingTopping.toppingId < 0 ? 'Tạo topping' : 'Lưu topping'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}