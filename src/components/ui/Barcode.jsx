import JsBarcode from 'jsbarcode'
import { useEffect, useRef } from 'react'

export function Barcode({ value, format = 'CODE128', height = 40, width = 1.4, fontSize = 11, displayValue = true, className }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current || !value) return
    try {
      JsBarcode(ref.current, value, { format, height, width, fontSize, displayValue, margin: 0, background: 'transparent' })
    } catch {
      JsBarcode(ref.current, value, { format: 'CODE128', height, width, fontSize, displayValue, margin: 0, background: 'transparent' })
    }
  }, [value, format, height, width, fontSize, displayValue])
  return <svg ref={ref} className={className} />
}

// eslint-disable-next-line react-refresh/only-export-components
export function barcodeSvgString(value, opts = {}) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  JsBarcode(svg, value, { format: 'CODE128', height: 50, width: 1.6, fontSize: 12, margin: 0, ...opts })
  return svg.outerHTML
}
