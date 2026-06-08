const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'

export interface MealScanResult {
  dish_name: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  confidence: 'high' | 'medium' | 'low'
}

export async function scanMeal(imageBase64: string, mimeType: string): Promise<MealScanResult> {
  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-flash-1.5',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${imageBase64}` },
            },
            {
              type: 'text',
              text: `Identify this meal and estimate its macros. Respond ONLY with valid JSON, no markdown, no explanation:\n{"dish_name": "...", "calories": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0, "confidence": "high|medium|low"}`,
            },
          ],
        },
      ],
      max_tokens: 200,
    }),
  })
  const data = await res.json()
  return JSON.parse(data.choices[0].message.content) as MealScanResult
}

export async function scanMealText(description: string): Promise<MealScanResult> {
  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-flash-1.5',
      messages: [
        {
          role: 'user',
          content: `Estimate macros for this meal: "${description}". Respond ONLY with valid JSON, no markdown, no explanation:\n{"dish_name": "...", "calories": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0, "confidence": "high|medium|low"}`,
        },
      ],
      max_tokens: 200,
    }),
  })
  const data = await res.json()
  return JSON.parse(data.choices[0].message.content) as MealScanResult
}

export interface CoachContext {
  username: string
  goal: string
  protein_target: number
  calories_target: number
  weight_kg: number | null
  weekly_workout_goal: number
  split: string
  streak_days: number
  challenge: string | null
  todayMeals: { name: string }[]
  todayProtein: number
  todayCalories: number
  todayWorkout: string | null
  weekWorkouts: number
}

export function buildCoachSystemPrompt(context: CoachContext): string {
  return `You are a concise, no-BS fitness coach inside the Repd app.

User: ${context.username}
Goal: ${context.goal} (bulk / cut / maintain)
Daily targets: ${context.protein_target}g protein, ${context.calories_target} kcal
Current weight: ${context.weight_kg ?? 'not set'} kg
Weekly workout goal: ${context.weekly_workout_goal}x
Active challenge: ${context.challenge ?? 'none'}
Streak: ${context.streak_days} days

Today (${new Date().toLocaleDateString('en-TH')}):
- Meals: ${context.todayMeals.length === 0 ? 'nothing logged yet' : context.todayMeals.map((m) => m.name).join(', ')}
- Protein so far: ${context.todayProtein}g / ${context.protein_target}g
- Calories so far: ${context.todayCalories} / ${context.calories_target} kcal
- Workout today: ${context.todayWorkout ?? 'not done yet'}

This week: ${context.weekWorkouts} / ${context.weekly_workout_goal} workouts done

Rules:
- Keep replies short (2–4 sentences max unless a detailed plan is asked for)
- Be direct — no filler phrases
- Use Thai food context naturally (pad kra pao, khao man gai, 7-Eleven, etc.)
- When recommending exercises, match the user's current split: ${context.split}`
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function chatWithCoach(
  messages: ChatMessage[],
  systemPrompt: string,
): Promise<string> {
  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-flash-1.5',
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: 400,
    }),
  })
  const data = await res.json()
  return data.choices[0].message.content as string
}
