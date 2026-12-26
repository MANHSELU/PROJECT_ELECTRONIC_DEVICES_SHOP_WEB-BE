import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  createProduct,
  deleteProductImage,
  getCategoryTree,
  getProductDetail,
  updateProduct,
} from '../../api/admin'
import Button from '../../components/Button'
import PriceTierEditor, { validateTiers } from '../../components/admin/PriceTierEditor'
import type { TierRow } from '../../components/admin/PriceTierEditor'
import StockAdjustDialog from '../../components/admin/StockAdjustDialog'
import StockMovementTable from '../../components/admin/StockMovementTable'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { AttributeInput, CategoryNode, ProductData, ProductImage } from '../../types/admin'
import type { StockMovement } from '../../types/stock'
import { findCategoryBuildSlot, getSlotAttributeHint } from '../../utils/buildSlots'
import { buildCategoryOptions } from './AdminProductsPage'
import FieldError from '../../components/FieldError'
import { checkPrice, checkQuantity, checkWarranty, checkWholeNumber, MAX_STOCK } from '../../utils/validation'

const MAX_IMAGES = 8
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_TYPES: string[] = ['image/jpeg', 'image/png', 'image/webp']

interface NewImage {
  file: File
  previewUrl: string
}

export default function AdminProductFormPage() {
  const params = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { user } = useAuth()
  const editingId: number | null = params.id ? Number(params.id) : null
  let canManage = false
  if (user !== null && user.role === 'ADMIN') {
    canManage = true
  }
  const [tab, setTab] = useState<'info' | 'stock'>('info')
  const [adjustOpen, setAdjustOpen] = useState<boolean>(false)
  const [stockReloadKey, setStockReloadKey] = useState<number>(0)

  const [name, setName] = useState<string>('')
  const [sku, setSku] = useState<string>('')
  const [partNumber, setPartNumber] = useState<string>('')
  const [manufacturer, setManufacturer] = useState<string>('')
  const [packageType, setPackageType] = useState<string>('')
  const [datasheetUrl, setDatasheetUrl] = useState<string>('')
  const [description, setDescription] = useState<string>('')
  const [price, setPrice] = useState<string>('')
  const [quantity, setQuantity] = useState<string>('0')
  const [minOrderQty, setMinOrderQty] = useState<string>('1')
  const [warrantyMonths, setWarrantyMonths] = useState<string>('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [attributes, setAttributes] = useState<AttributeInput[]>([])
  const [tierRows, setTierRows] = useState<TierRow[]>([])
  const [isActive, setIsActive] = useState<boolean>(true)
  const [oldImages, setOldImages] = useState<ProductImage[]>([])
  const [newImages, setNewImages] = useState<NewImage[]>([])
  const [categories, setCategories] = useState<CategoryNode[]>([])

  const [loading, setLoading] = useState<boolean>(editingId !== null)
  const [saving, setSaving] = useState<boolean>(false)
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    async function load() {
      try {
        const tree = await getCategoryTree()
        setCategories(tree)
        if (editingId !== null) {
          const product = await getProductDetail(editingId)
          setName(product.name)
          setSku(product.sku)
          setPartNumber(product.partNumber || '')
          setManufacturer(product.manufacturer || '')
          setPackageType(product.packageType || '')
          setDatasheetUrl(product.datasheetUrl || '')
          setDescription(product.description || '')
          setPrice(String(product.price))
          setQuantity(String(product.quantity))
          setMinOrderQty(String(product.minOrderQty || 1))
          if (product.warrantyMonths !== null && product.warrantyMonths !== undefined) {
            setWarrantyMonths(String(product.warrantyMonths))
          }
          setCategoryId(product.category ? String(product.category.id) : '')
          setOldImages(product.images)
          const list: AttributeInput[] = []
          for (let i = 0; i < product.attributes.length; i++) {
            const attr = product.attributes[i]
            list.push({ name: attr.name, value: attr.value, unit: attr.unit || '' })
          }
          setAttributes(list)
          const tiers: TierRow[] = []
          const savedTiers = product.priceTiers || []
          for (let i = 0; i < savedTiers.length; i++) {
            tiers.push({ minQty: String(savedTiers[i].minQty), unitPrice: String(savedTiers[i].unitPrice) })
          }
          setTierRows(tiers)
          setIsActive(product.isActive)
        }
      } catch (err) {
        setErrors([err instanceof Error ? err.message : 'Không tải được dữ liệu'])
      }
      setLoading(false)
    }
    load()
  }, [editingId])

  function addAttribute() {
    setAttributes([...attributes, { name: '', value: '', unit: '' }])
  }

  function changeAttribute(index: number, field: 'name' | 'value' | 'unit', text: string) {
    const list = attributes.map((item) => item)
    list[index] = { ...list[index], [field]: text }
    setAttributes(list)
  }

  function removeAttribute(index: number) {
    const list: AttributeInput[] = []
    for (let i = 0; i < attributes.length; i++) {
      if (i !== index) {
        list.push(attributes[i])
      }
    }
    setAttributes(list)
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files
    if (files === null) {
      return
    }
    const problems: string[] = []
    const added: NewImage[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!ALLOWED_TYPES.includes(file.type)) {
        problems.push('"' + file.name + '" không phải ảnh jpg/png/webp')
      } else if (file.size > MAX_IMAGE_SIZE) {
        problems.push('"' + file.name + '" lớn hơn 5MB')
      } else if (oldImages.length + newImages.length + added.length >= MAX_IMAGES) {
        problems.push('Tối đa ' + MAX_IMAGES + ' ảnh')
        break
      } else {
        added.push({ file: file, previewUrl: URL.createObjectURL(file) })
      }
    }
    setErrors(problems)
    setNewImages([...newImages, ...added])
    event.target.value = ''
  }

  function removeNewImage(index: number) {
    const list: NewImage[] = []
    for (let i = 0; i < newImages.length; i++) {
      if (i !== index) {
        list.push(newImages[i])
      }
    }
    URL.revokeObjectURL(newImages[index].previewUrl)
    setNewImages(list)
  }

  async function removeOldImage(image: ProductImage) {
    if (editingId === null) {
      return
    }
    if (oldImages.length + newImages.length <= 1) {
      showToast('error', 'Sản phẩm phải còn ít nhất 1 ảnh')
      return
    }
    if (!window.confirm('Xóa ảnh này?')) {
      return
    }
    try {
      await deleteProductImage(editingId, image.id)
      const list: ProductImage[] = []
      for (let i = 0; i < oldImages.length; i++) {
        if (oldImages[i].id !== image.id) {
          list.push(oldImages[i])
        }
      }
      setOldImages(list)
      showToast('success', 'Đã xóa ảnh')
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không xóa được ảnh')
    }
  }

  function validate(): string[] {
    const list: string[] = []
    if (name.trim() === '') {
      list.push('Tên sản phẩm là bắt buộc')
    } else if (name.trim().length > 255) {
      list.push('Tên sản phẩm tối đa 255 ký tự')
    }
    if (canManage && sku.trim() === '') {
      list.push('SKU là bắt buộc')
    }
    const priceNumber = Number(price)
    if (canManage && checkPrice(price) !== '') {
      list.push('Giá phải là số nguyên từ 1 đến 1 tỷ')
    }
    const quantityNumber = Number(quantity)
    if (editingId === null) {
      if (quantity.trim() === '' || isNaN(quantityNumber) || quantityNumber < 0 || quantityNumber > MAX_STOCK || !Number.isInteger(quantityNumber)) {
        list.push('Tồn kho phải là số nguyên từ 0 đến 100.000')
      }
    }
    if (checkQuantity(minOrderQty) !== '') {
      list.push('Số lượng đặt tối thiểu phải từ 1 đến 999')
    }
    if (warrantyMonths.trim() !== '') {
      const monthsNumber = Number(warrantyMonths)
      if (isNaN(monthsNumber) || monthsNumber < 0 || monthsNumber > 120 || !Number.isInteger(monthsNumber)) {
        list.push('Bảo hành phải là số tháng từ 0 đến 120')
      }
    }
    if (canManage && categoryId === '') {
      list.push('Hãy chọn danh mục')
    }
    if (datasheetUrl.trim() !== '' && !/^https?:\/\/\S+$/i.test(datasheetUrl.trim())) {
      list.push('Link tài liệu kỹ thuật phải bắt đầu bằng http:// hoặc https://')
    }
    for (let i = 0; i < tierRows.length; i++) {
      if (canManage && checkPrice(tierRows[i].unitPrice) !== '') {
        list.push('Giá theo số lượng dòng ' + (i + 1) + ' phải là số nguyên từ 1 đến 1 tỷ')
      }
    }
    const usedNames: string[] = []
    for (let i = 0; i < attributes.length; i++) {
      const attrName = attributes[i].name.trim()
      if (attrName === '' || attributes[i].value.trim() === '') {
        list.push('Thông số dòng ' + (i + 1) + ' cần có tên và giá trị')
      } else if (usedNames.includes(attrName.toLowerCase())) {
        list.push('Tên thông số "' + attrName + '" bị trùng')
      } else {
        usedNames.push(attrName.toLowerCase())
      }
    }
    if (canManage) {
      const tierProblems = validateTiers(tierRows, priceNumber)
      for (let i = 0; i < tierProblems.length; i++) {
        list.push(tierProblems[i])
      }
    }
    if (editingId === null && newImages.length < 1) {
      list.push('Cần ít nhất 1 ảnh')
    }
    if (oldImages.length + newImages.length > MAX_IMAGES) {
      list.push('Tối đa ' + MAX_IMAGES + ' ảnh')
    }
    return list
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const problems = validate()
    setErrors(problems)
    if (problems.length > 0) {
      return
    }
    const data: ProductData = {
      name: name.trim(),
      partNumber: partNumber.trim(),
      manufacturer: manufacturer.trim(),
      packageType: packageType.trim(),
      datasheetUrl: datasheetUrl.trim(),
      description: description.trim(),
      minOrderQty: Number(minOrderQty),
      attributes: attributes.map((item) => ({
        name: item.name.trim(),
        value: item.value.trim(),
        unit: item.unit.trim(),
      })),
    }
    if (canManage) {
      data.sku = sku.trim()
      data.price = Number(price)
      data.categoryId = Number(categoryId)
      data.isActive = isActive
      data.priceTiers = tierRows.map((row) => ({ minQty: Number(row.minQty), unitPrice: Number(row.unitPrice) }))
    }
    if (editingId === null) {
      data.quantity = Number(quantity)
    }
    if (warrantyMonths.trim() === '') {
      data.clearWarranty = true
    } else {
      data.warrantyMonths = Number(warrantyMonths)
    }
    const files: File[] = []
    for (let i = 0; i < newImages.length; i++) {
      files.push(newImages[i].file)
    }
    setSaving(true)
    try {
      if (editingId === null) {
        await createProduct(data, files)
        showToast('success', 'Đã thêm sản phẩm')
      } else {
        await updateProduct(editingId, data, files)
        showToast('success', 'Đã cập nhật sản phẩm')
      }
      navigate('/admin/products')
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Lưu thất bại'])
    }
    setSaving(false)
  }

  function handleAdjustDone(movement: StockMovement) {
    setAdjustOpen(false)
    setQuantity(String(movement.quantityAfter))
    setStockReloadKey(stockReloadKey + 1)
    showToast('success', 'Đã điều chỉnh tồn kho')
  }

  function getTabClass(active: boolean): string {
    const base = 'notch-sm border-b-2 px-4 py-2 font-display text-sm font-semibold uppercase tracking-wide transition-colors '
    if (active) {
      return base + 'border-brand text-brand'
    }
    return base + 'border-transparent text-muted hover:text-heading'
  }

  let lockedClass = ''
  if (!canManage) {
    lockedClass = ' cursor-not-allowed opacity-70'
  }

  const categoryOptions: { id: number; label: string }[] = []
  buildCategoryOptions(categories, 0, categoryOptions)

  let buildSlotHint: string[] = []
  if (categoryId !== '') {
    const slot = findCategoryBuildSlot(categories, Number(categoryId), null)
    if (slot !== null) {
      buildSlotHint = getSlotAttributeHint(slot)
    }
  }

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }

  return (
    <div className="max-w-3xl">
      <Link to="/admin/products" className="text-sm text-brand underline">
        &larr; Danh sách sản phẩm
      </Link>
      <h1 className="mb-4 mt-2 font-display text-2xl font-bold uppercase tracking-wide text-heading">{editingId === null ? 'Thêm sản phẩm' : 'Sửa sản phẩm'}</h1>

      {editingId !== null && (
        <div role="tablist" aria-label="Phần của sản phẩm" className="mb-4 flex gap-1 border-b border-line">
          <button type="button" role="tab" aria-selected={tab === 'info'} className={getTabClass(tab === 'info')} onClick={() => setTab('info')}>
            Thông tin
          </button>
          <button type="button" role="tab" aria-selected={tab === 'stock'} className={getTabClass(tab === 'stock')} onClick={() => setTab('stock')}>
            Lịch sử kho
          </button>
        </div>
      )}

      {editingId !== null && tab === 'stock' && (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">
              Tồn kho hiện tại: <strong className="font-mono text-heading">{quantity}</strong>
            </p>
            <Button type="button" onClick={() => setAdjustOpen(true)}>
              Điều chỉnh kho
            </Button>
          </div>
          <StockMovementTable productId={editingId} reloadKey={stockReloadKey} />
        </div>
      )}

      {adjustOpen && editingId !== null && (
        <StockAdjustDialog
          productId={editingId}
          productName={name}
          currentQuantity={Number(quantity)}
          onClose={() => setAdjustOpen(false)}
          onDone={handleAdjustDone}
        />
      )}

      {tab === 'info' && !canManage && (
        <p className="notch-sm mb-4 border border-line bg-soft p-3 text-sm text-muted">
          Bạn được sửa tên, mô tả, thông số và ảnh. Giá, bậc giá, danh mục, SKU và ẩn/hiện chỉ quản trị viên được sửa.
        </p>
      )}

      {tab === 'info' && (
        <div>
          {errors.length > 0 && (
            <div role="alert" className="notch-sm mb-4 border border-danger bg-card p-3 text-sm text-danger">
              <strong>Lỗi:</strong>
              <ul className="list-disc pl-5">
                {errors.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 notch border border-line bg-card p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p-name" className="mb-1 block text-sm font-semibold">
                  Tên sản phẩm *
                </label>
                <input id="p-name" className="input-field" maxLength={255} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="p-sku" className="mb-1 block text-sm font-semibold">
                  SKU * (không trùng)
                </label>
                <input
                  id="p-sku"
                  className={'input-field font-mono' + lockedClass}
                  maxLength={64}
                  value={sku}
                  readOnly={!canManage}
                  onChange={(e) => setSku(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="p-part" className="mb-1 block text-sm font-semibold">
                  Mã nhà sản xuất (part number)
                </label>
                <input id="p-part" className="input-field font-mono" maxLength={100} value={partNumber} onChange={(e) => setPartNumber(e.target.value)} />
              </div>
              <div>
                <label htmlFor="p-man" className="mb-1 block text-sm font-semibold">
                  Hãng sản xuất
                </label>
                <input id="p-man" className="input-field" maxLength={100} value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} />
              </div>
              <div>
                <label htmlFor="p-pack" className="mb-1 block text-sm font-semibold">
                  Quy cách đóng gói
                </label>
                <input id="p-pack" className="input-field" maxLength={50} placeholder="Ví dụ: Hộp, Tray" value={packageType} onChange={(e) => setPackageType(e.target.value)} />
              </div>
              <div>
                <label htmlFor="p-ds" className="mb-1 block text-sm font-semibold">
                  Link tài liệu kỹ thuật
                </label>
                <input id="p-ds" className="input-field" maxLength={500} value={datasheetUrl} onChange={(e) => setDatasheetUrl(e.target.value)} placeholder="https://..." />
              </div>
              <div>
                <label htmlFor="p-price" className="mb-1 block text-sm font-semibold">
                  Giá (VND) *
                </label>
                <input
                  id="p-price"
                  type="number"
                  min={0}
                  className={'input-field font-mono' + lockedClass}
                  value={price}
                  readOnly={!canManage}
                  onChange={(e) => setPrice(e.target.value)}
                />
                <FieldError text={canManage && price !== '' ? checkPrice(price) : ''} />
              </div>
              <div>
                <label htmlFor="p-qty" className="mb-1 block text-sm font-semibold">
                  Tồn kho *
                </label>
                {editingId === null && (
                  <input id="p-qty" type="number" min={0} className="input-field font-mono" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                )}
                {editingId === null && <FieldError text={quantity !== '' ? checkWholeNumber(quantity, 0, MAX_STOCK) : ''} />}
                {editingId !== null && (
                  <div className="flex gap-2">
                    <input id="p-qty" type="number" className="input-field cursor-not-allowed font-mono opacity-70" value={quantity} readOnly />
                    <Button type="button" className="shrink-0" onClick={() => setAdjustOpen(true)}>
                      Điều chỉnh kho
                    </Button>
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="p-min" className="mb-1 block text-sm font-semibold">
                  Số lượng đặt tối thiểu
                </label>
                <input id="p-min" type="number" min={1} className="input-field font-mono" value={minOrderQty} onChange={(e) => setMinOrderQty(e.target.value)} />
                <FieldError text={checkQuantity(minOrderQty)} />
              </div>
              <div>
                <label htmlFor="p-warranty" className="mb-1 block text-sm font-semibold">
                  Bảo hành (tháng)
                </label>
                <input
                  id="p-warranty"
                  type="number"
                  min={0}
                  max={120}
                  className="input-field font-mono"
                  placeholder="Để trống nếu không rõ"
                  value={warrantyMonths}
                  onChange={(e) => setWarrantyMonths(e.target.value)}
                />
                <FieldError text={checkWarranty(warrantyMonths)} />
              </div>
              <div>
                <label htmlFor="p-cat" className="mb-1 block text-sm font-semibold">
                  Danh mục *
                </label>
                <select
                  id="p-cat"
                  className={'input-field' + lockedClass}
                  value={categoryId}
                  disabled={!canManage}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">-- Chọn danh mục --</option>
                  {categoryOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="p-desc" className="mb-1 block text-sm font-semibold">
                Mô tả
              </label>
              <textarea id="p-desc" rows={4} className="input-field" maxLength={255} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            <PriceTierEditor rows={tierRows} onChange={setTierRows} readOnly={!canManage} />

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                className="h-4 w-4 accent-cyan-500"
                checked={isActive}
                disabled={!canManage}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              {isActive ? 'Đang bán' : 'Đã ẩn'}
              {canManage ? ' (bỏ chọn để ẩn sản phẩm khỏi cửa hàng)' : ' (chỉ quản trị viên được ẩn/hiện)'}
            </label>

            <fieldset>
              <legend className="mb-2 font-display text-sm font-semibold uppercase tracking-wide text-heading">Thông số kỹ thuật</legend>
              {buildSlotHint.length > 0 && (
                <p className="notch-sm mb-2 border border-line bg-soft p-2 text-xs text-muted">
                  Danh mục này dùng cho Build PC. Nhập đúng tên thông số để hệ thống kiểm tra tương thích: {buildSlotHint.join('; ')}.
                </p>
              )}
              {attributes.length === 0 && <p className="mb-2 text-sm text-muted">Chưa có thông số nào.</p>}
              {attributes.map((attr, index) => (
                <div key={index} className="mb-2 flex flex-wrap gap-2">
                  <input
                    aria-label={'Tên thông số ' + (index + 1)}
                    className="input-field flex-1"
                    placeholder="Tên (Điện áp)"
                    value={attr.name}
                    onChange={(e) => changeAttribute(index, 'name', e.target.value)}
                  />
                  <input
                    aria-label={'Giá trị thông số ' + (index + 1)}
                    className="input-field flex-1 font-mono"
                    placeholder="Giá trị (3.3V)"
                    value={attr.value}
                    onChange={(e) => changeAttribute(index, 'value', e.target.value)}
                  />
                  <input
                    aria-label={'Đơn vị thông số ' + (index + 1)}
                    className="input-field w-24 font-mono"
                    placeholder="Đơn vị"
                    value={attr.unit}
                    onChange={(e) => changeAttribute(index, 'unit', e.target.value)}
                  />
                  <button type="button" className="notch-sm px-2 py-2 text-danger hover:bg-danger/10" onClick={() => removeAttribute(index)}>
                    Xóa dòng
                  </button>
                </div>
              ))}
              <Button type="button" onClick={addAttribute}>
                Thêm thông số
              </Button>
            </fieldset>

            <fieldset>
              <legend className="mb-2 font-display text-sm font-semibold uppercase tracking-wide text-heading">Ảnh (tối đa 8 ảnh, jpg/png/webp, mỗi ảnh tối đa 5MB)</legend>
              <div className="mb-2 flex flex-wrap gap-3">
                {oldImages.map((image) => (
                  <div key={image.id} className="w-24 text-center">
                    <img src={image.url} alt="Ảnh hiện có" className="h-24 w-24 border border-line object-cover" />
                    <button type="button" className="notch-sm mt-1 w-full px-1 py-1 text-xs text-danger hover:bg-danger/10" onClick={() => removeOldImage(image)}>
                      Xóa ảnh
                    </button>
                  </div>
                ))}
                {newImages.map((image, index) => (
                  <div key={image.previewUrl} className="w-24 text-center">
                    <img src={image.previewUrl} alt={'Ảnh mới ' + (index + 1)} className="h-24 w-24 border border-line object-cover" />
                    <button type="button" className="notch-sm mt-1 w-full px-1 py-1 text-xs text-danger hover:bg-danger/10" onClick={() => removeNewImage(index)}>
                      Bỏ ảnh
                    </button>
                  </div>
                ))}
              </div>
              <label htmlFor="p-images" className="mb-1 block text-sm text-muted">
                Chọn thêm ảnh
              </label>
              <input id="p-images" type="file" className="input-field" accept="image/jpeg,image/png,image/webp" multiple onChange={handleFiles} />
            </fieldset>

            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu sản phẩm'}
              </Button>
              <Link to="/admin/products" className="btn btn-secondary">
                Hủy
              </Link>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
