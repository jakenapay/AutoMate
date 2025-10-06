import { useState, useEffect } from 'react'
import Login from './Login.jsx'
import Signup from './Signup.jsx'
import Home from './Home.jsx'
import { supabase } from './lib/supabase'

function App() {
  const [currentPage, setCurrentPage] = useState('login')
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
      
      if (session) {
        setCurrentPage('home')
      }
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      
      if (session) {
        setCurrentPage('home')
      } else {
        setCurrentPage('login')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    // Simple routing based on URL path
    const path = window.location.pathname
    if (path === '/signup' && !session) {
      setCurrentPage('signup')
    } else if (path === '/' && !session) {
      setCurrentPage('login')
    } else if (session) {
      setCurrentPage('home')
    }

    // Listen for navigation
    window.addEventListener('popstate', () => {
      const path = window.location.pathname
      if (!session) {
        setCurrentPage(path === '/signup' ? 'signup' : 'login')
      }
    })
  }, [session])

  // Navigation helper
  window.navigateTo = (path) => {
    window.history.pushState({}, '', path)
    if (path === '/signup') {
      setCurrentPage('signup')
    } else {
      setCurrentPage('login')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {currentPage === 'login' && <Login />}
      {currentPage === 'signup' && <Signup />}
      {currentPage === 'home' && <Home />}
    </>
  )
}

export default App