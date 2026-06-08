import { useEffect, useRef, useState } from 'react'
import { scanMeal, chatForMacros, type MealScanResult, type ChatMessage } from '../../lib/openrouter'
import Badge from '../ui/Badge'
import Button from '../ui/Button'

interface Props {
  onResult: (result: MealScanResult) => void
}

export default function MealScanUpload({ onResult }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState('')
  const [chatMode, setChatMode] = useState(false)
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([])
  const [chatInput, setChatInput] = useState('')
  const [lastResult, setLastResult] = useState<MealScanResult | null>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, scanning])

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
        setChatMode(true)
      } finally {
        setScanning(false)
      }
    }
    reader.readAsDataURL(file)
  }

  async function handleChatSend() {
    const text = chatInput.trim()
    if (!text || scanning) return
    setChatInput('')

    const newMessages = [...chatMessages, { role: 'user' as const, text }]
    setChatMessages(newMessages)
    setScanning(true)
    setError('')

    try {
      const apiMessages: ChatMessage[] = newMessages.map((m) => ({
        role: m.role === 'ai' ? 'assistant' : 'user',
        content: m.text,
      }))
      const response = await chatForMacros(apiMessages)

      if (response.type === 'result') {
        setLastResult(response.result)
        onResult(response.result)
        setChatMode(false)
        setChatMessages([])
      } else {
        setChatMessages([...newMessages, { role: 'ai', text: response.text }])
      }
    } catch {
      setError('Something went wrong. Try again.')
    } finally {
      setScanning(false)
    }
  }

  const confidenceColor =
    lastResult?.confidence === 'high' ? 'green' : lastResult?.confidence === 'medium' ? 'amber' : 'red'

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
          {scanning && !chatMode ? 'Scanning…' : '📷 Scan photo'}
        </Button>
        <Button
          variant={chatMode ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => { setChatMode(!chatMode); setError('') }}
          className="flex-1"
        >
          ✏️ Describe meal
        </Button>
      </div>

      {chatMode && (
        <div className="space-y-2">
          {chatMessages.length > 0 && (
            <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <p
                    className={`text-sm rounded-2xl px-3 py-2 max-w-[85%] leading-snug ${
                      msg.role === 'user'
                        ? 'bg-green-600 text-white rounded-br-sm'
                        : 'bg-zinc-700 text-zinc-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </p>
                </div>
              ))}
              {scanning && (
                <div className="flex justify-start">
                  <p className="text-sm rounded-2xl rounded-bl-sm px-3 py-2 bg-zinc-700 text-zinc-400">…</p>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}
          <div className="flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={chatMessages.length === 0 ? 'Describe what you ate…' : 'Reply…'}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500"
              onKeyDown={(e) => e.key === 'Enter' && handleChatSend()}
              autoFocus
              disabled={scanning}
            />
            <Button size="sm" onClick={handleChatSend} disabled={scanning || !chatInput.trim()}>
              {scanning ? '…' : 'Send'}
            </Button>
          </div>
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
            {lastResult.calories} kcal · P {lastResult.protein_g}g · C {lastResult.carbs_g}g · F {lastResult.fat_g}g · S {lastResult.sugar_g}g
          </p>
        </div>
      )}

      {error && <p className="text-red-400 text-xs">{error}</p>}
    </div>
  )
}
