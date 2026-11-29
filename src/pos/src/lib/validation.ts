export function getFieldValidationMessage(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const value = field.value.trim()
  const label = (
    field.getAttribute('aria-label')
    || field.closest('label')?.textContent
    || field.getAttribute('placeholder')
    || field.getAttribute('name')
    || 'Trường nhập'
  ).replace(/\s+/g, ' ').trim()
  const fieldLabel = label.replace(/\*+$/, '').trim()

  if (field.hasAttribute('required') && !value) {
    return `Vui lòng nhập ${fieldLabel}.`
  }
  if (!value) return ''

  if (field.validity.patternMismatch) return `${fieldLabel} không đúng định dạng.`
  if (field.validity.tooShort) return `${fieldLabel} chưa đủ độ dài tối thiểu.`
  if (field.validity.tooLong) return `${fieldLabel} vượt quá độ dài cho phép.`

  if (field instanceof HTMLInputElement) {
    if (field.type === 'email' && field.validity.typeMismatch) {
      return 'Địa chỉ email không đúng định dạng.'
    }
    if ((field.inputMode === 'tel' || /số điện thoại|điện thoại|phone/i.test(label))
      && !/^(?:0(?:[35789]\d{8}|2\d{8,9})|\+?84(?:[35789]\d{8}|2\d{8,9}))$/.test(value)) {
      return 'Số điện thoại không đúng định dạng Việt Nam.'
    }
    if (/mã pin|pin/i.test(label)) {
      if (!/^\d+$/.test(value)) return 'Mã PIN chỉ được nhập chữ số.'
      if (value.length < 4) return 'Mã PIN phải có ít nhất 4 chữ số.'
      if (value.length > 8) return 'Mã PIN không được quá 8 chữ số.'
    }
    if (field.type === 'date' && (field.validity.badInput || !/^\d{4}-\d{2}-\d{2}$/.test(value))) {
      return 'Ngày không đúng định dạng.'
    }
    if (field.type === 'number') {
      if (field.validity.badInput) return `${fieldLabel} phải là số hợp lệ.`
      const number = Number(value)
      if (!Number.isFinite(number)) return `${fieldLabel} phải là số hợp lệ.`
      if (number < 0) return `${fieldLabel} không được là số âm.`
      if (field.min !== '' && number < Number(field.min)) return `${fieldLabel} không được nhỏ hơn ${field.min}.`
      if (field.max !== '' && number > Number(field.max)) return `${fieldLabel} không được lớn hơn ${field.max}.`
      if (field.validity.stepMismatch) {
        return field.step === '1' ? `${fieldLabel} phải là số nguyên.` : `${fieldLabel} không đúng bước giá trị cho phép.`
      }
    }
  }

  if (field.validity.rangeUnderflow && field instanceof HTMLInputElement) {
    return `${fieldLabel} không được nhỏ hơn ${field.min}.`
  }
  if (field.validity.rangeOverflow && field instanceof HTMLInputElement) {
    return `${fieldLabel} không được lớn hơn ${field.max}.`
  }
  return ''
}
