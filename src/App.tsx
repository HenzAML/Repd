import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AuthPage from './pages/AuthPage'
import OnboardingPage from './pages/OnboardingPage'
import DashboardPage from './pages/DashboardPage'
import WorkoutPage from './pages/WorkoutPage'
import MealPage from './pages/MealPage'
import BodyPage from './pages/BodyPage'
import GroupPage from './pages/GroupPage'
import ChallengePage from './pages/ChallengePage'
import CoachPage from './pages/CoachPage'
import ProfilePage from './pages/ProfilePage'
import FeedbackPage from './pages/FeedbackPage'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) checkOnboarding(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) checkOnboarding(session.user.id)
      else { setLoading(false); setNeedsOnboarding(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function checkOnboarding(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('weight_kg')
      .eq('id', userId)
      .single()
    setNeedsOnboarding(!data?.weight_kg)
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={session ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute session={session}>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute session={session}>
              {needsOnboarding ? <Navigate to="/onboarding" replace /> : <DashboardPage />}
            </ProtectedRoute>
          }
        />
        <Route
          path="/workout"
          element={
            <ProtectedRoute session={session}>
              <WorkoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/meal"
          element={
            <ProtectedRoute session={session}>
              <MealPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/body"
          element={
            <ProtectedRoute session={session}>
              <BodyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/group"
          element={
            <ProtectedRoute session={session}>
              <GroupPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/challenge"
          element={
            <ProtectedRoute session={session}>
              <ChallengePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coach"
          element={
            <ProtectedRoute session={session}>
              <CoachPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute session={session}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/:userId"
          element={
            <ProtectedRoute session={session}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/feedback"
          element={
            <ProtectedRoute session={session}>
              <FeedbackPage />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
