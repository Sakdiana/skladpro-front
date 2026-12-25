import { barcodeSvgString } from '@/components/ui/Barcode'

/** Печать этикеток коробок: открывает окно с этикетками 58×40 мм и вызывает печать */
export function printBoxLabels(boxes) {
  const w = window.open('', '_blank', 'width=720,height=800')
  if (!w) return false
  const labels = boxes
    .map((b) => `<div class="label"><div class="t">Коробка</div>${barcodeSvgString(b.number)}<div class="c">Товаров: ${b.count ?? 0}</div></div>`)
    .join('')
  w.document.write(`<!doctype html><html><head><title>Этикетки коробок</title><style>
    @page { size: 58mm 40mm; margin: 0 }
    body { margin: 0; font-family: Arial, sans-serif }
    .label { width: 58mm; height: 40mm; box-sizing: border-box; padding: 3mm; display: flex; flex-direction: column;
      align-items: center; justify-content: center; page-break-after: always; border: 1px dashed #ccc }
    .label svg { max-width: 100%; height: auto }
    .t { font-size: 10px; font-weight: bold; margin-bottom: 2mm } .c { font-size: 9px; margin-top: 1mm }
    @media print { .label { border: none } }
  </style></head><body>${labels}<script>window.onload=()=>{window.print()}<\/script></body></html>`)
  w.document.close()
  return true
}
