import { useRef, useState } from 'react'
import { scanMeal, scanMealText, type MealScanResult } from '../../lib/openrouter'
import Badge from '../ui/Badge'
import Button from '../ui/Button'

interface Props {
  onResult: (result: MealScanResult) => void
}

export default function MealScanUpload({ onResult }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState('')
  const [textMode, setTextMode] = useState(false)
  const [description, setDescription] = useState('')
  const [lastResult, setLastResult] = useState<MealScanResult | null>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      const dataUrl = reader.result as string
      setPreview(dataUrl)
      const base64 = dataUrl.split(',')[1]
      const mimeType = file.type
      setScanning(true)
      setError('')
      try {
        const result = await scanMeal(base64, mimeType)
        setLastResult(result)
        onResult(result)
      } catch {
        setError('Scan failed. Try describing the meal instead.')
        setTextMode(true)
      } finally {
        setScanning(false)
      }
    }
    reader.readAsDataURL(file)
  }

  async function handleTextScan() {
    if (!description.trim()) return
    setScanning(true)
    setError('')
    try {
      const result = await scanMealText(description.trim())
      setLastResult(result)
      onResult(result)
      setTextMode(false)
    } catch {
      setError('Could not estimate macros. Enter them manually.')
    } finally {
      setScanning(false)
    }
  }

  const confidenceColor = lastResult?.confidence === 'high' ? 'green' : lastResult?.confidence === 'medium' ? 'amber' : 'red'

  return (
    <div className="space-y-3">
      <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" />

      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fileRef.current?.click()}
          disabled={scanning}
          className="flex-1"
        >
          {scanning ? 'Scanning…' : '📷 Scan photo'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setTextMode(!textMode)}
          className="flex-1"
        >
          ✏️ Describe meal
        </Button>
      </div>

      {textMode && (
        <div className="flex gap-2">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. pad kra pao with rice, large"
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500"
            onKeyDown={(e) => e.key === 'Enter' && handleTextScan()}
          />
          <Button size="sm" onClick={handleTextScan} disabled={scanning}>
            {scanning ? '…' : 'Go'}
          </Button>
        </div>
      )}

      {preview && (
        <img src={preview} alt="Meal preview" className="w-full max-h-40 object-cover rounded-xl" />
      )}

      {lastResult && (
        <div className="bg-zinc-800/50 rounded-xl p-3 space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-white">{lastResult.dish_name}</p>
            <Badge color={confidenceColor as 'green' | 'amber' | 'red'}>{lastResult.confidence}</Badge>
          </div>
          <p className="text-xs text-zinc-400">
            {lastResult.calories} kcal · P {lastResult.protein_g}g · C {lastResult.carbs_g}g · F {lastResult.fat_g}g
          </p>
        </div>
      )}

      {error && <p className="text-red-400 text-xs">{error}</p>}
    </div>
  )
}
